#!/usr/bin/env python3
"""
TradingVela v1.2 — OpenBB Multi-Source Real-Time Bridge Server

Runs a lightweight HTTP server compatible with the OpenBB Platform REST API (/api/v1/...)
using the installed `openbb` Python package (`from openbb import obb`).
Also supports concurrent multi-provider quotes via ThreadPoolExecutor.

Usage:
  pip install openbb
  python scripts/openbb_bridge.py --host 127.0.0.1 --port 6900
"""

import argparse
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

try:
    from openbb import obb
except ImportError:
    print(
        "[TradingVela OpenBB Bridge] Error: 'openbb' package is not installed.\n"
        "Install it with: pip install openbb",
        file=sys.stderr,
    )
    sys.exit(1)


def _serialize_results(obb_obj):
    if obb_obj is None:
        return []
    results = getattr(obb_obj, "results", None)
    if not results:
        return []
    out = []
    for item in results:
        if hasattr(item, "model_dump"):
            out.append(item.model_dump(mode="json"))
        elif hasattr(item, "dict"):
            out.append(item.dict())
        elif isinstance(item, dict):
            out.append(item)
    return out


def _call_openbb_route(path: str, params: dict):
    provider = params.get("provider", "yfinance")
    symbol = params.get("symbol", "")
    start_date = params.get("start_date")
    end_date = params.get("end_date")
    interval = params.get("interval", "1d")

    kwargs = {"symbol": symbol, "provider": provider}
    if start_date:
        kwargs["start_date"] = start_date
    if end_date:
        kwargs["end_date"] = end_date
    if interval:
        kwargs["interval"] = interval

    if path == "/api/v1/equity/price/historical":
        res = obb.equity.price.historical(**kwargs)
    elif path == "/api/v1/equity/price/quote":
        res = obb.equity.price.quote(symbol=symbol, provider=provider)
    elif path == "/api/v1/currency/price/historical":
        res = obb.currency.price.historical(**kwargs)
    elif path == "/api/v1/crypto/price/historical":
        res = obb.crypto.price.historical(**kwargs)
    elif path == "/api/v1/index/price/historical":
        res = obb.index.price.historical(**kwargs)
    elif path == "/api/v1/derivatives/futures/historical":
        res = obb.derivatives.futures.historical(**kwargs)
    else:
        raise ValueError(f"Unsupported OpenBB route: {path}")

    return {"results": _serialize_results(res), "provider": provider}


class OpenBBBridgeHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Keep stdout clean
        pass

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload, default=str).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        qs = {k: v[0] for k, v in parse_qs(parsed.query).items() if v}

        if path in ("/", "/api/v1/health", "/openapi.json"):
            self._send_json(
                200,
                {
                    "status": "ok",
                    "service": "TradingVela OpenBB Bridge",
                    "version": "1.2.0",
                    "time": int(time.time() * 1000),
                },
            )
            return

        if path == "/api/v1/multi/quote":
            # Optional aggregated endpoint querying multiple providers concurrently
            symbol = qs.get("symbol", "")
            route = qs.get("route", "/api/v1/equity/price/quote")
            providers = [p.strip() for p in qs.get("providers", "yfinance,cboe,fmp,polygon,tiingo").split(",") if p.strip()]
            quotes = []
            with ThreadPoolExecutor(max_workers=max(1, len(providers))) as pool:
                futures = {
                    pool.submit(_call_openbb_route, route, {**qs, "symbol": symbol, "provider": p}): p
                    for p in providers
                }
                for fut in as_completed(futures):
                    prov = futures[fut]
                    try:
                        data = fut.result()
                        if data.get("results"):
                            quotes.append({"provider": prov, "results": data["results"]})
                    except Exception:
                        continue
            self._send_json(200, {"symbol": symbol, "sources": quotes})
            return

        try:
            data = _call_openbb_route(path, qs)
            self._send_json(200, data)
        except Exception as exc:
            self._send_json(400, {"error": str(exc), "path": path})


def main():
    parser = argparse.ArgumentParser(description="TradingVela v1.2 OpenBB Multi-Source Bridge")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=6900)
    args = parser.parse_args()

    server = ThreadingHTTPServer((args.host, args.port), OpenBBBridgeHandler)
    print(f"[TradingVela OpenBB Bridge] Listening on http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
