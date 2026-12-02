package com.tradingvela.android.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tradingvela.android.bridge.NativeActivityDelegate
import com.tradingvela.android.ui.components.ChartWebViewContainer
import com.tradingvela.android.ui.components.TradingViewBottomBar
import com.tradingvela.android.ui.sheets.TradingVelaActiveSheetHost
import com.tradingvela.android.ui.theme.LocalTvColors
import com.tradingvela.android.ui.theme.TradingVelaTheme
import com.tradingvela.android.viewmodel.TradingVelaViewModel

@Composable
fun TradingVelaAppScreen(
    viewModel: TradingVelaViewModel,
    activityDelegate: NativeActivityDelegate
) {
    val state by viewModel.uiState.collectAsState()
    val activeSheet by viewModel.activeSheet.collectAsState()

    TradingVelaTheme(themeMode = state.theme) {
        val colors = LocalTvColors.current

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(colors.canvasBg)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .then(if (state.isFullscreen) Modifier else Modifier.statusBarsPadding())
            ) {
                // Full-bleed Chromium WebView running Vela WebGL2 + PineTS (zero top/left desktop bars)
                ChartWebViewContainer(
                    initialTheme = state.theme,
                    activityDelegate = activityDelegate,
                    onWebViewReady = { wv -> viewModel.attachWebView(wv) },
                    onChartStatePushed = { json -> viewModel.onWebStatePushed(json) },
                    modifier = Modifier.weight(1f)
                )

                // Exact TradingView Android Scrollable Bottom Toolbar
                TradingViewBottomBar(
                    state = state,
                    onOpenSheet = { sheet -> viewModel.openSheet(sheet) },
                    onToggleReplay = { viewModel.toggleReplay() },
                    onUndo = { viewModel.undoDrawing() },
                    onRedo = { viewModel.redoDrawing() },
                    onToggleFullscreen = { viewModel.toggleFullscreen() },
                    onToggleTheme = { viewModel.toggleTheme() },
                    onTakeScreenshot = { viewModel.takeScreenshot() }
                )
            }

            // Native Toast Overlay
            AnimatedVisibility(
                visible = state.toastMessage != null,
                enter = fadeIn(),
                exit = fadeOut(),
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 66.dp)
            ) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(999.dp))
                        .background(Color(0xE6131722))
                        .padding(horizontal = 16.dp, vertical = 8.dp)
                ) {
                    Text(
                        text = state.toastMessage.orEmpty(),
                        color = Color.White,
                        fontSize = 13.sp
                    )
                }
            }

            // Native Jetpack Compose ModalBottomSheets (including Analysis Hub)
            TradingVelaActiveSheetHost(
                activeSheet = activeSheet,
                state = state,
                viewModel = viewModel
            )
        }
    }
}
