package com.example.data.remote

import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadEntity
import com.example.data.local.CampusSeedData
import com.example.data.model.LocationCategory
import com.example.data.model.VerificationStatus
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.FormBody
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class OsmSyncResult(
    val locations: List<CampusLocationEntity>,
    val roads: List<CampusRoadEntity>,
    val sourceMessage: String
)

/**
 * Fetches live OpenStreetMap features (buildings, hostels, amenities, gates, roads, footways)
 * inside the Bingham University Karu campus bounding box via Overpass API.
 */
class OverpassService(
    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .build()
) {
    suspend fun fetchBinghamCampusOsm(): Result<OsmSyncResult> = withContext(Dispatchers.IO) {
        val bbox = "${CampusSeedData.BBOX_SOUTH},${CampusSeedData.BBOX_WEST},${CampusSeedData.BBOX_NORTH},${CampusSeedData.BBOX_EAST}"
        val query = """
            [out:json][timeout:20];
            (
              node["name"]($bbox);
              way["building"]($bbox);
              way["amenity"]($bbox);
              way["highway"]($bbox);
            );
            out center geom;
        """.trimIndent()

        try {
            val form = FormBody.Builder().add("data", query).build()
            val request = Request.Builder()
                .url("https://overpass-api.de/api/interpreter")
                .header("User-Agent", "CampusRiderAndroid/1.0 (BinghamUniversity)")
                .post(form)
                .build()

            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.failure(IllegalStateException("Overpass API HTTP ${response.code}"))
                }
                val raw = response.body?.string()
                    ?: return@withContext Result.failure(IllegalStateException("Empty Overpass response"))
                val root = JSONObject(raw)
                val elements = root.optJSONArray("elements")
                    ?: return@withContext Result.success(OsmSyncResult(emptyList(), emptyList(), "No OSM elements found"))

                val importedLocations = mutableListOf<CampusLocationEntity>()
                val importedRoads = mutableListOf<CampusRoadEntity>()

                for (i in 0 until elements.length()) {
                    val el = elements.getJSONObject(i)
                    val type = el.optString("type")
                    val id = el.optLong("id")
                    val osmId = "${type}_$id"
                    val tags = el.optJSONObject("tags") ?: continue
                    val name = tags.optString("name").trim()
                    val highway = tags.optString("highway").trim()
                    val amenity = tags.optString("amenity").trim()
                    val building = tags.optString("building").trim()
                    val barrier = tags.optString("barrier").trim()

                    if (type == "way" && highway.isNotEmpty()) {
                        val geom = el.optJSONArray("geometry") ?: continue
                        if (geom.length() < 2) continue
                        val coordBuilder = StringBuilder()
                        for (g in 0 until geom.length()) {
                            val pt = geom.getJSONObject(g)
                            if (g > 0) coordBuilder.append(";")
                            coordBuilder.append("${pt.getDouble("lat")},${pt.getDouble("lon")}")
                        }
                        val roadType = if (highway in setOf("footway", "path", "pedestrian", "steps")) {
                            "FOOTWAY"
                        } else {
                            "ROAD"
                        }
                        importedRoads.add(
                            CampusRoadEntity(
                                name = name.ifEmpty { "OSM ${highway.replaceFirstChar { it.uppercase() }} #$id" },
                                roadType = roadType,
                                coordinatesJson = coordBuilder.toString(),
                                verificationStatus = VerificationStatus.VERIFIED.name,
                                isActive = true,
                                osmSourceId = osmId
                            )
                        )
                    } else if (name.isNotEmpty()) {
                        val lat: Double
                        val lon: Double
                        if (type == "node" && el.has("lat") && el.has("lon")) {
                            lat = el.getDouble("lat")
                            lon = el.getDouble("lon")
                        } else if (el.has("center")) {
                            val c = el.getJSONObject("center")
                            lat = c.getDouble("lat")
                            lon = c.getDouble("lon")
                        } else continue

                        val cat = classifyOsmCategory(name, amenity, building, barrier)
                        importedLocations.add(
                            CampusLocationEntity(
                                name = name,
                                category = cat.name,
                                description = "Synced live from OpenStreetMap ($osmId)",
                                latitude = lat,
                                longitude = lon,
                                verificationStatus = VerificationStatus.VERIFIED.name,
                                isPopular = false,
                                isActive = true,
                                osmSourceId = osmId
                            )
                        )
                    }
                }

                Result.success(
                    OsmSyncResult(
                        locations = importedLocations,
                        roads = importedRoads,
                        sourceMessage = "Synced ${importedLocations.size} places & ${importedRoads.size} ways from OSM"
                    )
                )
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun classifyOsmCategory(
        name: String,
        amenity: String,
        building: String,
        barrier: String
    ): LocationCategory {
        val lower = name.lowercase()
        return when {
            "hostel" in lower || "dorm" in lower || building == "dormitory" -> LocationCategory.HOSTEL
            "chapel" in lower || "church" in lower || "mosque" in lower || amenity == "place_of_worship" -> LocationCategory.WORSHIP
            "library" in lower || amenity == "library" -> LocationCategory.LIBRARY
            "ict" in lower || "computer" in lower -> LocationCategory.ICT
            "senate" in lower || "admin" in lower || "registrar" in lower -> LocationCategory.ADMIN
            "cafe" in lower || "cafeteria" in lower || "munch" in lower || amenity in setOf("restaurant", "cafe", "fast_food") -> LocationCategory.CAFETERIA
            "plaza" in lower || "shop" in lower || amenity == "marketplace" -> LocationCategory.SHOP
            "bank" in lower || "atm" in lower || amenity in setOf("bank", "atm") -> LocationCategory.BANK
            "gate" in lower || barrier == "gate" -> LocationCategory.GATE
            "sport" in lower || "field" in lower || "pitch" in lower || "stadium" in lower -> LocationCategory.SPORTS
            "faculty" in lower || "school of" in lower || "department" in lower -> LocationCategory.FACULTY
            "lecture" in lower || "hall" in lower || "theatre" in lower -> LocationCategory.LECTURE_HALL
            else -> LocationCategory.FACILITY
        }
    }
}
