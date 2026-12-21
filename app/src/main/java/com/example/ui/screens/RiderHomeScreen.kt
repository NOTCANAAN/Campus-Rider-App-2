package com.example.ui.screens

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DirectionsBike
import androidx.compose.material.icons.filled.ElectricRickshaw
import androidx.compose.material.icons.filled.FitScreen
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.ReportProblem
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.SwapVert
import androidx.compose.material.icons.filled.Sync
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Map
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.example.R
import com.example.data.local.AnnouncementEntity
import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadEntity
import com.example.data.local.DriverProfileEntity
import com.example.data.local.TripEntity
import com.example.data.local.UserEntity
import com.example.data.model.AccountSettingsState
import com.example.data.model.ComplaintCategory
import com.example.data.model.FareEstimate
import com.example.data.model.IdCardStatus
import com.example.data.model.LatLngPoint
import com.example.data.model.MapLayerStyle
import com.example.data.model.PreferredPaymentMethod
import com.example.data.model.RouteMode
import com.example.data.model.RouteResult
import com.example.data.model.TripStatus
import com.example.data.model.VehicleType
import com.example.ui.components.CampusMapView
import com.example.ui.components.OrbitalLoadingPill
import com.example.ui.components.PulsingLiveDot
import com.example.ui.components.RouteLoadingShimmer
import com.example.ui.components.SearchingDriverRadarBanner
import com.example.ui.components.StatusPill
import com.example.ui.components.UserAvatar
import com.example.ui.components.VerificationBadge
import com.example.ui.components.formatDistance
import com.example.ui.components.formatDuration
import com.example.ui.components.formatNgn
import com.google.android.gms.location.LocationServices

private enum class RiderTab(val label: String) {
    MAP("Ride"),
    TRIPS("Trips"),
    PROFILE("Account")
}

