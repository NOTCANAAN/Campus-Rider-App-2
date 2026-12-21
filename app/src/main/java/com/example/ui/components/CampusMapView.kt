package com.example.ui.components

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color as AndroidColor
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.GradientDrawable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadEntity
import com.example.data.local.CampusSeedData
import com.example.data.local.DriverProfileEntity
import com.example.data.model.LatLngPoint
import com.example.data.model.MapLayerStyle
import com.example.data.model.RouteResult
import com.example.data.model.VerificationStatus
import org.osmdroid.events.MapEventsReceiver
import org.osmdroid.tileprovider.tilesource.OnlineTileSourceBase
import org.osmdroid.tileprovider.tilesource.TileSourceFactory
import org.osmdroid.tileprovider.tilesource.XYTileSource
import org.osmdroid.util.BoundingBox
import org.osmdroid.util.GeoPoint
import org.osmdroid.util.MapTileIndex
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.MapEventsOverlay
import org.osmdroid.views.overlay.Marker
import org.osmdroid.views.overlay.Polyline

private val EsriSatelliteSource: OnlineTileSourceBase = object : OnlineTileSourceBase(
    "EsriWorldImagery",
    0, 19, 256, ".jpg",
    arrayOf("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/")
) {
    override fun getTileURLString(pMapTileIndex: Long): String {
        val zoom = MapTileIndex.getZoom(pMapTileIndex)
        val x = MapTileIndex.getX(pMapTileIndex)
        val y = MapTileIndex.getY(pMapTileIndex)
        return "$baseUrl$zoom/$y/$x"
    }
}

private val CartoDarkMatterSource: XYTileSource = XYTileSource(
    "CartoDarkMatter",
    0, 19, 256, ".png",
    arrayOf(
        "https://a.basemaps.cartocdn.com/dark_all/",
        "https://b.basemaps.cartocdn.com/dark_all/",
        "https://c.basemaps.cartocdn.com/dark_all/"
    )
)

/**
 * High-accuracy interactive OpenStreetMap view powered by OSMDroid.
 * - Real un-inverted STREET tiles (OpenStreetMap Mapnik), real SATELLITE tiles (Esri World Imagery),
 *   and native DARK tiles (CartoDB Dark Matter) so road names and building footprints stay crisp.
 * - Draws labeled pill markers for pickup/dropoff, verified landmarks, and popular campus spots.
 * - Only overlays real OSM-synced or admin-verified roads (never fake straight diagonal lines).
 * - Automatically fits the camera to active OSRM routes.
 */
