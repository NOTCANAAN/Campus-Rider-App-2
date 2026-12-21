package com.example.data.local

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "users",
    indices = [Index(value = ["phone"], unique = true)]
)
data class UserEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val phone: String,
    val email: String? = null,
    val fullName: String,
    val passwordHash: String,
    val passwordSalt: String,
    val role: String, // RIDER, DRIVER, ADMIN
    val adminRole: String? = null, // SUPER_ADMIN, OPERATIONS_ADMIN, FINANCE_ADMIN, MAP_ADMIN, SUPPORT_ADMIN
    val customPermissionsCsv: String? = null, // Optional override permissions comma-separated
    val university: String,
    val studentIdNumber: String? = null,
    val idCardPhotoPath: String? = null,
    val idCardStatus: String = "NOT_UPLOADED", // NOT_UPLOADED, PENDING, APPROVED, REJECTED
    val idCardRejectionReason: String? = null,
    val profilePhotoPath: String? = null,
    val accountStatus: String = "ACTIVE", // ACTIVE, SUSPENDED, BANNED
    val suspensionReason: String? = null,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "driver_profiles",
    indices = [Index(value = ["userId"], unique = true)]
)
data class DriverProfileEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val userId: Long,
    val vehicleType: String, // KEKE, BIKE
    val plateNumber: String,
    val vehicleColor: String = "Purple / Black",
    val licenseDocumentPath: String? = null,
    val verificationStatus: String = "PENDING", // PENDING, APPROVED, REJECTED, SUSPENDED
    val isOnline: Boolean = false,
    val isCarryingPassenger: Boolean = false,
    val isFlagged: Boolean = false,
    val flagReason: String? = null,
    val currentLat: Double = 8.95597,
    val currentLng: Double = 7.69938,
    val ratingAvg: Double = 4.9,
    val ratingCount: Int = 0,
    val totalEarningsNgn: Double = 0.0,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "campus_locations")
data class CampusLocationEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val category: String, // LocationCategory name
    val description: String = "",
    val latitude: Double,
    val longitude: Double,
    val plusCode: String? = null,
    val verificationStatus: String = "APPROXIMATE", // VERIFIED, APPROXIMATE, UNVERIFIED
    val isPopular: Boolean = false,
    val isActive: Boolean = true,
    val osmSourceId: String? = null,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "campus_roads")
data class CampusRoadEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val roadType: String, // ROAD, FOOTWAY, JUNCTION
    val coordinatesJson: String, // encoded "lat,lng;lat,lng;..."
    val verificationStatus: String = "APPROXIMATE",
    val isActive: Boolean = true,
    val osmSourceId: String? = null,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "trips")
data class TripEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val riderId: Long,
    val driverId: Long? = null,
    val pickupLocationId: Long? = null,
    val dropoffLocationId: Long? = null,
    val pickupName: String,
    val pickupLat: Double,
    val pickupLng: Double,
    val dropoffName: String,
    val dropoffLat: Double,
    val dropoffLng: Double,
    val vehicleType: String, // KEKE, BIKE
    val status: String, // REQUESTED, ACCEPTED, ARRIVED, IN_PROGRESS, COMPLETED, CANCELLED
    val distanceMeters: Double,
    val durationSeconds: Double,
    val fareNgn: Double,
    val commissionNgn: Double,
    val driverEarningsNgn: Double,
    val isLiveOsrmRoute: Boolean = false,
    val riderRating: Int? = null,
    val riderReview: String? = null,
    val cancellationReason: String? = null,
    val cancelledByRole: String? = null,
    val isReported: Boolean = false,
    val recipientName: String? = null,
    val recipientPhone: String? = null,
    val parcelNote: String? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val startedAt: Long? = null,
    val completedAt: Long? = null
)

@Entity(tableName = "fare_configs")
data class FareConfigEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val vehicleType: String, // KEKE, BIKE
    val minimumFareNgn: Double,
    val baseFareNgn: Double,
    val perKmFareNgn: Double,
    val perMinuteFareNgn: Double,
    val commissionPercent: Double,
    val cancellationFeeNgn: Double,
    val promoDiscountPercent: Double = 0.0,
    val promoLabel: String? = null,
    val isActive: Boolean = true,
    val updatedByAdminId: Long? = null,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "transactions")
data class TransactionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val tripId: Long,
    val riderId: Long,
    val driverId: Long? = null,
    val amountNgn: Double,
    val commissionNgn: Double,
    val driverPayoutNgn: Double,
    val paymentMethod: String = "Campus Wallet / Cash",
    val status: String, // SUCCESSFUL, PENDING, FAILED, REFUNDED
    val referenceCode: String,
    val disputeNote: String? = null,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "complaints")
data class ComplaintEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val reporterUserId: Long,
    val againstUserId: Long? = null,
    val tripId: Long? = null,
    val category: String, // ComplaintCategory
    val description: String,
    val status: String = "OPEN", // OPEN, INVESTIGATING, ESCALATED, RESOLVED
    val assignedAdminId: Long? = null,
    val investigationNotes: String = "",
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "announcements")
data class AnnouncementEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val body: String,
    val type: String, // AnnouncementType
    val audience: String, // AnnouncementAudience
    val targetUserId: Long? = null,
    val createdByAdminId: Long,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "audit_logs")
data class AuditLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val actorUserId: Long?,
    val actorName: String,
    val action: String,
    val affectedRecord: String,
    val beforeValue: String? = null,
    val afterValue: String? = null,
    val createdAt: Long = System.currentTimeMillis()
)