@Composable
fun RiderMainScreen(
    user: UserEntity,
    locations: List<CampusLocationEntity>,
    roads: List<CampusRoadEntity>,
    onlineDrivers: List<DriverProfileEntity>,
    trips: List<TripEntity>,
    announcements: List<AnnouncementEntity>,
    pickup: CampusLocationEntity?,
    dropoff: CampusLocationEntity?,
    selectedVehicle: VehicleType,
    routeMode: RouteMode,
    mapLayerStyle: MapLayerStyle,
    activeRoute: RouteResult?,
    fareEstimate: FareEstimate?,
    userGps: LatLngPoint?,
    isRouting: Boolean,
    isBusy: Boolean,
    accountSettings: AccountSettingsState,
    darkMode: Boolean,
    lowBandwidthMap: Boolean,
    onSelectPickup: (CampusLocationEntity) -> Unit,
    onSelectDropoff: (CampusLocationEntity) -> Unit,
    onSwapLocations: () -> Unit,
    onClearRoute: () -> Unit,
    onSelectVehicle: (VehicleType) -> Unit,
    onSelectRouteMode: (RouteMode) -> Unit,
    onSelectMapLayerStyle: (MapLayerStyle) -> Unit,
    onBookRide: (String?, String?, String?) -> Unit,
    onCancelTrip: (Long, String) -> Unit,
    onRateTrip: (Long, Int, String) -> Unit,
    onSubmitComplaint: (Long?, Long?, ComplaintCategory, String) -> Unit,
    onUploadIdCard: (android.net.Uri, String?) -> Unit,
    onUploadAvatar: (android.net.Uri) -> Unit,
    onUpdateProfile: (String, String?, String) -> Unit,
    onChangePassword: (String, String) -> Unit,
    onDeleteAccount: (String) -> Unit,
    onSaveHomeLocation: (Long?) -> Unit,
    onSaveFacultyLocation: (Long?) -> Unit,
    onSaveEmergencyContact: (String, String) -> Unit,
    onToggleRidePin: () -> Unit,
    onRegenerateRidePin: () -> Unit,
    onTogglePushAlerts: () -> Unit,
    onSelectPreferredPayment: (PreferredPaymentMethod) -> Unit,
    onUpdateGps: (LatLngPoint) -> Unit,
    onSyncOsm: () -> Unit,
    onToggleDarkMode: () -> Unit,
    onToggleLowBandwidthMap: () -> Unit,
    onLogout: () -> Unit
) {
    var activeTab by remember { mutableStateOf(RiderTab.MAP) }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(
                containerColor = MaterialTheme.colorScheme.surface,
                tonalElevation = 0.dp
            ) {
                RiderTab.entries.forEach { tab ->
                    val selected = activeTab == tab
                    NavigationBarItem(
                        selected = selected,
                        onClick = { activeTab = tab },
                        icon = {
                            Icon(
                                imageVector = when (tab) {
                                    RiderTab.MAP -> if (selected) Icons.Filled.Map else Icons.Outlined.Map
                                    RiderTab.TRIPS -> if (selected) Icons.Filled.History else Icons.Outlined.History
                                    RiderTab.PROFILE -> if (selected) Icons.Filled.Person else Icons.Outlined.Person
                                },
                                contentDescription = tab.label
                            )
                        },
                        label = { Text(tab.label, style = MaterialTheme.typography.labelMedium) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                            selectedTextColor = MaterialTheme.colorScheme.primary,
                            indicatorColor = MaterialTheme.colorScheme.primary,
                            unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                        ),
                        modifier = Modifier.testTag("rider_tab_${tab.name.lowercase()}")
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            AnimatedContent(
                targetState = activeTab,
                transitionSpec = {
                    (fadeIn(tween(220)) + slideInVertically(tween(220)) { it / 18 }) togetherWith fadeOut(tween(150))
                },
                label = "rider_tab_transition"
            ) { tab ->
                when (tab) {
                RiderTab.MAP -> RiderMapTab(
                    user = user,
                    locations = locations,
                    roads = roads,
                    onlineDrivers = onlineDrivers,
                    activeTrip = trips.firstOrNull {
                        it.status in setOf(
                            TripStatus.REQUESTED.name,
                            TripStatus.ACCEPTED.name,
                            TripStatus.ARRIVED.name,
                            TripStatus.IN_PROGRESS.name
                        )
                    },
                    latestUnratedCompletedTrip = trips.firstOrNull {
                        it.status == TripStatus.COMPLETED.name && it.riderRating == null
                    },
                    pickup = pickup,
                    dropoff = dropoff,
                    selectedVehicle = selectedVehicle,
                    routeMode = routeMode,
                    mapLayerStyle = mapLayerStyle,
                    activeRoute = activeRoute,
                    fareEstimate = fareEstimate,
                    userGps = userGps,
                    isRouting = isRouting,
                    isBusy = isBusy,
                    darkMode = darkMode,
                    lowBandwidthMap = lowBandwidthMap,
                    onSelectPickup = onSelectPickup,
                    onSelectDropoff = onSelectDropoff,
                    onSwapLocations = onSwapLocations,
                    onClearRoute = onClearRoute,
                    onSelectVehicle = onSelectVehicle,
                    onSelectRouteMode = onSelectRouteMode,
                    onSelectMapLayerStyle = onSelectMapLayerStyle,
                    onBookRide = onBookRide,
                    onCancelTrip = onCancelTrip,
                    onRateTrip = onRateTrip,
                    onSubmitComplaint = onSubmitComplaint,
                    onUploadIdCard = onUploadIdCard,
                    onUpdateGps = onUpdateGps,
                    onSyncOsm = onSyncOsm,
                    onOpenProfile = { activeTab = RiderTab.PROFILE }
                )
                RiderTab.TRIPS -> RiderTripsHistoryScreen(
                    trips = trips,
                    announcements = announcements,
                    onRateTrip = onRateTrip,
                    onSubmitComplaint = onSubmitComplaint
                )
                RiderTab.PROFILE -> SharedProfileScreen(
                    user = user,
                    announcements = announcements,
                    locations = locations,
                    trips = trips,
                    accountSettings = accountSettings,
                    darkMode = darkMode,
                    lowBandwidthMap = lowBandwidthMap,
                    isRider = true,
                    onUploadAvatar = onUploadAvatar,
                    onUploadIdCard = onUploadIdCard,
                    onUpdateProfile = onUpdateProfile,
                    onChangePassword = onChangePassword,
                    onDeleteAccount = onDeleteAccount,
                    onSaveHomeLocation = onSaveHomeLocation,
                    onSaveFacultyLocation = onSaveFacultyLocation,
                    onQuickRideTo = { loc ->
                        onSelectDropoff(loc)
                        activeTab = RiderTab.MAP
                    },
                    onSaveEmergencyContact = onSaveEmergencyContact,
                    onToggleRidePin = onToggleRidePin,
                    onRegenerateRidePin = onRegenerateRidePin,
                    onTogglePushAlerts = onTogglePushAlerts,
                    onSelectPreferredPayment = onSelectPreferredPayment,
                    onSubmitComplaint = onSubmitComplaint,
                    onOpenActivity = { activeTab = RiderTab.TRIPS },
                    onToggleDarkMode = onToggleDarkMode,
                    onToggleLowBandwidthMap = onToggleLowBandwidthMap,
                    onLogout = onLogout
                )
                }
            }
        }
    }
}

@SuppressLint("MissingPermission")
@Composable
private fun RiderMapTab(
    user: UserEntity,
    locations: List<CampusLocationEntity>,
    roads: List<CampusRoadEntity>,
    onlineDrivers: List<DriverProfileEntity>,
    activeTrip: TripEntity?,
    latestUnratedCompletedTrip: TripEntity?,
    pickup: CampusLocationEntity?,
    dropoff: CampusLocationEntity?,
    selectedVehicle: VehicleType,
    routeMode: RouteMode,
    mapLayerStyle: MapLayerStyle,
    activeRoute: RouteResult?,
    fareEstimate: FareEstimate?,
    userGps: LatLngPoint?,
    isRouting: Boolean,
    isBusy: Boolean,
    darkMode: Boolean,
    lowBandwidthMap: Boolean,
    onSelectPickup: (CampusLocationEntity) -> Unit,
    onSelectDropoff: (CampusLocationEntity) -> Unit,
    onSwapLocations: () -> Unit,
    onClearRoute: () -> Unit,
    onSelectVehicle: (VehicleType) -> Unit,
    onSelectRouteMode: (RouteMode) -> Unit,
    onSelectMapLayerStyle: (MapLayerStyle) -> Unit,
    onBookRide: (String?, String?, String?) -> Unit,
    onCancelTrip: (Long, String) -> Unit,
    onRateTrip: (Long, Int, String) -> Unit,
    onSubmitComplaint: (Long?, Long?, ComplaintCategory, String) -> Unit,
    onUploadIdCard: (android.net.Uri, String?) -> Unit,
    onUpdateGps: (LatLngPoint) -> Unit,
    onSyncOsm: () -> Unit,
    onOpenProfile: () -> Unit
) {
    val context = LocalContext.current
    var pickerMode by remember { mutableStateOf<String?>(null) } // "pickup" or "dropoff"
    var focusTrigger by remember { mutableIntStateOf(0) }
    var fitCampusTrigger by remember { mutableIntStateOf(0) }
    var zoomInTrigger by remember { mutableIntStateOf(0) }
    var zoomOutTrigger by remember { mutableIntStateOf(0) }
    var showComplaintDialog by remember { mutableStateOf(false) }
    var recipientName by remember { mutableStateOf("") }
    var recipientPhone by remember { mutableStateOf("") }
    var parcelNote by remember { mutableStateOf("") }

    val idCardPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) onUploadIdCard(uri, user.studentIdNumber)
    }

    val fusedClient = remember { LocationServices.getFusedLocationProviderClient(context) }
    val fetchLastLocation = {
        runCatching {
            fusedClient.lastLocation.addOnSuccessListener { loc ->
                if (loc != null) {
                    onUpdateGps(LatLngPoint(loc.latitude, loc.longitude))
                }
                focusTrigger++
            }
        }
        Unit
    }
    val locationPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        if (grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        ) {
            fetchLastLocation()
        }
    }

    val idStatus = runCatching { IdCardStatus.valueOf(user.idCardStatus) }.getOrDefault(
        if (!user.idCardPhotoPath.isNullOrBlank()) IdCardStatus.PENDING else IdCardStatus.NOT_UPLOADED
    )
    val canBook = idStatus == IdCardStatus.APPROVED
    val popularLocations = remember(locations) {
        val pops = locations.filter { it.isPopular }
        if (pops.isNotEmpty()) pops else locations.take(10)
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Real interactive OpenStreetMap layer
        CampusMapView(
            locations = locations,
            roads = roads,
            pickup = pickup,
            dropoff = dropoff,
            route = activeRoute,
            userLocation = userGps,
            onlineDrivers = onlineDrivers,
            mapLayerStyle = mapLayerStyle,
            focusTrigger = focusTrigger,
            fitCampusTrigger = fitCampusTrigger,
            zoomInTrigger = zoomInTrigger,
            zoomOutTrigger = zoomOutTrigger,
            lowBandwidthMode = lowBandwidthMap,
            darkMapFilter = darkMode,
            onLocationMarkerClick = { loc ->
                when {
                    pickup == null -> onSelectPickup(loc)
                    dropoff == null && loc.id != pickup.id -> onSelectDropoff(loc)
                    else -> onSelectDropoff(loc)
                }
            },
            modifier = Modifier.fillMaxSize()
        )

        // Top floating header bar (branding + search + user avatar)
        Surface(
            color = MaterialTheme.colorScheme.surface.copy(alpha = 0.94f),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .align(Alignment.TopCenter)
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                UserAvatar(
                    photoPath = user.profilePhotoPath,
                    size = 40.dp,
                    onClick = onOpenProfile
                )
                Spacer(Modifier.width(10.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        "Campus Rider",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        "${locations.size} places • ${onlineDrivers.size} online nearby",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                IconButton(
                    onClick = { pickerMode = "dropoff" },
                    modifier = Modifier.testTag("rider_search_button")
                ) {
                    Icon(
                        Icons.Filled.Search,
                        contentDescription = "Search campus destination",
                        tint = MaterialTheme.colorScheme.primary
                    )
                }
                IconButton(
                    onClick = onSyncOsm,
                    enabled = !isBusy,
                    modifier = Modifier.testTag("rider_sync_osm_button")
                ) {
                    Icon(
                        Icons.Filled.Sync,
                        contentDescription = stringResource(R.string.cd_sync_osm),
                        tint = MaterialTheme.colorScheme.onSurface
                    )
                }
            }
        }

        // Left floating map layer switcher (Street / Sat / Dark)
        MapLayerSwitcherPill(
            selected = mapLayerStyle,
            onSelect = onSelectMapLayerStyle,
            modifier = Modifier
                .align(Alignment.TopStart)
                .padding(top = 86.dp, start = 12.dp)
        )

        // Right floating map controls (GPS Locate Me + Fit Campus + Zoom In/Out)
        Column(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 86.dp, end = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            MapFabCircle(
                icon = Icons.Filled.MyLocation,
                contentDescription = stringResource(R.string.cd_locate_me),
                onClick = {
                    val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    val coarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    if (fine || coarse) {
                        fetchLastLocation()
                    } else {
                        locationPermissionLauncher.launch(
                            arrayOf(
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION
                            )
                        )
                    }
                },
                testTag = "map_locate_button"
            )
            MapFabCircle(
                icon = Icons.Filled.FitScreen,
                contentDescription = stringResource(R.string.cd_fit_campus),
                onClick = { fitCampusTrigger++ },
                testTag = "map_fit_campus_button"
            )
            MapFabCircle(
                icon = Icons.Filled.Add,
                contentDescription = "Zoom in",
                onClick = { zoomInTrigger++ },
                testTag = "map_zoom_in_button"
            )
            MapFabCircle(
                icon = Icons.Filled.Remove,
                contentDescription = "Zoom out",
                onClick = { zoomOutTrigger++ },
                testTag = "map_zoom_out_button"
            )
        }

        // Floating orbital loading indicator when syncing OSM or processing ride actions
        AnimatedVisibility(
            visible = isBusy,
            enter = fadeIn(tween(200)) + slideInVertically(tween(220)) { -it },
            exit = fadeOut(tween(180)) + slideOutVertically(tween(180)) { -it },
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = 86.dp)
        ) {
            OrbitalLoadingPill(label = "Updating Campus Rider…")
        }

        // Bottom dock panel: Active trip OR Booking sheet + Scrollable Popular Locations
        Surface(
            color = MaterialTheme.colorScheme.surface.copy(alpha = 0.97f),
            shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp))
        ) {
            AnimatedContent(
                targetState = activeTrip,
                transitionSpec = {
                    (fadeIn(tween(240)) + expandVertically(tween(240))) togetherWith
                        (fadeOut(tween(160)) + shrinkVertically(tween(180)))
                },
                label = "rider_dock_transition"
            ) { currentTrip ->
                Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp)) {
                    if (currentTrip != null) {
                        val activeTrip = currentTrip
                        // Active Trip Live Tracker
                        if (activeTrip.status == TripStatus.REQUESTED.name) {
                            SearchingDriverRadarBanner(
                                vehicleLabel = activeTrip.vehicleType.lowercase().replaceFirstChar { it.uppercase() }
                            )
                            Spacer(Modifier.height(10.dp))
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                PulsingLiveDot(size = 8.dp)
                                Text(
                                    text = if (activeTrip.vehicleType == VehicleType.PARCEL.name) {
                                        "Parcel Delivery #${activeTrip.id}"
                                    } else {
                                        activeTrip.vehicleType.lowercase().replaceFirstChar { it.uppercase() } + " Ride #${activeTrip.id}"
                                    },
                                    style = MaterialTheme.typography.titleLarge
                                )
                            }
                            StatusPill(
                                label = runCatching { TripStatus.valueOf(activeTrip.status).label }.getOrDefault(activeTrip.status),
                                highlighted = true
                            )
                        }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "${activeTrip.pickupName}  →  ${activeTrip.dropoffName}",
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Medium
                    )
                    if (activeTrip.vehicleType == VehicleType.PARCEL.name && !activeTrip.recipientName.isNullOrBlank()) {
                        Text(
                            "To: ${activeTrip.recipientName}${activeTrip.recipientPhone?.let { " ($it)" }.orEmpty()}" +
                                (activeTrip.parcelNote?.let { " • $it" }.orEmpty()),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Text(
                        "${formatDistance(activeTrip.distanceMeters)} • ${formatDuration(activeTrip.durationSeconds)} • ${formatNgn(activeTrip.fareNgn)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = { showComplaintDialog = true },
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp)
                        ) {
                            Icon(Icons.Filled.ReportProblem, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Report Issue")
                        }
                        if (activeTrip.status != TripStatus.IN_PROGRESS.name) {
                            Button(
                                onClick = { onCancelTrip(activeTrip.id, "Cancelled by rider") },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = MaterialTheme.colorScheme.onBackground,
                                    contentColor = MaterialTheme.colorScheme.background
                                ),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp)
                                    .testTag("rider_cancel_trip_button")
                            ) {
                                Text("Cancel")
                            }
                        }
                    }
                } else {
                    // Student ID Gate banner until Admin approves the uploaded ID card
                    if (!canBook) {
                        val isPending = idStatus == IdCardStatus.PENDING
                        val isRejected = idStatus == IdCardStatus.REJECTED
                        val bannerTitle = when (idStatus) {
                            IdCardStatus.PENDING -> "ID Pending Admin Approval"
                            IdCardStatus.REJECTED -> "Student ID Rejected"
                            else -> stringResource(R.string.id_gate_title)
                        }
                        val bannerSubtitle = when (idStatus) {
                            IdCardStatus.PENDING -> "Booking unlocks once Admin approves your ID"
                            IdCardStatus.REJECTED -> user.idCardRejectionReason
                                ?.takeIf { it.isNotBlank() }
                                ?.let { "Reason: $it" }
                                ?: "Please upload a clearer photo of your Student ID"
                            else -> "Upload once so Admin can approve ride booking"
                        }
                        val buttonText = when {
                            isPending -> "Replace"
                            isRejected -> "Re-upload"
                            else -> "Upload"
                        }
                        Surface(
                            color = if (isRejected) MaterialTheme.colorScheme.surfaceContainerHigh else MaterialTheme.colorScheme.primaryContainer,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(
                                    width = if (isRejected) 1.5.dp else 1.dp,
                                    color = if (isRejected) MaterialTheme.colorScheme.onBackground else MaterialTheme.colorScheme.primary,
                                    shape = RoundedCornerShape(14.dp)
                                )
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    Icons.Filled.Badge,
                                    contentDescription = null,
                                    tint = if (isRejected) MaterialTheme.colorScheme.onBackground else MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(28.dp)
                                )
                                Spacer(Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        bannerTitle,
                                        style = MaterialTheme.typography.titleSmall
                                    )
                                    Text(
                                        bannerSubtitle,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                Spacer(Modifier.width(8.dp))
                                if (isPending) {
                                    OutlinedButton(
                                        onClick = {
                                            idCardPicker.launch(
                                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                            )
                                        },
                                        shape = RoundedCornerShape(10.dp),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                                        modifier = Modifier
                                            .heightIn(min = 48.dp)
                                            .testTag("id_gate_upload_button")
                                    ) {
                                        Text(buttonText)
                                    }
                                } else {
                                    Button(
                                        onClick = {
                                            idCardPicker.launch(
                                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                            )
                                        },
                                        shape = RoundedCornerShape(10.dp),
                                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                                        modifier = Modifier
                                            .heightIn(min = 48.dp)
                                            .testTag("id_gate_upload_button")
                                    ) {
                                        Text(buttonText)
                                    }
                                }
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                    }

                    // Pickup & Drop-off selectors
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            RoutePointRow(
                                label = "PICKUP",
                                value = pickup?.name ?: "Select pickup point",
                                isPickup = true,
                                onClick = { pickerMode = "pickup" },
                                testTag = "pickup_selector"
                            )
                            RoutePointRow(
                                label = "DROP-OFF",
                                value = dropoff?.name ?: "Where on campus?",
                                isPickup = false,
                                onClick = { pickerMode = "dropoff" },
                                testTag = "dropoff_selector"
                            )
                        }
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            IconButton(onClick = onSwapLocations) {
                                Icon(Icons.Filled.SwapVert, contentDescription = stringResource(R.string.cd_swap_route))
                            }
                            if (pickup != null || dropoff != null) {
                                IconButton(onClick = onClearRoute) {
                                    Icon(Icons.Filled.Close, contentDescription = stringResource(R.string.cd_clear_search))
                                }
                            }
                        }
                    }

                    // Route stats & Vehicle selection when both points chosen
                    AnimatedVisibility(
                        visible = isRouting,
                        enter = fadeIn(tween(180)) + expandVertically(tween(200)),
                        exit = fadeOut(tween(140)) + shrinkVertically(tween(160))
                    ) {
                        Column {
                            Spacer(Modifier.height(10.dp))
                            RouteLoadingShimmer(label = "Calculating real OSRM campus route…")
                        }
                    }
                    AnimatedVisibility(
                        visible = !isRouting && activeRoute != null && fareEstimate != null,
                        enter = fadeIn(tween(220)) + expandVertically(tween(240)),
                        exit = fadeOut(tween(140)) + shrinkVertically(tween(160))
                    ) {
                        if (activeRoute != null && fareEstimate != null) {
                            Column {
                                Spacer(Modifier.height(10.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        "${formatDistance(activeRoute.distanceMeters)} • ${formatDuration(activeRoute.durationSeconds)}",
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.Bold
                                    )
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        if (activeRoute.isLiveOsrm) PulsingLiveDot(size = 6.dp)
                                        StatusPill(
                                            label = if (activeRoute.isLiveOsrm) "LIVE OSRM" else "ESTIMATE",
                                            highlighted = activeRoute.isLiveOsrm
                                        )
                                    }
                                }
                        Spacer(Modifier.height(8.dp))

                        // Ride & Parcel mode row
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            VehicleModeChip(
                                label = "Keke",
                                icon = Icons.Filled.ElectricRickshaw,
                                selected = selectedVehicle == VehicleType.KEKE,
                                onClick = { onSelectVehicle(VehicleType.KEKE) },
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("select_vehicle_keke")
                            )
                            VehicleModeChip(
                                label = "Bike",
                                icon = Icons.Filled.DirectionsBike,
                                selected = selectedVehicle == VehicleType.BIKE,
                                onClick = { onSelectVehicle(VehicleType.BIKE) },
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("select_vehicle_bike")
                            )
                            VehicleModeChip(
                                label = "Parcel",
                                icon = Icons.Filled.Inventory2,
                                selected = selectedVehicle == VehicleType.PARCEL,
                                onClick = { onSelectVehicle(VehicleType.PARCEL) },
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("select_vehicle_parcel")
                            )
                        }

                        // Compact recipient metadata form when sending a parcel
                        AnimatedVisibility(
                            visible = selectedVehicle == VehicleType.PARCEL,
                            enter = fadeIn(tween(180)) + expandVertically(tween(200)),
                            exit = fadeOut(tween(140)) + shrinkVertically(tween(160))
                        ) {
                            Surface(
                                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 8.dp)
                                    .border(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.55f), RoundedCornerShape(12.dp))
                            ) {
                                Column(
                                    modifier = Modifier.padding(10.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        "PARCEL RECIPIENT DETAILS",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedTextField(
                                            value = recipientName,
                                            onValueChange = { recipientName = it },
                                            label = { Text("Recipient Name") },
                                            singleLine = true,
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("parcel_recipient_name")
                                        )
                                        OutlinedTextField(
                                            value = recipientPhone,
                                            onValueChange = { recipientPhone = it.filter { ch -> ch.isDigit() || ch == '+' } },
                                            label = { Text("Phone") },
                                            singleLine = true,
                                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("parcel_recipient_phone")
                                        )
                                    }
                                    OutlinedTextField(
                                        value = parcelNote,
                                        onValueChange = { parcelNote = it },
                                        label = { Text("Item / Drop-off Note (Optional)") },
                                        singleLine = true,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .testTag("parcel_note_input")
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(10.dp))

                        Button(
                            onClick = {
                                when {
                                    idStatus == IdCardStatus.NOT_UPLOADED || idStatus == IdCardStatus.REJECTED -> {
                                        idCardPicker.launch(
                                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                        )
                                    }
                                    idStatus == IdCardStatus.APPROVED && selectedVehicle == VehicleType.PARCEL -> {
                                        onBookRide(recipientName, recipientPhone, parcelNote.ifBlank { null })
                                    }
                                    idStatus == IdCardStatus.APPROVED -> {
                                        onBookRide(null, null, null)
                                    }
                                }
                            },
                            enabled = !isBusy && idStatus != IdCardStatus.PENDING,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 52.dp)
                                .testTag("book_ride_button")
                        ) {
                            Text(
                                text = when {
                                    idStatus == IdCardStatus.NOT_UPLOADED -> "Upload Student ID to Book"
                                    idStatus == IdCardStatus.PENDING -> "Awaiting Admin ID Approval"
                                    idStatus == IdCardStatus.REJECTED -> "Re-upload Rejected ID"
                                    selectedVehicle == VehicleType.PARCEL -> "Send Parcel • ${formatNgn(fareEstimate.totalFareNgn)}"
                                    else -> "Order ${selectedVehicle.shortLabel} • ${formatNgn(fareEstimate.totalFareNgn)}"
                                },
                                style = MaterialTheme.typography.titleMedium
                            )
                        }
                            }
                        }
                    }

                    // Scrollable Popular Locations Bar at bottom
                    Spacer(Modifier.height(10.dp))
                    Text(
                        "POPULAR ON CAMPUS",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(Modifier.height(6.dp))
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        contentPadding = PaddingValues(end = 8.dp),
                        modifier = Modifier.testTag("popular_locations_row")
                    ) {
                        items(popularLocations, key = { it.id }) { loc ->
                            val isSelected = pickup?.id == loc.id || dropoff?.id == loc.id
                            Surface(
                                color = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .heightIn(min = 48.dp)
                                    .border(
                                        1.dp,
                                        if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                                        RoundedCornerShape(12.dp)
                                    )
                                    .clickable {
                                        if (pickup == null) onSelectPickup(loc)
                                        else if (loc.id != pickup.id) onSelectDropoff(loc)
                                    }
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(
                                        categoryIcon(loc.category),
                                        contentDescription = null,
                                        tint = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Text(
                                        loc.name,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                        maxLines = 1
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

    if (pickerMode != null) {
        LocationPickerModal(
            title = if (pickerMode == "pickup") "Select Pickup Point" else "Select Destination",
            locations = locations,
            onPick = { loc ->
                if (pickerMode == "pickup") onSelectPickup(loc) else onSelectDropoff(loc)
                pickerMode = null
            },
            onDismiss = { pickerMode = null }
        )
    }

    if (showComplaintDialog && activeTrip != null) {
        ReportComplaintDialog(
            tripId = activeTrip.id,
            againstUserId = activeTrip.driverId,
            onSubmit = { cat, desc ->
                onSubmitComplaint(activeTrip.driverId, activeTrip.id, cat, desc)
                showComplaintDialog = false
            },
            onDismiss = { showComplaintDialog = false }
        )
    }

    // Prompt quick rating for newly completed unrated ride
    if (latestUnratedCompletedTrip != null && activeTrip == null) {
        var rating by remember { mutableIntStateOf(5) }
        var review by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { onRateTrip(latestUnratedCompletedTrip.id, 5, "") },
            containerColor = MaterialTheme.colorScheme.surfaceContainer,
            title = { Text("Rate Your Ride") },
            text = {
                Column {
                    Text(
                        "${latestUnratedCompletedTrip.pickupName} → ${latestUnratedCompletedTrip.dropoffName}",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        (1..5).forEach { star ->
                            IconButton(onClick = { rating = star }) {
                                Icon(
                                    Icons.Filled.Star,
                                    contentDescription = "$star stars",
                                    tint = if (star <= rating) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
                                )
                            }
                        }
                    }
                    OutlinedTextField(
                        value = review,
                        onValueChange = { review = it },
                        label = { Text("Comment (Optional)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(onClick = { onRateTrip(latestUnratedCompletedTrip.id, rating, review) }) {
                    Text("Submit")
                }
            },
            dismissButton = {
                TextButton(onClick = { onRateTrip(latestUnratedCompletedTrip.id, 5, "") }) {
                    Text("Skip")
                }
            }
        )
    }
}

@Composable
internal fun MapLayerSwitcherPill(
    selected: MapLayerStyle,
    onSelect: (MapLayerStyle) -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.94f),
        shape = RoundedCornerShape(14.dp),
        modifier = modifier.border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
    ) {
        Row(
            modifier = Modifier.padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(2.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            MapLayerStyle.entries.forEach { layer ->
                val isSelected = layer == selected
                Surface(
                    color = if (isSelected) MaterialTheme.colorScheme.primary else androidx.compose.ui.graphics.Color.Transparent,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .clickable { onSelect(layer) }
                        .testTag("map_layer_${layer.name.lowercase()}")
                ) {
                    Box(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = if (layer == MapLayerStyle.SATELLITE) "Sat" else layer.label,
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                            color = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }
        }
    }
}

@Composable
internal fun MapFabCircle(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    contentDescription: String,
    onClick: () -> Unit,
    testTag: String
) {
    Surface(
        color = MaterialTheme.colorScheme.surface,
        shape = CircleShape,
        modifier = Modifier
            .size(48.dp)
            .border(1.dp, MaterialTheme.colorScheme.outline, CircleShape)
            .clickable(onClick = onClick)
            .testTag(testTag)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(icon, contentDescription = contentDescription, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(22.dp))
        }
    }
}

@Composable
private fun RoutePointRow(
    label: String,
    value: String,
    isPickup: Boolean,
    onClick: () -> Unit,
    testTag: String
) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainerHigh,
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .testTag(testTag)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(10.dp)
                    .clip(CircleShape)
                    .background(if (isPickup) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onBackground)
            )
            Spacer(Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(
                    value,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Medium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@Composable
private fun VehicleModeChip(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh,
        shape = RoundedCornerShape(12.dp),
        modifier = modifier
            .heightIn(min = 48.dp)
            .border(
                1.dp,
                if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                RoundedCornerShape(12.dp)
            )
            .clickable(onClick = onClick)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                icon,
                contentDescription = null,
                tint = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.size(17.dp)
            )
            Spacer(Modifier.width(5.dp))
            Text(
                label,
                style = MaterialTheme.typography.labelLarge,
                color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
            )
        }
    }
}
