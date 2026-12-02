package com.tradingvela.android.model

enum class ThemeMode(val wireValue: String) {
    LIGHT("light"),
    DARK("dark")
}

data class SymbolEntry(
    val ticker: String,
    val name: String,
    val exchange: String,
    val category: String,
    val velaSymbol: String = ticker
)

data class TimeframeEntry(
    val label: String,
    val velaTimeframe: String,
    val group: String
)

data class ActiveIndicatorUi(
    val id: String,
    val name: String,
    val visible: Boolean = true,
    val isPine: Boolean = false
)

data class ActiveDrawingUi(
    val id: String,
    val type: String,
    val locked: Boolean = false
)

data class AlertUi(
    val id: String,
    val symbol: String,
    val price: Double,
    val condition: String,
    val note: String = ""
)

data class DnsStatusUi(
    val provider: String = "Cloudflare 1.1.1.1",
    val mode: String = "secure",
    val verified: Boolean = false,
    val colo: String = ""
)

data class ScaleOptionsUi(
    val logScale: Boolean = false,
    val percentMode: Boolean = false,
    val autoScale: Boolean = true,
    val gridlines: Boolean = true,
    val currentPriceLine: Boolean = true,
    val countdown: Boolean = true
)

data class ChartUiState(
    val theme: ThemeMode = ThemeMode.LIGHT, // Default Light on first install
    val isFullscreen: Boolean = false,
    val layoutMode: String = "1",
    val ticker: String = "AAPL",
    val symbolName: String = "Apple Inc.",
    val exchange: String = "NASDAQ",
    val timeframeLabel: String = "1D",
    val velaTimeframe: String = "D",
    val chartStyle: String = "candles",
    val lastPrice: Double? = null,
    val change: Double? = null,
    val changePercent: Double? = null,
    val isUp: Boolean = true,
    val wsStatus: String = "connecting",
    val dnsStatus: DnsStatusUi = DnsStatusUi(),
    val replayActive: Boolean = false,
    val activeDrawingTool: String? = null,
    val scale: ScaleOptionsUi = ScaleOptionsUi(),
    val activeIndicators: List<ActiveIndicatorUi> = emptyList(),
    val activeDrawings: List<ActiveDrawingUi> = emptyList(),
    val watchlistTickers: List<String> = listOf(
        "AAPL", "NVDA", "MSFT", "TSLA", "XAUUSD", "EURUSD",
        "GBPUSD", "USDJPY", "SPX500", "NAS100", "BTCUSDT", "ETHUSDT", "BBCA", "BBRI"
    ),
    val alerts: List<AlertUi> = emptyList(),
    val pineCode: String = "//@version=6\nindicator(\"EMA Cross\", overlay=true)\nfast = ta.ema(close, 9)\nslow = ta.ema(close, 21)\nplot(fast, color=color.new(#2962FF, 0), linewidth=2)\nplot(slow, color=color.new(#F23645, 0), linewidth=2)",
    val openbbUrl: String = "http://127.0.0.1:6900",
    val webEngineReady: Boolean = false,
    val toastMessage: String? = null
)

enum class ActiveSheet {
    NONE,
    SYMBOL_SEARCH,
    COMPARE_SYMBOL,
    TIMEFRAME,
    DRAWING_TOOLS,
    INDICATORS,
    PINE_EDITOR,
    WATCHLIST_TEMPLATES,
    CHART_STYLE,
    QUICK_ADD,
    ALERTS,
    CHART_SETTINGS,
    OBJECT_TREE,
    ANALYSIS_HUB,
    LAYOUT_SELECTOR,
    MANAGE_HUB
}
