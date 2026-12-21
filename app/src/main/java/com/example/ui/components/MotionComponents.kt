package com.example.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlin.math.cos
import kotlin.math.sin

/**
 * Expanding concentric purple radar waves shown while searching for a nearby driver.
 */
@Composable
fun SearchingDriverRadarBanner(
    vehicleLabel: String,
    modifier: Modifier = Modifier
) {
    val messages = remember(vehicleLabel) {
        listOf(
            "Scanning nearby $vehicleLabel drivers…",
            "Checking campus hostel & junction ranks…",
            "Matching closest verified driver…"
        )
    }
    var msgIndex by remember { mutableIntStateOf(0) }
    LaunchedEffect(Unit) {
        while (true) {
            delay(2200)
            msgIndex = (msgIndex + 1) % messages.size
        }
    }

    val transition = rememberInfiniteTransition(label = "driver_radar")
    val wave1 by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1800, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "radar_wave_1"
    )
    val wave2 by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1800, delayMillis = 600, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "radar_wave_2"
    )
    val wave3 by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1800, delayMillis = 1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "radar_wave_3"
    )
    val orbitAngle by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(2400, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "radar_orbit"
    )
    val barProgress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1400, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "radar_progress"
    )

    val primary = MaterialTheme.colorScheme.primary
    val secondary = MaterialTheme.colorScheme.secondary
    val onSurface = MaterialTheme.colorScheme.onSurface

    Surface(
        color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f),
        shape = RoundedCornerShape(16.dp),
        modifier = modifier
            .fillMaxWidth()
            .border(1.dp, primary, RoundedCornerShape(16.dp))
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Canvas(modifier = Modifier.size(56.dp)) {
                    val center = Offset(size.width / 2f, size.height / 2f)
                    val maxR = size.minDimension / 2f
                    listOf(wave1, wave2, wave3).forEach { w ->
                        val alpha = (1f - w).coerceIn(0f, 1f) * 0.65f
                        drawCircle(
                            color = primary.copy(alpha = alpha),
                            radius = maxR * (0.22f + 0.78f * w),
                            center = center,
                            style = Stroke(width = 3f)
                        )
                    }
                    // Orbiting white signal blip
                    val rad = Math.toRadians(orbitAngle.toDouble())
                    val orbitR = maxR * 0.72f
                    val dotPos = Offset(
                        center.x + (cos(rad) * orbitR).toFloat(),
                        center.y + (sin(rad) * orbitR).toFloat()
                    )
                    drawCircle(color = onSurface, radius = 5f, center = dotPos)
                    drawCircle(color = primary, radius = 3f, center = dotPos)
                    // Center core dot
                    drawCircle(color = primary, radius = 9f, center = center)
                    drawCircle(color = onSurface, radius = 4f, center = center)
                }

                Spacer(Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Searching for a Driver",
                        style = MaterialTheme.typography.titleSmall,
                        color = onSurface
                    )
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = messages[msgIndex],
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            Spacer(Modifier.height(10.dp))

            // Smooth sweeping indeterminate progress track
            Canvas(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(4.dp)
            ) {
                drawRoundRect(
                    color = primary.copy(alpha = 0.2f),
                    size = size,
                    cornerRadius = CornerRadius(4f, 4f)
                )
                val segW = size.width * 0.34f
                val startX = (size.width + segW) * barProgress - segW
                val clampedStart = startX.coerceAtLeast(0f)
                val clampedEnd = (startX + segW).coerceAtMost(size.width)
                if (clampedEnd > clampedStart) {
                    drawRoundRect(
                        brush = Brush.horizontalGradient(listOf(primary, secondary)),
                        topLeft = Offset(clampedStart, 0f),
                        size = Size(clampedEnd - clampedStart, size.height),
                        cornerRadius = CornerRadius(4f, 4f)
                    )
                }
            }
        }
    }
}

/**
 * Sleek shimmer loading placeholder shown while fetching real OSRM routes.
 */
@Composable
fun RouteLoadingShimmer(
    label: String = "Calculating real OSRM campus route…",
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "route_shimmer")
    val shift by transition.animateFloat(
        initialValue = -1f,
        targetValue = 2f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "shimmer_shift"
    )
    val base = MaterialTheme.colorScheme.surfaceContainerHigh
    val highlight = MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(MaterialTheme.colorScheme.surfaceContainerHigh)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            PulsingLiveDot(size = 8.dp)
            Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf(0.38f, 0.32f, 0.3f).forEach { w ->
                Canvas(
                    modifier = Modifier
                        .weight(w)
                        .height(22.dp)
                        .clip(RoundedCornerShape(8.dp))
                ) {
                    val x = size.width * shift
                    drawRect(
                        brush = Brush.linearGradient(
                            colors = listOf(base, highlight, base),
                            start = Offset(x - size.width * 0.5f, 0f),
                            end = Offset(x + size.width * 0.5f, 0f)
                        )
                    )
                }
            }
        }
    }
}

