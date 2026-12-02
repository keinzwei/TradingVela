package com.tradingvela.android.ui.components

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.graphics.Color
import android.view.View
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.webkit.WebViewAssetLoader
import com.tradingvela.android.bridge.NativeActivityDelegate
import com.tradingvela.android.bridge.TradingVelaJsBridge
import com.tradingvela.android.bridge.WebViewBootstrapScript
import com.tradingvela.android.model.ThemeMode
import com.tradingvela.android.ui.theme.LocalTvColors

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun ChartWebViewContainer(
    initialTheme: ThemeMode,
    activityDelegate: NativeActivityDelegate,
    onWebViewReady: (WebView) -> Unit,
    onChartStatePushed: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val colors = LocalTvColors.current

    val assetLoader = remember(context) {
        WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
            .build()
    }

    var webViewInstance: WebView? = remember { null }
    val jsBridge = remember(context) {
        TradingVelaJsBridge(
            context = context.applicationContext,
            webViewProvider = { webViewInstance },
            activityDelegate = activityDelegate,
            onChartStatePushed = onChartStatePushed
        )
    }

    DisposableEffect(Unit) {
        onDispose {
            jsBridge.destroy()
            webViewInstance?.destroy()
            webViewInstance = null
        }
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(colors.canvasBg)
    ) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                    setBackgroundColor(
                        if (initialTheme == ThemeMode.DARK) Color.BLACK else Color.WHITE
                    )
                    // Hardware acceleration required for Vela WebGL2 chart renderer
                    setLayerType(View.LAYER_TYPE_HARDWARE, null)
                    overScrollMode = View.OVER_SCROLL_NEVER
                    isVerticalScrollBarEnabled = false
                    isHorizontalScrollBarEnabled = false

                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        databaseEnabled = true
                        allowFileAccess = false
                        allowContentAccess = false
                        mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                        cacheMode = WebSettings.LOAD_DEFAULT
                        useWideViewPort = true
                        loadWithOverviewMode = true
                        setSupportZoom(false)
                        builtInZoomControls = false
                        displayZoomControls = false
                        mediaPlaybackRequiresUserGesture = false
                    }

                    addJavascriptInterface(jsBridge, "TradingVelaAndroidNative")

                    val bootstrap = WebViewBootstrapScript.build(initialTheme.wireValue)

                    webViewClient = object : WebViewClient() {
                        override fun shouldInterceptRequest(
                            view: WebView,
                            request: WebResourceRequest
                        ): WebResourceResponse? {
                            return assetLoader.shouldInterceptRequest(request.url)
                        }

                        override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                            super.onPageStarted(view, url, favicon)
                            view?.evaluateJavascript(bootstrap, null)
                        }

                        override fun onPageFinished(view: WebView?, url: String?) {
                            super.onPageFinished(view, url)
                            view?.evaluateJavascript(bootstrap, null)
                        }
                    }

                    webChromeClient = object : WebChromeClient() {
                        override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                            return true
                        }
                    }

                    webViewInstance = this
                    onWebViewReady(this)

                    val hasDist = runCatching {
                        ctx.assets.list("dist")?.contains("index.html") == true
                    }.getOrDefault(false)

                    if (hasDist) {
                        loadUrl(
                            "https://appassets.androidplatform.net/assets/dist/index.html?mobile=android&theme=${initialTheme.wireValue}"
                        )
                    } else {
                        loadDataWithBaseURL(
                            "https://appassets.androidplatform.net/",
                            buildMissingDistFallbackHtml(initialTheme == ThemeMode.DARK),
                            "text/html",
                            "UTF-8",
                            null
                        )
                    }
                }
            },
            update = { wv ->
                wv.setBackgroundColor(
                    if (initialTheme == ThemeMode.DARK) Color.BLACK else Color.WHITE
                )
            }
        )
    }
}

private fun buildMissingDistFallbackHtml(isDark: Boolean): String {
    val bg = if (isDark) "#000000" else "#FFFFFF"
    val fg = if (isDark) "#D1D4DC" else "#131722"
    val sub = "#787B86"
    val card = if (isDark) "#131722" else "#F0F3FA"
    return """
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
      <style>
        body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:$bg;color:$fg;font-family:-apple-system,Roboto,sans-serif;padding:24px;box-sizing:border-box}
        .box{max-width:360px;background:$card;border-radius:14px;padding:20px;line-height:1.5}
        h3{margin:0 0 8px 0;font-size:17px}
        p{margin:0 0 10px 0;font-size:13px;color:$sub}
        code{display:block;background:#1e222d;color:#4dd0e1;padding:10px;border-radius:8px;font-size:12px;overflow-x:auto}
      </style>
    </head>
    <body>
      <div class="box">
        <h3>TradingVela Web Engine Belum Di-build</h3>
        <p>Jalankan perintah berikut di folder <b>web-engine</b> sebelum build APK agar bundle Vela WebGL2 + PineTS masuk ke <b>app/src/main/assets/dist</b>:</p>
        <code>cd web-engine<br/>npm install<br/>npm run build:android</code>
      </div>
    </body>
    </html>
    """.trimIndent()
}
