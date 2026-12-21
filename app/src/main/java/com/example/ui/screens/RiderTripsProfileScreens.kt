package com.example.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.DataSaverOn
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.ElectricRickshaw
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material.icons.filled.ReportProblem
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.example.R
import com.example.data.local.AnnouncementEntity
import com.example.data.local.CampusLocationEntity
import com.example.data.local.TripEntity
import com.example.data.local.UserEntity
import com.example.data.model.AccountSettingsState
import com.example.data.model.ComplaintCategory
import com.example.data.model.IdCardStatus
import com.example.data.model.PreferredPaymentMethod
import com.example.data.model.TripStatus
import com.example.data.model.VehicleType
import com.example.ui.components.EmptyStatePanel
import com.example.ui.components.StatusPill
import com.example.ui.components.UserAvatar
import com.example.ui.components.formatDistance
import com.example.ui.components.formatDuration
import com.example.ui.components.formatNgn
import com.example.ui.components.formatTimestamp
import java.io.File

@Composable
fun RiderTripsHistoryScreen(
    trips: List<TripEntity>,
    announcements: List<AnnouncementEntity>,
    onRateTrip: (Long, Int, String) -> Unit,
    onSubmitComplaint: (Long?, Long?, ComplaintCategory, String) -> Unit
) {
    var reportTrip by remember { mutableStateOf<TripEntity?>(null) }
    var rateTripTarget by remember { mutableStateOf<TripEntity?>(null) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Your Rides & Notices", style = MaterialTheme.typography.headlineLarge)
            Spacer(Modifier.height(4.dp))
            Text(
                "${trips.size} total campus trips recorded",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        if (announcements.isNotEmpty()) {
            item {
                val latest = announcements.first()
                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(16.dp))
                ) {
                    Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.Top) {
                        Icon(Icons.Filled.Campaign, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(latest.title, style = MaterialTheme.typography.titleSmall)
                            Text(latest.body, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }

        if (trips.isEmpty()) {
            item {
                EmptyStatePanel(
                    icon = Icons.Filled.ElectricRickshaw,
                    title = "No rides yet",
                    subtitle = "Head to the Ride tab, pick a hostel or faculty, and order a Keke, Bike, or Parcel delivery."
                )
            }
        } else {
            items(trips, key = { it.id }) { trip ->
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                if (trip.vehicleType == "PARCEL") "PARCEL DELIVERY • #${trip.id}"
                                else "${trip.vehicleType} • #${trip.id}",
                                style = MaterialTheme.typography.titleSmall
                            )
                            StatusPill(label = trip.status, highlighted = trip.status == "COMPLETED")
                        }
                        Spacer(Modifier.height(6.dp))
                        Text("${trip.pickupName} → ${trip.dropoffName}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                        if (trip.vehicleType == "PARCEL" && !trip.recipientName.isNullOrBlank()) {
                            Spacer(Modifier.height(2.dp))
                            Text(
                                "Recipient: ${trip.recipientName}${trip.recipientPhone?.let { " ($it)" }.orEmpty()}" +
                                    (trip.parcelNote?.let { " • $it" }.orEmpty()),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            "${formatTimestamp(trip.createdAt)} • ${formatDistance(trip.distanceMeters)} • ${formatDuration(trip.durationSeconds)} • ${formatNgn(trip.fareNgn)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            OutlinedButton(
                                onClick = { reportTrip = trip },
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) {
                                Icon(Icons.Filled.ReportProblem, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Report")
                            }
                            if (trip.riderRating != null) {
                                StatusPill(label = "Rated ${trip.riderRating}/5", highlighted = false)
                            } else if (trip.status == TripStatus.COMPLETED.name) {
                                Button(
                                    onClick = { rateTripTarget = trip },
                                    modifier = Modifier
                                        .heightIn(min = 48.dp)
                                        .testTag("history_rate_trip_${trip.id}")
                                ) {
                                    Icon(Icons.Filled.Star, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Rate")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    reportTrip?.let { t ->
        ReportComplaintDialog(
            tripId = t.id,
            againstUserId = t.driverId,
            onSubmit = { cat, desc ->
                onSubmitComplaint(t.driverId, t.id, cat, desc)
                reportTrip = null
            },
            onDismiss = { reportTrip = null }
        )
    }

    rateTripTarget?.let { t ->
        var rating by remember(t.id) { mutableIntStateOf(5) }
        var review by remember(t.id) { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { rateTripTarget = null },
            containerColor = MaterialTheme.colorScheme.surfaceContainer,
            title = { Text("Rate Trip #${t.id}") },
            text = {
                Column {
                    Text("${t.pickupName} → ${t.dropoffName}", style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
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
                Button(onClick = {
                    onRateTrip(t.id, rating, review)
                    rateTripTarget = null
                }) {
                    Text("Submit")
                }
            },
            dismissButton = {
                TextButton(onClick = { rateTripTarget = null }) {
                    Text("Cancel")
                }
            }
        )
    }
}

@Composable
fun SharedProfileScreen(
    user: UserEntity,
    announcements: List<AnnouncementEntity>,
    locations: List<CampusLocationEntity> = emptyList(),
    trips: List<TripEntity> = emptyList(),
    accountSettings: AccountSettingsState = AccountSettingsState(),
    darkMode: Boolean,
    lowBandwidthMap: Boolean,
    isRider: Boolean,
    driverRatingAvg: Double? = null,
    driverEarningsNgn: Double? = null,
    onUploadAvatar: (Uri) -> Unit,
    onUploadIdCard: ((Uri, String?) -> Unit)? = null,
    onUpdateProfile: (String, String?, String) -> Unit,
    onChangePassword: (String, String) -> Unit = { _, _ -> },
    onDeleteAccount: (String) -> Unit = {},
    onSaveHomeLocation: (Long?) -> Unit = {},
    onSaveFacultyLocation: (Long?) -> Unit = {},
    onQuickRideTo: (CampusLocationEntity) -> Unit = {},
    onSaveEmergencyContact: (String, String) -> Unit = { _, _ -> },
    onToggleRidePin: () -> Unit = {},
    onRegenerateRidePin: () -> Unit = {},
    onTogglePushAlerts: () -> Unit = {},
    onSelectPreferredPayment: (PreferredPaymentMethod) -> Unit = {},
    onSubmitComplaint: (Long?, Long?, ComplaintCategory, String) -> Unit = { _, _, _, _ -> },
    onOpenActivity: () -> Unit = {},
    onToggleDarkMode: () -> Unit,
    onToggleLowBandwidthMap: () -> Unit,
    onLogout: () -> Unit
) {
    val context = LocalContext.current
    var name by remember(user.id) { mutableStateOf(user.fullName) }
    var email by remember(user.id) { mutableStateOf(user.email.orEmpty()) }
    var university by remember(user.id) { mutableStateOf(user.university) }
    var showUniPicker by remember { mutableStateOf(false) }
    var pickingSavedSlot by remember { mutableStateOf<String?>(null) } // "home" or "faculty"
    var showPaymentDialog by remember { mutableStateOf(false) }
    var showSafetyDialog by remember { mutableStateOf(false) }
    var showHelpDialog by remember { mutableStateOf(false) }
    var showPasswordDialog by remember { mutableStateOf(false) }
    var showDeleteAccountDialog by remember { mutableStateOf(false) }
    var showReportDialog by remember { mutableStateOf(false) }
    var showEditDetails by remember { mutableStateOf(false) }

    val avatarPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) onUploadAvatar(uri)
    }
    val idPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null && onUploadIdCard != null) onUploadIdCard(uri, user.studentIdNumber)
    }

    val completedTrips = remember(trips) { trips.filter { it.status == TripStatus.COMPLETED.name } }
    val parcelsCount = remember(trips) { trips.count { it.vehicleType == VehicleType.PARCEL.name } }
    val totalSpentNgn = remember(completedTrips) { completedTrips.sumOf { it.fareNgn } }
    val homeLocation = remember(locations, accountSettings.savedHomeLocationId) {
        locations.firstOrNull { it.id == accountSettings.savedHomeLocationId }
    }
    val facultyLocation = remember(locations, accountSettings.savedFacultyLocationId) {
        locations.firstOrNull { it.id == accountSettings.savedFacultyLocationId }
    }
    val inviteCode = remember(user.id, user.phone) {
        val tail = user.phone.filter { it.isDigit() }.takeLast(4).ifBlank { "${user.id}" }
        "CR-BHU-$tail"
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Account", style = MaterialTheme.typography.headlineLarge)
            StatusPill(label = user.accountStatus, highlighted = user.accountStatus == "ACTIVE")
        }

        // Avatar & User Summary Card (Uber/Bolt Hero Card)
        Surface(
            color = MaterialTheme.colorScheme.surfaceContainer,
            shape = RoundedCornerShape(20.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
        ) {
            Row(
                modifier = Modifier.padding(16.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                UserAvatar(
                    photoPath = user.profilePhotoPath,
                    size = 72.dp,
                    onClick = {
                        avatarPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                    }
                )
                Spacer(Modifier.width(14.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(user.fullName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Text(user.phone, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                    Text(user.university, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                avatarPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                            },
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                            modifier = Modifier
                                .heightIn(min = 48.dp)
                                .testTag("profile_upload_avatar_button")
                        ) {
                            Icon(Icons.Filled.PhotoCamera, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Photo")
                        }
                        OutlinedButton(
                            onClick = { showEditDetails = !showEditDetails },
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                            modifier = Modifier
                                .heightIn(min = 48.dp)
                                .testTag("profile_edit_details_button")
                        ) {
                            Text(if (showEditDetails) "Hide" else "Edit")
                        }
                    }
                }
            }
        }

        // Quick Shortcut Tiles: Help • Safety • Activity
        AccountQuickShortcutsRow(
            onHelpClick = { showHelpDialog = true },
            onSafetyClick = { showSafetyDialog = true },
            onActivityClick = onOpenActivity,
            activityLabel = if (isRider) "Activity" else "Earnings"
        )

        // Live Stats Strip (real Room data)
        AccountStatsStrip(
            isRider = isRider,
            completedTrips = completedTrips.size,
            totalAmountNgn = if (isRider) totalSpentNgn else (driverEarningsNgn ?: 0.0),
            secondaryValue = if (isRider) "$parcelsCount" else String.format("%.1f ★", driverRatingAvg ?: 5.0),
            secondaryLabel = if (isRider) "Parcels Sent" else "Driver Rating"
        )

        // Saved Campus Places (Hostel / Home & Faculty / Main Stop)
        if (locations.isNotEmpty()) {
            SavedPlacesCard(
                homeLocation = homeLocation,
                facultyLocation = facultyLocation,
                isRider = isRider,
                onPickHome = { pickingSavedSlot = "home" },
                onPickFaculty = { pickingSavedSlot = "faculty" },
                onQuickRideTo = onQuickRideTo
            )
        }

        // Student ID Card Section (Rider)
        if (isRider && onUploadIdCard != null) {
            val idFile = user.idCardPhotoPath?.let { File(it) }?.takeIf { it.exists() }
            val idStatus = runCatching { IdCardStatus.valueOf(user.idCardStatus) }.getOrDefault(
                if (idFile != null) IdCardStatus.PENDING else IdCardStatus.NOT_UPLOADED
            )
            val statusLabel = when (idStatus) {
                IdCardStatus.APPROVED -> "APPROVED"
                IdCardStatus.PENDING -> "PENDING"
                IdCardStatus.REJECTED -> "REJECTED"
                IdCardStatus.NOT_UPLOADED -> "REQUIRED"
            }
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(
                        width = if (idStatus == IdCardStatus.REJECTED) 1.5.dp else 1.dp,
                        color = if (idStatus == IdCardStatus.APPROVED) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                        shape = RoundedCornerShape(18.dp)
                    )
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Badge, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Spacer(Modifier.width(8.dp))
                            Text("Student ID Verification", style = MaterialTheme.typography.titleMedium)
                        }
                        StatusPill(label = statusLabel, highlighted = idStatus == IdCardStatus.APPROVED)
                    }
                    when (idStatus) {
                        IdCardStatus.PENDING -> {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                "Submitted for Admin review. Ride booking unlocks once approved.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        IdCardStatus.REJECTED -> {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                "Rejected by Admin: ${user.idCardRejectionReason?.takeIf { it.isNotBlank() } ?: "Please upload a clearer photo of your Student ID."}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onBackground,
                                fontWeight = FontWeight.Medium
                            )
                        }
                        IdCardStatus.APPROVED -> {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                "Verified by Admin. You can book rides and send parcels freely.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        IdCardStatus.NOT_UPLOADED -> Unit
                    }
                    Spacer(Modifier.height(10.dp))
                    if (idFile != null) {
                        AsyncImage(
                            model = idFile,
                            contentDescription = stringResource(R.string.cd_student_id),
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(150.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                        )
                        Spacer(Modifier.height(10.dp))
                    }
                    Button(
                        onClick = {
                            idPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp)
                            .testTag("profile_upload_id_button")
                    ) {
                        Text(
                            when {
                                idStatus == IdCardStatus.REJECTED -> "Re-upload Student ID Card"
                                idFile != null -> "Update ID Card Photo"
                                else -> "Upload Student ID Card"
                            }
                        )
                    }
                }
            }
        }

        // Collapsible Editable Profile Details
        if (showEditDetails) {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.6f), RoundedCornerShape(18.dp))
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Edit Account Details", style = MaterialTheme.typography.titleMedium)
                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it },
                        label = { Text("Full Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Email (Optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainerHigh,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 52.dp)
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                            .clickable { showUniPicker = true }
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Filled.School, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Spacer(Modifier.width(10.dp))
                            Text(university, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                    Button(
                        onClick = {
                            onUpdateProfile(name, email.ifBlank { null }, university)
                            showEditDetails = false
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp)
                    ) {
                        Text("Save Changes")
                    }
                }
            }
        }

        // Rides, Payment & Security Hub
        Surface(
            color = MaterialTheme.colorScheme.surfaceContainer,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Payment, Safety & Support", style = MaterialTheme.typography.titleMedium)
                AccountActionRow(
                    icon = Icons.Filled.AccountBalanceWallet,
                    title = "Payment Preferences",
                    subtitle = accountSettings.preferredPayment.label,
                    onClick = { showPaymentDialog = true },
                    testTag = "account_payment_row"
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                AccountActionRow(
                    icon = Icons.Filled.Shield,
                    title = "Safety Center & Boarding PIN",
                    subtitle = if (accountSettings.emergencyContactName.isNotBlank()) {
                        "Trusted contact: ${accountSettings.emergencyContactName}"
                    } else {
                        "Add an emergency contact or enable boarding PIN"
                    },
                    badgeText = if (accountSettings.ridePinEnabled) "PIN ON" else null,
                    onClick = { showSafetyDialog = true },
                    testTag = "account_safety_row"
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                AccountActionRow(
                    icon = Icons.AutoMirrored.Filled.HelpOutline,
                    title = "Help & Campus FAQs",
                    subtitle = "Get support or report a trip issue",
                    onClick = { showHelpDialog = true },
                    testTag = "account_help_row"
                )
            }
        }

        // Invite Friends / Share Campus Rider Card
        ShareCampusRiderCard(
            inviteCode = inviteCode,
            onShare = {
                val shareText = "Ride across Bingham University easily with Campus Rider — order a Keke, Bike, or Send a Parcel! Use my invite code: $inviteCode"
                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, shareText)
                }
                runCatching { context.startActivity(Intent.createChooser(sendIntent, "Share Campus Rider")) }
            }
        )

        // App Preferences
        Surface(
            color = MaterialTheme.colorScheme.surfaceContainer,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("App Preferences", style = MaterialTheme.typography.titleMedium)
                SettingSwitchRow(
                    icon = Icons.Filled.DarkMode,
                    title = "Obsidian Dark Theme",
                    subtitle = "Black/Purple dark mode vs Crisp White light mode",
                    checked = darkMode,
                    onToggle = onToggleDarkMode
                )
                SettingSwitchRow(
                    icon = Icons.Filled.DataSaverOn,
                    title = "Low-Bandwidth Map Mode",
                    subtitle = "Optimizes OpenStreetMap tiles for slow connections",
                    checked = lowBandwidthMap,
                    onToggle = onToggleLowBandwidthMap
                )
                SettingSwitchRow(
                    icon = Icons.Filled.Notifications,
                    title = "Ride & Dispatch Alerts",
                    subtitle = "Receive live campus ride and announcement notifications",
                    checked = accountSettings.pushAlertsEnabled,
                    onToggle = onTogglePushAlerts
                )
            }
        }

        // Account Settings: Change Password & Delete Account
        Surface(
            color = MaterialTheme.colorScheme.surfaceContainer,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(18.dp))
                .testTag("account_settings_card")
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        Icons.Filled.Settings,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(20.dp)
                    )
                    Text("Account Settings", style = MaterialTheme.typography.titleMedium)
                }
                Spacer(Modifier.height(2.dp))
                AccountActionRow(
                    icon = Icons.Filled.Lock,
                    title = "Change Password",
                    subtitle = "Update your login password securely",
                    onClick = { showPasswordDialog = true },
                    testTag = "account_settings_change_password"
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                AccountActionRow(
                    icon = Icons.Filled.DeleteForever,
                    title = "Delete Account",
                    subtitle = "Permanently remove your profile and sign out",
                    destructive = true,
                    onClick = { showDeleteAccountDialog = true },
                    testTag = "account_settings_delete_account"
                )
            }
        }

        // Announcements feed
        if (announcements.isNotEmpty()) {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(18.dp))
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Campus Announcements", style = MaterialTheme.typography.titleMedium)
                    announcements.take(4).forEach { ann ->
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(MaterialTheme.colorScheme.surfaceContainerHigh, RoundedCornerShape(10.dp))
                                .padding(10.dp)
                        ) {
                            Text(ann.title, style = MaterialTheme.typography.titleSmall)
                            Text(ann.body, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(formatTimestamp(ann.createdAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }

        // Sign out button
        Button(
            onClick = onLogout,
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.onBackground,
                contentColor = MaterialTheme.colorScheme.background
            ),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 52.dp)
                .testTag("sign_out_button")
        ) {
            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Sign Out", style = MaterialTheme.typography.titleMedium)
        }

        Column(
            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                "Member since ${formatTimestamp(user.createdAt)}",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                "Campus Rider v1.0 • Bingham University, Karu",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.outline
            )
        }
        Spacer(Modifier.height(12.dp))
    }

    if (showUniPicker) {
        UniversityPickerDialog(
            selected = university,
            onSelect = {
                university = it
                showUniPicker = false
            },
            onDismiss = { showUniPicker = false }
        )
    }

    if (pickingSavedSlot != null) {
        LocationPickerModal(
            title = if (pickingSavedSlot == "home") "Save Hostel / Home" else "Save Faculty / Main Stop",
            locations = locations,
            onPick = { loc ->
                if (pickingSavedSlot == "home") onSaveHomeLocation(loc.id) else onSaveFacultyLocation(loc.id)
                pickingSavedSlot = null
            },
            onDismiss = { pickingSavedSlot = null }
        )
    }

    if (showPaymentDialog) {
        PaymentPreferenceDialog(
            current = accountSettings.preferredPayment,
            onSelect = onSelectPreferredPayment,
            onDismiss = { showPaymentDialog = false }
        )
    }

    if (showSafetyDialog) {
        SafetyCenterDialog(
            settings = accountSettings,
            userName = user.fullName,
            onSaveEmergencyContact = onSaveEmergencyContact,
            onToggleRidePin = onToggleRidePin,
            onRegenerateRidePin = onRegenerateRidePin,
            onOpenReport = { showReportDialog = true },
            onDismiss = { showSafetyDialog = false }
        )
    }

    if (showHelpDialog) {
        HelpCenterDialog(
            onReportIssue = { showReportDialog = true },
            onDismiss = { showHelpDialog = false }
        )
    }

    if (showPasswordDialog) {
        ChangePasswordDialog(
            onSubmit = onChangePassword,
            onDismiss = { showPasswordDialog = false }
        )
    }

    if (showDeleteAccountDialog) {
        DeleteAccountDialog(
            userName = user.fullName,
            phone = user.phone,
            onConfirm = onDeleteAccount,
            onDismiss = { showDeleteAccountDialog = false }
        )
    }

    if (showReportDialog) {
        ReportComplaintDialog(
            tripId = null,
            againstUserId = null,
            onSubmit = { cat, desc ->
                onSubmitComplaint(null, null, cat, desc)
                showReportDialog = false
            },
            onDismiss = { showReportDialog = false }
        )
    }
}

@Composable
private fun SettingSwitchRow(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String,
    checked: Boolean,
    onToggle: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Switch(
            checked = checked,
            onCheckedChange = { onToggle() },
            colors = SwitchDefaults.colors(checkedTrackColor = MaterialTheme.colorScheme.primary)
        )
    }
}

@Composable
fun ReportComplaintDialog(
    tripId: Long?,
    againstUserId: Long?,
    onSubmit: (ComplaintCategory, String) -> Unit,
    onDismiss: () -> Unit
) {
    var category by remember { mutableStateOf(ComplaintCategory.OTHER) }
    var description by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
        title = { Text("Submit Safety / Ride Report") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Select issue type", style = MaterialTheme.typography.labelMedium)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf(ComplaintCategory.UNSAFE_DRIVING, ComplaintCategory.INCORRECT_FARE, ComplaintCategory.LOST_ITEM).forEach { cat ->
                        StatusPill(
                            label = cat.label.substringBefore(" "),
                            highlighted = category == cat,
                            modifier = Modifier.clickable { category = cat }
                        )
                    }
                }
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Describe what happened") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(onClick = { onSubmit(category, description) }) {
                Text("Submit Report")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}