@Composable
fun CampusMapView(
    locations: List<CampusLocationEntity>,
    roads: List<CampusRoadEntity>,
    pickup: CampusLocationEntity? = null,
    dropoff: CampusLocationEntity? = null,
    route: RouteResult? = null,
    userLocation: LatLngPoint? = null,
    onlineDrivers: List<DriverProfileEntity> = emptyList(),
    mapLayerStyle: MapLayerStyle = MapLayerStyle.STREET,
    focusTrigger: Int = 0,
    fitCampusTrigger: Int = 0,
    zoomInTrigger: Int = 0,
    zoomOutTrigger: Int = 0,
    lowBandwidthMode: Boolean = true,
    darkMapFilter: Boolean = false,
    onLocationMarkerClick: ((CampusLocationEntity) -> Unit)? = null,
    onMapTap: ((LatLngPoint) -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val mapView = remember {
        MapView(context).apply {
            setTileSource(TileSourceFactory.MAPNIK)
            setMultiTouchControls(true)
            setBuiltInZoomControls(false)
            isTilesScaledToDpi = lowBandwidthMode
            minZoomLevel = 14.0
            maxZoomLevel = 19.5
            controller.setZoom(16.8)
            controller.setCenter(
                GeoPoint(CampusSeedData.CAMPUS_CENTER_LAT, CampusSeedData.CAMPUS_CENTER_LNG)
            )
            // Keep scroll focus anchored around Bingham University Karu & Abuja–Keffi corridor
            setScrollableAreaLimitDouble(
                BoundingBox(
                    CampusSeedData.BBOX_NORTH + 0.025,
                    CampusSeedData.BBOX_EAST + 0.025,
                    CampusSeedData.BBOX_SOUTH - 0.025,
                    CampusSeedData.BBOX_WEST - 0.025
                )
            )
        }
    }

    DisposableEffect(mapView) {
        mapView.onResume()
        onDispose {
            mapView.onPause()
            mapView.onDetach()
        }
    }

    AndroidView(
        factory = { mapView },
        modifier = modifier,
        update = { mv ->
            mv.isTilesScaledToDpi = lowBandwidthMode

            // Choose clean native tile source (never invert OSM tiles with harsh ColorMatrix)
            val desiredSource = when (mapLayerStyle) {
                MapLayerStyle.STREET -> TileSourceFactory.MAPNIK
                MapLayerStyle.SATELLITE -> EsriSatelliteSource
                MapLayerStyle.DARK -> CartoDarkMatterSource
            }
            if (mv.tileProvider.tileSource.name() != desiredSource.name()) {
                mv.overlayManager.tilesOverlay.setColorFilter(null)
                mv.setTileSource(desiredSource)
            } else {
                mv.overlayManager.tilesOverlay.setColorFilter(null)
            }

            mv.overlays.clear()

            if (onMapTap != null) {
                mv.overlays.add(
                    MapEventsOverlay(object : MapEventsReceiver {
                        override fun singleTapConfirmedHelper(p: GeoPoint?): Boolean {
                            p?.let { onMapTap(LatLngPoint(it.latitude, it.longitude)) }
                            return true
                        }
                        override fun longPressHelper(p: GeoPoint?): Boolean {
                            p?.let { onMapTap(LatLngPoint(it.latitude, it.longitude)) }
                            return true
                        }
                    })
                )
            }

            // Only render real OSM-synced or admin-verified roads & pedestrian walkways
            roads.filter {
                it.isActive && (it.osmSourceId != null || it.verificationStatus == VerificationStatus.VERIFIED.name)
            }.forEach { road ->
                val pts = parseRoadCoords(road.coordinatesJson)
                if (pts.size >= 2) {
                    val line = Polyline(mv).apply {
                        setPoints(pts)
                        title = road.name
                        outlinePaint.apply {
                            isAntiAlias = true
                            strokeCap = Paint.Cap.ROUND
                            strokeJoin = Paint.Join.ROUND
                            if (road.roadType == "FOOTWAY") {
                                color = AndroidColor.parseColor("#CCF3EEFF")
                                strokeWidth = 5f
                                pathEffect = DashPathEffect(floatArrayOf(12f, 10f), 0f)
                            } else {
                                color = AndroidColor.parseColor("#B37C3AED")
                                strokeWidth = 7f
                            }
                        }
                    }
                    mv.overlays.add(line)
                }
            }

            // Active OSRM / fallback route polyline
            if (route != null && route.points.size >= 2) {
                val geoPts = route.points.map { GeoPoint(it.latitude, it.longitude) }
                mv.overlays.add(
                    Polyline(mv).apply {
                        setPoints(geoPts)
                        outlinePaint.apply {
                            isAntiAlias = true
                            color = AndroidColor.parseColor("#557C3AED")
                            strokeWidth = 22f
                            strokeCap = Paint.Cap.ROUND
                            strokeJoin = Paint.Join.ROUND
                        }
                    }
                )
                mv.overlays.add(
                    Polyline(mv).apply {
                        setPoints(geoPts)
                        outlinePaint.apply {
                            isAntiAlias = true
                            color = AndroidColor.parseColor("#7C3AED")
                            strokeWidth = 10f
                            strokeCap = Paint.Cap.ROUND
                            strokeJoin = Paint.Join.ROUND
                            if (!route.isLiveOsrm) {
                                pathEffect = DashPathEffect(floatArrayOf(18f, 14f), 0f)
                            }
                        }
                    }
                )
            }

            val density = context.resources.displayMetrics.density
            // Draw regular pins first, then verified/popular, then pickup/dropoff on top
            val sortedLocations = locations.sortedBy { loc ->
                when {
                    pickup?.id == loc.id || dropoff?.id == loc.id -> 3
                    loc.verificationStatus == VerificationStatus.VERIFIED.name -> 2
                    loc.isPopular -> 1
                    else -> 0
                }
            }

            sortedLocations.forEach { loc ->
                val isPickup = pickup?.id == loc.id
                val isDropoff = dropoff?.id == loc.id
                val isVerified = loc.verificationStatus == VerificationStatus.VERIFIED.name
                val showLabel = isPickup || isDropoff || isVerified || (loc.isPopular && mv.zoomLevelDouble >= 16.0)

                val marker = Marker(mv).apply {
                    position = GeoPoint(loc.latitude, loc.longitude)
                    title = loc.name
                    snippet = "${loc.category} • ${loc.verificationStatus}" +
                        (loc.plusCode?.let { " • $it" } ?: "") +
                        "\n${String.format(java.util.Locale.US, "%.6f, %.6f", loc.latitude, loc.longitude)}"
                    if (showLabel) {
                        val isApprox = loc.verificationStatus == VerificationStatus.APPROXIMATE.name
                        val badgeLabel = when {
                            isPickup -> "FROM • ${loc.name}"
                            isDropoff -> "TO • ${loc.name}"
                            isApprox -> "${loc.name} (Approx)"
                            else -> loc.name
                        }
                        icon = buildLabeledMarkerDrawable(
                            context = context,
                            label = badgeLabel,
                            bgColor = when {
                                isPickup -> AndroidColor.parseColor("#7C3AED")
                                isDropoff -> AndroidColor.parseColor("#FFFFFF")
                                isVerified -> AndroidColor.parseColor("#111118")
                                else -> AndroidColor.parseColor("#E6181822")
                            },
                            textColor = when {
                                isDropoff -> AndroidColor.parseColor("#111118")
                                else -> AndroidColor.parseColor("#FFFFFF")
                            },
                            dotColor = when {
                                isPickup -> AndroidColor.parseColor("#FFFFFF")
                                isDropoff -> AndroidColor.parseColor("#7C3AED")
                                isVerified -> AndroidColor.parseColor("#A855F7")
                                else -> AndroidColor.parseColor("#DDD6FE")
                            },
                            borderColor = when {
                                isPickup -> AndroidColor.parseColor("#FFFFFF")
                                isDropoff -> AndroidColor.parseColor("#7C3AED")
                                isVerified -> AndroidColor.parseColor("#7C3AED")
                                else -> AndroidColor.parseColor("#6D28D9")
                            },
                            density = density
                        )
                        setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_BOTTOM)
                    } else {
                        icon = buildDotDrawable(
                            sizePx = (14 * density).toInt(),
                            fillColor = if (loc.verificationStatus == VerificationStatus.APPROXIMATE.name) {
                                AndroidColor.parseColor("#181822")
                            } else {
                                AndroidColor.parseColor("#52526B")
                            },
                            strokeColor = AndroidColor.parseColor("#A855F7"),
                            strokeWidthPx = (2.2f * density).toInt()
                        )
                        setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_CENTER)
                    }
                    if (onLocationMarkerClick != null) {
                        setOnMarkerClickListener { _, _ ->
                            onLocationMarkerClick(loc)
                            true
                        }
                    }
                }
                mv.overlays.add(marker)
            }

            // Online drivers
            onlineDrivers.forEach { driver ->
                mv.overlays.add(
                    Marker(mv).apply {
                        position = GeoPoint(driver.currentLat, driver.currentLng)
                        title = "${driver.vehicleType} • ${driver.plateNumber}"
                        snippet = if (driver.isCarryingPassenger) "On trip" else "Available nearby"
                        setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_CENTER)
                        icon = buildDotDrawable(
                            sizePx = (18 * density).toInt(),
                            fillColor = AndroidColor.parseColor("#A855F7"),
                            strokeColor = AndroidColor.parseColor("#FFFFFF"),
                            strokeWidthPx = (3 * density).toInt()
                        )
                    }
                )
            }

            // Live user GPS position dot
            userLocation?.let { me ->
                mv.overlays.add(
                    Marker(mv).apply {
                        position = GeoPoint(me.latitude, me.longitude)
                        title = "Your Current Location"
                        setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_CENTER)
                        icon = buildDotDrawable(
                            sizePx = (20 * density).toInt(),
                            fillColor = AndroidColor.parseColor("#FFFFFF"),
                            strokeColor = AndroidColor.parseColor("#7C3AED"),
                            strokeWidthPx = (5 * density).toInt()
                        )
                    }
                )
            }

            // Camera actions
            val tagState = mv.getTag() as? MutableMap<String, Any> ?: mutableMapOf<String, Any>().also { mv.setTag(it) }

            val routeKey = route?.let { "${it.points.first().latitude}_${it.points.last().longitude}_${it.points.size}" }
            if (route != null && route.points.size >= 2 && tagState["route"] != routeKey) {
                tagState["route"] = routeKey ?: ""
                val box = BoundingBox.fromGeoPoints(route.points.map { GeoPoint(it.latitude, it.longitude) })
                mv.post {
                    runCatching { mv.zoomToBoundingBox(box, true, (68 * density).toInt()) }
                }
            } else if (fitCampusTrigger > 0 && tagState["fit"] != fitCampusTrigger) {
                tagState["fit"] = fitCampusTrigger
                val box = BoundingBox(8.9628, 7.7064, 8.9530, 7.6940)
                mv.zoomToBoundingBox(box, true, (56 * density).toInt())
            } else if (focusTrigger > 0 && tagState["focus"] != focusTrigger) {
                tagState["focus"] = focusTrigger
                val target = userLocation?.let { GeoPoint(it.latitude, it.longitude) }
                    ?: pickup?.let { GeoPoint(it.latitude, it.longitude) }
                    ?: GeoPoint(CampusSeedData.CAMPUS_CENTER_LAT, CampusSeedData.CAMPUS_CENTER_LNG)
                mv.controller.animateTo(target, 17.8, 420L)
            } else if (zoomInTrigger > 0 && tagState["zin"] != zoomInTrigger) {
                tagState["zin"] = zoomInTrigger
                mv.controller.zoomIn()
            } else if (zoomOutTrigger > 0 && tagState["zout"] != zoomOutTrigger) {
                tagState["zout"] = zoomOutTrigger
                mv.controller.zoomOut()
            }

            mv.invalidate()
        }
    )
}

