package com.tradingvela.android.ui.sheets

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AddCircleOutline
import androidx.compose.material.icons.outlined.Alarm
import androidx.compose.material.icons.outlined.CandlestickChart
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.CloudUpload
import androidx.compose.material.icons.outlined.CropSquare
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Dns
import androidx.compose.material.icons.outlined.FastRewind
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.Hexagon
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.NoteAdd
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.QueryStats
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Terrain
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tradingvela.android.data.CuratedSymbols
import com.tradingvela.android.model.ActiveSheet
import com.tradingvela.android.model.ChartUiState
import com.tradingvela.android.model.ThemeMode
import com.tradingvela.android.ui.theme.LocalTvColors
import com.tradingvela.android.viewmodel.TradingVelaViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TradingVelaActiveSheetHost(
    activeSheet: ActiveSheet,
    state: ChartUiState,
    viewModel: TradingVelaViewModel
) {
    if (activeSheet == ActiveSheet.NONE) return
    val colors = LocalTvColors.current
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)

    ModalBottomSheet(
        onDismissRequest = { viewModel.dismissSheet() },
        sheetState = sheetState,
        containerColor = colors.sheetBg,
        contentColor = colors.textPrimary,
        shape = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp)
    ) {
        when (activeSheet) {
            ActiveSheet.ANALYSIS_HUB -> AnalysisHubSheetContent(state, viewModel)
            ActiveSheet.SYMBOL_SEARCH -> SymbolSearchSheetContent(state, viewModel, isCompare = false)
            ActiveSheet.COMPARE_SYMBOL -> SymbolSearchSheetContent(state, viewModel, isCompare = true)
            ActiveSheet.TIMEFRAME -> TimeframeSheetContent(state, viewModel)
            ActiveSheet.DRAWING_TOOLS -> DrawingToolsSheetContent(state, viewModel)
            ActiveSheet.INDICATORS -> IndicatorsSheetContent(viewModel)
            ActiveSheet.PINE_EDITOR -> PineEditorSheetContent(state, viewModel)
            ActiveSheet.WATCHLIST_TEMPLATES -> WatchlistAndTemplatesSheetContent(state, viewModel)
            ActiveSheet.CHART_STYLE -> ChartStyleSheetContent(state, viewModel)
            ActiveSheet.QUICK_ADD -> QuickAddSheetContent(viewModel)
            ActiveSheet.ALERTS -> AlertsSheetContent(state, viewModel)
            ActiveSheet.CHART_SETTINGS -> ChartSettingsSheetContent(state, viewModel)
            ActiveSheet.OBJECT_TREE -> ObjectTreeSheetContent(state, viewModel)
            ActiveSheet.LAYOUT_SELECTOR -> LayoutSelectorSheetContent(state, viewModel)
            ActiveSheet.MANAGE_HUB -> ManageHubSheetContent(state, viewModel)
            ActiveSheet.NONE -> Unit
        }
        Spacer(modifier = Modifier.height(20.dp))
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// EXACT 99.9% CLONE OF TRADINGVIEW ANDROID "Analysis hub" (Analysis Hub.jpg)
// ═══════════════════════════════════════════════════════════════════════════
@Composable
private fun AnalysisHubSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp)
    ) {
        Text(
            text = "Analysis hub",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = colors.textPrimary,
            modifier = Modifier.padding(bottom = 14.dp)
        )

        // Top Row 1: Layout | Manage | Chart settings
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            HubTopActionCard(
                icon = Icons.Outlined.CropSquare,
                label = "Layout",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.LAYOUT_SELECTOR) }
            )
            HubTopActionCard(
                icon = Icons.Outlined.Tune,
                label = "Manage",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.MANAGE_HUB) }
            )
            HubTopActionCard(
                icon = Icons.Outlined.Hexagon,
                label = "Chart settings",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.CHART_SETTINGS) }
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Top Row 2: New | Save | Open
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            HubTopActionCard(
                icon = Icons.Outlined.NoteAdd,
                label = "New",
                modifier = Modifier.weight(1f),
                onClick = { vm.resetLayout() }
            )
            HubTopActionCard(
                icon = Icons.Outlined.CloudUpload,
                label = "Save",
                modifier = Modifier.weight(1f),
                onClick = { vm.saveLayoutNow() }
            )
            HubTopActionCard(
                icon = Icons.Outlined.FolderOpen,
                label = "Open",
                modifier = Modifier.weight(1f),
                onClick = { vm.openPineFileFromDisk() }
            )
        }

        Spacer(modifier = Modifier.height(16.dp))
        HorizontalDivider(thickness = 0.8.dp, color = colors.hairline)
        Spacer(modifier = Modifier.height(16.dp))

        // Highlighted Full-Width Gradient-Border "Pine Editor" Button
        val pineGradient = Brush.horizontalGradient(
            colors = listOf(Color(0xFFEC407A), Color(0xFFAB47BC), Color(0xFF2962FF))
        )
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(colors.surfaceElevated)
                .border(width = 1.4.dp, brush = pineGradient, shape = RoundedCornerShape(14.dp))
                .clickable { vm.openSheet(ActiveSheet.PINE_EDITOR) }
                .padding(vertical = 14.dp),
            contentAlignment = Alignment.Center
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(
                    imageVector = Icons.Outlined.Terrain,
                    contentDescription = "Pine Editor",
                    tint = colors.textPrimary,
                    modifier = Modifier.size(26.dp)
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Pine Editor",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Medium,
                    color = colors.textPrimary
                )
            }
        }

        Spacer(modifier = Modifier.height(18.dp))

        Text(
            text = "TOOLS",
            fontSize = 13.sp,
            fontWeight = FontWeight.Medium,
            letterSpacing = 0.8.sp,
            color = colors.textSecondary,
            modifier = Modifier.padding(bottom = 10.dp)
        )

        // TOOLS Row 1 (2 cols): Indicators | Compare
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            HubToolTile(
                icon = Icons.Outlined.QueryStats,
                label = "Indicators",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.INDICATORS) }
            )
            HubToolTile(
                icon = Icons.Outlined.AddCircleOutline,
                label = "Compare",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.COMPARE_SYMBOL) }
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        // TOOLS Row 2 (2 cols): Alerts | Bar Replay
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            HubToolTile(
                icon = Icons.Outlined.Alarm,
                label = "Alerts",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.ALERTS) }
            )
            HubToolTile(
                icon = Icons.Outlined.FastRewind,
                label = if (state.replayActive) "Stop Replay" else "Bar Replay",
                modifier = Modifier.weight(1f),
                onClick = { vm.toggleReplay() }
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        // TOOLS Row 3 (3 cols): Indicator templates | Chart type | Object Tree
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            HubToolTile(
                icon = Icons.Outlined.GridView,
                label = "Indicator templates",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.WATCHLIST_TEMPLATES) }
            )
            HubToolTile(
                icon = Icons.Outlined.CandlestickChart,
                label = "Chart type",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.CHART_STYLE) }
            )
            HubToolTile(
                icon = Icons.Outlined.Layers,
                label = "Object Tree",
                modifier = Modifier.weight(1f),
                onClick = { vm.openSheet(ActiveSheet.OBJECT_TREE) }
            )
        }
    }
}

