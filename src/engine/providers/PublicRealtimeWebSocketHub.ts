/**
 * PublicRealtimeWebSocketHub.ts
 *
 * Layer 1 (0-Second Push, Zero API Key / Zero BYOK) Real-Time WebSocket Engine
 * for TradingVela v1.3.0:
 *  - Primary: TradingView Public WebSocket (`wss://data.tradingview.com/socket.io/websocket`)
 *    using `"unauthorized_user_token"` and `~m~<len>~m~<json>` protocol framing.
 *  - Companion / Backup: Yahoo Finance Live WebSocket (`wss://streamer.finance.yahoo.com/?version=2`)
 *    with a zero-dependency strict TypeScript Protobuf wire-format decoder for `yaticker` (`PricingData`).
 *
 * Uses Singleton / Multiplexing per upstream WebSocket so all chart panes share a single
 * connection with automatic exponential-backoff reconnection.
 */

export type PublicWsProviderName = 'tradingview-ws' | 'yahoo-ws';
export type PublicWsConnectionState = 'connected' | 'connecting' | 'reconnecting' | 'disconnected';
export type HybridWsStatus = 'connected' | 'reconnecting' | 'fallback-http';

export interface RealtimeTick {
  symbol: string;
  price: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
  timestamp: number;
  source: PublicWsProviderName;
  latencyMs: number;
}

export interface PublicWsStatusSnapshot {
  status: HybridWsStatus;
  tvState: PublicWsConnectionState;
  yahooState: PublicWsConnectionState;
  activeProviders: PublicWsProviderName[];
  tickCount: number;
  lastTickAt: number;
  lastSource: PublicWsProviderName | null;
}

type TickListener = (tick: RealtimeTick) => void;
type StateListener = () => void;

// ─────────────────────────────────────────────────────────────────────────────
// 1. TradingView Framing Protocol (`~m~<length>~m~<payload>`)
// ─────────────────────────────────────────────────────────────────────────────

export function frameTvPacket(payload: string): string {
  return `~m~${payload.length}~m~${payload}`;
}

export function encodeTvMethod(method: string, params: unknown[]): string {
  return frameTvPacket(JSON.stringify({ m: method, p: params }));
}

export function parseTvFrames(raw: string): string[] {
  const frames: string[] = [];
  let cursor = 0;
  const total = raw.length;
  while (cursor < total) {
    if (!raw.startsWith('~m~', cursor)) {
      const nextIdx = raw.indexOf('~m~', cursor);
      if (nextIdx === -1) break;
      cursor = nextIdx;
    }
    const lenStart = cursor + 3;
    const lenEnd = raw.indexOf('~m~', lenStart);
    if (lenEnd === -1) break;
    const len = Number.parseInt(raw.slice(lenStart, lenEnd), 10);
    if (!Number.isFinite(len) || len < 0) break;
    const bodyStart = lenEnd + 3;
    const bodyEnd = bodyStart + len;
    if (bodyEnd > total) break;
    frames.push(raw.slice(bodyStart, bodyEnd));
    cursor = bodyEnd;
  }
  return frames;
}

