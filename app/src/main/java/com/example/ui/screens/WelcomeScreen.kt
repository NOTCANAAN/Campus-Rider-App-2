package com.example.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.ElectricRickshaw
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Map
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.components.PulsingLiveDot
import com.example.ui.theme.BorderSlate
import com.example.ui.theme.BrightViolet
import com.example.ui.theme.DeepRoyalPurple
import com.example.ui.theme.ElectricPurple
import com.example.ui.theme.GraphiteCard
import com.example.ui.theme.MidnightPurple
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SoftGrayText
import com.example.ui.theme.SoftLavender
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

private data class WelcomeHighlight(
    val icon: ImageVector,
    val title: String,
    val subtitle: String,
    val badge: String
)

@Composable
fun WelcomeScreen(
    darkMode: Boolean = true,
    onToggleDarkMode: (() -> Unit)? = null,
    onGetStarted: () -> Unit,
    onSignIn: () -> Unit
) {
    val highlights = remember {
        listOf(
            WelcomeHighlight(
                icon = Icons.Filled.ElectricRickshaw,
                title = "Keke & Bike Pickups",
                subtitle = "Order a campus ride from any hostel to your lecture hall or cafeteria.",
                badge = "FAST"
            ),
            WelcomeHighlight(
                icon = Icons.Filled.Inventory2,
                title = "Send Parcels on Campus",
                subtitle = "Deliver notes, food, or packages straight to friends with recipient tracking.",
                badge = "NEW"
            ),
            WelcomeHighlight(
                icon = Icons.Filled.Map,
                title = "Real Campus Map & Routes",
                subtitle = "Verified Bingham University locations with live OpenStreetMap & OSRM routing.",
                badge = "LIVE"
            )
        )
    }

    var activeHighlight by remember { mutableIntStateOf(0) }
    var showLogo by remember { mutableStateOf(false) }
    var showHeroText by remember { mutableStateOf(false) }
    var showFeatures by remember { mutableStateOf(false) }
    var showButtons by remember { mutableStateOf(false) }

    // Staggered entrance choreography
    LaunchedEffect(Unit) {
        delay(80)
        showLogo = true
        delay(170)
        showHeroText = true
        delay(190)
        showFeatures = true
        delay(170)
        showButtons = true
    }

    // Smooth auto-cycling feature carousel
    LaunchedEffect(Unit) {
        while (true) {
            delay(3200)
            activeHighlight = (activeHighlight + 1) % highlights.size
        }
    }

    val infinite = rememberInfiniteTransition(label = "welcome_ambient")
    val orbDrift by infinite.animateFloat(
        initialValue = 0f,
        targetValue = (2f * PI).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(9000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "orb_drift"
    )
    val routeProgress by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(3600, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "route_progress"
    )
    val radarWave1 by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(2400, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "welcome_radar_1"
    )
    val radarWave2 by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(2400, delayMillis = 1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "welcome_radar_2"
    )
    val logoFloat by infinite.animateFloat(
        initialValue = -5f,
        targetValue = 5f,
        animationSpec = infiniteRepeatable(
            animation = tween(2600, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "logo_float"
    )
    val ctaShimmer by infinite.animateFloat(
        initialValue = -0.6f,
        targetValue = 1.6f,
        animationSpec = infiniteRepeatable(
            animation = tween(2600, delayMillis = 900, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "cta_shimmer"
    )

    val surfaceBg = MaterialTheme.colorScheme.background
    val onBg = MaterialTheme.colorScheme.onBackground
    val cardBg = if (darkMode) GraphiteCard.copy(alpha = 0.92f) else MaterialTheme.colorScheme.surfaceContainer.copy(alpha = 0.96f)
    val subtitleColor = if (darkMode) SoftGrayText else MaterialTheme.colorScheme.onSurfaceVariant
    val subtleBorder = if (darkMode) BorderSlate else MaterialTheme.colorScheme.outline
    val gridLineColor = onBg.copy(alpha = if (darkMode) 0.035f else 0.045f)

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(surfaceBg)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        // Animated atmospheric background with drifting purple orbs + live campus route path
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            // Top-right drifting purple glow
            val orb1Center = Offset(
                x = w * (0.78f + 0.08f * cos(orbDrift)),
                y = h * (0.18f + 0.04f * sin(orbDrift))
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(ElectricPurple.copy(alpha = 0.34f), Color.Transparent),
                    center = orb1Center,
                    radius = w * 0.72f
                ),
                center = orb1Center,
                radius = w * 0.72f
            )

            // Bottom-left drifting deep violet glow
            val orb2Center = Offset(
                x = w * (0.18f + 0.07f * sin(orbDrift)),
                y = h * (0.72f + 0.05f * cos(orbDrift))
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(DeepRoyalPurple.copy(alpha = 0.42f), Color.Transparent),
                    center = orb2Center,
                    radius = w * 0.78f
                ),
                center = orb2Center,
                radius = w * 0.78f
            )

            // Subtle geometric campus map grid
            val step = (w / 7f).coerceAtLeast(64f)
            var gx = step * 0.5f
            while (gx < w) {
                drawLine(
                    color = gridLineColor,
                    start = Offset(gx, 0f),
                    end = Offset(gx, h),
                    strokeWidth = 1f
                )
                gx += step
            }
            var gy = step * 0.8f
            while (gy < h) {
                drawLine(
                    color = gridLineColor,
                    start = Offset(0f, gy),
                    end = Offset(w, gy),
                    strokeWidth = 1f
                )
                gy += step
            }

            // Sweeping animated campus route spline connecting landmark pins
            val routePath = Path().apply {
                moveTo(w * 0.08f, h * 0.58f)
                cubicTo(w * 0.24f, h * 0.46f, w * 0.46f, h * 0.52f, w * 0.58f, h * 0.34f)
                cubicTo(w * 0.68f, h * 0.20f, w * 0.86f, h * 0.26f, w * 0.94f, h * 0.14f)
            }
            drawPath(
                path = routePath,
                color = BrightViolet.copy(alpha = 0.18f),
                style = Stroke(
                    width = 3.5f,
                    cap = StrokeCap.Round,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 14f), 0f)
                )
            )
            val measure = PathMeasure().apply { setPath(routePath, false) }
            val segLen = measure.length * 0.24f
            val headDist = measure.length * routeProgress
            val tailDist = (headDist - segLen).coerceAtLeast(0f)
            val activeSeg = Path()
            measure.getSegment(tailDist, headDist, activeSeg, true)
            drawPath(
                path = activeSeg,
                brush = Brush.linearGradient(listOf(ElectricPurple, BrightViolet, PureWhite)),
                style = Stroke(width = 5f, cap = StrokeCap.Round)
            )

            // Moving bright rider pulse head along the route
            val headPos = measure.getPosition(headDist)
            drawCircle(color = BrightViolet.copy(alpha = 0.35f), radius = 18f, center = headPos)
            drawCircle(color = PureWhite, radius = 6f, center = headPos)
            drawCircle(color = ElectricPurple, radius = 3.5f, center = headPos)

            // Static subtle landmark anchor dots along the curve
            listOf(0.0f, 0.36f, 0.72f, 1.0f).forEach { t ->
                val p = measure.getPosition(measure.length * t)
                drawCircle(color = ElectricPurple.copy(alpha = 0.5f), radius = 6f, center = p)
                drawCircle(color = SoftLavender.copy(alpha = 0.85f), radius = 2.5f, center = p)
            }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Spacer(Modifier.height(6.dp))

            // Top campus status badge + theme toggle
            AnimatedVisibility(
                visible = showLogo,
                enter = fadeIn(tween(350)) + slideInVertically(tween(350)) { -it / 2 }
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 460.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Spacer(Modifier.size(48.dp))
                    Surface(
                        color = if (darkMode) MidnightPurple.copy(alpha = 0.8f) else MaterialTheme.colorScheme.primaryContainer,
                        shape = RoundedCornerShape(999.dp),
                        modifier = Modifier.border(
                            1.dp,
                            ElectricPurple.copy(alpha = if (darkMode) 0.7f else 0.45f),
                            RoundedCornerShape(999.dp)
                        )
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            PulsingLiveDot(color = if (darkMode) BrightViolet else ElectricPurple, size = 7.dp)
                            Text(
                                text = "BINGHAM UNIVERSITY • KARU",
                                style = MaterialTheme.typography.labelSmall,
                                color = if (darkMode) SoftLavender else MaterialTheme.colorScheme.onPrimaryContainer,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                    if (onToggleDarkMode != null) {
                        IconButton(
                            onClick = onToggleDarkMode,
                            modifier = Modifier
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.surfaceContainer)
                                .border(1.dp, subtleBorder, CircleShape)
                                .testTag("welcome_theme_toggle")
                        ) {
                            Icon(
                                imageVector = if (darkMode) Icons.Filled.LightMode else Icons.Filled.DarkMode,
                                contentDescription = if (darkMode) "Switch to light mode" else "Switch to dark mode",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    } else {
                        Spacer(Modifier.size(48.dp))
                    }
                }
            }

            Spacer(Modifier.height(22.dp))

            // Hero layered card with campus photo + floating orbital logo emblem
            AnimatedVisibility(
                visible = showLogo,
                enter = fadeIn(tween(420)) + scaleIn(
                    initialScale = 0.86f,
                    animationSpec = spring(
                        dampingRatio = Spring.DampingRatioMediumBouncy,
                        stiffness = Spring.StiffnessLow
                    )
                )
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 460.dp)
                        .height(238.dp),
                    contentAlignment = Alignment.Center
                ) {
                    // Rounded campus hero photo backdrop
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .clip(RoundedCornerShape(28.dp))
                            .border(1.dp, BorderSlate, RoundedCornerShape(28.dp))
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.img_campus_hero_1797859431607),
                            contentDescription = stringResource(R.string.cd_campus_hero),
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(
                                    Brush.verticalGradient(
                                        colors = listOf(
                                            ObsidianBlack.copy(alpha = 0.25f),
                                            MidnightPurple.copy(alpha = 0.55f),
                                            ObsidianBlack.copy(alpha = 0.90f)
                                        )
                                    )
                                )
                        )
                    }

                    // Expanding radar rings behind floating logo
                    Canvas(modifier = Modifier.size(168.dp)) {
                        val center = Offset(size.width / 2f, size.height / 2f)
                        val maxR = size.minDimension / 2f
                        listOf(radarWave1, radarWave2).forEach { w ->
                            drawCircle(
                                color = BrightViolet.copy(alpha = (1f - w) * 0.5f),
                                radius = maxR * (0.38f + 0.62f * w),
                                center = center,
                                style = Stroke(width = 2.5f)
                            )
                        }
                        // Crisp thin static orbital ring
                        drawCircle(
                            color = SoftLavender.copy(alpha = 0.25f),
                            radius = maxR * 0.62f,
                            center = center,
                            style = Stroke(width = 1.5f)
                        )
                    }

                    // Floating springy app emblem
                    Image(
                        painter = painterResource(id = R.drawable.ic_campus_rider_logo_1797859429221),
                        contentDescription = stringResource(R.string.cd_app_logo),
                        modifier = Modifier
                            .size(86.dp)
                            .graphicsLayer {
                                translationY = logoFloat
                            }
                            .clip(RoundedCornerShape(24.dp))
                            .border(2.dp, BrightViolet, RoundedCornerShape(24.dp))
                    )
                }
            }

            Spacer(Modifier.height(26.dp))

            // Headline & Tagline
            AnimatedVisibility(
                visible = showHeroText,
                enter = fadeIn(tween(420)) + slideInVertically(tween(420)) { it / 3 }
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 460.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "Your Campus.\nOne Tap Away.",
                        style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.Bold),
                        color = onBg,
                        textAlign = TextAlign.Center
                    )
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = "Order a Keke or Bike, or send a parcel across hostels, faculties, and cafeterias with live campus routing.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = subtitleColor,
                        textAlign = TextAlign.Center
                    )
                }
            }

            Spacer(Modifier.height(24.dp))

            // Auto-cycling animated feature highlight card
            AnimatedVisibility(
                visible = showFeatures,
                enter = fadeIn(tween(380)) + slideInVertically(tween(380)) { it / 3 }
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 460.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Surface(
                        color = cardBg,
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, ElectricPurple.copy(alpha = 0.55f), RoundedCornerShape(20.dp))
                            .clickable { activeHighlight = (activeHighlight + 1) % highlights.size }
                            .testTag("welcome_feature_card")
                    ) {
                        AnimatedContent(
                            targetState = highlights[activeHighlight],
                            transitionSpec = {
                                (fadeIn(tween(260)) + slideInVertically(tween(260)) { it / 4 }) togetherWith
                                    (fadeOut(tween(160)) + slideOutVertically(tween(160)) { -it / 4 })
                            },
                            label = "welcome_highlight_swap"
                        ) { item ->
                            Row(
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 16.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(48.dp)
                                        .clip(CircleShape)
                                        .background(
                                            Brush.linearGradient(listOf(ElectricPurple, DeepRoyalPurple))
                                        ),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = item.icon,
                                        contentDescription = null,
                                        tint = PureWhite,
                                        modifier = Modifier.size(24.dp)
                                    )
                                }
                                Spacer(Modifier.width(14.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Text(
                                            text = item.title,
                                            style = MaterialTheme.typography.titleMedium,
                                            color = onBg,
                                            fontWeight = FontWeight.Bold
                                        )
                                        Surface(
                                            color = ElectricPurple.copy(alpha = if (darkMode) 0.25f else 0.14f),
                                            shape = RoundedCornerShape(6.dp),
                                            modifier = Modifier.border(
                                                1.dp,
                                                BrightViolet.copy(alpha = 0.5f),
                                                RoundedCornerShape(6.dp)
                                            )
                                        ) {
                                            Text(
                                                text = item.badge,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = if (darkMode) SoftLavender else ElectricPurple,
                                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                            )
                                        }
                                    }
                                    Spacer(Modifier.height(3.dp))
                                    Text(
                                        text = item.subtitle,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = subtitleColor
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(12.dp))

                    // Spring-animated page indicator pills
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(2.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        highlights.indices.forEach { idx ->
                            val isSelected = idx == activeHighlight
                            val pillWidth by animateDpAsState(
                                targetValue = if (isSelected) 26.dp else 8.dp,
                                animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                                label = "indicator_width"
                            )
                            Box(
                                modifier = Modifier
                                    .heightIn(min = 48.dp)
                                    .clickable { activeHighlight = idx }
                                    .padding(horizontal = 4.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(width = pillWidth, height = 8.dp)
                                        .clip(RoundedCornerShape(999.dp))
                                        .background(if (isSelected) BrightViolet else BorderSlate)
                                )
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.weight(1f, fill = true))
            Spacer(Modifier.height(26.dp))

            // Primary & Secondary CTAs
            AnimatedVisibility(
                visible = showButtons,
                enter = fadeIn(tween(380)) + slideInVertically(tween(380)) { it / 2 }
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 460.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Button(
                        onClick = onGetStarted,
                        shape = RoundedCornerShape(16.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = ElectricPurple,
                            contentColor = PureWhite
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 56.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .drawWithContent {
                                drawContent()
                                val x = size.width * ctaShimmer
                                drawRect(
                                    brush = Brush.linearGradient(
                                        colors = listOf(
                                            Color.Transparent,
                                            PureWhite.copy(alpha = 0.22f),
                                            Color.Transparent
                                        ),
                                        start = Offset(x - size.width * 0.28f, 0f),
                                        end = Offset(x + size.width * 0.28f, size.height)
                                    )
                                )
                            }
                            .testTag("welcome_get_started_button")
                    ) {
                        Text(
                            text = "Get Started",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.width(8.dp))
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                            contentDescription = null,
                            modifier = Modifier.size(20.dp)
                        )
                    }

                    OutlinedButton(
                        onClick = onSignIn,
                        shape = RoundedCornerShape(16.dp),
                        border = androidx.compose.foundation.BorderStroke(1.dp, subtleBorder),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = onBg),
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 52.dp)
                            .testTag("welcome_sign_in_button")
                    ) {
                        Text(
                            text = "I already have an account • Sign In",
                            style = MaterialTheme.typography.labelLarge,
                            color = if (darkMode) SoftLavender else ElectricPurple
                        )
                    }
                }
            }
        }
    }
}
