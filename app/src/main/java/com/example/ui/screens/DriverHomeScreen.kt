package com.example.ui.screens

import android.net.Uri
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DirectionsBike
import androidx.compose.material.icons.filled.ElectricRickshaw
import androidx.compose.material.icons.filled.FitScreen
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.Navigation
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.local.AnnouncementEntity
import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadEntity
import com.example.data.local.DriverProfileEntity
import com.example.data.local.TripEntity
import com.example.data.local.UserEntity
import com.example.data.model.AccountSettingsState
import com.example.data.model.ComplaintCategory
import com.example.data.model.DriverVerificationStatus
import com.example.data.model.LatLngPoint
import com.example.data.model.MapLayerStyle
import com.example.data.model.PreferredPaymentMethod
import com.example.data.model.RouteMode
import com.example.data.model.RouteResult
import com.example.data.model.TripStatus
import com.example.data.model.VehicleType
import com.example.data.model.VerificationStatus
import com.example.ui.components.CampusMapView
import com.example.ui.components.DriverStatusPulseBar
import com.example.ui.components.EmptyStatePanel
import com.example.ui.components.KpiMetricCard
import com.example.ui.components.StatusPill
import com.example.ui.components.UserAvatar
import com.example.ui.components.formatDistance
import com.example.ui.components.formatDuration
import com.example.ui.components.formatNgn
import com.example.ui.components.formatTimestamp

private enum class DriverTab(val label: String) {
    DISPATCH("Dispatch"),
    EARNINGS("Earnings"),
    PROFILE("Account")
}

/**
 * Full-screen adaptive Driver interface engineered specifically so controls and map
 * always fill the viewport comfortably with zero cramped or squeezed columns.
 */
