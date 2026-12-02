package com.tradingvela.android.viewmodel

import android.app.Application
import android.content.Context
import android.webkit.WebView
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.tradingvela.android.data.CuratedSymbols
import com.tradingvela.android.model.ActiveDrawingUi
import com.tradingvela.android.model.ActiveIndicatorUi
import com.tradingvela.android.model.ActiveSheet
import com.tradingvela.android.model.AlertUi
import com.tradingvela.android.model.ChartUiState
import com.tradingvela.android.model.ScaleOptionsUi
import com.tradingvela.android.model.ThemeMode
import com.tradingvela.android.network.CloudflareDoHClient
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONObject

class TradingVelaViewModel(application: Application) : AndroidViewModel(application) {
    private val prefs = application.getSharedPreferences("tradingvela_prefs_v13", Context.MODE_PRIVATE)

    private val _uiState = MutableStateFlow(loadInitialState())
    val uiState: StateFlow<ChartUiState> = _uiState.asStateFlow()

    private val _activeSheet = MutableStateFlow(ActiveSheet.NONE)
    val activeSheet: StateFlow<ActiveSheet> = _activeSheet.asStateFlow()

    private var webViewRef: WebView? = null

    init {
        viewModelScope.launch {
            val dns = CloudflareDoHClient.verifyCloudflareDoH()
            _uiState.update { it.copy(dnsStatus = dns) }
        }
    }

    private fun loadInitialState(): ChartUiState {
        val savedTheme = prefs.getString("theme_mode", ThemeMode.LIGHT.wireValue)
        val theme = if (savedTheme == ThemeMode.DARK.wireValue) ThemeMode.DARK else ThemeMode.LIGHT
        val savedTicker = prefs.getString("last_ticker", "AAPL") ?: "AAPL"
        val savedTf = prefs.getString("last_tf", "D") ?: "D"
        val symEntry = CuratedSymbols.ALL.find { it.ticker.equals(savedTicker, ignoreCase = true) }
        val tfEntry = CuratedSymbols.TIMEFRAMES.find { it.velaTimeframe == savedTf }
        val openbb = prefs.getString("openbb_url", "http://127.0.0.1:6900") ?: "http://127.0.0.1:6900"

        return ChartUiState(
            theme = theme,
            ticker = symEntry?.ticker ?: savedTicker,
            symbolName = symEntry?.name ?: savedTicker,
            exchange = symEntry?.exchange ?: "NASDAQ",
            timeframeLabel = tfEntry?.label ?: "1D",
            velaTimeframe = tfEntry?.velaTimeframe ?: "D",
            openbbUrl = openbb
        )
    }

    fun attachWebView(webView: WebView?) {
        webViewRef = webView
    }

    fun openSheet(sheet: ActiveSheet) {
        _activeSheet.value = sheet
    }

    fun dismissSheet() {
        _activeSheet.value = ActiveSheet.NONE
    }

    fun showToast(message: String) {
        _uiState.update { it.copy(toastMessage = message) }
        viewModelScope.launch {
            delay(2400)
            _uiState.update { if (it.toastMessage == message) it.copy(toastMessage = null) else it }
        }
    }

    private fun evalBridge(jsExpression: String) {
        val wv = webViewRef ?: return
        wv.post {
            wv.evaluateJavascript("window.tradingVelaMobileBridge && window.tradingVelaMobileBridge.$jsExpression;", null)
        }
    }

    fun selectSymbol(ticker: String) {
        val clean = ticker.trim().uppercase()
        if (clean.isEmpty()) return
        val match = CuratedSymbols.ALL.find { it.ticker.equals(clean, ignoreCase = true) }
        prefs.edit().putString("last_ticker", clean).apply()
        _uiState.update {
            it.copy(
                ticker = clean,
                symbolName = match?.name ?: clean,
                exchange = match?.exchange ?: "MARKET"
            )
        }
        evalBridge("setSymbol(${JSONObject.quote(clean)})")
        dismissSheet()
    }

    fun compareSymbol(ticker: String) {
        val clean = ticker.trim().uppercase()
        if (clean.isEmpty()) return
        evalBridge("compareSymbol(${JSONObject.quote(clean)})")
        dismissSheet()
        showToast("Compare: $clean")
    }

    fun selectTimeframe(velaTimeframe: String, label: String) {
        prefs.edit().putString("last_tf", velaTimeframe).apply()
        _uiState.update { it.copy(velaTimeframe = velaTimeframe, timeframeLabel = label) }
        evalBridge("setTimeframe(${JSONObject.quote(velaTimeframe)})")
        dismissSheet()
    }

