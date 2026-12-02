package com.tradingvela.android.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import com.tradingvela.android.model.ThemeMode

@Immutable
data class TvColors(
    val canvasBg: Color,
    val toolbarBg: Color,
    val sheetBg: Color,
    val surfaceElevated: Color,
    val hairline: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val iconTint: Color,
    val accentBlue: Color,
    val bullGreen: Color,
    val bearRed: Color,
    val activeChipBg: Color
)

val TvLightColors = TvColors(
    canvasBg = Color(0xFFFFFFFF),
    toolbarBg = Color(0xFFFFFFFF),
    sheetBg = Color(0xFFFFFFFF),
    surfaceElevated = Color(0xFFF0F3FA),
    hairline = Color(0xFFE0E3EB),
    textPrimary = Color(0xFF131722),
    textSecondary = Color(0xFF787B86),
    iconTint = Color(0xFF131722),
    accentBlue = Color(0xFF2962FF),
    bullGreen = Color(0xFF089981),
    bearRed = Color(0xFFF23645),
    activeChipBg = Color(0xFFE3ECFF)
)

val TvOledDarkColors = TvColors(
    canvasBg = Color(0xFF000000),
    toolbarBg = Color(0xFF000000),
    sheetBg = Color(0xFF131722),
    surfaceElevated = Color(0xFF1E222D),
    hairline = Color(0xFF1E222D),
    textPrimary = Color(0xFFD1D4DC),
    textSecondary = Color(0xFF787B86),
    iconTint = Color(0xFFD1D4DC),
    accentBlue = Color(0xFF2962FF),
    bullGreen = Color(0xFF089981),
    bearRed = Color(0xFFF23645),
    activeChipBg = Color(0xFF1A294D)
)

val LocalTvColors = staticCompositionLocalOf { TvLightColors }

@Composable
fun TradingVelaTheme(
    themeMode: ThemeMode,
    content: @Composable () -> Unit
) {
    val tvColors = if (themeMode == ThemeMode.DARK) TvOledDarkColors else TvLightColors
    val colorScheme = if (themeMode == ThemeMode.DARK) {
        darkColorScheme(
            primary = tvColors.accentBlue,
            background = tvColors.canvasBg,
            surface = tvColors.sheetBg,
            onBackground = tvColors.textPrimary,
            onSurface = tvColors.textPrimary,
            outline = tvColors.hairline
        )
    } else {
        lightColorScheme(
            primary = tvColors.accentBlue,
            background = tvColors.canvasBg,
            surface = tvColors.sheetBg,
            onBackground = tvColors.textPrimary,
            onSurface = tvColors.textPrimary,
            outline = tvColors.hairline
        )
    }

    CompositionLocalProvider(LocalTvColors provides tvColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            content = content
        )
    }
}
