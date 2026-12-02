package com.tradingvela.android.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Redo
import androidx.compose.material.icons.automirrored.outlined.ShowChart
import androidx.compose.material.icons.automirrored.outlined.Undo
import androidx.compose.material.icons.outlined.AddCircleOutline
import androidx.compose.material.icons.outlined.Alarm
import androidx.compose.material.icons.outlined.CandlestickChart
import androidx.compose.material.icons.outlined.Create
import androidx.compose.material.icons.outlined.FastRewind
import androidx.compose.material.icons.outlined.Fullscreen
import androidx.compose.material.icons.outlined.FullscreenExit
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.IosShare
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.MoreHoriz
import androidx.compose.material.icons.outlined.QueryStats
import androidx.compose.material.icons.outlined.TipsAndUpdates
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tradingvela.android.model.ActiveSheet
import com.tradingvela.android.model.ChartUiState
import com.tradingvela.android.ui.theme.LocalTvColors

/**
 * Exact 99.9% Clone of TradingView Android Bottom Toolbar (Bottom Toolbar.jpg):
 *   Fixed Left:  [ AAPL ]  [ 1D ]
 *   Scrollable:  Draw | Indicators | Templates/Watchlist | Compare | + | Alerts |
 *                Chart Type | Bar Replay | Object Tree | More (••• -> Analysis Hub) |
 *                | Undo | Redo | Fullscreen | | Theme Toggle | Share/Snapshot
 */
@Composable
fun TradingViewBottomBar(
    state: ChartUiState,
    onOpenSheet: (ActiveSheet) -> Unit,
    onToggleReplay: () -> Unit,
    onUndo: () -> Unit,
    onRedo: () -> Unit,
    onToggleFullscreen: () -> Unit,
    onToggleTheme: () -> Unit,
    onTakeScreenshot: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalTvColors.current
    val scrollState = rememberScrollState()

    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(colors.toolbarBg)
            .navigationBarsPadding()
    ) {
        HorizontalDivider(thickness = 0.8.dp, color = colors.hairline)

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
                .padding(horizontal = 6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Fixed Left Cluster: AAPL + 1D
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .clickable { onOpenSheet(ActiveSheet.SYMBOL_SEARCH) }
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = state.ticker,
                        color = colors.textPrimary,
                        fontSize = 19.sp,
                        fontWeight = FontWeight.Medium,
                        letterSpacing = 0.2.sp,
                        maxLines = 1
                    )
                }

                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .clickable { onOpenSheet(ActiveSheet.TIMEFRAME) }
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = state.timeframeLabel,
                        color = colors.textPrimary.copy(alpha = 0.85f),
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Normal,
                        maxLines = 1
                    )
                }
            }

            Spacer(modifier = Modifier.width(6.dp))

            // Horizontally Scrollable TradingView Tool Icons
            Row(
                modifier = Modifier
                    .weight(1f)
                    .horizontalScroll(scrollState),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                TvToolIconButton(
                    icon = Icons.Outlined.Create,
                    contentDescription = "Drawing Tools",
                    active = state.activeDrawingTool != null,
                    onClick = { onOpenSheet(ActiveSheet.DRAWING_TOOLS) }
                )
                TvToolIconButton(
                    icon = Icons.Outlined.QueryStats,
                    contentDescription = "Indicators",
                    active = state.activeIndicators.isNotEmpty(),
                    onClick = { onOpenSheet(ActiveSheet.INDICATORS) }
                )
                TvToolIconButton(
                    icon = Icons.Outlined.GridView,
                    contentDescription = "Watchlist & Templates",
                    onClick = { onOpenSheet(ActiveSheet.WATCHLIST_TEMPLATES) }
                )
                TvToolIconButton(
                    icon = Icons.AutoMirrored.Outlined.ShowChart,
                    contentDescription = "Compare",
                    onClick = { onOpenSheet(ActiveSheet.COMPARE_SYMBOL) }
                )
                TvToolIconButton(
                    icon = Icons.Outlined.AddCircleOutline,
                    contentDescription = "Quick Add",
                    onClick = { onOpenSheet(ActiveSheet.QUICK_ADD) }
                )
                TvToolIconButton(
                    icon = Icons.Outlined.Alarm,
                    contentDescription = "Alerts",
                    active = state.alerts.isNotEmpty(),
                    onClick = { onOpenSheet(ActiveSheet.ALERTS) }
                )
                TvToolIconButton(
                    icon = Icons.Outlined.CandlestickChart,
                    contentDescription = "Chart Type",
                    onClick = { onOpenSheet(ActiveSheet.CHART_STYLE) }
                )
                TvToolIconButton(
                    icon = Icons.Outlined.FastRewind,
                    contentDescription = "Bar Replay",
                    active = state.replayActive,
                    onClick = onToggleReplay
                )
                TvToolIconButton(
                    icon = Icons.Outlined.Layers,
                    contentDescription = "Object Tree",
                    onClick = { onOpenSheet(ActiveSheet.OBJECT_TREE) }
                )
                // Three Dots -> Opens Analysis Hub (exact match to Analysis Hub.jpg)
                TvToolIconButton(
                    icon = Icons.Outlined.MoreHoriz,
                    contentDescription = "Analysis Hub",
                    onClick = { onOpenSheet(ActiveSheet.ANALYSIS_HUB) }
                )

                VerticalDivider(
                    modifier = Modifier
                        .height(22.dp)
                        .padding(horizontal = 4.dp),
                    thickness = 0.8.dp,
                    color = colors.hairline
                )

                TvToolIconButton(
                    icon = Icons.AutoMirrored.Outlined.Undo,
                    contentDescription = "Undo",
                    onClick = onUndo
                )
                TvToolIconButton(
                    icon = Icons.AutoMirrored.Outlined.Redo,
                    contentDescription = "Redo",
                    onClick = onRedo
                )
                TvToolIconButton(
                    icon = if (state.isFullscreen) Icons.Outlined.FullscreenExit else Icons.Outlined.Fullscreen,
                    contentDescription = "Fullscreen",
                    active = state.isFullscreen,
                    onClick = onToggleFullscreen
                )

                VerticalDivider(
                    modifier = Modifier
                        .height(22.dp)
                        .padding(horizontal = 4.dp),
                    thickness = 0.8.dp,
                    color = colors.hairline
                )

                TvToolIconButton(
                    icon = Icons.Outlined.TipsAndUpdates,
                    contentDescription = "Toggle Light / OLED Dark",
                    onClick = onToggleTheme
                )
                TvToolIconButton(
                    icon = Icons.Outlined.IosShare,
                    contentDescription = "Save Snapshot",
                    onClick = onTakeScreenshot
                )
            }
        }
    }
}

@Composable
private fun TvToolIconButton(
    icon: ImageVector,
    contentDescription: String,
    active: Boolean = false,
    onClick: () -> Unit
) {
    val colors = LocalTvColors.current
    Box(
        modifier = Modifier
            .size(42.dp)
            .clip(RoundedCornerShape(8.dp))
            .background(if (active) colors.activeChipBg else colors.toolbarBg)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = ripple(bounded = true),
                onClick = onClick
            ),
        contentAlignment = Alignment.Center
    ) {
        Icon(
            imageVector = icon,
            contentDescription = contentDescription,
            tint = if (active) colors.accentBlue else colors.iconTint,
            modifier = Modifier.size(22.dp)
        )
    }
}
