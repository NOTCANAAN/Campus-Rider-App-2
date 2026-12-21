package com.example.ui.viewmodel

import android.app.Application
import android.content.Intent
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.CampusRiderApp
import com.example.data.local.AnnouncementEntity
import com.example.data.local.AuditLogEntity
import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadEntity
import com.example.data.local.ComplaintEntity
import com.example.data.local.CsvExporter
import com.example.data.local.DriverProfileEntity
import com.example.data.local.FareConfigEntity
import com.example.data.local.MediaStorageHelper
import com.example.data.local.TransactionEntity
import com.example.data.local.TripEntity
import com.example.data.local.UserEntity
import com.example.data.model.AccountSettingsState
import com.example.data.model.AccountStatus
import com.example.data.model.AdminDashboardStats
import com.example.data.model.AdminPermission
import com.example.data.model.AdminRole
import com.example.data.model.AnnouncementAudience
import com.example.data.model.AnnouncementType
import com.example.data.model.ComplaintCategory
import com.example.data.model.ComplaintStatus
import com.example.data.model.DriverVerificationStatus
import com.example.data.model.FareEstimate
import com.example.data.model.IdCardStatus
import com.example.data.model.LatLngPoint
import com.example.data.model.MapLayerStyle
import com.example.data.model.PaymentStatus
import com.example.data.model.PreferredPaymentMethod
import com.example.data.model.RouteMode
import com.example.data.model.RouteResult
import com.example.data.model.TripStatus
import com.example.data.model.UiNotice
import com.example.data.model.UserRole
import com.example.data.model.VehicleType
import com.example.data.security.AdminRbac
import kotlinx.coroutines.flow.MutableStateFlow
import java.security.SecureRandom
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
class CampusRiderViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as CampusRiderApp
    private val authRepo = app.authRepository
    private val campusRepo = app.campusRepository
    private val rideRepo = app.rideRepository
    private val adminRepo = app.adminRepository
    private val routingService = app.routingService
    private val prefs = app.sessionPreferences

    private val _notice = MutableStateFlow<UiNotice?>(null)
    val notice: StateFlow<UiNotice?> = _notice.asStateFlow()

    private val _isBusy = MutableStateFlow(false)
    val isBusy: StateFlow<Boolean> = _isBusy.asStateFlow()

    val darkMode: StateFlow<Boolean> = prefs.darkModeFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), true)

    val lowBandwidthMap: StateFlow<Boolean> = prefs.lowBandwidthMapFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), true)

    val accountSettings: StateFlow<AccountSettingsState> = prefs.accountSettingsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), AccountSettingsState())

    val superAdminCount: StateFlow<Int> = authRepo.superAdminCount
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val currentUser: StateFlow<UserEntity?> = authRepo.activeUserId
        .flatMapLatest { id -> if (id != null) authRepo.observeUser(id) else flowOf(null) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val activeLocations: StateFlow<List<CampusLocationEntity>> = campusRepo.activeLocations
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allLocations: StateFlow<List<CampusLocationEntity>> = campusRepo.allLocations
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val activeRoads: StateFlow<List<CampusRoadEntity>> = campusRepo.activeRoads
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allRoads: StateFlow<List<CampusRoadEntity>> = campusRepo.allRoads
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val activeFares: StateFlow<List<FareConfigEntity>> = campusRepo.activeFares
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val fareHistory: StateFlow<List<FareConfigEntity>> = campusRepo.fareHistory
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allUsers: StateFlow<List<UserEntity>> = adminRepo.allUsers
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allDrivers: StateFlow<List<DriverProfileEntity>> = adminRepo.allDrivers
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allTrips: StateFlow<List<TripEntity>> = adminRepo.allTrips
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val openTripRequests: StateFlow<List<TripEntity>> = rideRepo.openRequests
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allTransactions: StateFlow<List<TransactionEntity>> = adminRepo.allTransactions
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allComplaints: StateFlow<List<ComplaintEntity>> = adminRepo.allComplaints
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allAnnouncements: StateFlow<List<AnnouncementEntity>> = adminRepo.allAnnouncements
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val auditLogs: StateFlow<List<AuditLogEntity>> = adminRepo.recentAuditLogs
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val currentDriverProfile: StateFlow<DriverProfileEntity?> = currentUser
        .flatMapLatest { user ->
            if (user?.role == UserRole.DRIVER.name) rideRepo.observeDriverProfile(user.id) else flowOf(null)
        }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    // Rider booking & routing state
    private val _pickup = MutableStateFlow<CampusLocationEntity?>(null)
    val pickup: StateFlow<CampusLocationEntity?> = _pickup.asStateFlow()

    private val _dropoff = MutableStateFlow<CampusLocationEntity?>(null)
    val dropoff: StateFlow<CampusLocationEntity?> = _dropoff.asStateFlow()

    private val _selectedVehicle = MutableStateFlow(VehicleType.KEKE)
    val selectedVehicle: StateFlow<VehicleType> = _selectedVehicle.asStateFlow()

    private val _routeMode = MutableStateFlow(RouteMode.DRIVING)
    val routeMode: StateFlow<RouteMode> = _routeMode.asStateFlow()

    private val _mapLayerStyle = MutableStateFlow(MapLayerStyle.STREET)
    val mapLayerStyle: StateFlow<MapLayerStyle> = _mapLayerStyle.asStateFlow()

    private val _activeRoute = MutableStateFlow<RouteResult?>(null)
    val activeRoute: StateFlow<RouteResult?> = _activeRoute.asStateFlow()

    private val _userGps = MutableStateFlow<LatLngPoint?>(null)
    val userGps: StateFlow<LatLngPoint?> = _userGps.asStateFlow()

    private val _isRouting = MutableStateFlow(false)
    val isRouting: StateFlow<Boolean> = _isRouting.asStateFlow()

    val currentFareEstimate: StateFlow<FareEstimate?> = combine(
        _activeRoute,
        _selectedVehicle,
        activeFares
    ) { route, vehicle, fares ->
        if (route == null) null else {
            val config = fares.firstOrNull { it.vehicleType == vehicle.name }
            campusRepo.calculateFareEstimate(vehicle, route.distanceMeters, route.durationSeconds, config)
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val adminDashboardStats: StateFlow<AdminDashboardStats> = combine(
        allUsers,
        allDrivers,
        allTrips,
        allTransactions,
        allComplaints
    ) { users, drivers, trips, txs, complaints ->
        val dayFmt = SimpleDateFormat("EEE", Locale.US)
        val now = System.currentTimeMillis()
        val dayMs = 86_400_000L
        val last5Days = (4 downTo 0).map { offset ->
            val start = now - ((offset + 1) * dayMs)
            val end = now - (offset * dayMs)
            Triple(dayFmt.format(Date(end)), start, end)
        }

        val successfulTxs = txs.filter { it.status == PaymentStatus.SUCCESSFUL.name }
        val completed = trips.count { it.status == TripStatus.COMPLETED.name }
        val cancelled = trips.count { it.status == TripStatus.CANCELLED.name }
        val active = trips.count {
            it.status in setOf(
                TripStatus.REQUESTED.name,
                TripStatus.ACCEPTED.name,
                TripStatus.ARRIVED.name,
                TripStatus.IN_PROGRESS.name
            )
        }
        val approvedDrivers = drivers.count { it.verificationStatus == DriverVerificationStatus.APPROVED.name }
        val onlineDrivers = drivers.count { it.isOnline }
        val pendingApps = drivers.count { it.verificationStatus == DriverVerificationStatus.PENDING.name }
        val pendingIds = users.count {
            it.role == UserRole.RIDER.name &&
                !it.idCardPhotoPath.isNullOrBlank() &&
                it.idCardStatus == IdCardStatus.PENDING.name
        }
        val openComplaints = complaints.count {
            it.status == ComplaintStatus.OPEN.name || it.status == ComplaintStatus.INVESTIGATING.name || it.status == ComplaintStatus.ESCALATED.name
        }

        AdminDashboardStats(
            totalUsers = users.size,
            totalDrivers = drivers.size,
            verifiedDrivers = approvedDrivers,
            unverifiedDrivers = (drivers.size - approvedDrivers).coerceAtLeast(0),
            activeOnlineDrivers = onlineDrivers,
            activeTrips = active,
            completedTrips = completed,
            cancelledTrips = cancelled,
            totalRevenueNgn = successfulTxs.sumOf { it.amountNgn },
            platformCommissionsNgn = successfulTxs.sumOf { it.commissionNgn },
            pendingDriverApplications = pendingApps,
            pendingIdApprovals = pendingIds,
            pendingComplaints = openComplaints,
            dailyTripsSeries = last5Days.map { (lbl, s, e) -> lbl to trips.count { it.createdAt in s..e } },
            revenueSeries = last5Days.map { (lbl, s, e) -> lbl to successfulTxs.filter { it.createdAt in s..e }.sumOf { it.amountNgn } },
            registrationSeries = last5Days.map { (lbl, s, e) -> lbl to users.count { it.createdAt in s..e } },
            cancellationRatePercent = if (trips.isNotEmpty()) (cancelled * 100.0 / trips.size) else 0.0,
            driverUtilizationPercent = if (approvedDrivers > 0) (onlineDrivers * 100.0 / approvedDrivers) else 0.0
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), AdminDashboardStats())

    init {
        viewModelScope.launch {
            campusRepo.ensureSeeded()
        }
    }

    fun clearNotice() {
        _notice.value = null
    }

    fun postNotice(notice: UiNotice) {
        _notice.value = notice
    }

    fun toggleDarkMode() {
        viewModelScope.launch { prefs.setDarkMode(!darkMode.value) }
    }

    fun toggleLowBandwidthMap() {
        viewModelScope.launch { prefs.setLowBandwidthMap(!lowBandwidthMap.value) }
    }

    fun updateUserGps(point: LatLngPoint) {
        _userGps.value = point
        val user = currentUser.value
        if (user?.role == UserRole.DRIVER.name) {
            viewModelScope.launch {
                rideRepo.updateDriverPosition(user.id, point.latitude, point.longitude)
            }
        }
    }

    // ===== AUTH =====
    fun login(phone: String, password: String) {
        viewModelScope.launch {
            _isBusy.value = true
            authRepo.login(phone, password)
                .onSuccess { _notice.value = UiNotice.Success("Welcome back, ${it.fullName}!") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Sign in failed.") }
            _isBusy.value = false
        }
    }

    fun signUp(
        fullName: String,
        phone: String,
        emailOptional: String?,
        password: String,
        role: UserRole,
        university: String,
        studentIdNumber: String?,
        vehicleType: VehicleType?,
        plateNumber: String?,
        idCardUri: Uri?,
        profilePhotoUri: Uri?
    ) {
        viewModelScope.launch {
            _isBusy.value = true
            val idPath = idCardUri?.let { MediaStorageHelper.savePickedImage(app, it, "student_id").getOrNull() }
            val avatarPath = profilePhotoUri?.let { MediaStorageHelper.savePickedImage(app, it, "avatar").getOrNull() }

            authRepo.signUp(
                fullName = fullName,
                phoneRaw = phone,
                emailOptional = emailOptional,
                password = password,
                role = role,
                university = university,
                studentIdNumber = studentIdNumber,
                vehicleType = vehicleType,
                plateNumber = plateNumber,
                idCardPath = idPath,
                profilePhotoPath = avatarPath
            ).onSuccess {
                _notice.value = UiNotice.Success("Account created for ${it.fullName}!")
            }.onFailure {
                _notice.value = UiNotice.Error(it.message ?: "Sign up failed.")
            }
            _isBusy.value = false
        }
    }

    fun claimInitialSuperAdmin(fullName: String, phone: String, emailOptional: String?, password: String) {
        viewModelScope.launch {
            _isBusy.value = true
            authRepo.claimInitialSuperAdmin(fullName, phone, emailOptional, password)
                .onSuccess {
                    _notice.value = UiNotice.Success("Super Administrator account initialized for ${it.fullName}.")
                }
                .onFailure {
                    _notice.value = UiNotice.Error(it.message ?: "Could not initialize admin account.")
                }
            _isBusy.value = false
        }
    }

    fun logout() {
        viewModelScope.launch {
            authRepo.logout()
            _pickup.value = null
            _dropoff.value = null
            _activeRoute.value = null
            _notice.value = UiNotice.Info("Signed out cleanly.")
        }
    }

    fun uploadProfilePhoto(uri: Uri) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            val saved = MediaStorageHelper.savePickedImage(app, uri, "avatar_${user.id}")
            saved.onSuccess { path ->
                authRepo.updateProfilePhoto(user.id, path)
                    .onSuccess { _notice.value = UiNotice.Success("Profile photo updated.") }
                    .onFailure { _notice.value = UiNotice.Error(it.message ?: "Failed to save photo.") }
            }.onFailure {
                _notice.value = UiNotice.Error(it.message ?: "Could not load selected image.")
            }
        }
    }

    fun uploadStudentIdCard(uri: Uri, studentIdNumber: String? = null) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            val saved = MediaStorageHelper.savePickedImage(app, uri, "id_${user.id}")
            saved.onSuccess { path ->
                authRepo.updateStudentIdCard(user.id, path, studentIdNumber)
                    .onSuccess { _notice.value = UiNotice.Success("Student ID submitted! Waiting for Admin approval to unlock bookings.") }
                    .onFailure { _notice.value = UiNotice.Error(it.message ?: "Could not save ID card.") }
            }.onFailure {
                _notice.value = UiNotice.Error(it.message ?: "Could not read ID image.")
            }
        }
    }

    fun updateProfileDetails(fullName: String, emailOptional: String?, university: String) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            authRepo.updateProfileDetails(user.id, fullName, emailOptional, university)
                .onSuccess { _notice.value = UiNotice.Success("Profile saved.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Update failed.") }
        }
    }

    fun changePassword(currentPassword: String, newPassword: String) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            _isBusy.value = true
            authRepo.changePassword(user.id, currentPassword, newPassword)
                .onSuccess { _notice.value = UiNotice.Success("Password updated securely.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Could not update password.") }
            _isBusy.value = false
        }
    }

    fun deleteAccount(currentPassword: String) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            _isBusy.value = true
            authRepo.deleteAccount(user.id, currentPassword)
                .onSuccess { _notice.value = UiNotice.Success("Your account has been permanently deleted.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Could not delete account.") }
            _isBusy.value = false
        }
    }

    fun saveHomeLocation(locationId: Long?) {
        viewModelScope.launch {
            prefs.setSavedHomeLocationId(locationId)
            _notice.value = UiNotice.Success("Saved Hostel / Home updated.")
        }
    }

    fun saveFacultyLocation(locationId: Long?) {
        viewModelScope.launch {
            prefs.setSavedFacultyLocationId(locationId)
            _notice.value = UiNotice.Success("Saved Faculty / Stop updated.")
        }
    }

    fun saveEmergencyContact(name: String, phone: String) {
        val digits = phone.filter { it.isDigit() }
        if (name.trim().length < 2 || digits.length < 10) {
            _notice.value = UiNotice.Error("Enter a valid trusted contact name and phone number.")
            return
        }
        viewModelScope.launch {
            prefs.setEmergencyContact(name, phone)
            _notice.value = UiNotice.Success("Trusted emergency contact saved.")
        }
    }

    fun toggleRidePin() {
        viewModelScope.launch {
            val next = !accountSettings.value.ridePinEnabled
            prefs.setRidePinEnabled(next)
            _notice.value = UiNotice.Info(if (next) "4-digit ride verification PIN enabled." else "Ride PIN disabled.")
        }
    }

    fun regenerateRidePin() {
        val pin = (1000 + SecureRandom().nextInt(9000)).toString()
        viewModelScope.launch {
            prefs.setRidePinCode(pin)
            _notice.value = UiNotice.Success("New boarding PIN generated: $pin")
        }
    }

    fun togglePushAlerts() {
        viewModelScope.launch {
            val next = !accountSettings.value.pushAlertsEnabled
            prefs.setPushAlertsEnabled(next)
        }
    }

    fun selectPreferredPayment(method: PreferredPaymentMethod) {
        viewModelScope.launch {
            prefs.setPreferredPayment(method)
            _notice.value = UiNotice.Success("Default payment set to ${method.label}.")
        }
    }

    // ===== MAP & ROUTING =====
    fun selectPickup(location: CampusLocationEntity) {
        _pickup.value = location
        recomputeRoute()
    }

    fun selectDropoff(location: CampusLocationEntity) {
        _dropoff.value = location
        recomputeRoute()
    }

    fun swapLocations() {
        val p = _pickup.value
        _pickup.value = _dropoff.value
        _dropoff.value = p
        recomputeRoute()
    }

    fun selectVehicleType(type: VehicleType) {
        _selectedVehicle.value = type
        _routeMode.value = RouteMode.DRIVING
        recomputeRoute()
    }

    fun selectMapLayerStyle(style: MapLayerStyle) {
        _mapLayerStyle.value = style
    }

    fun selectRouteMode(mode: RouteMode) {
        _routeMode.value = mode
        recomputeRoute()
    }

    fun clearRouteSelection() {
        _pickup.value = null
        _dropoff.value = null
        _activeRoute.value = null
    }

    private fun recomputeRoute() {
        val p = _pickup.value
        val d = _dropoff.value
        if (p == null || d == null || p.id == d.id) {
            _activeRoute.value = null
            return
        }
        viewModelScope.launch {
            _isRouting.value = true
            val result = routingService.fetchRoute(
                start = LatLngPoint(p.latitude, p.longitude),
                end = LatLngPoint(d.latitude, d.longitude),
                mode = _routeMode.value
            )
            _activeRoute.value = result
            _isRouting.value = false
        }
    }

    fun syncOsmCampusData() {
        viewModelScope.launch {
            _isBusy.value = true
            campusRepo.syncFromOpenStreetMap(currentUser.value)
                .onSuccess { _notice.value = UiNotice.Success(it) }
                .onFailure { _notice.value = UiNotice.Error("OSM sync unavailable: ${it.message}") }
            _isBusy.value = false
        }
    }

    // ===== RIDER & DRIVER TRIP ACTIONS =====
    fun bookCurrentRide(
        recipientName: String? = null,
        recipientPhone: String? = null,
        parcelNote: String? = null
    ) {
        val user = currentUser.value ?: return
        if (user.role == UserRole.RIDER.name) {
            when (user.idCardStatus) {
                IdCardStatus.APPROVED.name -> Unit
                IdCardStatus.PENDING.name -> {
                    _notice.value = UiNotice.Info("Your Student ID card is waiting for Admin approval.")
                    return
                }
                IdCardStatus.REJECTED.name -> {
                    _notice.value = UiNotice.Error(
                        user.idCardRejectionReason?.let { "ID rejected: $it. Please re-upload." }
                            ?: "Your Student ID was rejected. Please re-upload a clearer photo."
                    )
                    return
                }
                else -> {
                    _notice.value = UiNotice.Error("Upload your Student ID card first to request a ride.")
                    return
                }
            }
        }
        val p = _pickup.value ?: run {
            _notice.value = UiNotice.Error("Select a pickup location.")
            return
        }
        val d = _dropoff.value ?: run {
            _notice.value = UiNotice.Error("Select a destination.")
            return
        }
        val route = _activeRoute.value ?: run {
            _notice.value = UiNotice.Error("Wait for route calculation to finish.")
            return
        }
        val estimate = currentFareEstimate.value ?: return

        if (estimate.vehicleType == VehicleType.PARCEL) {
            if (recipientName.isNullOrBlank()) {
                _notice.value = UiNotice.Error("Enter the recipient's name for parcel delivery.")
                return
            }
            if (recipientPhone.isNullOrBlank() || recipientPhone.filter { it.isDigit() }.length < 10) {
                _notice.value = UiNotice.Error("Enter a valid recipient phone number.")
                return
            }
        }

        viewModelScope.launch {
            _isBusy.value = true
            rideRepo.bookRide(
                riderId = user.id,
                pickupId = p.id,
                pickupName = p.name,
                pickupLat = p.latitude,
                pickupLng = p.longitude,
                dropoffId = d.id,
                dropoffName = d.name,
                dropoffLat = d.latitude,
                dropoffLng = d.longitude,
                route = route,
                estimate = estimate,
                recipientName = recipientName,
                recipientPhone = recipientPhone,
                parcelNote = parcelNote
            ).onSuccess {
                val msg = if (estimate.vehicleType == VehicleType.PARCEL) {
                    "Parcel dispatch requested! Searching for a rider to deliver to ${recipientName?.trim()}."
                } else {
                    "${estimate.vehicleType.shortLabel} requested! Searching for a nearby driver."
                }
                _notice.value = UiNotice.Success(msg)
            }.onFailure {
                _notice.value = UiNotice.Error(it.message ?: "Could not book ride.")
            }
            _isBusy.value = false
        }
    }

    fun cancelTripAsRider(tripId: Long, reason: String) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            rideRepo.cancelTripByRider(tripId, user.id, reason)
                .onSuccess { _notice.value = UiNotice.Info("Trip cancelled.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Cancel failed.") }
        }
    }

    fun rateTrip(tripId: Long, rating: Int, review: String) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            rideRepo.rateTrip(tripId, user.id, rating, review)
                .onSuccess { _notice.value = UiNotice.Success("Thanks for rating your ride!") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Could not submit rating.") }
        }
    }

    fun submitComplaint(
        againstUserId: Long?,
        tripId: Long?,
        category: ComplaintCategory,
        description: String
    ) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            rideRepo.submitComplaint(user.id, againstUserId, tripId, category, description)
                .onSuccess { _notice.value = UiNotice.Success("Report submitted to Campus Rider Support.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Could not submit report.") }
        }
    }

    fun toggleDriverOnline(online: Boolean) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            rideRepo.setDriverOnline(user.id, online)
                .onSuccess {
                    _notice.value = UiNotice.Success(if (online) "You are now online & receiving rides." else "You are now offline.")
                }
                .onFailure {
                    _notice.value = UiNotice.Error(it.message ?: "Unable to switch status.")
                }
        }
    }

    fun updateDriverVehicle(vehicleType: VehicleType, plateNumber: String, color: String) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            rideRepo.updateDriverVehicle(user.id, vehicleType.name, plateNumber, color)
                .onSuccess { _notice.value = UiNotice.Success("Vehicle details updated.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Failed to update vehicle.") }
        }
    }

    fun acceptTrip(tripId: Long) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            rideRepo.acceptTrip(tripId, user.id)
                .onSuccess { _notice.value = UiNotice.Success("Ride accepted! Navigate to pickup pin.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Could not accept ride.") }
        }
    }

    fun advanceTripStatus(tripId: Long, next: TripStatus) {
        val user = currentUser.value ?: return
        viewModelScope.launch {
            rideRepo.advanceTripStatus(tripId, user.id, next)
                .onSuccess { _notice.value = UiNotice.Success("Trip updated: ${next.label}") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Failed to update trip.") }
        }
    }

    // ===== ADMIN ACTIONS (RBAC-enforced inside Repositories) =====
    fun hasAdminPerm(permission: AdminPermission): Boolean {
        return AdminRbac.hasPermission(currentUser.value, permission)
    }

    fun adminSetUserStatus(targetId: Long, status: AccountStatus, reason: String?) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.setUserAccountStatus(actor, targetId, status, reason)
                .onSuccess { _notice.value = UiNotice.Success("Account updated to ${status.label}.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Action denied.") }
        }
    }

    fun adminDeleteUser(targetId: Long) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.deleteUserAccount(actor, targetId)
                .onSuccess { _notice.value = UiNotice.Info("Account permanently deleted.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Action denied.") }
        }
    }

    fun adminResetUserPassword(targetId: Long, newPassword: String) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.resetUserPassword(actor, targetId, newPassword)
                .onSuccess { _notice.value = UiNotice.Success("Password reset securely.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Action failed.") }
        }
    }

    fun adminEditUser(targetId: Long, name: String, email: String?, university: String, studentId: String?) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.editUserBasicInfo(actor, targetId, name, email, university, studentId)
                .onSuccess { _notice.value = UiNotice.Success("User info updated.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Action failed.") }
        }
    }

    fun adminReviewIdCard(targetUserId: Long, status: IdCardStatus, reason: String?) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.reviewStudentIdCard(actor, targetUserId, status, reason)
                .onSuccess {
                    val msg = if (status == IdCardStatus.APPROVED) {
                        "Student ID approved — rider can now book rides."
                    } else {
                        "Student ID rejected with feedback."
                    }
                    _notice.value = UiNotice.Success(msg)
                }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Action denied.") }
        }
    }

    fun adminVerifyDriver(driverUserId: Long, status: DriverVerificationStatus, note: String?) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.updateDriverVerification(actor, driverUserId, status, note)
                .onSuccess { _notice.value = UiNotice.Success("Driver marked ${status.label}.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Action denied.") }
        }
    }

    fun adminFlagDriver(driverUserId: Long, flagged: Boolean, reason: String?) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.toggleDriverFlag(actor, driverUserId, flagged, reason)
                .onSuccess { _notice.value = UiNotice.Info(if (flagged) "Driver flagged." else "Flag cleared.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Action denied.") }
        }
    }

    fun adminCancelTrip(tripId: Long, reason: String) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.cancelTripAsAdmin(actor, tripId, reason)
                .onSuccess { _notice.value = UiNotice.Info("Trip #$tripId cancelled & audited.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Cancel failed.") }
        }
    }

    fun adminAddLocation(location: CampusLocationEntity) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            campusRepo.adminAddLocation(actor, location)
                .onSuccess { _notice.value = UiNotice.Success("Added ${location.name} to campus map.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Could not add location.") }
        }
    }

    fun adminUpdateLocation(location: CampusLocationEntity, confirmVerifiedOverwrite: Boolean) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            campusRepo.adminUpdateLocation(actor, location, confirmVerifiedOverwrite)
                .onSuccess { _notice.value = UiNotice.Success("Updated ${location.name}.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Update failed.") }
        }
    }

    fun adminDeleteLocation(locationId: Long) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            campusRepo.adminDeleteLocation(actor, locationId)
                .onSuccess { _notice.value = UiNotice.Info("Location removed from map.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Delete failed.") }
        }
    }

    fun adminAddRoad(road: CampusRoadEntity) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            campusRepo.adminAddRoad(actor, road)
                .onSuccess { _notice.value = UiNotice.Success("Added ${road.name} to map.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Failed to add road.") }
        }
    }

    fun adminDeleteRoad(roadId: Long) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            campusRepo.adminDeleteRoad(actor, roadId)
                .onSuccess { _notice.value = UiNotice.Info("Road/pathway removed.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Delete failed.") }
        }
    }

    fun adminPublishFare(
        vehicleType: VehicleType,
        minFare: Double,
        baseFare: Double,
        perKm: Double,
        perMin: Double,
        commissionPct: Double,
        cancelFee: Double,
        promoPct: Double,
        promoLabel: String?
    ) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            campusRepo.adminPublishFareConfig(
                actor, vehicleType, minFare, baseFare, perKm, perMin, commissionPct, cancelFee, promoPct, promoLabel
            ).onSuccess {
                _notice.value = UiNotice.Success("Published new ${vehicleType.shortLabel} fare structure.")
            }.onFailure {
                _notice.value = UiNotice.Error(it.message ?: "Publish failed.")
            }
        }
    }

    fun adminRefundTransaction(txId: Long, note: String) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.refundTransaction(actor, txId, note)
                .onSuccess { _notice.value = UiNotice.Success("Refund processed & audited.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Refund failed.") }
        }
    }

    fun exportTransactionsCsv(): Intent? {
        val result = CsvExporter.exportTransactionsCsv(app, allTransactions.value)
        result.onFailure { _notice.value = UiNotice.Error("CSV export failed: ${it.message}") }
        return result.getOrNull()
    }

    fun adminUpdateComplaint(id: Long, status: ComplaintStatus, note: String, assignToMe: Boolean) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.updateComplaint(actor, id, status, note, assignToMe)
                .onSuccess { _notice.value = UiNotice.Success("Complaint marked ${status.label}.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Update failed.") }
        }
    }

    fun adminSendAnnouncement(title: String, body: String, type: AnnouncementType, audience: AnnouncementAudience) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.broadcastAnnouncement(actor, title, body, type, audience)
                .onSuccess { _notice.value = UiNotice.Success("Announcement broadcasted to ${audience.label}.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Broadcast failed.") }
        }
    }

    fun adminCreateAdminAccount(
        fullName: String,
        phone: String,
        email: String?,
        password: String,
        role: AdminRole,
        permissions: Set<AdminPermission>
    ) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.createAdminAccount(actor, fullName, phone, email, password, role, permissions)
                .onSuccess { _notice.value = UiNotice.Success("Created ${role.label} account.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Creation failed.") }
        }
    }

    fun adminUpdateAdminPermissions(targetId: Long, role: AdminRole, permissions: Set<AdminPermission>) {
        val actor = currentUser.value ?: return
        viewModelScope.launch {
            adminRepo.updateAdminPermissions(actor, targetId, role, permissions)
                .onSuccess { _notice.value = UiNotice.Success("Admin permissions updated.") }
                .onFailure { _notice.value = UiNotice.Error(it.message ?: "Update failed.") }
        }
    }

    fun previewFareEstimate(
        vehicleType: VehicleType,
        distanceMeters: Double,
        durationSeconds: Double,
        config: FareConfigEntity
    ): FareEstimate = campusRepo.calculateFareEstimate(vehicleType, distanceMeters, durationSeconds, config)
}
