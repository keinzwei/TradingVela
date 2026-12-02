# Preserve TradingVela JavaScriptInterface methods for Chromium WebView bridge
-keepclassmembers class com.tradingvela.android.bridge.TradingVelaJsBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
