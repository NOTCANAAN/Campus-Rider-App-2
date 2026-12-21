package com.example.data.repository

import com.example.data.local.AnnouncementDao
import com.example.data.local.ComplaintDao
import com.example.data.local.ComplaintEntity
import com.example.data.local.DriverProfileDao
import com.example.data.local.DriverProfileEntity
import com.example.data.local.TransactionDao
import com.example.data.local.TransactionEntity
import com.example.data.local.TripDao
import com.example.data.local.TripEntity
import com.example.data.local.UserDao
import com.example.data.model.ComplaintCategory
import com.example.data.model.DriverVerificationStatus
import com.example.data.model.FareEstimate
import com.example.data.model.IdCardStatus
import com.example.data.model.PaymentStatus
import com.example.data.model.RouteResult
import com.example.data.model.TripStatus
import kotlinx.coroutines.flow.Flow
import java.util.UUID

class RideRepository(
    private val tripDao: TripDao,
    private val driverDao: DriverProfileDao,
    private val userDao: UserDao,
    private val transactionDao: TransactionDao,
    private val complaintDao: ComplaintDao,
    private val announcementDao: AnnouncementDao
) {
    val allTrips: Flow<List<TripEntity>> = tripDao.observeAll()
    val openRequests: Flow<List<TripEntity>> = tripDao.observeOpenRequests()
    val allDrivers: Flow<List<DriverProfileEntity>> = driverDao.observeAll()
    val announcements = announcementDao.observeAll()

    fun observeRiderTrips(riderId: Long): Flow<List<TripEntity>> = tripDao.observeByRider(riderId)
    fun observeDriverTrips(driverId: Long): Flow<List<TripEntity>> = tripDao.observeByDriver(driverId)
    fun observeDriverProfile(userId: Long): Flow<DriverProfileEntity?> = driverDao.observeByUserId(userId)

    suspend fun bookRide(
        riderId: Long,
        pickupId: Long?,
        pickupName: String,
        pickupLat: Double,
        pickupLng: Double,
        dropoffId: Long?,
        dropoffName: String,
        dropoffLat: Double,
        dropoffLng: Double,
        route: RouteResult,
        estimate: FareEstimate,
        recipientName: String? = null,
        recipientPhone: String? = null,
        parcelNote: String? = null
    ): Result<TripEntity> = runCatching {
        val rider = userDao.getById(riderId) ?: error("Rider account not found.")
        if (rider.idCardPhotoPath.isNullOrBlank()) {
            error("Please upload your student ID card photo before booking a ride.")
        }
        if (rider.idCardStatus != IdCardStatus.APPROVED.name) {
            when (rider.idCardStatus) {
                IdCardStatus.REJECTED.name -> error("Your Student ID card was rejected. Please re-upload a clear photo for Admin review.")
                else -> error("Your Student ID card is awaiting Admin approval before you can book rides.")
            }
        }
        val trip = TripEntity(
            riderId = riderId,
            pickupLocationId = pickupId,
            pickupName = pickupName,
            pickupLat = pickupLat,
            pickupLng = pickupLng,
            dropoffLocationId = dropoffId,
            dropoffName = dropoffName,
            dropoffLat = dropoffLat,
            dropoffLng = dropoffLng,
            vehicleType = estimate.vehicleType.name,
            status = TripStatus.REQUESTED.name,
            distanceMeters = route.distanceMeters,
            durationSeconds = route.durationSeconds,
            fareNgn = estimate.totalFareNgn,
            commissionNgn = estimate.commissionNgn,
            driverEarningsNgn = estimate.driverPayoutNgn,
            isLiveOsrmRoute = route.isLiveOsrm,
            recipientName = recipientName?.trim()?.takeIf { it.isNotEmpty() },
            recipientPhone = recipientPhone?.trim()?.takeIf { it.isNotEmpty() },
            parcelNote = parcelNote?.trim()?.takeIf { it.isNotEmpty() }
        )
        val id = tripDao.insert(trip)
        val saved = trip.copy(id = id)

        transactionDao.insert(
            TransactionEntity(
                tripId = id,
                riderId = riderId,
                amountNgn = estimate.totalFareNgn,
                commissionNgn = estimate.commissionNgn,
                driverPayoutNgn = estimate.driverPayoutNgn,
                status = PaymentStatus.PENDING.name,
                referenceCode = "CR-${UUID.randomUUID().toString().take(8).uppercase()}"
            )
        )
        saved
    }

    suspend fun setDriverOnline(userId: Long, online: Boolean): Result<Unit> = runCatching {
        val profile = driverDao.getByUserId(userId) ?: error("Driver profile not found.")
        if (online && profile.verificationStatus != DriverVerificationStatus.APPROVED.name) {
            error("Your driver account is ${profile.verificationStatus.lowercase()}. Wait for Admin approval to go online.")
        }
        driverDao.update(profile.copy(isOnline = online, updatedAt = System.currentTimeMillis()))
    }

    suspend fun updateDriverPosition(userId: Long, lat: Double, lng: Double) {
        val profile = driverDao.getByUserId(userId) ?: return
        driverDao.update(profile.copy(currentLat = lat, currentLng = lng, updatedAt = System.currentTimeMillis()))
    }

    suspend fun updateDriverVehicle(
        userId: Long,
        vehicleType: String,
        plateNumber: String,
        color: String
    ): Result<Unit> = runCatching {
        val profile = driverDao.getByUserId(userId) ?: error("Driver profile not found.")
        driverDao.update(
            profile.copy(
                vehicleType = vehicleType,
                plateNumber = plateNumber.trim().uppercase(),
                vehicleColor = color.trim().ifBlank { profile.vehicleColor },
                updatedAt = System.currentTimeMillis()
            )
        )
    }

    suspend fun acceptTrip(tripId: Long, driverUserId: Long): Result<Unit> = runCatching {
        val profile = driverDao.getByUserId(driverUserId) ?: error("Driver profile missing.")
        if (profile.verificationStatus != DriverVerificationStatus.APPROVED.name) {
            error("Driver approval required before accepting rides.")
        }
        val trip = tripDao.getById(tripId) ?: error("Trip not found.")
        if (trip.status != TripStatus.REQUESTED.name) error("Trip is no longer available.")
        tripDao.update(trip.copy(driverId = driverUserId, status = TripStatus.ACCEPTED.name))
        driverDao.update(profile.copy(isCarryingPassenger = true, updatedAt = System.currentTimeMillis()))
    }

    suspend fun advanceTripStatus(tripId: Long, driverUserId: Long, nextStatus: TripStatus): Result<Unit> = runCatching {
        val trip = tripDao.getById(tripId) ?: error("Trip not found.")
        if (trip.driverId != driverUserId) error("You are not assigned to this trip.")
        val now = System.currentTimeMillis()
        val updated = when (nextStatus) {
            TripStatus.ARRIVED -> trip.copy(status = TripStatus.ARRIVED.name)
            TripStatus.IN_PROGRESS -> trip.copy(status = TripStatus.IN_PROGRESS.name, startedAt = now)
            TripStatus.COMPLETED -> trip.copy(status = TripStatus.COMPLETED.name, completedAt = now)
            else -> trip.copy(status = nextStatus.name)
        }
        tripDao.update(updated)

        if (nextStatus == TripStatus.COMPLETED) {
            val profile = driverDao.getByUserId(driverUserId)
            if (profile != null) {
                driverDao.update(
                    profile.copy(
                        isCarryingPassenger = false,
                        totalEarningsNgn = profile.totalEarningsNgn + trip.driverEarningsNgn,
                        updatedAt = now
                    )
                )
            }
            // Mark matching payment successful
            transactionDao.insert(
                TransactionEntity(
                    tripId = trip.id,
                    riderId = trip.riderId,
                    driverId = driverUserId,
                    amountNgn = trip.fareNgn,
                    commissionNgn = trip.commissionNgn,
                    driverPayoutNgn = trip.driverEarningsNgn,
                    status = PaymentStatus.SUCCESSFUL.name,
                    referenceCode = "CR-PAY-${trip.id}-${now.toString().takeLast(5)}"
                )
            )
        }
    }

    suspend fun cancelTripByRider(tripId: Long, riderId: Long, reason: String): Result<Unit> = runCatching {
        val trip = tripDao.getById(tripId) ?: error("Trip not found.")
        if (trip.riderId != riderId) error("Not authorized to cancel this trip.")
        if (trip.status == TripStatus.COMPLETED.name || trip.status == TripStatus.CANCELLED.name) {
            error("Trip is already finalized.")
        }
        tripDao.update(
            trip.copy(
                status = TripStatus.CANCELLED.name,
                cancellationReason = reason.ifBlank { "Cancelled by rider" },
                cancelledByRole = "RIDER"
            )
        )
        trip.driverId?.let { dId ->
            driverDao.getByUserId(dId)?.let { profile ->
                driverDao.update(profile.copy(isCarryingPassenger = false, updatedAt = System.currentTimeMillis()))
            }
        }
    }

    suspend fun rateTrip(tripId: Long, riderId: Long, rating: Int, review: String): Result<Unit> = runCatching {
        val trip = tripDao.getById(tripId) ?: error("Trip not found.")
        if (trip.riderId != riderId) error("Cannot rate another user's trip.")
        val clamped = rating.coerceIn(1, 5)
        tripDao.update(trip.copy(riderRating = clamped, riderReview = review.trim().takeIf { it.isNotEmpty() }))
        trip.driverId?.let { driverId ->
            driverDao.getByUserId(driverId)?.let { profile ->
                val newCount = profile.ratingCount + 1
                val newAvg = ((profile.ratingAvg * profile.ratingCount) + clamped) / newCount
                driverDao.update(profile.copy(ratingAvg = newAvg, ratingCount = newCount))
            }
        }
    }

    suspend fun submitComplaint(
        reporterId: Long,
        againstUserId: Long?,
        tripId: Long?,
        category: ComplaintCategory,
        description: String
    ): Result<Long> = runCatching {
        require(description.trim().length >= 5) { "Please describe the issue briefly." }
        if (tripId != null) {
            tripDao.getById(tripId)?.let { trip ->
                tripDao.update(trip.copy(isReported = true))
            }
        }
        complaintDao.insert(
            ComplaintEntity(
                reporterUserId = reporterId,
                againstUserId = againstUserId,
                tripId = tripId,
                category = category.name,
                description = description.trim()
            )
        )
    }
}