@Composable
private fun HubTopActionCard(
    icon: ImageVector,
    label: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    val colors = LocalTvColors.current
    Surface(
        modifier = modifier
            .heightIn(min = 82.dp)
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(12.dp),
        color = colors.sheetBg,
        border = BorderStroke(1.dp, colors.hairline)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 6.dp, vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Icon(icon, contentDescription = label, tint = colors.textPrimary, modifier = Modifier.size(22.dp))
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = label,
                fontSize = 13.sp,
                lineHeight = 16.sp,
                color = colors.textPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.Center
            )
        }
    }
}

@Composable
private fun HubToolTile(
    icon: ImageVector,
    label: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    val colors = LocalTvColors.current
    Box(
        modifier = modifier
            .height(82.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(colors.surfaceElevated)
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 12.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Icon(icon, contentDescription = label, tint = colors.textPrimary, modifier = Modifier.size(22.dp))
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = label,
                fontSize = 14.sp,
                color = colors.textPrimary,
                maxLines = 2,
                lineHeight = 16.sp,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.Center
            )
        }
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// OTHER SHEETS
// ═══════════════════════════════════════════════════════════════════════════

@Composable
private fun SheetHeader(title: String, onClose: () -> Unit) {
    val colors = LocalTvColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(
            text = title,
            fontSize = 18.sp,
            fontWeight = FontWeight.SemiBold,
            color = colors.textPrimary
        )
        IconButton(onClick = onClose) {
            Icon(Icons.Outlined.Close, contentDescription = "Close", tint = colors.textSecondary)
        }
    }
    HorizontalDivider(color = colors.hairline)
}