@Composable
fun DriverMainScreen(
    user: UserEntity,
    profile: DriverProfileEntity?,
    locations: List<CampusLocationEntity>,
    roads: List<CampusRoadEntity>,
    openRequests: List<TripEntity>,
    driverTrips: List<TripEntity>,
    announcements: List<AnnouncementEntity>,
    userGps: LatLngPoint?,
    mapLayerStyle: MapLayerStyle,
    accountSettings: AccountSettingsState,
    darkMode: Boolean,
    lowBandwidthMap: Boolean,
    onToggleOnline: (Boolean) -> Unit,
    onAcceptTrip: (Long) -> Unit,
    onAdvanceTrip: (Long, TripStatus) -> Unit,
    onUpdateVehicle: (VehicleType, String, String) -> Unit,
    onUploadAvatar: (Uri) -> Unit,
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
    onSubmitComplaint: (Long?, Long?, ComplaintCategory, String) -> Unit,
    onToggleDarkMode: () -> Unit,
    onToggleLowBandwidthMap: () -> Unit,
    onSelectMapLayerStyle: (MapLayerStyle) -> Unit = {},
    onLogout: () -> Unit
) {
    var activeTab by remember { mutableStateOf(DriverTab.DISPATCH) }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(
                containerColor = MaterialTheme.colorScheme.surface,
                tonalElevation = 0.dp
            ) {
                DriverTab.entries.forEach { tab ->
                    val selected = activeTab == tab
                    NavigationBarItem(
                        selected = selected,
                        onClick = { activeTab = tab },
                        icon = {
                            Icon(
                                imageVector = when (tab) {
                                    DriverTab.DISPATCH -> if (selected) Icons.Filled.Navigation else Icons.Outlined.Navigation
                                    DriverTab.EARNINGS -> if (selected) Icons.Filled.AccountBalanceWallet else Icons.Outlined.AccountBalanceWallet
                                    DriverTab.PROFILE -> if (selected) Icons.Filled.Person else Icons.Outlined.Person
                                },
                                contentDescription = tab.label
                            )
                        },
                        label = { Text(tab.label) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                            selectedTextColor = MaterialTheme.colorScheme.primary,
                            indicatorColor = MaterialTheme.colorScheme.primary,
                            unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                        ),
                        modifier = Modifier.testTag("driver_tab_${tab.name.lowercase()}")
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
                label = "driver_tab_transition"
            ) { tab ->
                when (tab) {
                DriverTab.DISPATCH -> DriverDispatchTab(
                    user = user,
                    profile = profile,
                    locations = locations,
                    roads = roads,
                    openRequests = openRequests,
                    activeTrip = driverTrips.firstOrNull {
                        it.status in setOf(
                            TripStatus.ACCEPTED.name,
                            TripStatus.ARRIVED.name,
                            TripStatus.IN_PROGRESS.name
                        )
                    },
                    userGps = userGps,
                    mapLayerStyle = mapLayerStyle,
                    darkMode = darkMode,
                    lowBandwidthMap = lowBandwidthMap,
                    onSelectMapLayerStyle = onSelectMapLayerStyle,
                    onToggleOnline = onToggleOnline,
                    onAcceptTrip = onAcceptTrip,
                    onAdvanceTrip = onAdvanceTrip
                )
                DriverTab.EARNINGS -> DriverEarningsTab(
                    profile = profile,
                    driverTrips = driverTrips,
                    onUpdateVehicle = onUpdateVehicle
                )
                DriverTab.PROFILE -> SharedProfileScreen(
                    user = user,
                    announcements = announcements,
                    locations = locations,
                    trips = driverTrips,
                    accountSettings = accountSettings,
                    darkMode = darkMode,
                    lowBandwidthMap = lowBandwidthMap,
                    isRider = false,
                    driverRatingAvg = profile?.ratingAvg,
                    driverEarningsNgn = profile?.totalEarningsNgn,
                    onUploadAvatar = onUploadAvatar,
                    onUpdateProfile = onUpdateProfile,
                    onChangePassword = onChangePassword,
                    onDeleteAccount = onDeleteAccount,
                    onSaveHomeLocation = onSaveHomeLocation,
                    onSaveFacultyLocation = onSaveFacultyLocation,
                    onSaveEmergencyContact = onSaveEmergencyContact,
                    onToggleRidePin = onToggleRidePin,
                    onRegenerateRidePin = onRegenerateRidePin,
                    onTogglePushAlerts = onTogglePushAlerts,
                    onSelectPreferredPayment = onSelectPreferredPayment,
                    onSubmitComplaint = onSubmitComplaint,
                    onOpenActivity = { activeTab = DriverTab.EARNINGS },
                    onToggleDarkMode = onToggleDarkMode,
                    onToggleLowBandwidthMap = onToggleLowBandwidthMap,
                    onLogout = onLogout
                )
                }
            }
        }
    }
}

