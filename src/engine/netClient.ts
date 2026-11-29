export interface FetchJsonParams {
  url: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}

/**
 * Universal JSON fetcher that routes through Electron Main Process (`net.fetch` over
 * embedded Cloudflare 1.1.1.1 DoH, bypassing ISP UDP-53 blocks and browser CORS),
 * with automatic browser `fetch` fallback when running outside Electron.
 */
export async function fetchMarketJson<T = unknown>(params: FetchJsonParams): Promise<T> {
  if (window.tradingVelaDesktop?.fetchJson) {
    return window.tradingVelaDesktop.fetchJson<T>(params);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 9000);
  try {
    const res = await fetch(params.url, {
      method: params.method ?? 'GET',
      headers: params.headers,
      body: params.body,
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