@Composable
private fun SymbolSearchSheetContent(
    state: ChartUiState,
    vm: TradingVelaViewModel,
    isCompare: Boolean
) {
    val colors = LocalTvColors.current
    var query by remember { mutableStateOf("") }
    var selectedCat by remember { mutableStateOf("All") }

    val filtered = remember(query, selectedCat) {
        CuratedSymbols.ALL.filter { item ->
            val catOk = selectedCat == "All" || item.category == selectedCat
            val q = query.trim().lowercase()
            val qOk = q.isEmpty() ||
                item.ticker.lowercase().contains(q) ||
                item.name.lowercase().contains(q) ||
                item.exchange.lowercase().contains(q)
            catOk && qOk
        }
    }

    Column(modifier = Modifier.fillMaxWidth()) {
        SheetHeader(if (isCompare) "Compare Symbol" else "Symbol Search") { vm.dismissSheet() }
        Spacer(Modifier.height(10.dp))

        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Cari simbol (AAPL, XAUUSD, BTCUSDT, BBCA)...") },
            leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
            singleLine = true,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp),
            shape = RoundedCornerShape(10.dp)
        )

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            CuratedSymbols.CATEGORIES.forEach { cat ->
                FilterChip(
                    selected = selectedCat == cat,
                    onClick = { selectedCat = cat },
                    label = { Text(cat, fontSize = 13.sp) }
                )
            }
        }

        if (query.trim().length >= 2 && filtered.none { it.ticker.equals(query.trim(), true) }) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable {
                        val tk = query.trim().uppercase()
                        if (isCompare) vm.compareSymbol(tk) else vm.selectSymbol(tk)
                    }
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(Icons.Outlined.Add, contentDescription = null, tint = colors.accentBlue)
                Spacer(Modifier.width(10.dp))
                Text(
                    "${if (isCompare) "Compare" else "Buka"} ticker kustom: ${query.trim().uppercase()}",
                    color = colors.accentBlue,
                    fontWeight = FontWeight.Medium
                )
            }
            HorizontalDivider(color = colors.hairline)
        }

        LazyColumn(modifier = Modifier.heightIn(max = 380.dp)) {
            items(filtered, key = { "${it.ticker}_${it.exchange}" }) { item ->
                val isSelected = !isCompare && item.ticker.equals(state.ticker, ignoreCase = true)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(if (isSelected) colors.activeChipBg.copy(alpha = 0.45f) else Color.Transparent)
                        .clickable {
                            if (isCompare) vm.compareSymbol(item.ticker) else vm.selectSymbol(item.ticker)
                        }
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(item.ticker, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = colors.textPrimary)
                        Text(item.name, fontSize = 12.sp, color = colors.textSecondary)
                    }
                    Text(
                        text = item.exchange,
                        fontSize = 11.sp,
                        color = colors.textSecondary,
                        modifier = Modifier
                            .clip(RoundedCornerShape(4.dp))
                            .background(colors.surfaceElevated)
                            .padding(horizontal = 6.dp, vertical = 3.dp)
                    )
                }
                HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TimeframeSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) {
        SheetHeader("Timeframe") { vm.dismissSheet() }
        FlowRow(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            CuratedSymbols.TIMEFRAMES.forEach { tf ->
                val selected = tf.velaTimeframe == state.velaTimeframe
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (selected) colors.accentBlue else colors.surfaceElevated)
                        .clickable { vm.selectTimeframe(tf.velaTimeframe, tf.label) }
                        .padding(horizontal = 18.dp, vertical = 12.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = tf.label,
                        color = if (selected) Color.White else colors.textPrimary,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                        fontSize = 15.sp
                    )
                }
            }
        }
    }
}

@Composable
private fun DrawingToolsSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth()) {
        SheetHeader("Drawing Tools") { vm.dismissSheet() }
        LazyColumn(modifier = Modifier.heightIn(max = 380.dp)) {
            items(CuratedSymbols.DRAWING_TOOLS) { (key, label) ->
                val active = state.activeDrawingTool == key
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(if (active) colors.activeChipBg else Color.Transparent)
                        .clickable { vm.selectDrawingTool(if (active) null else key) }
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(label, fontSize = 15.sp, color = colors.textPrimary)
                    if (active) Icon(Icons.Outlined.Check, contentDescription = null, tint = colors.accentBlue)
                }
                HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
            }
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(onClick = { vm.selectDrawingTool(null) }, modifier = Modifier.weight(1f)) {
                        Text("Cursor / Pan")
                    }
                    Button(
                        onClick = { vm.clearAllDrawings() },
                        colors = ButtonDefaults.buttonColors(containerColor = colors.bearRed),
                        modifier = Modifier.weight(1f)
                    ) { Text("Hapus Semua") }
                }
            }
        }
    }
}