@Composable
private fun DriverDispatchTab(
    user: UserEntity,
    profile: DriverProfileEntity?,
    locations: List<CampusLocationEntity>,
    roads: List<CampusRoadEntity>,
    openRequests: List<TripEntity>,
    activeTrip: TripEntity?,
    userGps: LatLngPoint?,
    mapLayerStyle: MapLayerStyle,
    darkMode: Boolean,
    lowBandwidthMap: Boolean,
    onSelectMapLayerStyle: (MapLayerStyle) -> Unit,
    onToggleOnline: (Boolean) -> Unit,
    onAcceptTrip: (Long) -> Unit,
    onAdvanceTrip: (Long, TripStatus) -> Unit
) {
    val isApproved = profile?.verificationStatus == DriverVerificationStatus.APPROVED.name
    val isOnline = profile?.isOnline == true
    var zoomInTrigger by remember { mutableIntStateOf(0) }
    var zoomOutTrigger by remember { mutableIntStateOf(0) }
    var fitCampusTrigger by remember { mutableIntStateOf(0) }

    val activePickupPin = remember(activeTrip?.id, locations) {
        activeTrip?.let { t ->
            locations.firstOrNull { it.id == t.pickupLocationId } ?: CampusLocationEntity(
                id = -101L,
                name = t.pickupName,
                category = "FACILITY",
                description = "Active pickup",
                latitude = t.pickupLat,
                longitude = t.pickupLng,
                verificationStatus = VerificationStatus.VERIFIED.name
            )
        }
    }
    val activeDropoffPin = remember(activeTrip?.id, locations) {
        activeTrip?.let { t ->
            locations.firstOrNull { it.id == t.dropoffLocationId } ?: CampusLocationEntity(
                id = -102L,
                name = t.dropoffName,
                category = "FACILITY",
                description = "Active drop-off",
                latitude = t.dropoffLat,
                longitude = t.dropoffLng,
                verificationStatus = VerificationStatus.VERIFIED.name
            )
        }
    }
    val activeTripPreviewRoute = remember(activeTrip?.id) {
        activeTrip?.let { t ->
            RouteResult(
                points = listOf(
                    LatLngPoint(t.pickupLat, t.pickupLng),
                    LatLngPoint(t.dropoffLat, t.dropoffLng)
                ),
                distanceMeters = t.distanceMeters,
                durationSeconds = t.durationSeconds,
                mode = RouteMode.DRIVING,
                isLiveOsrm = false,
                sourceLabel = "Active trip preview"
            )
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        // Full-screen interactive dispatch map
        CampusMapView(
            locations = locations,
            roads = roads,
            pickup = activePickupPin,
            dropoff = activeDropoffPin,
            route = activeTripPreviewRoute,
            userLocation = userGps,
            onlineDrivers = listOfNotNull(profile?.takeIf { it.isOnline }),
            mapLayerStyle = mapLayerStyle,
            fitCampusTrigger = fitCampusTrigger,
            zoomInTrigger = zoomInTrigger,
            zoomOutTrigger = zoomOutTrigger,
            lowBandwidthMode = lowBandwidthMap,
            darkMapFilter = darkMode,
            modifier = Modifier.fillMaxSize()
        )

        // Floating top driver header + online switch + layer switcher
        Column(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Surface(
                color = MaterialTheme.colorScheme.surface.copy(alpha = 0.95f),
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(
                        1.dp,
                        if (isOnline) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                        RoundedCornerShape(18.dp)
                    )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    UserAvatar(photoPath = user.profilePhotoPath, size = 44.dp)
                    Spacer(Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(user.fullName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text(
                            "${profile?.vehicleType ?: "KEKE"} • ${profile?.plateNumber ?: "No Plate"}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(Modifier.height(2.dp))
                        StatusPill(
                            label = profile?.verificationStatus ?: "PENDING",
                            highlighted = isApproved
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            if (isOnline) "ONLINE" else "OFFLINE",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (isOnline) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Switch(
                            checked = isOnline,
                            onCheckedChange = onToggleOnline,
                            colors = SwitchDefaults.colors(checkedTrackColor = MaterialTheme.colorScheme.primary),
                            modifier = Modifier.testTag("driver_online_switch")
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                MapLayerSwitcherPill(
                    selected = mapLayerStyle,
                    onSelect = onSelectMapLayerStyle
                )
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    MapFabCircle(
                        icon = Icons.Filled.FitScreen,
                        contentDescription = "Fit campus map",
                        onClick = { fitCampusTrigger++ },
                        testTag = "driver_map_fit_button"
                    )
                    MapFabCircle(
                        icon = Icons.Filled.Add,
                        contentDescription = "Zoom in",
                        onClick = { zoomInTrigger++ },
                        testTag = "driver_map_zoom_in"
                    )
                    MapFabCircle(
                        icon = Icons.Filled.Remove,
                        contentDescription = "Zoom out",
                        onClick = { zoomOutTrigger++ },
                        testTag = "driver_map_zoom_out"
                    )
                }
            }
        }

        // Bottom scrollable dispatch sheet
        Surface(
            color = MaterialTheme.colorScheme.surface.copy(alpha = 0.97f),
            shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .heightIn(max = 360.dp)
                .border(
                    1.dp,
                    MaterialTheme.colorScheme.outline,
                    RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp)
                )
        ) {
            LazyColumn(
                modifier = Modifier.fillMaxWidth(),
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(),
                        contentAlignment = Alignment.Center
                    ) {
                        Box(
                            modifier = Modifier
                                .size(width = 40.dp, height = 4.dp)
                                .clip(RoundedCornerShape(999.dp))
                                .background(MaterialTheme.colorScheme.outlineVariant)
                        )
                    }
                }

                // Smooth pulsing dispatch status indicator
                item {
                    DriverStatusPulseBar(
                        isOnline = isOnline,
                        isApproved = isApproved,
                        openRequestsCount = openRequests.size
                    )
                }

                // Approval notice if pending
                if (!isApproved) {
                    item {
                        Surface(
                            color = MaterialTheme.colorScheme.primaryContainer,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(1.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(16.dp))
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text("Verification Pending", style = MaterialTheme.typography.titleMedium)
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    "An Operations or Super Administrator must approve your driver account inside the Admin Control Centre before you can go online and accept student rides.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }

                // Active Trip Controls (Full-width, generous touch targets)
                if (activeTrip != null) {
            item {
                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer,
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(18.dp))
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                if (activeTrip.vehicleType == VehicleType.PARCEL.name) "Active Parcel #${activeTrip.id}"
                                else "Active Trip #${activeTrip.id}",
                                style = MaterialTheme.typography.titleLarge
                            )
                            StatusPill(label = activeTrip.status, highlighted = true)
                        }
                        Text(
                            "Pickup: ${activeTrip.pickupName}\nDrop-off: ${activeTrip.dropoffName}",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Medium
                        )
                        if (activeTrip.vehicleType == VehicleType.PARCEL.name && !activeTrip.recipientName.isNullOrBlank()) {
                            Text(
                                "Recipient: ${activeTrip.recipientName}${activeTrip.recipientPhone?.let { " ($it)" }.orEmpty()}" +
                                    (activeTrip.parcelNote?.let { "\nNote: $it" }.orEmpty()),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onPrimaryContainer
                            )
                        }
                        Text(
                            "Distance: ${formatDistance(activeTrip.distanceMeters)} • Net Payout: ${formatNgn(activeTrip.driverEarningsNgn)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary
                        )

                        val isParcel = activeTrip.vehicleType == VehicleType.PARCEL.name
                        val nextAction = when (activeTrip.status) {
                            TripStatus.ACCEPTED.name -> TripStatus.ARRIVED to "Mark Arrived at Pickup"
                            TripStatus.ARRIVED.name -> TripStatus.IN_PROGRESS to if (isParcel) "Start Parcel Delivery" else "Start Campus Trip"
                            TripStatus.IN_PROGRESS.name -> TripStatus.COMPLETED to if (isParcel) "Mark Delivered & Collect ${formatNgn(activeTrip.fareNgn)}" else "Complete Trip & Collect ${formatNgn(activeTrip.fareNgn)}"
                            else -> null
                        }
                        if (nextAction != null) {
                            Button(
                                onClick = { onAdvanceTrip(activeTrip.id, nextAction.first) },
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 52.dp)
                                    .testTag("driver_advance_trip_button")
                            ) {
                                Icon(Icons.Filled.CheckCircle, contentDescription = null)
                                Spacer(Modifier.width(8.dp))
                                Text(nextAction.second, style = MaterialTheme.typography.titleMedium)
                            }
                        }
                    }
                }
            }
        }

        // Open Ride Requests Queue
        item {
            Text(
                "Incoming Campus Requests (${openRequests.size})",
                style = MaterialTheme.typography.titleLarge
            )
        }

        if (openRequests.isEmpty()) {
            item {
                EmptyStatePanel(
                    icon = Icons.Filled.ElectricRickshaw,
                    title = "No open requests right now",
                    subtitle = "When a student orders a Keke, Bike, or Parcel delivery on campus, it will appear here immediately."
                )
            }
        } else {
            items(openRequests, key = { it.id }) { req ->
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    when (req.vehicleType) {
                                        VehicleType.KEKE.name -> Icons.Filled.ElectricRickshaw
                                        VehicleType.PARCEL.name -> Icons.Filled.Inventory2
                                        else -> Icons.Filled.DirectionsBike
                                    },
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary
                                )
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    if (req.vehicleType == VehicleType.PARCEL.name) "PARCEL • #${req.id}"
                                    else "${req.vehicleType} • Trip #${req.id}",
                                    style = MaterialTheme.typography.titleSmall
                                )
                            }
                            Text(
                                formatNgn(req.driverEarningsNgn),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        Text("${req.pickupName} → ${req.dropoffName}", style = MaterialTheme.typography.bodyMedium)
                        if (req.vehicleType == VehicleType.PARCEL.name && !req.recipientName.isNullOrBlank()) {
                            Text(
                                "Recipient: ${req.recipientName}${req.recipientPhone?.let { " ($it)" }.orEmpty()}" +
                                    (req.parcelNote?.let { "\nNote: $it" }.orEmpty()),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        Text(
                            "${formatDistance(req.distanceMeters)} • ${formatDuration(req.durationSeconds)} • Gross fare ${formatNgn(req.fareNgn)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Button(
                            onClick = { onAcceptTrip(req.id) },
                            enabled = isApproved && activeTrip == null,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 48.dp)
                                .testTag("driver_accept_trip_${req.id}")
                        ) {
                            Text(if (req.vehicleType == VehicleType.PARCEL.name) "Accept Parcel Delivery" else "Accept Ride")
                        }
                    }
                }
            }
        }
            }
        }
    }
}

