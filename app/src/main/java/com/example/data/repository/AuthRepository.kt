package com.example.data.repository

import com.example.data.local.AuditLogDao
import com.example.data.local.AuditLogEntity
import com.example.data.local.DriverProfileDao
import com.example.data.local.DriverProfileEntity
import com.example.data.local.SessionPreferences
import com.example.data.local.UserDao
import com.example.data.local.UserEntity
import com.example.data.model.AccountStatus
import com.example.data.model.AdminRole
import com.example.data.model.DriverVerificationStatus
import com.example.data.model.IdCardStatus
import com.example.data.model.UserRole
import com.example.data.model.VehicleType
import com.example.data.security.PasswordHasher
import kotlinx.coroutines.flow.Flow

class AuthRepository(
    private val userDao: UserDao,
    private val driverDao: DriverProfileDao,
    private val auditDao: AuditLogDao,
    private val prefs: SessionPreferences
) {
    val activeUserId: Flow<Long?> = prefs.activeUserIdFlow
    val superAdminCount: Flow<Int> = userDao.observeSuperAdminCount()

    fun observeUser(id: Long): Flow<UserEntity?> = userDao.observeById(id)

    suspend fun normalizePhone(raw: String): String {
        var digits = raw.filter { it.isDigit() }
        if (digits.startsWith("234") && digits.length >= 13) digits = digits.substring(3)
        while (digits.startsWith("00")) digits = digits.substring(1)
        if (digits.length == 10) digits = "0$digits"
        return digits
    }

    suspend fun login(phoneRaw: String, password: String): Result<UserEntity> = runCatching {
        val phone = normalizePhone(phoneRaw)
        require(phone.length >= 10) { "Enter a valid phone number." }
        require(password.isNotBlank()) { "Enter your password." }

        val user = userDao.getByPhone(phone)
        if (user == null || !PasswordHasher.verify(password, user.passwordHash, user.passwordSalt)) {
            auditDao.insert(
                AuditLogEntity(
                    actorUserId = user?.id,
                    actorName = user?.fullName ?: phone,
                    action = "LOGIN_FAILED",
                    affectedRecord = "User phone=$phone"
                )
            )
            error("Invalid phone number or password.")
        }

        if (user.accountStatus == AccountStatus.BANNED.name) {
            error("This account is permanently banned. Contact Campus Rider Admin.")
        }
        if (user.accountStatus == AccountStatus.SUSPENDED.name) {
            error("This account is temporarily suspended${user.suspensionReason?.let { ": $it" } ?: "."}")
        }

        prefs.setActiveUserId(user.id)
        if (user.role == UserRole.ADMIN.name) {
            auditDao.insert(
                AuditLogEntity(
                    actorUserId = user.id,
                    actorName = user.fullName,
                    action = "ADMIN_LOGIN",
                    affectedRecord = "Admin role=${user.adminRole}"
                )
            )
        }
        user
    }

    suspend fun signUp(
        fullName: String,
        phoneRaw: String,
        emailOptional: String?,
        password: String,
        role: UserRole,
        university: String,
        studentIdNumber: String?,
        vehicleType: VehicleType? = null,
        plateNumber: String? = null,
        idCardPath: String? = null,
        profilePhotoPath: String? = null
    ): Result<UserEntity> = runCatching {
        val cleanName = fullName.trim()
        val phone = normalizePhone(phoneRaw)
        val cleanEmail = emailOptional?.trim()?.takeIf { it.isNotEmpty() }

        require(cleanName.length >= 2) { "Please enter your full name." }
        require(phone.length >= 10) { "Please enter a valid Nigerian phone number." }
        require(password.length >= 6) { "Password must be at least 6 characters." }
        require(university.isNotBlank()) { "Please select your private university." }
        if (cleanEmail != null) {
            require("@" in cleanEmail && "." in cleanEmail) { "Please enter a valid optional email." }
        }
        require(role != UserRole.ADMIN) { "Use the Admin setup flow to claim administrator access." }
        if (userDao.getByPhone(phone) != null) {
            error("An account with this phone number already exists.")
        }
        if (role == UserRole.DRIVER) {
            require(!plateNumber.isNullOrBlank()) { "Drivers must enter their vehicle plate number." }
        }

        val hashed = PasswordHasher.hash(password)
        val user = UserEntity(
            phone = phone,
            email = cleanEmail,
            fullName = cleanName,
            passwordHash = hashed.hashBase64,
            passwordSalt = hashed.saltBase64,
            role = role.name,
            university = university,
            studentIdNumber = studentIdNumber?.trim()?.takeIf { it.isNotEmpty() },
            idCardPhotoPath = idCardPath,
            idCardStatus = if (idCardPath != null) IdCardStatus.PENDING.name else IdCardStatus.NOT_UPLOADED.name,
            idCardRejectionReason = null,
            profilePhotoPath = profilePhotoPath
        )
        val id = userDao.insert(user)
        val saved = user.copy(id = id)

        if (role == UserRole.DRIVER) {
            driverDao.insertOrReplace(
                DriverProfileEntity(
                    userId = id,
                    vehicleType = (vehicleType ?: VehicleType.KEKE).name,
                    plateNumber = plateNumber!!.trim().uppercase(),
                    verificationStatus = DriverVerificationStatus.PENDING.name,
                    isOnline = false
                )
            )
        }

        auditDao.insert(
            AuditLogEntity(
                actorUserId = id,
                actorName = cleanName,
                action = "USER_REGISTERED",
                affectedRecord = "User #$id (${role.name}, $university)"
            )
        )
        prefs.setActiveUserId(id)
        saved
    }

    /**
     * One-time first-run Super Admin claim flow (zero hardcoded passwords in source code).
     * Automatically locks itself once a Super Admin exists in the database.
     */
    suspend fun claimInitialSuperAdmin(
        fullName: String,
        phoneRaw: String,
        emailOptional: String?,
        password: String
    ): Result<UserEntity> = runCatching {
        if (userDao.countSuperAdmins() > 0) {
            error("Super Administrator is already claimed. Sign in with your admin credentials.")
        }
        val cleanName = fullName.trim()
        val phone = normalizePhone(phoneRaw)
        require(cleanName.length >= 2) { "Enter administrator full name." }
        require(phone.length >= 10) { "Enter a valid administrator phone number." }
        require(password.length >= 8) { "Admin password must be at least 8 characters." }
        if (userDao.getByPhone(phone) != null) {
            error("Phone number already registered. Choose a unique admin phone number.")
        }

        val hashed = PasswordHasher.hash(password)
        val admin = UserEntity(
            phone = phone,
            email = emailOptional?.trim()?.takeIf { it.isNotEmpty() },
            fullName = cleanName,
            passwordHash = hashed.hashBase64,
            passwordSalt = hashed.saltBase64,
            role = UserRole.ADMIN.name,
            adminRole = AdminRole.SUPER_ADMIN.name,
            university = "Bingham University, Karu"
        )
        val id = userDao.insert(admin)
        val saved = admin.copy(id = id)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = id,
                actorName = cleanName,
                action = "SUPER_ADMIN_CLAIMED",
                affectedRecord = "Admin #$id ($phone)"
            )
        )
        prefs.setActiveUserId(id)
        saved
    }

    suspend fun logout() {
        prefs.setActiveUserId(null)
    }

    suspend fun updateProfilePhoto(userId: Long, photoPath: String): Result<UserEntity> = runCatching {
        val current = userDao.getById(userId) ?: error("User not found.")
        val updated = current.copy(profilePhotoPath = photoPath)
        userDao.update(updated)
        updated
    }

    suspend fun updateStudentIdCard(
        userId: Long,
        photoPath: String,
        studentIdNumber: String?
    ): Result<UserEntity> = runCatching {
        val current = userDao.getById(userId) ?: error("User not found.")
        val updated = current.copy(
            idCardPhotoPath = photoPath,
            idCardStatus = IdCardStatus.PENDING.name,
            idCardRejectionReason = null,
            studentIdNumber = studentIdNumber?.trim()?.takeIf { it.isNotEmpty() } ?: current.studentIdNumber
        )
        userDao.update(updated)
        updated
    }

    suspend fun updateProfileDetails(
        userId: Long,
        fullName: String,
        emailOptional: String?,
        university: String
    ): Result<UserEntity> = runCatching {
        val current = userDao.getById(userId) ?: error("User not found.")
        val cleanEmail = emailOptional?.trim()?.takeIf { it.isNotEmpty() }
        val updated = current.copy(
            fullName = fullName.trim().ifBlank { current.fullName },
            email = cleanEmail,
            university = university.ifBlank { current.university }
        )
        userDao.update(updated)
        updated
    }

    suspend fun changePassword(
        userId: Long,
        currentPassword: String,
        newPassword: String
    ): Result<Unit> = runCatching {
        val current = userDao.getById(userId) ?: error("User not found.")
        require(PasswordHasher.verify(currentPassword, current.passwordHash, current.passwordSalt)) {
            "Current password is incorrect."
        }
        require(newPassword.length >= 6) { "New password must be at least 6 characters." }
        require(newPassword != currentPassword) { "Choose a different password than your current one." }
        val hashed = PasswordHasher.hash(newPassword)
        userDao.update(
            current.copy(
                passwordHash = hashed.hashBase64,
                passwordSalt = hashed.saltBase64
            )
        )
        auditDao.insert(
            AuditLogEntity(
                actorUserId = userId,
                actorName = current.fullName,
                action = "PASSWORD_CHANGED",
                affectedRecord = "User #$userId"
            )
        )
    }

    suspend fun deleteAccount(
        userId: Long,
        currentPassword: String
    ): Result<Unit> = runCatching {
        val current = userDao.getById(userId) ?: error("User not found.")
        require(currentPassword.isNotBlank()) { "Enter your password to confirm deletion." }
        require(PasswordHasher.verify(currentPassword, current.passwordHash, current.passwordSalt)) {
            "Incorrect password. Account was not deleted."
        }
        if (current.role == UserRole.ADMIN.name &&
            current.adminRole == AdminRole.SUPER_ADMIN.name &&
            userDao.countSuperAdmins() <= 1
        ) {
            error("Cannot delete the only Super Administrator account.")
        }

        if (current.role == UserRole.DRIVER.name) {
            driverDao.deleteByUserId(userId)
        }
        userDao.deleteById(userId)
        auditDao.insert(
            AuditLogEntity(
                actorUserId = null,
                actorName = current.fullName,
                action = "ACCOUNT_DELETED_BY_USER",
                affectedRecord = "User #$userId (${current.role}, ${current.phone})"
            )
        )
        prefs.setActiveUserId(null)
    }
}
