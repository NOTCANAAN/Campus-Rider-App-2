package com.example.data.remote

import com.example.data.model.LatLngPoint
import com.example.data.model.RouteMode
import com.example.data.model.RouteResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.util.concurrent.TimeUnit
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Real OpenStreetMap road/walkway routing client using the public OSRM API.
 * Gracefully computes a Haversine fallback when offline or if OSRM times out,
 * clearly labeling the route source so users never mistake fallback estimates for live routes.
 */
class RoutingService(
    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(7, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .build()
) {
    suspend fun fetchRoute(
        start: LatLngPoint,
        end: LatLngPoint,
        mode: RouteMode
    ): RouteResult = withContext(Dispatchers.IO) {
        val url = "https://router.project-osrm.org/route/v1/${mode.osrmProfile}/" +
            "${start.longitude},${start.latitude};${end.longitude},${end.latitude}" +
            "?overview=full&geometries=geojson"

        try {
            val request = Request.Builder()
                .url(url)
                .header("User-Agent", "CampusRiderAndroid/1.0 (BinghamUniversity)")
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@withContext offlineFallback(start, end, mode)
                val body = response.body?.string() ?: return@withContext offlineFallback(start, end, mode)
                val json = JSONObject(body)
                if (json.optString("code") != "Ok") return@withContext offlineFallback(start, end, mode)
                val routes = json.optJSONArray("routes") ?: return@withContext offlineFallback(start, end, mode)
                if (routes.length() == 0) return@withContext offlineFallback(start, end, mode)

                val firstRoute = routes.getJSONObject(0)
                val distance = firstRoute.optDouble("distance", haversineMeters(start, end))
                val duration = firstRoute.optDouble("duration", estimateSeconds(distance, mode))
                val geometry = firstRoute.getJSONObject("geometry")
                val coords = geometry.getJSONArray("coordinates")
                val points = ArrayList<LatLngPoint>(coords.length())
                for (i in 0 until coords.length()) {
                    val pair = coords.getJSONArray(i)
                    val lon = pair.getDouble(0)
                    val lat = pair.getDouble(1)
                    points.add(LatLngPoint(lat, lon))
                }
                if (points.size < 2) return@withContext offlineFallback(start, end, mode)

                RouteResult(
                    points = points,
                    distanceMeters = distance,
                    durationSeconds = duration,
                    mode = mode,
                    isLiveOsrm = true,
                    sourceLabel = "Live OSRM (${mode.label})"
                )
            }
        } catch (_: Exception) {
            offlineFallback(start, end, mode)
        }
    }

    private fun offlineFallback(
        start: LatLngPoint,
        end: LatLngPoint,
        mode: RouteMode
    ): RouteResult {
        // Approximate campus road factor vs straight line distance when offline
        val straight = haversineMeters(start, end)
        val estimatedDist = (straight * 1.22).coerceAtLeast(30.0)
        return RouteResult(
            points = listOf(start, end),
            distanceMeters = estimatedDist,
            durationSeconds = estimateSeconds(estimatedDist, mode),
            mode = mode,
            isLiveOsrm = false,
            sourceLabel = "Direct estimate (offline / OSRM unavailable)"
        )
    }

    private fun estimateSeconds(distanceMeters: Double, mode: RouteMode): Double {
        // Average campus keke ~22 km/h (6.1 m/s), walking ~4.8 km/h (1.33 m/s)
        val speedMs = if (mode == RouteMode.DRIVING) 6.1 else 1.33
        return (distanceMeters / speedMs).coerceAtLeast(30.0)
    }

    companion object {
        fun haversineMeters(a: LatLngPoint, b: LatLngPoint): Double {
            val r = 6371000.0
            val dLat = Math.toRadians(b.latitude - a.latitude)
            val dLon = Math.toRadians(b.longitude - a.longitude)
            val lat1 = Math.toRadians(a.latitude)
            val lat2 = Math.toRadians(b.latitude)
            val h = sin(dLat / 2).pow(2.0) + cos(lat1) * cos(lat2) * sin(dLon / 2).pow(2.0)
            return 2 * r * atan2(sqrt(h), sqrt(1 - h))
        }
    }
}