@Composable
private fun DriverEarningsTab(
    profile: DriverProfileEntity?,
    driverTrips: List<TripEntity>,
    onUpdateVehicle: (VehicleType, String, String) -> Unit
) {
    val completed = driverTrips.filter { it.status == TripStatus.COMPLETED.name }
    var plate by remember(profile?.id) { mutableStateOf(profile?.plateNumber.orEmpty()) }
    var color by remember(profile?.id) { mutableStateOf(profile?.vehicleColor ?: "Purple / Black") }
    var vehicleType by remember(profile?.id) {
        mutableStateOf(
            runCatching { VehicleType.valueOf(profile?.vehicleType ?: "KEKE") }.getOrDefault(VehicleType.KEKE)
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text("Driver Earnings & Vehicle", style = MaterialTheme.typography.headlineLarge)
        }
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                KpiMetricCard(
                    title = "Total Payout",
                    value = formatNgn(profile?.totalEarningsNgn ?: 0.0),
                    subtitle = "${completed.size} completed trips",
                    icon = Icons.Filled.TrendingUp,
                    accent = true,
                    modifier = Modifier.weight(1f)
                )
                KpiMetricCard(
                    title = "Rating",
                    value = String.format("%.1f ★", profile?.ratingAvg ?: 5.0),
                    subtitle = "${profile?.ratingCount ?: 0} reviews",
                    icon = Icons.Filled.Star,
                    modifier = Modifier.weight(1f)
                )
            }
        }
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Vehicle Information", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        VehicleType.driverVehicles.forEach { vt ->
                            OutlinedButton(
                                onClick = { vehicleType = vt },
                                colors = if (vehicleType == vt) {
                                    ButtonDefaults.outlinedButtonColors(
                                        containerColor = MaterialTheme.colorScheme.primaryContainer,
                                        contentColor = MaterialTheme.colorScheme.primary
                                    )
                                } else ButtonDefaults.outlinedButtonColors(),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp)
                            ) {
                                Text(vt.shortLabel)
                            }
                        }
                    }
                    OutlinedTextField(
                        value = plate,
                        onValueChange = { plate = it.uppercase() },
                        label = { Text("Plate Number") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = color,
                        onValueChange = { color = it },
                        label = { Text("Vehicle Color") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Button(
                        onClick = { onUpdateVehicle(vehicleType, plate, color) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp)
                    ) {
                        Text("Save Vehicle Details")
                    }
                }
            }
        }
        item {
            Text("Completed Trips (${completed.size})", style = MaterialTheme.typography.titleMedium)
        }
        items(completed, key = { it.id }) { trip ->
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${trip.pickupName} → ${trip.dropoffName}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                        Text(formatTimestamp(trip.createdAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text(formatNgn(trip.driverEarningsNgn), style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }
}