/**
 * Compact 3-dot bouncing loader for buttons and inline busy indicators.
 */
@Composable
fun AnimatedDotsLoader(
    color: Color = MaterialTheme.colorScheme.onPrimary,
    dotSize: Dp = 7.dp,
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "dots_loader")
    val dots = listOf(0, 140, 280).map { delayMs ->
        transition.animateFloat(
            initialValue = 0.3f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(
                animation = tween(550, delayMillis = delayMs, easing = FastOutSlowInEasing),
                repeatMode = RepeatMode.Reverse
            ),
            label = "dot_$delayMs"
        )
    }

    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        dots.forEach { anim ->
            val scale = 0.65f + anim.value * 0.35f
            Box(
                modifier = Modifier
                    .size(dotSize * scale)
                    .clip(CircleShape)
                    .background(color.copy(alpha = anim.value))
            )
        }
    }
}

/**
 * Subtle glowing radar indicator dot for live/online states.
 */
@Composable
fun PulsingLiveDot(
    color: Color = MaterialTheme.colorScheme.primary,
    size: Dp = 10.dp,
    active: Boolean = true,
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "live_dot")
    val pulse by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1300, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "pulse"
    )
    val dotColor by animateColorAsState(
        targetValue = if (active) color else MaterialTheme.colorScheme.outline,
        label = "dot_color"
    )

    Canvas(modifier = modifier.size(size * 2f)) {
        val center = Offset(this.size.width / 2f, this.size.height / 2f)
        if (active) {
            drawCircle(
                color = dotColor.copy(alpha = (1f - pulse) * 0.55f),
                radius = (this.size.minDimension / 2f) * (0.4f + 0.6f * pulse),
                center = center
            )
        }
        drawCircle(
            color = dotColor,
            radius = size.toPx() / 2f,
            center = center
        )
    }
}

/**
 * Clean floating orbital loader shown during OSM sync or background processing.
 */
@Composable
fun OrbitalLoadingPill(
    label: String,
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "orbital_pill")
    val angle by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(900, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "orbit_sweep"
    )
    val primary = MaterialTheme.colorScheme.primary
    val track = MaterialTheme.colorScheme.outline

    Surface(
        color = MaterialTheme.colorScheme.surfaceContainer,
        shape = RoundedCornerShape(999.dp),
        modifier = modifier.border(1.dp, primary, RoundedCornerShape(999.dp))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Canvas(modifier = Modifier.size(18.dp)) {
                drawCircle(color = track, style = Stroke(width = 3f))
                drawArc(
                    color = primary,
                    startAngle = angle,
                    sweepAngle = 110f,
                    useCenter = false,
                    style = Stroke(width = 3.5f, cap = StrokeCap.Round)
                )
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
        }
    }
}

/**
 * Calm radar status bar for the Driver Dispatch tab (replaces the moving keke banner).
 */
@Composable
fun DriverStatusPulseBar(
    isOnline: Boolean,
    isApproved: Boolean,
    openRequestsCount: Int,
    modifier: Modifier = Modifier
) {
    val primary = MaterialTheme.colorScheme.primary
    val borderColor by animateColorAsState(
        targetValue = if (isOnline) primary else MaterialTheme.colorScheme.outline,
        label = "driver_bar_border"
    )

    Surface(
        color = if (isOnline) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f)
        else MaterialTheme.colorScheme.surfaceContainer,
        shape = RoundedCornerShape(14.dp),
        modifier = modifier
            .fillMaxWidth()
            .border(1.dp, borderColor, RoundedCornerShape(14.dp))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            PulsingLiveDot(active = isOnline, size = 10.dp)
            Spacer(Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = when {
                        !isApproved -> "Awaiting Admin Approval"
                        isOnline && openRequestsCount > 0 -> "$openRequestsCount Ride Request${if (openRequestsCount > 1) "s" else ""} Nearby"
                        isOnline -> "Live Dispatch • Scanning for Riders"
                        else -> "Offline • Switch On to Accept Rides"
                    },
                    style = MaterialTheme.typography.titleSmall
                )
                Text(
                    text = if (isOnline) "Real-time Bingham University map active" else "Tap the switch above whenever you're ready",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            if (isOnline && openRequestsCount == 0) {
                AnimatedDotsLoader(color = primary, dotSize = 6.dp)
            }
        }
    }
}