@Composable
private fun IndicatorsSheetContent(vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth()) {
        SheetHeader("Indicators") { vm.dismissSheet() }
        LazyColumn(modifier = Modifier.heightIn(max = 380.dp)) {
            items(CuratedSymbols.NATIVE_STUDIES) { (studyKey, label) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { vm.addNativeStudy(studyKey) }
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(label, fontSize = 15.sp, color = colors.textPrimary)
                    Icon(Icons.Outlined.Add, contentDescription = "Add", tint = colors.accentBlue)
                }
                HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
            }
        }
    }
}

@Composable
private fun PineEditorSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    var code by remember(state.pineCode) { mutableStateOf(state.pineCode) }
    Column(modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) {
        SheetHeader("Pine Editor (v5 / v6)") { vm.dismissSheet() }
        Column(modifier = Modifier.padding(16.dp)) {
            OutlinedTextField(
                value = code,
                onValueChange = {
                    code = it
                    vm.updatePineCode(it)
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(240.dp),
                textStyle = androidx.compose.ui.text.TextStyle(
                    fontFamily = FontFamily.Monospace,
                    fontSize = 12.sp
                ),
                label = { Text("Pine Script® v5 / v6 (PineTS)") }
            )
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = { vm.openPineFileFromDisk() },
                    modifier = Modifier.weight(1f)
                ) { Text("Open .pine") }
                Button(
                    onClick = { vm.runPineScript(code) },
                    modifier = Modifier.weight(1.4f),
                    colors = ButtonDefaults.buttonColors(containerColor = colors.accentBlue)
                ) {
                    Icon(Icons.Outlined.PlayArrow, contentDescription = null)
                    Spacer(Modifier.width(4.dp))
                    Text("Add to Chart")
                }
            }
        }
    }
}

@Composable
private fun WatchlistAndTemplatesSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    var tabIndex by remember { mutableIntStateOf(0) }

    Column(modifier = Modifier.fillMaxWidth()) {
        SheetHeader("Watchlist & Templates") { vm.dismissSheet() }
        TabRow(selectedTabIndex = tabIndex, containerColor = colors.sheetBg) {
            Tab(selected = tabIndex == 0, onClick = { tabIndex = 0 }, text = { Text("Watchlist") })
            Tab(selected = tabIndex == 1, onClick = { tabIndex = 1 }, text = { Text("Indicator Templates") })
        }
        if (tabIndex == 0) {
            LazyColumn(modifier = Modifier.heightIn(max = 360.dp)) {
                items(state.watchlistTickers) { ticker ->
                    val info = CuratedSymbols.ALL.find { it.ticker == ticker }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { vm.selectSymbol(ticker) }
                            .padding(horizontal = 16.dp, vertical = 13.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(ticker, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = colors.textPrimary)
                            Text(info?.name ?: ticker, fontSize = 12.sp, color = colors.textSecondary)
                        }
                        IconButton(onClick = { vm.removeFromWatchlist(ticker) }) {
                            Icon(Icons.Outlined.DeleteOutline, contentDescription = "Remove", tint = colors.textSecondary)
                        }
                    }
                    HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
                }
            }
        } else {
            val templates = listOf(
                "ema_ribbon_rsi" to "Swing EMA Ribbon + RSI",
                "bb_macd" to "Bollinger Bands + MACD",
                "vwap_vpvr" to "VWAP + Volume Profile",
                "clean" to "Clean Price Action (No Indicators)"
            )
            templates.forEach { (id, name) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { vm.applyTemplate(id, name) }
                        .padding(horizontal = 16.dp, vertical = 15.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(name, fontSize = 15.sp, color = colors.textPrimary)
                }
                HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
            }
        }
    }
}