    fun setTheme(mode: ThemeMode) {
        prefs.edit().putString("theme_mode", mode.wireValue).apply()
        _uiState.update { it.copy(theme = mode) }
        evalBridge("setTheme(${JSONObject.quote(mode.wireValue)})")
    }

    fun toggleTheme() {
        val next = if (_uiState.value.theme == ThemeMode.LIGHT) ThemeMode.DARK else ThemeMode.LIGHT
        setTheme(next)
        showToast(if (next == ThemeMode.LIGHT) "Tema Light aktif" else "Tema OLED Dark aktif")
    }

    fun setFullscreen(enabled: Boolean, silent: Boolean = false) {
        if (_uiState.value.isFullscreen == enabled) return
        _uiState.update { it.copy(isFullscreen = enabled) }
        if (!silent) {
            showToast(if (enabled) "Mode Layar Penuh" else "Keluar Layar Penuh")
        }
    }

    fun toggleFullscreen() {
        setFullscreen(!_uiState.value.isFullscreen, silent = false)
    }

    fun setChartStyle(style: String) {
        _uiState.update { it.copy(chartStyle = style) }
        evalBridge("setChartStyle(${JSONObject.quote(style)})")
        dismissSheet()
    }

    fun setLayoutMode(mode: String) {
        _uiState.update { it.copy(layoutMode = mode) }
        evalBridge("setLayoutMode(${JSONObject.quote(mode)})")
        dismissSheet()
        showToast("Layout: $mode")
    }

    fun saveLayoutNow() {
        evalBridge("saveLayoutNow()")
        dismissSheet()
        showToast("Layout disimpan")
    }

    fun resetLayout() {
        evalBridge("resetLayout()")
        dismissSheet()
        showToast("Chart direset ke default")
    }

    fun openPineFileFromDisk() {
        dismissSheet()
        evalBridge("openPineFile()")
    }

    fun applyTemplate(tplId: String, label: String) {
        evalBridge("applyTemplate(${JSONObject.quote(tplId)})")
        dismissSheet()
        showToast("Template: $label")
    }

    fun selectDrawingTool(tool: String?) {
        _uiState.update { it.copy(activeDrawingTool = tool) }
        val arg = if (tool == null) "null" else JSONObject.quote(tool)
        evalBridge("setDrawingTool($arg)")
        dismissSheet()
        if (tool != null) showToast("Alat gambar aktif: $tool")
    }

    fun undoDrawing() {
        evalBridge("undoDrawing()")
        showToast("Undo")
    }

    fun redoDrawing() {
        evalBridge("redoDrawing()")
        showToast("Redo")
    }

    fun clearAllDrawings() {
        evalBridge("clearAllDrawings()")
        dismissSheet()
        showToast("Semua gambar dihapus")
    }

    fun toggleReplay() {
        val next = !_uiState.value.replayActive
        _uiState.update { it.copy(replayActive = next) }
        evalBridge("toggleReplay()")
        dismissSheet()
        showToast(if (next) "Bar Replay aktif" else "Bar Replay dimatikan")
    }

    fun addNativeStudy(studyCode: String) {
        evalBridge("addNativeStudy(${JSONObject.quote(studyCode)})")
        showToast("Indikator ditambahkan: $studyCode")
    }

    fun updatePineCode(code: String) {
        _uiState.update { it.copy(pineCode = code) }
    }

    fun runPineScript(code: String) {
        _uiState.update { it.copy(pineCode = code) }
        evalBridge("runPineScript(${JSONObject.quote(code)})")
        dismissSheet()
        showToast("Menjalankan PineTS script...")
    }

    fun toggleIndicatorVisibility(id: String) {
        evalBridge("toggleIndicatorVisibility(${JSONObject.quote(id)})")
    }

    fun removeIndicator(id: String) {
        evalBridge("removeIndicator(${JSONObject.quote(id)})")
    }

    fun removeDrawing(id: String) {
        evalBridge("removeDrawing(${JSONObject.quote(id)})")
    }

