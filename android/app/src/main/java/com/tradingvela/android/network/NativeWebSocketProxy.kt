package com.tradingvela.android.network

import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap

/**
 * Native OkHttp WebSocket Proxy for Android WebView.
 * Android WebView's shouldInterceptRequest cannot intercept wss:// handshake headers,
 * so this proxy injects valid Origin, Referer, and User-Agent headers for TradingView
 * and Yahoo Finance Zero-Key Live WebSockets (exact parity with electron/main.cjs).
 */
class NativeWebSocketProxy(
    private val webViewProvider: () -> WebView?
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val sockets = ConcurrentHashMap<String, WebSocket>()

    fun open(id: String, url: String) {
        close(id, 1000, "reopen")

        val reqBuilder = Request.Builder()
            .url(url)
            .header("User-Agent", CloudflareDoHClient.DESKTOP_CHROME_UA)

        val lower = url.lowercase()
        when {
            lower.contains("tradingview.com") -> {
                reqBuilder.header("Origin", "https://www.tradingview.com")
                reqBuilder.header("Referer", "https://www.tradingview.com/")
            }
            lower.contains("yahoo.com") -> {
                reqBuilder.header("Origin", "https://finance.yahoo.com")
                reqBuilder.header("Referer", "https://finance.yahoo.com/")
            }
        }

        val ws = CloudflareDoHClient.httpClient.newWebSocket(
            reqBuilder.build(),
            object : WebSocketListener() {
                override fun onOpen(webSocket: WebSocket, response: Response) {
                    emitToJs(id, "open", null)
                }

                override fun onMessage(webSocket: WebSocket, text: String) {
                    emitToJs(id, "message", text)
                }

                override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                    webSocket.close(code, reason)
                }

                override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                    sockets.remove(id)
                    emitToJs(id, "close", JSONObject().put("code", code).put("reason", reason).toString())
                }

                override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                    sockets.remove(id)
                    emitToJs(id, "error", t.message ?: "WebSocket connection failed")
                    emitToJs(id, "close", JSONObject().put("code", 1006).put("reason", t.message ?: "error").toString())
                }
            }
        )
        sockets[id] = ws
    }

    fun send(id: String, payload: String): Boolean {
        return sockets[id]?.send(payload) ?: false
    }

    fun close(id: String, code: Int = 1000, reason: String = "normal") {
        sockets.remove(id)?.close(code, reason)
    }

    fun closeAll() {
        sockets.keys.toList().forEach { close(it) }
    }

    private fun emitToJs(id: String, event: String, data: String?) {
        val quotedId = JSONObject.quote(id)
        val quotedEvent = JSONObject.quote(event)
        val quotedData = if (data != null) JSONObject.quote(data) else "null"
        val script = "window.__tvNativeWsDispatch && window.__tvNativeWsDispatch($quotedId, $quotedEvent, $quotedData);"
        mainHandler.post {
            webViewProvider()?.evaluateJavascript(script, null)
        }
    }
}
