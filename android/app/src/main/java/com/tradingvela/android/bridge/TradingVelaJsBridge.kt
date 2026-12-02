package com.tradingvela.android.bridge

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.tradingvela.android.network.CloudflareDoHClient
import com.tradingvela.android.network.NativeWebSocketProxy
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File

interface NativeActivityDelegate {
    fun onOpenPineFile(callback: (fileName: String?, content: String?) -> Unit)
    fun onSavePineFile(defaultName: String, content: String, callback: (Boolean) -> Unit)
    fun onSaveScreenshot(defaultName: String, dataUrl: String, callback: (Boolean) -> Unit)
    fun onCopyImage(dataUrl: String): Boolean
    fun onOpenExternal(url: String): Boolean
}

class TradingVelaJsBridge(
    private val context: Context,
    private val webViewProvider: () -> WebView?,
    private val activityDelegate: NativeActivityDelegate,
    private val onChartStatePushed: (String) -> Unit
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    val wsProxy = NativeWebSocketProxy(webViewProvider)

    private val layoutFile: File
        get() = File(context.filesDir, "workspace-layout-v1.3-android.json")

    private fun resolveJs(reqId: String, ok: Boolean, payloadJson: String) {
        val quotedId = JSONObject.quote(reqId)
        val quotedPayload = JSONObject.quote(payloadJson)
        val script = "window.__tvAndroidResolve && window.__tvAndroidResolve($quotedId, $ok, $quotedPayload);"
        mainHandler.post {
            webViewProvider()?.evaluateJavascript(script, null)
        }
    }

    @JavascriptInterface
    fun fetchJson(reqId: String, optionsJson: String) {
        scope.launch {
            try {
                val opts = JSONObject(optionsJson)
                val url = opts.getString("url")
                val method = opts.optString("method", "GET")
                val timeoutMs = opts.optLong("timeoutMs", 9000L)
                val body = if (opts.has("body") && !opts.isNull("body")) opts.optString("body") else null
                val headersMap = mutableMapOf<String, String>()
                opts.optJSONObject("headers")?.let { hObj ->
                    val keys = hObj.keys()
                    while (keys.hasNext()) {
                        val k = keys.next()
                        headersMap[k] = hObj.optString(k)
                    }
                }
                val raw = CloudflareDoHClient.fetchRawText(url, method, headersMap, body, timeoutMs)
                resolveJs(reqId, true, raw)
            } catch (t: Throwable) {
                val err = JSONObject().put("error", t.message ?: "Network error").toString()
                resolveJs(reqId, false, err)
            }
        }
    }

    @JavascriptInterface
    fun getDnsStatus(reqId: String, @Suppress("UNUSED_PARAMETER") payload: String) {
        scope.launch {
            val st = if (CloudflareDoHClient.latestDnsStatus.verified) {
                CloudflareDoHClient.latestDnsStatus
            } else {
                CloudflareDoHClient.verifyCloudflareDoH()
            }
            val json = JSONObject()
                .put("provider", st.provider)
                .put("mode", st.mode)
                .put("verified", st.verified)
                .put("colo", st.colo)
                .toString()
            resolveJs(reqId, true, json)
        }
    }

    @JavascriptInterface
    fun getOpenBBStatus(reqId: String, payload: String) {
        scope.launch {
            val baseUrl = runCatching { JSONObject(payload).optString("baseUrl", "http://127.0.0.1:6900") }
                .getOrDefault("http://127.0.0.1:6900")
            var running = false
            try {
                CloudflareDoHClient.fetchRawText("${baseUrl.trimEnd('/')}/api/v1/health", timeoutMs = 2000L)
                running = true
            } catch (_: Throwable) {
                running = false
            }
            val json = JSONObject()
                .put("running", running)
                .put("managed", false)
                .put("baseUrl", baseUrl)
                .put("message", if (running) "Remote OpenBB API online" else "Direct Multi-Source Live WS active")
                .toString()
            resolveJs(reqId, true, json)
        }
    }

    @JavascriptInterface
    fun loadLayout(reqId: String, @Suppress("UNUSED_PARAMETER") payload: String) {
        scope.launch {
            val raw = runCatching {
                if (layoutFile.exists()) layoutFile.readText(Charsets.UTF_8) else null
            }.getOrNull()
            resolveJs(reqId, true, if (raw != null) JSONObject.quote(raw) else "null")
        }
    }

    @JavascriptInterface
    fun saveLayout(reqId: String, payload: String) {
        scope.launch {
            val jsonStr = runCatching { JSONObject(payload).optString("json", "") }.getOrDefault("")
            val res = writeLayoutAtomic(jsonStr)
            resolveJs(reqId, true, res)
        }
    }

    @JavascriptInterface
    fun saveLayoutSync(jsonStr: String): String = writeLayoutAtomic(jsonStr)

    private fun writeLayoutAtomic(jsonStr: String): String {
        if (jsonStr.length <= 2) {
            return JSONObject().put("ok", false).put("error", "Empty layout").toString()
        }
        return try {
            val tmp = File(context.filesDir, "workspace-layout.tmp")
            tmp.writeText(jsonStr, Charsets.UTF_8)
            if (!tmp.renameTo(layoutFile)) {
                layoutFile.writeText(jsonStr, Charsets.UTF_8)
                tmp.delete()
            }
            JSONObject().put("ok", true).toString()
        } catch (t: Throwable) {
            JSONObject().put("ok", false).put("error", t.message ?: "Write error").toString()
        }
    }

    @JavascriptInterface
    fun openPineFile(reqId: String, @Suppress("UNUSED_PARAMETER") payload: String) {
        mainHandler.post {
            activityDelegate.onOpenPineFile { fileName, content ->
                if (fileName == null || content == null) {
                    resolveJs(reqId, true, "null")
                } else {
                    val obj = JSONObject()
                        .put("filePath", fileName)
                        .put("fileName", fileName)
                        .put("content", content)
                        .toString()
                    resolveJs(reqId, true, obj)
                }
            }
        }
    }

    @JavascriptInterface
    fun savePineFile(reqId: String, payload: String) {
        val obj = runCatching { JSONObject(payload) }.getOrNull()
        val name = obj?.optString("defaultName", "indicator.pine") ?: "indicator.pine"
        val content = obj?.optString("content", "") ?: ""
        mainHandler.post {
            activityDelegate.onSavePineFile(name, content) { saved ->
                resolveJs(reqId, true, saved.toString())
            }
        }
    }

    @JavascriptInterface
    fun saveScreenshot(reqId: String, payload: String) {
        val obj = runCatching { JSONObject(payload) }.getOrNull()
        val name = obj?.optString("defaultName", "TradingVela_${System.currentTimeMillis()}.png")
            ?: "TradingVela.png"
        val dataUrl = obj?.optString("dataUrl", "") ?: ""
        mainHandler.post {
            activityDelegate.onSaveScreenshot(name, dataUrl) { saved ->
                resolveJs(reqId, true, saved.toString())
            }
        }
    }

    @JavascriptInterface
    fun copyImageToClipboard(reqId: String, payload: String) {
        val dataUrl = runCatching { JSONObject(payload).optString("dataUrl", "") }.getOrDefault("")
        mainHandler.post {
            val ok = activityDelegate.onCopyImage(dataUrl)
            resolveJs(reqId, true, ok.toString())
        }
    }

    @JavascriptInterface
    fun openExternal(reqId: String, payload: String) {
        val url = runCatching { JSONObject(payload).optString("url", "") }.getOrDefault("")
        mainHandler.post {
            val ok = activityDelegate.onOpenExternal(url)
            resolveJs(reqId, true, ok.toString())
        }
    }

    // ── WebSocket Proxy Entrypoints ──
    @JavascriptInterface
    fun wsOpen(id: String, url: String) = wsProxy.open(id, url)

    @JavascriptInterface
    fun wsSend(id: String, payload: String) {
        wsProxy.send(id, payload)
    }

    @JavascriptInterface
    fun wsClose(id: String, code: Int, reason: String) = wsProxy.close(id, code, reason)

    // ── Live Chart State Push (WebView -> Jetpack Compose) ──
    @JavascriptInterface
    fun onChartStateChanged(stateJson: String) {
        mainHandler.post {
            onChartStatePushed(stateJson)
        }
    }

    fun destroy() {
        wsProxy.closeAll()
        scope.cancel()
    }
}