@Composable
private fun ChartStyleSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth()) {
        SheetHeader("Chart Type") { vm.dismissSheet() }
        LazyColumn(modifier = Modifier.heightIn(max = 420.dp)) {
            items(CuratedSymbols.CHART_STYLES) { (key, label) ->
                val selected = state.chartStyle == key
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(if (selected) colors.activeChipBg else Color.Transparent)
                        .clickable { vm.setChartStyle(key) }
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(label, fontSize = 15.sp, color = colors.textPrimary)
                    if (selected) Icon(Icons.Outlined.Check, contentDescription = null, tint = colors.accentBlue)
                }
                HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
            }
        }
    }
}

@Composable
private fun QuickAddSheetContent(vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) {
        SheetHeader("Quick Add") { vm.dismissSheet() }
        listOf(
            "Pine Editor (v5 / v6)" to { vm.openSheet(ActiveSheet.PINE_EDITOR) },
            "Tambah Indikator" to { vm.openSheet(ActiveSheet.INDICATORS) },
            "Compare Symbol" to { vm.openSheet(ActiveSheet.COMPARE_SYMBOL) },
            "Buat Price Alert" to { vm.openSheet(ActiveSheet.ALERTS) }
        ).forEach { (label, action) ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { action() }
                    .padding(horizontal = 16.dp, vertical = 15.dp)
            ) {
                Text(label, fontSize = 15.sp, color = colors.textPrimary)
            }
            HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
        }
    }
}

@Composable
private fun AlertsSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    var priceText by remember(state.lastPrice) {
        mutableStateOf(state.lastPrice?.let { String.format("%.2f", it) } ?: "")
    }
    var condition by remember { mutableStateOf("Crossing") }

    Column(modifier = Modifier.fillMaxWidth()) {
        SheetHeader("Alerts (${state.ticker})") { vm.dismissSheet() }
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedTextField(
                value = priceText,
                onValueChange = { priceText = it },
                label = { Text("Target Price (${state.ticker})") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Crossing", "Crossing Up", "Crossing Down").forEach { cond ->
                    FilterChip(selected = condition == cond, onClick = { condition = cond }, label = { Text(cond, fontSize = 12.sp) })
                }
            }
            Button(
                onClick = {
                    val v = priceText.toDoubleOrNull()
                    if (v != null) vm.addAlert(v, condition, "")
                },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = colors.accentBlue)
            ) { Text("Create Alert") }
        }
        HorizontalDivider(color = colors.hairline)
        LazyColumn(modifier = Modifier.heightIn(max = 220.dp)) {
            items(state.alerts, key = { it.id }) { alert ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("${alert.symbol} · ${alert.condition}", fontWeight = FontWeight.Medium, color = colors.textPrimary)
                        Text("@ ${alert.price}", fontSize = 13.sp, color = colors.textSecondary)
                    }
                    IconButton(onClick = { vm.removeAlert(alert.id) }) {
                        Icon(Icons.Outlined.DeleteOutline, contentDescription = "Delete", tint = colors.bearRed)
                    }
                }
            }
        }
    }
}

@Composable
private fun ChartSettingsSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) {
        SheetHeader("Chart Settings") { vm.dismissSheet() }
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable { vm.toggleTheme() }
                .padding(horizontal = 16.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    if (state.theme == ThemeMode.DARK) Icons.Outlined.DarkMode else Icons.Outlined.LightMode,
                    contentDescription = null,
                    tint = colors.accentBlue
                )
                Spacer(Modifier.width(12.dp))
                Column {
                    Text("OLED Dark Theme", fontSize = 15.sp, color = colors.textPrimary)
                    Text(
                        if (state.theme == ThemeMode.LIGHT) "Saat ini: Light (Default)" else "Saat ini: OLED Dark (#000000)",
                        fontSize = 12.sp,
                        color = colors.textSecondary
                    )
                }
            }
            Switch(
                checked = state.theme == ThemeMode.DARK,
                onCheckedChange = { isDark -> vm.setTheme(if (isDark) ThemeMode.DARK else ThemeMode.LIGHT) }
            )
        }
        HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
        SettingSwitchRow("Auto Scale", state.scale.autoScale) { vm.toggleScaleOption("auto") }
        SettingSwitchRow("Logarithmic Scale", state.scale.logScale) { vm.toggleScaleOption("log") }
        SettingSwitchRow("Percent Scale (%)", state.scale.percentMode) { vm.toggleScaleOption("percent") }
        SettingSwitchRow("Grid Lines", state.scale.gridlines) { vm.toggleScaleOption("gridlines") }
        SettingSwitchRow("Bar Countdown", state.scale.countdown) { vm.toggleScaleOption("countdown") }
    }
}

