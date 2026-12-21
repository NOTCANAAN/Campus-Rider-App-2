package com.example.ui.theme

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

private val CampusDarkColorScheme = darkColorScheme(
    primary = ElectricPurple,
    onPrimary = PureWhite,
    primaryContainer = DeepRoyalPurple,
    onPrimaryContainer = SoftLavender,
    secondary = BrightViolet,
    onSecondary = ObsidianBlack,
    secondaryContainer = MidnightPurple,
    onSecondaryContainer = SoftLavender,
    tertiary = PureWhite,
    onTertiary = ObsidianBlack,
    tertiaryContainer = CharcoalElevated,
    onTertiaryContainer = PureWhite,
    background = ObsidianBlack,
    onBackground = PureWhite,
    surface = OnyxSurface,
    onSurface = PureWhite,
    surfaceVariant = GraphiteCard,
    onSurfaceVariant = SoftGrayText,
    surfaceContainerLowest = ObsidianBlack,
    surfaceContainerLow = OnyxSurface,
    surfaceContainer = GraphiteCard,
    surfaceContainerHigh = CharcoalElevated,
    surfaceContainerHighest = BorderSlate,
    outline = BorderSlate,
    outlineVariant = CharcoalElevated,
    error = SoftLavender,
    onError = DeepRoyalPurple,
    errorContainer = MidnightPurple,
    onErrorContainer = CrispDangerInk
)

private val CampusLightColorScheme = lightColorScheme(
    primary = ElectricPurple,
    onPrimary = PureWhite,
    primaryContainer = PaleLavender,
    onPrimaryContainer = DeepRoyalPurple,
    secondary = InkBlack,
    onSecondary = PureWhite,
    secondaryContainer = MistSurface,
    onSecondaryContainer = DeepRoyalPurple,
    tertiary = PlumAccent,
    onTertiary = PureWhite,
    tertiaryContainer = SoftLavender,
    onTertiaryContainer = DeepRoyalPurple,
    background = PureWhite,
    onBackground = InkBlack,
    surface = SnowSurface,
    onSurface = InkBlack,
    surfaceVariant = MistSurface,
    onSurfaceVariant = InkMuted,
    surfaceContainerLowest = PureWhite,
    surfaceContainerLow = SnowSurface,
    surfaceContainer = MistSurface,
    surfaceContainerHigh = PaleLavender,
    surfaceContainerHighest = SoftLavender,
    outline = LightBorder,
    outlineVariant = MistSurface,
    error = InkBlack,
    onError = PureWhite,
    errorContainer = SoftLavender,
    onErrorContainer = DeepRoyalPurple
)

@Composable
fun CampusRiderTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) CampusDarkColorScheme else CampusLightColorScheme

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                val controller = WindowCompat.getInsetsController(window, view)
                controller.isAppearanceLightStatusBars = !darkTheme
                controller.isAppearanceLightNavigationBars = !darkTheme
            }
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        shapes = CampusShapes,
        content = content
    )
}