function randomSessionId(prefix: string): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = prefix;
  for (let i = 0; i < 12; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Zero-Dependency Protobuf Wire Decoder for Yahoo Finance `yaticker`
// ─────────────────────────────────────────────────────────────────────────────

export interface YahooPricingData {
  id: string;
  price?: number;
  time?: number;
  currency?: string;
  exchange?: string;
  changePercent?: number;
  dayVolume?: number;
  dayHigh?: number;
  dayLow?: number;
  openPrice?: number;
  previousClose?: number;
  bid?: number;
  ask?: number;
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }
  // Node / Electron fallback
  const buf = Buffer.from(b64, 'base64');
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

function zigzagDecode64(n: bigint): number {
  const signed = (n >> 1n) ^ -(n & 1n);
  return Number(signed);
}

/**
 * Decodes a Base64-encoded Yahoo Finance `PricingData` (`yaticker`) protobuf payload.
 */
export function decodeYahooTickerProtobuf(base64Payload: string): YahooPricingData | null {
  try {
    const bytes = decodeBase64ToBytes(base64Payload);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const textDecoder = new TextDecoder('utf-8');
    let offset = 0;
    const len = bytes.length;

    const readVarintBigInt = (): bigint => {
      let result = 0n;
      let shift = 0n;
      while (offset < len) {
        const b = bytes[offset++]!;
        result |= BigInt(b & 0x7f) << shift;
        if ((b & 0x80) === 0) return result;
        shift += 7n;
        if (shift > 70n) break;
      }
      return result;
    };

    const readFloat32 = (): number => {
      if (offset + 4 > len) {
        offset = len;
        return Number.NaN;
      }
      const val = view.getFloat32(offset, true);
      offset += 4;
      return val;
    };

    const skipField = (wireType: number): void => {
      if (wireType === 0) {
        readVarintBigInt();
      } else if (wireType === 1) {
        offset = Math.min(len, offset + 8);
      } else if (wireType === 2) {
        const l = Number(readVarintBigInt());
        offset = Math.min(len, offset + Math.max(0, l));
      } else if (wireType === 5) {
        offset = Math.min(len, offset + 4);
      } else {
        offset = len;
      }
    };

    const data: YahooPricingData = { id: '' };

    while (offset < len) {
      const tag = Number(readVarintBigInt());
      const fieldNum = tag >>> 3;
      const wireType = tag & 0x07;

      if (fieldNum === 1 && wireType === 2) {
        const strLen = Number(readVarintBigInt());
        const end = Math.min(len, offset + strLen);
        data.id = textDecoder.decode(bytes.subarray(offset, end));
        offset = end;
      } else if (fieldNum === 2 && wireType === 5) {
        data.price = readFloat32();
      } else if (fieldNum === 3 && wireType === 0) {
        const rawTime = zigzagDecode64(readVarintBigInt());
        data.time = rawTime > 0 && rawTime < 1e12 ? rawTime * 1000 : rawTime;
      } else if (fieldNum === 4 && wireType === 2) {
        const strLen = Number(readVarintBigInt());
        const end = Math.min(len, offset + strLen);
        data.currency = textDecoder.decode(bytes.subarray(offset, end));
        offset = end;
      } else if (fieldNum === 5 && wireType === 2) {
        const strLen = Number(readVarintBigInt());
        const end = Math.min(len, offset + strLen);
        data.exchange = textDecoder.decode(bytes.subarray(offset, end));
        offset = end;
      } else if (fieldNum === 8 && wireType === 5) {
        data.changePercent = readFloat32();
      } else if (fieldNum === 9 && wireType === 0) {
        data.dayVolume = Math.abs(zigzagDecode64(readVarintBigInt()));
      } else if (fieldNum === 10 && wireType === 5) {
        data.dayHigh = readFloat32();
      } else if (fieldNum === 11 && wireType === 5) {
        data.dayLow = readFloat32();
      } else if (fieldNum === 15 && wireType === 5) {
        data.openPrice = readFloat32();
      } else if (fieldNum === 16 && wireType === 5) {
        data.previousClose = readFloat32();
      } else if (fieldNum === 23 && wireType === 5) {
        data.bid = readFloat32();
      } else if (fieldNum === 25 && wireType === 5) {
        data.ask = readFloat32();
      } else {
        skipField(wireType);
      }
    }

    if (!data.id) return null;
    return data;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. TradingView Public WebSocket Client (Singleton / Multiplexed)
// ─────────────────────────────────────────────────────────────────────────────

const TV_WS_ENDPOINTS = [
  'wss://data.tradingview.com/socket.io/websocket',
  'wss://prodata.tradingview.com/socket.io/websocket',
];

class TradingViewPublicWebSocketClient {
  private ws: WebSocket | null = null;
  private quoteSessionId = randomSessionId('qs_');
  private subscribers = new Map<string, Set<TickListener>>();
  private stateListeners = new Set<StateListener>();
  private state: PublicWsConnectionState = 'disconnected';
  private endpointIdx = 0;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private idleCloseTimer: ReturnType<typeof setTimeout> | null = null;
  private enabled = true;

  getState(): PublicWsConnectionState {
    return this.state;
  }

  onStateChange(cb: StateListener): () => void {
    this.stateListeners.add(cb);
    return () => this.stateListeners.delete(cb);
  }

  private setState(next: PublicWsConnectionState): void {
    if (this.state === next) return;
    this.state = next;
    for (const cb of this.stateListeners) {
      try {
        cb();
      } catch {
        // Ignore listener error
      }
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.teardownSocket();
      this.setState('disconnected');
    } else if (this.subscribers.size > 0 && !this.ws) {
      this.connect();
    }
  }

  subscribe(tvTicker: string, listener: TickListener): () => void {
    const sym = tvTicker.trim().toUpperCase();
    if (!sym) return () => {};

    if (this.idleCloseTimer) {
      clearTimeout(this.idleCloseTimer);
      this.idleCloseTimer = null;
    }

    let set = this.subscribers.get(sym);
    const isNewSymbol = !set;
    if (!set) {
      set = new Set<TickListener>();
      this.subscribers.set(sym, set);
    }
    set.add(listener);

    if (this.enabled) {
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        this.connect();
      } else if (isNewSymbol && this.ws.readyState === WebSocket.OPEN) {
        this.sendRaw(encodeTvMethod('quote_add_symbols', [this.quoteSessionId, sym]));
      }
    }

    return () => {
      const listeners = this.subscribers.get(sym);
      if (listeners) {
        listeners.delete(listener);
        if (listeners.size === 0) {
          this.subscribers.delete(sym);
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.sendRaw(encodeTvMethod('quote_remove_symbols', [this.quoteSessionId, sym]));
          }
        }
      }

      if (this.subscribers.size === 0 && !this.idleCloseTimer) {
        this.idleCloseTimer = setTimeout(() => {
          this.idleCloseTimer = null;
          if (this.subscribers.size === 0) {
            this.teardownSocket();
            this.setState('disconnected');
          }
        }, 15_000);
      }
    };
  }

  private sendRaw(packet: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(packet);
      } catch {
        // Ignore send errors on closing socket
      }
    }
  }

  private connect(): void {
    if (!this.enabled || typeof WebSocket === 'undefined') {
      this.setState('disconnected');
      return;
    }
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.setState(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');
    const url = TV_WS_ENDPOINTS[this.endpointIdx % TV_WS_ENDPOINTS.length]!;

    try {
      const sock = new WebSocket(url);
      this.ws = sock;

      sock.onopen = () => {
        if (this.ws !== sock) return;
        this.reconnectAttempts = 0;
        this.quoteSessionId = randomSessionId('qs_');
        this.setState('connected');

        this.sendRaw(encodeTvMethod('set_auth_token', ['unauthorized_user_token']));
        this.sendRaw(encodeTvMethod('set_locale', ['en', 'US']));
        this.sendRaw(encodeTvMethod('quote_create_session', [this.quoteSessionId]));
        this.sendRaw(
          encodeTvMethod('quote_set_fields', [
            this.quoteSessionId,
            'lp',
            'ch',
            'chp',
            'bid',
            'ask',
            'volume',
            'open_price',
            'high_price',
            'low_price',
            'prev_close_price',
            'lp_time',
          ]),
        );

        const symbols = Array.from(this.subscribers.keys());
        if (symbols.length > 0) {
          this.sendRaw(encodeTvMethod('quote_add_symbols', [this.quoteSessionId, ...symbols]));
        }
      };

      sock.onmessage = (ev: MessageEvent) => {
        if (this.ws !== sock || typeof ev.data !== 'string') return;
        const frames = parseTvFrames(ev.data);
        for (const frame of frames) {
          if (frame.startsWith('~h~')) {
            this.sendRaw(frameTvPacket(frame));
            continue;
          }
          if (!frame.startsWith('{')) continue;
          try {
            const msg = JSON.parse(frame) as {
              m?: string;
              p?: unknown[];
            };
            if (msg.m === 'qsd' && Array.isArray(msg.p) && msg.p.length >= 2) {
              const payload = msg.p[1] as {
                n?: string;
                s?: string;
                v?: Record<string, unknown>;
              };
              if (!payload?.n || !payload.v) continue;
              const sym = payload.n.toUpperCase();
              const v = payload.v;
              const lp = typeof v.lp === 'number' && Number.isFinite(v.lp) && v.lp > 0 ? v.lp : null;
              const bid = typeof v.bid === 'number' && Number.isFinite(v.bid) && v.bid > 0 ? v.bid : null;
              const ask = typeof v.ask === 'number' && Number.isFinite(v.ask) && v.ask > 0 ? v.ask : null;
              const price = lp ?? (bid != null && ask != null ? (bid + ask) / 2 : bid ?? ask);
              if (price == null || !Number.isFinite(price) || price <= 0) continue;

              const lpTimeRaw = typeof v.lp_time === 'number' && Number.isFinite(v.lp_time) ? v.lp_time : null;
              const ts = lpTimeRaw ? (lpTimeRaw < 1e12 ? lpTimeRaw * 1000 : lpTimeRaw) : Date.now();

              const tick: RealtimeTick = {
                symbol: sym,
                price,
                open: typeof v.open_price === 'number' && Number.isFinite(v.open_price) ? v.open_price : undefined,
                high: typeof v.high_price === 'number' && Number.isFinite(v.high_price) ? v.high_price : undefined,
                low: typeof v.low_price === 'number' && Number.isFinite(v.low_price) ? v.low_price : undefined,
                volume: typeof v.volume === 'number' && Number.isFinite(v.volume) ? v.volume : undefined,
                timestamp: ts,
                source: 'tradingview-ws',
                latencyMs: 0,
              };

              const listeners = this.subscribers.get(sym);
              if (listeners) {
                for (const fn of listeners) {
                  try {
                    fn(tick);
                  } catch {
                    // Isolate subscriber errors
                  }
                }
              }
            }
          } catch {
            // Ignore malformed JSON frames
          }
        }
      };

      sock.onerror = () => {
        // Error will be followed by onclose
      };

      sock.onclose = () => {
        if (this.ws !== sock) return;
        this.ws = null;
        if (!this.enabled || this.subscribers.size === 0) {
          this.setState('disconnected');
          return;
        }
        this.scheduleReconnect();
      };
    } catch {
      this.ws = null;
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (!this.enabled || this.subscribers.size === 0) {
      this.setState('disconnected');
      return;
    }
    this.reconnectAttempts += 1;
    this.endpointIdx = (this.endpointIdx + 1) % TV_WS_ENDPOINTS.length;
    const baseDelay = Math.min(30_000, 1000 * 2 ** Math.min(this.reconnectAttempts - 1, 5));
    const jitter = Math.floor(Math.random() * 400);
    this.setState(this.reconnectAttempts <= 3 ? 'reconnecting' : 'disconnected');
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.enabled && this.subscribers.size > 0) {
        this.connect();
      }
    }, baseDelay + jitter);
  }

  private teardownSocket(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const sock = this.ws;
      this.ws = null;
      try {
        sock.onopen = null;
        sock.onmessage = null;
        sock.onerror = null;
        sock.onclose = null;
        sock.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Yahoo Finance Public WebSocket Client (Singleton / Multiplexed)
// ─────────────────────────────────────────────────────────────────────────────

const YAHOO_WS_ENDPOINTS = [
  'wss://streamer.finance.yahoo.com/?version=2',
  'wss://streamer.finance.yahoo.com/',
];

class YahooFinancePublicWebSocketClient {
  private ws: WebSocket | null = null;
  private subscribers = new Map<string, Set<TickListener>>();
  private stateListeners = new Set<StateListener>();
  private state: PublicWsConnectionState = 'disconnected';
  private endpointIdx = 0;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private idleCloseTimer: ReturnType<typeof setTimeout> | null = null;
  private enabled = true;

  getState(): PublicWsConnectionState {
    return this.state;
  }

  onStateChange(cb: StateListener): () => void {
    this.stateListeners.add(cb);
    return () => this.stateListeners.delete(cb);
  }

  private setState(next: PublicWsConnectionState): void {
    if (this.state === next) return;
    this.state = next;
    for (const cb of this.stateListeners) {
      try {
        cb();
      } catch {
        // Ignore listener error
      }
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.teardownSocket();
      this.setState('disconnected');
    } else if (this.subscribers.size > 0 && !this.ws) {
      this.connect();
    }
  }

  subscribe(yahooTicker: string, listener: TickListener): () => void {
    const sym = yahooTicker.trim();
    if (!sym) return () => {};

    if (this.idleCloseTimer) {
      clearTimeout(this.idleCloseTimer);
      this.idleCloseTimer = null;
    }

    let set = this.subscribers.get(sym);
    const isNewSymbol = !set;
    if (!set) {
      set = new Set<TickListener>();
      this.subscribers.set(sym, set);
    }
    set.add(listener);

    if (this.enabled) {
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        this.connect();
      } else if (isNewSymbol && this.ws.readyState === WebSocket.OPEN) {
        this.sendJson({ subscribe: [sym] });
      }
    }

    return () => {
      const listeners = this.subscribers.get(sym);
      if (listeners) {
        listeners.delete(listener);
        if (listeners.size === 0) {
          this.subscribers.delete(sym);
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.sendJson({ unsubscribe: [sym] });
          }
        }
      }

      if (this.subscribers.size === 0 && !this.idleCloseTimer) {
        this.idleCloseTimer = setTimeout(() => {
          this.idleCloseTimer = null;
          if (this.subscribers.size === 0) {
            this.teardownSocket();
            this.setState('disconnected');
          }
        }, 15_000);
      }
    };
  }

  private sendJson(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
      } catch {
        // Ignore send errors
      }
    }
  }

  private connect(): void {
    if (!this.enabled || typeof WebSocket === 'undefined') {
      this.setState('disconnected');
      return;
    }
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.setState(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');
    const url = YAHOO_WS_ENDPOINTS[this.endpointIdx % YAHOO_WS_ENDPOINTS.length]!;

    try {
      const sock = new WebSocket(url);
      this.ws = sock;

      sock.onopen = () => {
        if (this.ws !== sock) return;
        this.reconnectAttempts = 0;
        this.setState('connected');
        const symbols = Array.from(this.subscribers.keys());
        if (symbols.length > 0) {
          this.sendJson({ subscribe: symbols });
        }
      };

      sock.onmessage = (ev: MessageEvent) => {
        if (this.ws !== sock || typeof ev.data !== 'string') return;
        let b64 = ev.data.trim();
        if (!b64) return;
        // Version 2 wraps base64 in JSON envelope: {"type":"pricing","message":"<base64>"}
        if (b64.startsWith('{')) {
          try {
            const env = JSON.parse(b64) as { type?: string; message?: string };
            if (typeof env.message === 'string' && env.message.length > 0) {
              b64 = env.message;
            } else {
              return;
            }
          } catch {
            return;
          }
        }

        const decoded = decodeYahooTickerProtobuf(b64);
        if (!decoded || !decoded.id || decoded.price == null || !Number.isFinite(decoded.price) || decoded.price <= 0) {
          return;
        }

        const tick: RealtimeTick = {
          symbol: decoded.id,
          price: decoded.price,
          open: decoded.openPrice != null && Number.isFinite(decoded.openPrice) && decoded.openPrice > 0 ? decoded.openPrice : undefined,
          high: decoded.dayHigh != null && Number.isFinite(decoded.dayHigh) && decoded.dayHigh > 0 ? decoded.dayHigh : undefined,
          low: decoded.dayLow != null && Number.isFinite(decoded.dayLow) && decoded.dayLow > 0 ? decoded.dayLow : undefined,
          volume: decoded.dayVolume != null && Number.isFinite(decoded.dayVolume) && decoded.dayVolume >= 0 ? decoded.dayVolume : undefined,
          timestamp: decoded.time && Number.isFinite(decoded.time) ? decoded.time : Date.now(),
          source: 'yahoo-ws',
          latencyMs: 0,
        };

        const listeners = this.subscribers.get(decoded.id);
        if (listeners) {
          for (const fn of listeners) {
            try {
              fn(tick);
            } catch {
              // Isolate subscriber errors
            }
          }
        }
      };

      sock.onerror = () => {
        // Error will be followed by onclose
      };

      sock.onclose = () => {
        if (this.ws !== sock) return;
        this.ws = null;
        if (!this.enabled || this.subscribers.size === 0) {
          this.setState('disconnected');
          return;
        }
        this.scheduleReconnect();
      };
    } catch {
      this.ws = null;
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (!this.enabled || this.subscribers.size === 0) {
      this.setState('disconnected');
      return;
    }
    this.reconnectAttempts += 1;
    this.endpointIdx = (this.endpointIdx + 1) % YAHOO_WS_ENDPOINTS.length;
    const baseDelay = Math.min(30_000, 1200 * 2 ** Math.min(this.reconnectAttempts - 1, 5));
    const jitter = Math.floor(Math.random() * 400);
    this.setState(this.reconnectAttempts <= 3 ? 'reconnecting' : 'disconnected');
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.enabled && this.subscribers.size > 0) {
        this.connect();
      }
    }, baseDelay + jitter);
  }

  private teardownSocket(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const sock = this.ws;
      this.ws = null;
      try {
        sock.onopen = null;
        sock.onmessage = null;
        sock.onerror = null;
        sock.onclose = null;
        sock.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Unified Singleton Hub (Multiplexes TradingView WS + Yahoo Finance WS)
// ─────────────────────────────────────────────────────────────────────────────

class PublicRealtimeWebSocketHub {
  private readonly tvClient = new TradingViewPublicWebSocketClient();
  private readonly yahooClient = new YahooFinancePublicWebSocketClient();
  private readonly statusListeners = new Set<(status: PublicWsStatusSnapshot) => void>();
  private tickCount = 0;
  private lastTickAt = 0;
  private lastSource: PublicWsProviderName | null = null;
  private enabled = true;

  constructor() {
    this.tvClient.onStateChange(() => this.emitStatus());
    this.yahooClient.onStateChange(() => this.emitStatus());
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.tvClient.setEnabled(enabled);
    this.yahooClient.setEnabled(enabled);
    this.emitStatus();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getStatus(): PublicWsStatusSnapshot {
    const tvState = this.tvClient.getState();
    const yahooState = this.yahooClient.getState();
    const activeProviders: PublicWsProviderName[] = [];
    if (tvState === 'connected') activeProviders.push('tradingview-ws');
    if (yahooState === 'connected') activeProviders.push('yahoo-ws');

    let status: HybridWsStatus = 'fallback-http';
    if (!this.enabled) {
      status = 'fallback-http';
    } else if (activeProviders.length > 0) {
      status = 'connected';
    } else if (
      tvState === 'connecting' ||
      tvState === 'reconnecting' ||
      yahooState === 'connecting' ||
      yahooState === 'reconnecting'
    ) {
      status = 'reconnecting';
    } else {
      status = 'fallback-http';
    }

    return {
      status,
      tvState,
      yahooState,
      activeProviders,
      tickCount: this.tickCount,
      lastTickAt: this.lastTickAt,
      lastSource: this.lastSource,
    };
  }

  onStatusChange(cb: (status: PublicWsStatusSnapshot) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.getStatus());
    return () => this.statusListeners.delete(cb);
  }

  private emitStatus(): void {
    const snap = this.getStatus();
    for (const cb of this.statusListeners) {
      try {
        cb(snap);
      } catch {
        // Ignore
      }
    }
  }

  subscribe(
    tvTicker: string | undefined,
    yahooTicker: string | undefined,
    onTick: TickListener,
  ): () => void {
    const unsubs: Array<() => void> = [];

    const wrappedTick: TickListener = (tick) => {
      this.tickCount += 1;
      this.lastTickAt = Date.now();
      this.lastSource = tick.source;
      onTick(tick);
    };

    if (tvTicker && tvTicker.trim()) {
      unsubs.push(this.tvClient.subscribe(tvTicker, wrappedTick));
    }
    if (yahooTicker && yahooTicker.trim()) {
      unsubs.push(this.yahooClient.subscribe(yahooTicker, wrappedTick));
    }

    this.emitStatus();

    return () => {
      for (const fn of unsubs) {
        try {
          fn();
        } catch {
          // Ignore
        }
      }
      this.emitStatus();
    };
  }
}

export const publicRealtimeWsHub = new PublicRealtimeWebSocketHub();