private fun parseRoadCoords(raw: String): List<GeoPoint> {
    return raw.split(";").mapNotNull { pair ->
        val parts = pair.trim().split(",")
        if (parts.size == 2) {
            val lat = parts[0].toDoubleOrNull()
            val lng = parts[1].toDoubleOrNull()
            if (lat != null && lng != null) GeoPoint(lat, lng) else null
        } else null
    }
}

private fun buildDotDrawable(
    sizePx: Int,
    fillColor: Int,
    strokeColor: Int,
    strokeWidthPx: Int
): GradientDrawable {
    return GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setSize(sizePx, sizePx)
        setColor(fillColor)
        setStroke(strokeWidthPx, strokeColor)
    }
}

private fun buildLabeledMarkerDrawable(
    context: Context,
    label: String,
    bgColor: Int,
    textColor: Int,
    dotColor: Int,
    borderColor: Int,
    density: Float
): BitmapDrawable {
    val shortLabel = if (label.endsWith(" (Approx)")) {
        val base = label.removeSuffix(" (Approx)")
        val trimmedBase = if (base.length > 15) base.take(14) + "…" else base
        "$trimmedBase (Approx)"
    } else if (label.length > 22) {
        label.take(20) + "…"
    } else {
        label
    }
    val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = textColor
        textSize = 10.5f * density
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val textW = textPaint.measureText(shortLabel)
    val padX = 8f * density
    val pillH = 22f * density
    val dotR = 5f * density
    val pinGap = 4f * density
    val totalW = (textW + padX * 2f).coerceAtLeast(36f * density).toInt()
    val totalH = (pillH + pinGap + dotR * 2f + 2f * density).toInt()

    val bitmap = Bitmap.createBitmap(totalW, totalH, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)

    // Pill background
    val rect = RectF(1f * density, 1f * density, totalW - 1f * density, pillH)
    val radius = 10f * density
    val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = bgColor
        style = Paint.Style.FILL
    }
    val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = borderColor
        style = Paint.Style.STROKE
        strokeWidth = 1.6f * density
    }
    canvas.drawRoundRect(rect, radius, radius, bgPaint)
    canvas.drawRoundRect(rect, radius, radius, strokePaint)

    // Label text centered inside pill
    val fm = textPaint.fontMetrics
    val textY = (pillH / 2f) - ((fm.ascent + fm.descent) / 2f)
    canvas.drawText(shortLabel, (totalW - textW) / 2f, textY, textPaint)

    // Crisp anchor pin circle right below pill
    val cx = totalW / 2f
    val cy = pillH + pinGap + dotR
    val pinOuter = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = borderColor }
    val pinInner = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = dotColor }
    canvas.drawCircle(cx, cy, dotR + 1.2f * density, pinOuter)
    canvas.drawCircle(cx, cy, dotR - 0.8f * density, pinInner)

    return BitmapDrawable(context.resources, bitmap)
}