@Composable
private fun LayoutSelectorSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) {
        SheetHeader("Select Layout") { vm.dismissSheet() }
        listOf(
            "1" to "Single Chart (1)",
            "2v" to "Split Horizontal (2 Charts)",
            "2h" to "Split Vertical (2 Charts)",
            "4" to "Grid 2×2 (4 Charts)"
        ).forEach { (code, label) ->
            val selected = state.layoutMode == code
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(if (selected) colors.activeChipBg else Color.Transparent)
                    .clickable { vm.setLayoutMode(code) }
                    .padding(horizontal = 16.dp, vertical = 14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(label, fontSize = 15.sp, color = colors.textPrimary)
                if (selected) Icon(Icons.Outlined.Check, contentDescription = null, tint = colors.accentBlue)
            }
            HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
        }
    }
}

@Composable
private fun ManageHubSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    var openbbInput by remember(state.openbbUrl) { mutableStateOf(state.openbbUrl) }
    Column(modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) {
        SheetHeader("Manage Data & Network") { vm.dismissSheet() }
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            StatusPill(
                label = if (state.wsStatus == "connected") "Live WS" else "WS: ${state.wsStatus}",
                color = if (state.wsStatus == "connected") colors.bullGreen else colors.accentBlue
            )
            StatusPill(
                label = "DNS 1.1.1.1 ${state.dnsStatus.colo}".trim(),
                color = colors.bullGreen
            )
        }
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.Dns, contentDescription = null, tint = colors.textSecondary, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("OpenBB Remote Endpoint (Opsional)", fontSize = 13.sp, color = colors.textSecondary)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = openbbInput,
                    onValueChange = { openbbInput = it },
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                Button(onClick = { vm.updateOpenBBUrl(openbbInput) }) {
                    Text("Simpan")
                }
            }
        }
    }
}

@Composable
private fun ObjectTreeSheetContent(state: ChartUiState, vm: TradingVelaViewModel) {
    val colors = LocalTvColors.current
    Column(modifier = Modifier.fillMaxWidth()) {
        SheetHeader("Object Tree") { vm.dismissSheet() }
        if (state.activeIndicators.isEmpty() && state.activeDrawings.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                Text("Belum ada indikator atau gambar aktif.", color = colors.textSecondary, fontSize = 14.sp)
            }
        } else {
            LazyColumn(modifier = Modifier.heightIn(max = 360.dp)) {
                items(state.activeIndicators, key = { it.id }) { ind ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(ind.name, color = colors.textPrimary, modifier = Modifier.weight(1f))
                        IconButton(onClick = { vm.toggleIndicatorVisibility(ind.id) }) {
                            Icon(
                                if (ind.visible) Icons.Outlined.Visibility else Icons.Outlined.VisibilityOff,
                                contentDescription = "Toggle",
                                tint = colors.textSecondary
                            )
                        }
                        IconButton(onClick = { vm.removeIndicator(ind.id) }) {
                            Icon(Icons.Outlined.DeleteOutline, contentDescription = "Delete", tint = colors.bearRed)
                        }
                    }
                    HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
                }
                items(state.activeDrawings, key = { it.id }) { dr ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Drawing: ${dr.type}", color = colors.textPrimary, modifier = Modifier.weight(1f))
                        IconButton(onClick = { vm.removeDrawing(dr.id) }) {
                            Icon(Icons.Outlined.DeleteOutline, contentDescription = "Delete", tint = colors.bearRed)
                        }
                    }
                    HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
                }
            }
        }
    }
}

@Composable
private fun SettingSwitchRow(label: String, checked: Boolean, onToggle: () -> Unit) {
    val colors = LocalTvColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onToggle() }
            .padding(horizontal = 16.dp, vertical = 12.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, fontSize = 15.sp, color = colors.textPrimary)
        Switch(checked = checked, onCheckedChange = { onToggle() })
    }
    HorizontalDivider(thickness = 0.5.dp, color = colors.hairline)
}

@Composable
private fun StatusPill(label: String, color: Color) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(color.copy(alpha = 0.14f))
            .padding(horizontal = 10.dp, vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(7.dp)
                .clip(CircleShape)
                .background(color)
        )
        Spacer(Modifier.width(6.dp))
        Text(label, fontSize = 12.sp, fontWeight = FontWeight.Medium, color = color)
    }
}