    fun toggleScaleOption(key: String) {
        val cur = _uiState.value.scale
        val updated = when (key) {
            "log" -> cur.copy(logScale = !cur.logScale)
            "percent" -> cur.copy(percentMode = !cur.percentMode)
            "auto" -> cur.copy(autoScale = !cur.autoScale)
            "gridlines" -> cur.copy(gridlines = !cur.gridlines)
            "countdown" -> cur.copy(countdown = !cur.countdown)
            else -> cur
        }
        _uiState.update { it.copy(scale = updated) }
        evalBridge("toggleScaleOption(${JSONObject.quote(key)})")
    }

    fun takeScreenshot() {
        dismissSheet()
        evalBridge("takeScreenshot()")
        showToast("Menyimpan snapshot chart...")
    }

    fun removeFromWatchlist(ticker: String) {
        _uiState.update { st ->
            st.copy(watchlistTickers = st.watchlistTickers.filterNot { it == ticker })
        }
    }

    fun addAlert(price: Double, condition: String, note: String) {
        val sym = _uiState.value.ticker
        val item = AlertUi(
            id = "al_${System.currentTimeMillis()}",
            symbol = sym,
            price = price,
            condition = condition,
            note = note
        )
        _uiState.update { it.copy(alerts = listOf(item) + it.alerts) }
        showToast("Alert dibuat: $sym @ $price")
    }

    fun removeAlert(id: String) {
        _uiState.update { st -> st.copy(alerts = st.alerts.filterNot { it.id == id }) }
    }

    fun updateOpenBBUrl(url: String) {
        val clean = url.trim().ifEmpty { "http://127.0.0.1:6900" }
        prefs.edit().putString("openbb_url", clean).apply()
        _uiState.update { it.copy(openbbUrl = clean) }
        evalBridge("setOpenBBUrl(${JSONObject.quote(clean)})")
        showToast("OpenBB URL disimpan")
    }

    fun onWebStatePushed(stateJson: String) {
        runCatching {
            val obj = JSONObject(stateJson)
            val indicators = mutableListOf<ActiveIndicatorUi>()
            obj.optJSONArray("indicators")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val it = arr.getJSONObject(i)
                    indicators.add(
                        ActiveIndicatorUi(
                            id = it.optString("id"),
                            name = it.optString("name"),
                            visible = it.optBoolean("visible", true),
                            isPine = it.optBoolean("isPine", false)
                        )
                    )
                }
            }
            val drawings = mutableListOf<ActiveDrawingUi>()
            obj.optJSONArray("drawings")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val it = arr.getJSONObject(i)
                    drawings.add(
                        ActiveDrawingUi(
                            id = it.optString("id"),
                            type = it.optString("type"),
                            locked = it.optBoolean("locked", false)
                        )
                    )
                }
            }

            _uiState.update { prev ->
                val scObj = obj.optJSONObject("scale")
                val scale = if (scObj != null) {
                    ScaleOptionsUi(
                        logScale = scObj.optBoolean("logScale", prev.scale.logScale),
                        percentMode = scObj.optString("scaleMode", "price") == "percent",
                        autoScale = scObj.optBoolean("autoScale", prev.scale.autoScale),
                        gridlines = scObj.optBoolean("gridlines", prev.scale.gridlines),
                        currentPriceLine = scObj.optBoolean("currentPriceLine", prev.scale.currentPriceLine),
                        countdown = scObj.optBoolean("countdown", prev.scale.countdown)
                    )
                } else prev.scale

                prev.copy(
                    webEngineReady = true,
                    ticker = obj.optString("ticker", prev.ticker),
                    symbolName = obj.optString("symbolName", prev.symbolName),
                    exchange = obj.optString("exchange", prev.exchange),
                    timeframeLabel = obj.optString("timeframeLabel", prev.timeframeLabel),
                    velaTimeframe = obj.optString("velaTimeframe", prev.velaTimeframe),
                    chartStyle = obj.optString("chartStyle", prev.chartStyle),
                    lastPrice = if (obj.has("lastPrice") && !obj.isNull("lastPrice")) obj.optDouble("lastPrice") else prev.lastPrice,
                    change = if (obj.has("change") && !obj.isNull("change")) obj.optDouble("change") else prev.change,
                    changePercent = if (obj.has("changePercent") && !obj.isNull("changePercent")) obj.optDouble("changePercent") else prev.changePercent,
                    isUp = obj.optBoolean("isUp", prev.isUp),
                    wsStatus = obj.optString("wsStatus", prev.wsStatus),
                    replayActive = obj.optBoolean("replayActive", prev.replayActive),
                    scale = scale,
                    activeIndicators = indicators,
                    activeDrawings = drawings
                )
            }
        }
    }
}
