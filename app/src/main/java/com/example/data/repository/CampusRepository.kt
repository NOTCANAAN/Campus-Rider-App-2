package com.example.data.repository

import com.example.data.local.AuditLogDao
import com.example.data.local.AuditLogEntity
import com.example.data.local.CampusLocationDao
import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadDao
import com.example.data.local.CampusRoadEntity
import com.example.data.local.CampusSeedData
import com.example.data.local.FareConfigDao
import com.example.data.local.FareConfigEntity
import com.example.data.local.UserEntity
import com.example.data.model.AdminPermission
import com.example.data.model.FareEstimate
import com.example.data.model.VehicleType
import com.example.data.model.VerificationStatus
import com.example.data.remote.OverpassService
import com.example.data.security.AdminRbac
import kotlinx.coroutines.flow.Flow
import kotlin.math.round

class CampusRepository(
    private val locationDao: CampusLocationDao,
    private val roadDao: CampusRoadDao,
    private val fareConfigDao: FareConfigDao,
    private val auditDao: AuditLogDao,
    private val overpassService: OverpassService
) {
    val activeLocations: Flow<List<CampusLocationEntity>> = locationDao.observeActive()
    val allLocations: Flow<List<CampusLocationEntity>> = locationDao.observeAll()
    val activeRoads: Flow<List<CampusRoadEntity>> = roadDao.observeActive()
    val allRoads: Flow<List<CampusRoadEntity>> = roadDao.observeAll()
    val activeFares: Flow<List<FareConfigEntity>> = fareConfigDao.observeActive()
    val fareHistory: Flow<List<FareConfigEntity>> = fareConfigDao.observeAllHistory()

    suspend fun ensureSeeded() {
        if (locationDao.count() == 0) {
            locationDao.insertAll(CampusSeedData.defaultLocations())
        }
        CampusSeedData.defaultFareConfigs().forEach { cfg ->
            if (fareConfigDao.getActiveForVehicle(cfg.vehicleType) == null) {
                fareConfigDao.insert(cfg)
            }
        }
    }

    suspend fun syncFromOpenStreetMap(actor: UserEntity? = null): Result<String> = runCatching {
        val result = overpassService.fetchBinghamCampusOsm().getOrThrow()
        var addedLocations = 0
        var addedRoads = 0

        for (loc in result.locations) {
            val osmId = loc.osmSourceId ?: continue
            if (locationDao.getByOsmId(osmId) == null) {
                locationDao.insert(loc)
                addedLocations++
            }
        }
        for (road in result.roads) {
            val osmId = road.osmSourceId ?: continue
            if (roadDao.getByOsmId(osmId) == null) {
                roadDao.insert(road)
                addedRoads++
            }
        }
        if (actor != null) {
            auditDao.insert(
                AuditLogEntity(
                    actorUserId = actor.id,
                    actorName = actor.fullName,
                    action = "OSM_SYNC",
                    affectedRecord = "Added $addedLocations places, $addedRoads ways from Overpass API"
                )
            )
        }
        "OSM sync complete: +$addedLocations buildings/places, +$addedRoads roads/pathways."
    }

    fun calculateFareEstimate(
        vehicleType: VehicleType,
        distanceMeters: Double,
        durationSeconds: Double,
        config: FareConfigEntity?
    ): FareEstimate {
        val minFare = config?.minimumFareNgn ?: if (vehicleType == VehicleType.KEKE) 150.0 else 100.0
        val base = config?.baseFareNgn ?: if (vehicleType == VehicleType.KEKE) 100.0 else 70.0
        val perKm = config?.perKmFareNgn ?: if (vehicleType == VehicleType.KEKE) 120.0 else 90.0
        val perMin = config?.perMinuteFareNgn ?: if (vehicleType == VehicleType.KEKE) 15.0 else 10.0
        val commissionPct = (config?.commissionPercent ?: 12.0).coerceIn(0.0, 50.0)
        val promoPct = (config?.promoDiscountPercent ?: 0.0).coerceIn(0.0, 80.0)

        val distFare = (distanceMeters / 1000.0) * perKm
        val timeFare = (durationSeconds / 60.0) * perMin
        val raw = (base + distFare + timeFare).coerceAtLeast(minFare)
        val discount = raw * (promoPct / 100.0)
        val totalRounded = (round((raw - discount) / 10.0) * 10.0).coerceAtLeast(50.0)
        val commission = round(totalRounded * (commissionPct / 100.0))
        val payout = (totalRounded - commission).coerceAtLeast(0.0)

        return FareEstimate(
            vehicleType = vehicleType,
            totalFareNgn = totalRounded,
            baseFareNgn = base,
            distanceFareNgn = round(distFare),
            timeFareNgn = round(timeFare),
            commissionNgn = commission,
            driverPayoutNgn = payout,
            promoDiscountNgn = round(discount)
        )
    }

    suspend fun adminAddLocation(
        actor: UserEntity,
        location: CampusLocationEntity
    ): Result<Long> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_MAP)
        require(location.name.isNotBlank()) { "Location name is required." }
        require(location.latitude in -90.0..90.0 && location.longitude in -180.0..180.0) {
            "Coordinates are out of range."
        }
        val id = locationDao.insert(location.copy(updatedAt = System.currentTimeMillis()))
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "MAP_LOCATION_ADDED",
                affectedRecord = "Location #$id (${location.name})",
                afterValue = "${location.latitude}, ${location.longitude} [${location.verificationStatus}]"
            )
        )
        id
    }

    suspend fun adminUpdateLocation(
        actor: UserEntity,
        updated: CampusLocationEntity,
        confirmedVerifiedOverwrite: Boolean
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_MAP)
        val existing = locationDao.getById(updated.id) ?: error("Location not found.")
        val coordsChanged = existing.latitude != updated.latitude || existing.longitude != updated.longitude
        if (existing.verificationStatus == VerificationStatus.VERIFIED.name && coordsChanged && !confirmedVerifiedOverwrite) {
            error("CONFIRM_VERIFIED_OVERWRITE")
        }
        locationDao.update(updated.copy(updatedAt = System.currentTimeMillis()))
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "MAP_LOCATION_UPDATED",
                affectedRecord = "Location #${updated.id} (${updated.name})",
                beforeValue = "${existing.latitude}, ${existing.longitude} [${existing.verificationStatus}] active=${existing.isActive}",
                afterValue = "${updated.latitude}, ${updated.longitude} [${updated.verificationStatus}] active=${updated.isActive}"
            )
        )
    }

    suspend fun adminDeleteLocation(actor: UserEntity, locationId: Long): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_MAP)
        val existing = locationDao.getById(locationId) ?: error("Location not found.")
        locationDao.deleteById(locationId)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "MAP_LOCATION_DELETED",
                affectedRecord = "Location #$locationId (${existing.name})",
                beforeValue = "${existing.latitude}, ${existing.longitude}"
            )
        )
    }

    suspend fun adminAddRoad(actor: UserEntity, road: CampusRoadEntity): Result<Long> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_MAP)
        require(road.name.isNotBlank()) { "Road/pathway name is required." }
        require(road.coordinatesJson.contains(";")) { "Provide at least 2 coordinate pairs separated by ';'." }
        val id = roadDao.insert(road.copy(updatedAt = System.currentTimeMillis()))
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "MAP_ROAD_ADDED",
                affectedRecord = "Road #$id (${road.name}, ${road.roadType})"
            )
        )
        id
    }

    suspend fun adminDeleteRoad(actor: UserEntity, roadId: Long): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_MAP)
        roadDao.deleteById(roadId)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "MAP_ROAD_DELETED",
                affectedRecord = "Road #$roadId"
            )
        )
    }

    suspend fun adminPublishFareConfig(
        actor: UserEntity,
        vehicleType: VehicleType,
        minimumFareNgn: Double,
        baseFareNgn: Double,
        perKmFareNgn: Double,
        perMinuteFareNgn: Double,
        commissionPercent: Double,
        cancellationFeeNgn: Double,
        promoDiscountPercent: Double,
        promoLabel: String?
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_PRICING)
        val old = fareConfigDao.getActiveForVehicle(vehicleType.name)
        fareConfigDao.deactivateVehicleFares(vehicleType.name)
        val newConfig = FareConfigEntity(
            vehicleType = vehicleType.name,
            minimumFareNgn = minimumFareNgn.coerceAtLeast(50.0),
            baseFareNgn = baseFareNgn.coerceAtLeast(0.0),
            perKmFareNgn = perKmFareNgn.coerceAtLeast(0.0),
            perMinuteFareNgn = perMinuteFareNgn.coerceAtLeast(0.0),
            commissionPercent = commissionPercent.coerceIn(0.0, 50.0),
            cancellationFeeNgn = cancellationFeeNgn.coerceAtLeast(0.0),
            promoDiscountPercent = promoDiscountPercent.coerceIn(0.0, 80.0),
            promoLabel = promoLabel?.trim()?.takeIf { it.isNotEmpty() },
            isActive = true,
            updatedByAdminId = actor.id
        )
        fareConfigDao.insert(newConfig)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "PRICING_UPDATED",
                affectedRecord = "FareConfig (${vehicleType.name})",
                beforeValue = old?.let { "min=${it.minimumFareNgn}, base=${it.baseFareNgn}, km=${it.perKmFareNgn}, comm=${it.commissionPercent}%" },
                afterValue = "min=$minimumFareNgn, base=$baseFareNgn, km=$perKmFareNgn, comm=$commissionPercent%, promo=$promoDiscountPercent%"
            )
        )
    }
}
