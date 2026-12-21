package com.example.data.repository

import com.example.data.local.AnnouncementDao
import com.example.data.local.AnnouncementEntity
import com.example.data.local.AuditLogDao
import com.example.data.local.AuditLogEntity
import com.example.data.local.ComplaintDao
import com.example.data.local.ComplaintEntity
import com.example.data.local.DriverProfileDao
import com.example.data.local.DriverProfileEntity
import com.example.data.local.TransactionDao
import com.example.data.local.TransactionEntity
import com.example.data.local.TripDao
import com.example.data.local.TripEntity
import com.example.data.local.UserDao
import com.example.data.local.UserEntity
import com.example.data.model.AccountStatus
import com.example.data.model.AdminPermission
import com.example.data.model.AdminRole
import com.example.data.model.AnnouncementAudience
import com.example.data.model.AnnouncementType
import com.example.data.model.ComplaintStatus
import com.example.data.model.DriverVerificationStatus
import com.example.data.model.IdCardStatus
import com.example.data.model.PaymentStatus
import com.example.data.model.TripStatus
import com.example.data.model.UserRole
import com.example.data.security.AdminRbac
import com.example.data.security.PasswordHasher
import kotlinx.coroutines.flow.Flow

class AdminRepository(
    private val userDao: UserDao,
    private val driverDao: DriverProfileDao,
    private val tripDao: TripDao,
    private val transactionDao: TransactionDao,
    private val complaintDao: ComplaintDao,
    private val announcementDao: AnnouncementDao,
    private val auditDao: AuditLogDao
) {
    val allUsers: Flow<List<UserEntity>> = userDao.observeAll()
    val allDrivers: Flow<List<DriverProfileEntity>> = driverDao.observeAll()
    val allTrips: Flow<List<TripEntity>> = tripDao.observeAll()
    val allTransactions: Flow<List<TransactionEntity>> = transactionDao.observeAll()
    val allComplaints: Flow<List<ComplaintEntity>> = complaintDao.observeAll()
    val allAnnouncements: Flow<List<AnnouncementEntity>> = announcementDao.observeAll()
    val recentAuditLogs: Flow<List<AuditLogEntity>> = auditDao.observeRecent()

    // ===== USER MANAGEMENT =====
    suspend fun setUserAccountStatus(
        actor: UserEntity,
        targetUserId: Long,
        status: AccountStatus,
        reason: String?
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_USERS)
        val target = userDao.getById(targetUserId) ?: error("User not found.")
        if (target.adminRole == AdminRole.SUPER_ADMIN.name && status != AccountStatus.ACTIVE) {
            error("Cannot suspend or ban a Super Administrator.")
        }
        val updated = target.copy(
            accountStatus = status.name,
            suspensionReason = reason?.trim()?.takeIf { it.isNotEmpty() }
        )
        userDao.update(updated)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "USER_STATUS_${status.name}",
                affectedRecord = "User #$targetUserId (${target.fullName})",
                beforeValue = target.accountStatus,
                afterValue = "${status.name}${reason?.let { " ($it)" }.orEmpty()}"
            )
        )
    }

    suspend fun deleteUserAccount(actor: UserEntity, targetUserId: Long): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_USERS)
        if (actor.id == targetUserId) error("You cannot delete your own account.")
        val target = userDao.getById(targetUserId) ?: error("User not found.")
        if (target.adminRole == AdminRole.SUPER_ADMIN.name) {
            error("Cannot delete a Super Administrator account.")
        }
        driverDao.deleteByUserId(targetUserId)
        userDao.deleteById(targetUserId)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "USER_DELETED",
                affectedRecord = "User #$targetUserId (${target.fullName}, ${target.phone})"
            )
        )
    }

    suspend fun resetUserPassword(
        actor: UserEntity,
        targetUserId: Long,
        newPassword: String
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_USERS)
        require(newPassword.length >= 6) { "New password must be at least 6 characters." }
        val target = userDao.getById(targetUserId) ?: error("User not found.")
        val hashed = PasswordHasher.hash(newPassword)
        userDao.update(target.copy(passwordHash = hashed.hashBase64, passwordSalt = hashed.saltBase64))
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "PASSWORD_RESET",
                affectedRecord = "User #$targetUserId (${target.fullName})"
            )
        )
    }

    suspend fun editUserBasicInfo(
        actor: UserEntity,
        targetUserId: Long,
        fullName: String,
        email: String?,
        university: String,
        studentId: String?
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_USERS)
        val target = userDao.getById(targetUserId) ?: error("User not found.")
        userDao.update(
            target.copy(
                fullName = fullName.trim().ifBlank { target.fullName },
                email = email?.trim()?.takeIf { it.isNotEmpty() },
                university = university.ifBlank { target.university },
                studentIdNumber = studentId?.trim()?.takeIf { it.isNotEmpty() }
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "USER_EDITED",
                affectedRecord = "User #$targetUserId",
                beforeValue = "${target.fullName} | ${target.university}",
                afterValue = "$fullName | $university"
            )
        )
    }

    suspend fun reviewStudentIdCard(
        actor: UserEntity,
        targetUserId: Long,
        status: IdCardStatus,
        reason: String?
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_USERS)
        val target = userDao.getById(targetUserId) ?: error("User not found.")
        if (target.idCardPhotoPath.isNullOrBlank() && status == IdCardStatus.APPROVED) {
            error("Student has not uploaded an ID card photo yet.")
        }
        val cleanReason = if (status == IdCardStatus.REJECTED) {
            reason?.trim()?.takeIf { it.isNotEmpty() } ?: "Please upload a clearer photo of your valid Student ID."
        } else null
        userDao.update(
            target.copy(
                idCardStatus = status.name,
                idCardRejectionReason = cleanReason
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "ID_CARD_${status.name}",
                affectedRecord = "User #$targetUserId (${target.fullName})",
                beforeValue = target.idCardStatus,
                afterValue = "${status.name}${cleanReason?.let { " ($it)" }.orEmpty()}"
            )
        )
    }

    // ===== DRIVER MANAGEMENT =====
    suspend fun updateDriverVerification(
        actor: UserEntity,
        driverUserId: Long,
        status: DriverVerificationStatus,
        note: String?
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_DRIVERS)
        val profile = driverDao.getByUserId(driverUserId) ?: error("Driver profile not found.")
        val updated = profile.copy(
            verificationStatus = status.name,
            isOnline = if (status == DriverVerificationStatus.APPROVED) profile.isOnline else false,
            updatedAt = System.currentTimeMillis()
        )
        driverDao.update(updated)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "DRIVER_${status.name}",
                affectedRecord = "Driver user #$driverUserId (${profile.plateNumber})",
                beforeValue = profile.verificationStatus,
                afterValue = "${status.name}${note?.let { " - $it" }.orEmpty()}"
            )
        )
    }

    suspend fun toggleDriverFlag(
        actor: UserEntity,
        driverUserId: Long,
        flagged: Boolean,
        reason: String?
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_DRIVERS)
        val profile = driverDao.getByUserId(driverUserId) ?: error("Driver profile not found.")
        driverDao.update(
            profile.copy(
                isFlagged = flagged,
                flagReason = if (flagged) reason?.trim()?.takeIf { it.isNotEmpty() } else null,
                updatedAt = System.currentTimeMillis()
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = if (flagged) "DRIVER_FLAGGED" else "DRIVER_UNFLAGGED",
                affectedRecord = "Driver user #$driverUserId",
                afterValue = reason
            )
        )
    }

    // ===== TRIP MANAGEMENT (never secretly alters historical records) =====
    suspend fun cancelTripAsAdmin(
        actor: UserEntity,
        tripId: Long,
        reason: String
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_TRIPS)
        val trip = tripDao.getById(tripId) ?: error("Trip not found.")
        if (trip.status == TripStatus.COMPLETED.name || trip.status == TripStatus.CANCELLED.name) {
            error("Trip is already finalized.")
        }
        tripDao.update(
            trip.copy(
                status = TripStatus.CANCELLED.name,
                cancellationReason = reason.trim().ifBlank { "Cancelled by admin" },
                cancelledByRole = actor.adminRole ?: "ADMIN"
            )
        )
        trip.driverId?.let { dId ->
            driverDao.getByUserId(dId)?.let { profile ->
                driverDao.update(profile.copy(isCarryingPassenger = false, updatedAt = System.currentTimeMillis()))
            }
        }
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "ADMIN_TRIP_CANCELLED",
                affectedRecord = "Trip #$tripId",
                beforeValue = trip.status,
                afterValue = "CANCELLED ($reason)"
            )
        )
    }

    // ===== PAYMENTS & REFUNDS =====
    suspend fun refundTransaction(
        actor: UserEntity,
        txId: Long,
        note: String
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_FINANCE)
        val tx = transactionDao.getById(txId) ?: error("Transaction not found.")
        if (tx.status == PaymentStatus.REFUNDED.name) error("Already refunded.")
        transactionDao.update(
            tx.copy(
                status = PaymentStatus.REFUNDED.name,
                disputeNote = note.trim().ifBlank { "Refunded by finance admin" }
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "TRANSACTION_REFUNDED",
                affectedRecord = "TX #${tx.referenceCode}",
                beforeValue = tx.status,
                afterValue = "REFUNDED (₦${tx.amountNgn.toInt()}) - $note"
            )
        )
    }

    // ===== COMPLAINTS =====
    suspend fun updateComplaint(
        actor: UserEntity,
        complaintId: Long,
        status: ComplaintStatus,
        note: String,
        assignToMe: Boolean
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_COMPLAINTS)
        val existing = complaintDao.getById(complaintId) ?: error("Complaint not found.")
        val appendedNotes = buildString {
            if (existing.investigationNotes.isNotBlank()) appendLine(existing.investigationNotes)
            if (note.isNotBlank()) append("[${actor.fullName} • ${status.label}] $note")
        }.trim()
        complaintDao.update(
            existing.copy(
                status = status.name,
                assignedAdminId = if (assignToMe) actor.id else existing.assignedAdminId,
                investigationNotes = appendedNotes,
                updatedAt = System.currentTimeMillis()
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "COMPLAINT_${status.name}",
                affectedRecord = "Complaint #$complaintId",
                beforeValue = existing.status,
                afterValue = status.name
            )
        )
    }

    // ===== ANNOUNCEMENTS =====
    suspend fun broadcastAnnouncement(
        actor: UserEntity,
        title: String,
        body: String,
        type: AnnouncementType,
        audience: AnnouncementAudience
    ): Result<Long> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.SEND_ANNOUNCEMENTS)
        require(title.isNotBlank() && body.isNotBlank()) { "Title and message are required." }
        val id = announcementDao.insert(
            AnnouncementEntity(
                title = title.trim(),
                body = body.trim(),
                type = type.name,
                audience = audience.name,
                createdByAdminId = actor.id
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "ANNOUNCEMENT_SENT",
                affectedRecord = "Announcement #$id (${audience.label})",
                afterValue = title.trim()
            )
        )
        id
    }

    // ===== ADMIN ACCOUNTS & CUSTOM PERMISSIONS (SUPER ADMIN ONLY) =====
    suspend fun createAdminAccount(
        actor: UserEntity,
        fullName: String,
        phoneRaw: String,
        email: String?,
        password: String,
        adminRole: AdminRole,
        customPermissions: Set<AdminPermission>
    ): Result<Long> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_ADMINS)
        val digits = phoneRaw.filter { it.isDigit() }
        val phone = when {
            digits.startsWith("234") && digits.length == 13 -> "0${digits.substring(3)}"
            digits.startsWith("0") && digits.length == 11 -> digits
            else -> digits
        }
        require(fullName.isNotBlank()) { "Full name is required." }
        require(phone.length >= 10) { "Valid phone number required." }
        require(password.length >= 8) { "Admin password must be at least 8 characters." }
        if (userDao.getByPhone(phone) != null) error("Phone number is already registered.")
        val hashed = PasswordHasher.hash(password)
        val permsCsv = if (adminRole == AdminRole.SUPER_ADMIN) {
            null
        } else {
            customPermissions.joinToString(",") { it.name }.ifEmpty { null }
        }
        val id = userDao.insert(
            UserEntity(
                phone = phone,
                email = email?.trim()?.takeIf { it.isNotEmpty() },
                fullName = fullName.trim(),
                passwordHash = hashed.hashBase64,
                passwordSalt = hashed.saltBase64,
                role = UserRole.ADMIN.name,
                adminRole = adminRole.name,
                customPermissionsCsv = permsCsv,
                university = "Bingham University, Karu"
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "ADMIN_CREATED",
                affectedRecord = "Admin #$id (${fullName.trim()}, ${adminRole.name})",
                afterValue = permsCsv ?: "DEFAULT"
            )
        )
        id
    }

    suspend fun updateAdminPermissions(
        actor: UserEntity,
        targetAdminId: Long,
        adminRole: AdminRole,
        permissions: Set<AdminPermission>
    ): Result<Unit> = runCatching {
        AdminRbac.requirePermission(actor, AdminPermission.MANAGE_ADMINS)
        val target = userDao.getById(targetAdminId) ?: error("Admin not found.")
        val permsCsv = if (adminRole == AdminRole.SUPER_ADMIN) null else permissions.joinToString(",") { it.name }
        userDao.update(target.copy(adminRole = adminRole.name, customPermissionsCsv = permsCsv))
        auditDao.insert(
            AuditLogEntity(
                actorUserId = actor.id,
                actorName = actor.fullName,
                action = "ADMIN_PERMISSIONS_UPDATED",
                affectedRecord = "Admin #$targetAdminId (${target.fullName})",
                beforeValue = "${target.adminRole}:${target.customPermissionsCsv ?: "DEFAULT"}",
                afterValue = "${adminRole.name}:${permsCsv ?: "DEFAULT"}"
            )
        )
    }
}
