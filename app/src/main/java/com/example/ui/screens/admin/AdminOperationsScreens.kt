package com.example.ui.screens.admin

import android.content.Intent
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.LockReset
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import java.security.SecureRandom
import com.example.data.local.AnnouncementEntity
import com.example.data.local.ComplaintEntity
import com.example.data.local.DriverProfileEntity
import com.example.data.local.TripEntity
import com.example.data.local.UserEntity
import com.example.data.model.AccountStatus
import com.example.data.model.AnnouncementAudience
import com.example.data.model.AnnouncementType
import com.example.data.model.ComplaintStatus
import com.example.data.model.DriverVerificationStatus
import com.example.data.model.IdCardStatus
import com.example.data.model.TripStatus
import com.example.ui.components.ConfirmActionDialog
import com.example.ui.components.StatusPill
import com.example.ui.components.formatDistance
import com.example.ui.components.formatNgn
import com.example.ui.components.formatTimestamp
import java.io.File

@Composable
fun AdminUsersScreen(
    users: List<UserEntity>,
    trips: List<TripEntity>,
    onSetStatus: (Long, AccountStatus, String?) -> Unit,
    onDelete: (Long) -> Unit,
    onResetPassword: (Long, String) -> Unit,
    onEditUser: (Long, String, String?, String, String?) -> Unit,
    onReviewIdCard: (Long, IdCardStatus, String?) -> Unit
) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    var query by remember { mutableStateOf("") }
    var roleFilter by remember { mutableStateOf<String?>(null) }
    var confirmDeleteUser by remember { mutableStateOf<UserEntity?>(null) }
    var resetPwUser by remember { mutableStateOf<UserEntity?>(null) }
    var editUserTarget by remember { mutableStateOf<UserEntity?>(null) }
    var reviewIdUser by remember { mutableStateOf<UserEntity?>(null) }

    val pendingIdCount = remember(users) {
        users.count {
            it.role == "RIDER" &&
                !it.idCardPhotoPath.isNullOrBlank() &&
                it.idCardStatus == IdCardStatus.PENDING.name
        }
    }

    val filtered = remember(users, query, roleFilter) {
        users.filter { u ->
            val matchRole = when (roleFilter) {
                null -> true
                "PENDING_ID" -> u.role == "RIDER" && !u.idCardPhotoPath.isNullOrBlank() && u.idCardStatus == IdCardStatus.PENDING.name
                else -> u.role == roleFilter
            }
            val matchQuery = query.isBlank() ||
                u.fullName.contains(query, true) ||
                u.phone.contains(query, true) ||
                (u.email?.contains(query, true) == true) ||
                (u.studentIdNumber?.contains(query, true) == true)
            matchRole && matchQuery
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search name, phone, email, matric ID…") },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(Modifier.height(8.dp))
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(
                    null to "All (${users.size})",
                    "PENDING_ID" to "Pending ID ($pendingIdCount)",
                    "RIDER" to "Riders",
                    "DRIVER" to "Drivers",
                    "ADMIN" to "Admins"
                ).forEach { (key, lbl) ->
                    FilterChip(
                        selected = roleFilter == key,
                        onClick = { roleFilter = key },
                        label = { Text(lbl) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = MaterialTheme.colorScheme.primary,
                            selectedLabelColor = MaterialTheme.colorScheme.onPrimary
                        ),
                        modifier = Modifier.testTag("admin_user_filter_${key?.lowercase() ?: "all"}")
                    )
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                Text(
                    if (roleFilter == "PENDING_ID") "No student ID cards are waiting for approval."
                    else "No matching user accounts found.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(vertical = 12.dp)
                )
            }
        }

        items(filtered, key = { it.id }) { u ->
            val tripCount = trips.count { it.riderId == u.id || it.driverId == u.id }
            val idFile = u.idCardPhotoPath?.let { File(it) }?.takeIf { it.exists() }
            val idStatus = runCatching { IdCardStatus.valueOf(u.idCardStatus) }.getOrDefault(IdCardStatus.NOT_UPLOADED)

            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(
                        1.dp,
                        if (u.role == "RIDER" && idStatus == IdCardStatus.PENDING) MaterialTheme.colorScheme.primary
                        else MaterialTheme.colorScheme.outline,
                        RoundedCornerShape(16.dp)
                    )
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(u.fullName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Text("${u.phone} • ${u.university}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("Trips: $tripCount • Matric ID: ${u.studentIdNumber ?: "—"}", style = MaterialTheme.typography.labelSmall)
                        }
                        Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            StatusPill(label = u.role, highlighted = u.role == "ADMIN")
                            StatusPill(label = u.accountStatus, inverted = u.accountStatus != "ACTIVE")
                        }
                    }

                    // Student ID Card approval strip (for Riders)
                    if (u.role == "RIDER") {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerHigh,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(12.dp))
                                .clickable(enabled = idFile != null) { reviewIdUser = u }
                        ) {
                            Row(
                                modifier = Modifier.padding(10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                if (idFile != null) {
                                    AsyncImage(
                                        model = idFile,
                                        contentDescription = "Student ID card thumbnail",
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .size(width = 64.dp, height = 44.dp)
                                            .clip(RoundedCornerShape(8.dp))
                                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(8.dp))
                                    )
                                } else {
                                    Icon(
                                        Icons.Filled.Badge,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(28.dp)
                                    )
                                }
                                Column(Modifier.weight(1f)) {
                                    Text("Student ID Card", style = MaterialTheme.typography.labelLarge)
                                    StatusPill(
                                        label = idStatus.label.uppercase(),
                                        highlighted = idStatus == IdCardStatus.APPROVED || idStatus == IdCardStatus.PENDING,
                                        inverted = idStatus == IdCardStatus.REJECTED
                                    )
                                    if (!u.idCardRejectionReason.isNullOrBlank() && idStatus == IdCardStatus.REJECTED) {
                                        Text(
                                            u.idCardRejectionReason,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                                if (idFile != null) {
                                    Button(
                                        onClick = { reviewIdUser = u },
                                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                        modifier = Modifier
                                            .heightIn(min = 48.dp)
                                            .testTag("admin_review_id_${u.id}")
                                    ) {
                                        Text(if (idStatus == IdCardStatus.PENDING) "Review ID" else "View ID")
                                    }
                                }
                            }
                        }
                    }

                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = { editUserTarget = u },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) { Text("Edit") }
                        OutlinedButton(
                            onClick = { resetPwUser = u },
                            modifier = Modifier
                                .heightIn(min = 48.dp)
                                .testTag("admin_reset_pw_${u.id}")
                        ) {
                            Icon(Icons.Filled.LockReset, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Reset Password")
                        }
                        if (u.accountStatus == AccountStatus.ACTIVE.name) {
                            OutlinedButton(onClick = { onSetStatus(u.id, AccountStatus.SUSPENDED, "Admin review") }, modifier = Modifier.heightIn(min = 48.dp)) { Text("Suspend") }
                            OutlinedButton(onClick = { onSetStatus(u.id, AccountStatus.BANNED, "Policy violation") }, modifier = Modifier.heightIn(min = 48.dp)) { Text("Ban") }
                        } else {
                            Button(onClick = { onSetStatus(u.id, AccountStatus.ACTIVE, null) }, modifier = Modifier.heightIn(min = 48.dp)) { Text("Restore") }
                        }
                        Button(
                            onClick = { confirmDeleteUser = u },
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.onBackground, contentColor = MaterialTheme.colorScheme.background),
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) { Text("Delete") }
                    }
                }
            }
        }
    }

    reviewIdUser?.let { target ->
        val idFile = target.idCardPhotoPath?.let { File(it) }?.takeIf { it.exists() }
        var reason by remember(target.id) { mutableStateOf(target.idCardRejectionReason.orEmpty()) }
        val presets = listOf("Blurry photo", "Not a valid Student ID", "ID card expired", "Name mismatch")

        AlertDialog(
            onDismissRequest = { reviewIdUser = null },
            containerColor = MaterialTheme.colorScheme.surfaceContainer,
            title = { Text("Review Student ID: ${target.fullName}") },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        "${target.phone} • ${target.university}\nMatric ID: ${target.studentIdNumber ?: "Not provided"}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (idFile != null) {
                        AsyncImage(
                            model = idFile,
                            contentDescription = "Uploaded Student ID photo for ${target.fullName}",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(220.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                        )
                    } else {
                        Text("ID image file is unavailable.", color = MaterialTheme.colorScheme.error)
                    }
                    Button(
                        onClick = {
                            onReviewIdCard(target.id, IdCardStatus.APPROVED, null)
                            reviewIdUser = null
                        },
                        enabled = idFile != null,
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp)
                            .testTag("admin_approve_id_confirm")
                    ) {
                        Icon(Icons.Filled.CheckCircle, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Approve Student ID")
                    }
                    Text("Or reject with a reason:", style = MaterialTheme.typography.labelMedium)
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        presets.forEach { preset ->
                            FilterChip(
                                selected = reason == preset,
                                onClick = { reason = preset },
                                label = { Text(preset) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = reason,
                        onValueChange = { reason = it },
                        label = { Text("Rejection reason (if rejecting)") },
                        singleLine = false,
                        minLines = 2,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                OutlinedButton(
                    onClick = {
                        onReviewIdCard(target.id, IdCardStatus.REJECTED, reason)
                        reviewIdUser = null
                    },
                    modifier = Modifier.heightIn(min = 48.dp).testTag("admin_reject_id_confirm")
                ) {
                    Text("Reject ID")
                }
            },
            dismissButton = {
                TextButton(onClick = { reviewIdUser = null }) { Text("Close") }
            }
        )
    }

    confirmDeleteUser?.let { target ->
        ConfirmActionDialog(
            title = "Delete User Account?",
            message = "Permanently delete ${target.fullName} (${target.phone})? This action is audited and cannot be undone.",
            confirmLabel = "Delete",
            onConfirm = { onDelete(target.id); confirmDeleteUser = null },
            onDismiss = { confirmDeleteUser = null }
        )
    }

    resetPwUser?.let { target ->
        var newPw by remember(target.id) { mutableStateOf("") }
        var didReset by remember(target.id) { mutableStateOf(false) }
        val chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
        val rng = remember(target.id) { SecureRandom() }
        val generateTempPassword = {
            (1..8).map { chars[rng.nextInt(chars.length)] }.joinToString("")
        }

        AlertDialog(
            onDismissRequest = { resetPwUser = null },
            containerColor = MaterialTheme.colorScheme.surfaceContainer,
            title = { Text("Reset Password") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        "${target.fullName} (${target.phone})\nSet a new temporary password or auto-generate one to share with the user.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    OutlinedTextField(
                        value = newPw,
                        onValueChange = { newPw = it; didReset = false },
                        label = { Text("New Password (min 6 chars)") },
                        singleLine = true,
                        trailingIcon = {
                            if (newPw.isNotEmpty()) {
                                IconButton(onClick = { clipboard.setText(AnnotatedString(newPw)) }) {
                                    Icon(Icons.Filled.ContentCopy, contentDescription = "Copy password")
                                }
                            }
                        },
                        supportingText = {
                            if (newPw.isNotEmpty() && newPw.length < 6) {
                                Text("Must be at least 6 characters")
                            }
                        },
                        modifier = Modifier.fillMaxWidth().testTag("admin_reset_pw_input")
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        OutlinedButton(
                            onClick = { newPw = generateTempPassword(); didReset = false },
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                        ) {
                            Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Generate")
                        }
                        if (newPw.length >= 6) {
                            OutlinedButton(
                                onClick = {
                                    clipboard.setText(AnnotatedString(newPw))
                                    val sendIntent = Intent(Intent.ACTION_SEND).apply {
                                        type = "text/plain"
                                        putExtra(
                                            Intent.EXTRA_TEXT,
                                            "Hi ${target.fullName}, your Campus Rider password has been reset. Temporary password: $newPw — please change it in Account > Account Settings > Change Password after signing in."
                                        )
                                    }
                                    runCatching { context.startActivity(Intent.createChooser(sendIntent, "Share Temporary Password")) }
                                },
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) {
                                Icon(Icons.Filled.Share, contentDescription = "Share temporary password", modifier = Modifier.size(18.dp))
                            }
                        }
                    }
                    if (didReset) {
                        Text(
                            "Password reset saved! Copy or share the temporary password above.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            },
            confirmButton = {
                if (didReset) {
                    Button(onClick = { resetPwUser = null }) { Text("Done") }
                } else {
                    Button(
                        enabled = newPw.length >= 6,
                        onClick = {
                            clipboard.setText(AnnotatedString(newPw))
                            onResetPassword(target.id, newPw)
                            didReset = true
                        },
                        modifier = Modifier.testTag("admin_reset_pw_confirm")
                    ) { Text("Reset & Copy") }
                }
            },
            dismissButton = {
                if (!didReset) {
                    TextButton(onClick = { resetPwUser = null }) { Text("Cancel") }
                }
            }
        )
    }

    editUserTarget?.let { target ->
        var name by remember { mutableStateOf(target.fullName) }
        var email by remember { mutableStateOf(target.email.orEmpty()) }
        var uni by remember { mutableStateOf(target.university) }
        var sid by remember { mutableStateOf(target.studentIdNumber.orEmpty()) }
        AlertDialog(
            onDismissRequest = { editUserTarget = null },
            title = { Text("Edit User Info") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Full Name") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email (Optional)") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = uni, onValueChange = { uni = it }, label = { Text("University") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = sid, onValueChange = { sid = it }, label = { Text("Student ID") }, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                Button(onClick = {
                    onEditUser(target.id, name, email.ifBlank { null }, uni, sid.ifBlank { null })
                    editUserTarget = null
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { editUserTarget = null }) { Text("Cancel") } }
        )
    }
}

@Composable
fun AdminDriversScreen(
    users: List<UserEntity>,
    drivers: List<DriverProfileEntity>,
    trips: List<TripEntity>,
    onVerifyDriver: (Long, DriverVerificationStatus, String?) -> Unit,
    onFlagDriver: (Long, Boolean, String?) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text("Driver Applications & Fleet (${drivers.size})", style = MaterialTheme.typography.titleLarge)
        }
        if (drivers.isEmpty()) {
            item {
                Text("No drivers have registered yet.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        items(drivers, key = { it.id }) { drv ->
            val owner = users.firstOrNull { it.id == drv.userId }
            val completed = trips.count { it.driverId == drv.userId && it.status == TripStatus.COMPLETED.name }
            val cancelled = trips.count { it.driverId == drv.userId && it.status == TripStatus.CANCELLED.name }

            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(
                        1.dp,
                        if (drv.isFlagged) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                        RoundedCornerShape(16.dp)
                    )
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(owner?.fullName ?: "Driver #${drv.userId}", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Text("${drv.vehicleType} • ${drv.plateNumber} • ${drv.vehicleColor}", style = MaterialTheme.typography.bodySmall)
                            Text(
                                "Earnings: ${formatNgn(drv.totalEarningsNgn)} • Rating: ${String.format("%.1f", drv.ratingAvg)}★ • $completed done / $cancelled cancel",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            StatusPill(drv.verificationStatus, highlighted = drv.verificationStatus == "APPROVED")
                            StatusPill(if (drv.isCarryingPassenger) "ON TRIP" else if (drv.isOnline) "ONLINE" else "OFFLINE")
                        }
                    }
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(onClick = { onVerifyDriver(drv.userId, DriverVerificationStatus.APPROVED, "Verified") }, modifier = Modifier.heightIn(min = 48.dp)) { Text("Approve") }
                        OutlinedButton(onClick = { onVerifyDriver(drv.userId, DriverVerificationStatus.REJECTED, "Docs incomplete") }, modifier = Modifier.heightIn(min = 48.dp)) { Text("Reject") }
                        OutlinedButton(onClick = { onVerifyDriver(drv.userId, DriverVerificationStatus.SUSPENDED, "Admin hold") }, modifier = Modifier.heightIn(min = 48.dp)) { Text("Suspend") }
                        OutlinedButton(
                            onClick = { onFlagDriver(drv.userId, !drv.isFlagged, if (!drv.isFlagged) "Suspicious activity" else null) },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) { Text(if (drv.isFlagged) "Clear Flag" else "Flag") }
                    }
                }
            }
        }
    }
}

@Composable
fun AdminTripsScreen(
    users: List<UserEntity>,
    trips: List<TripEntity>,
    onCancelTrip: (Long, String) -> Unit
) {
    var filter by remember { mutableStateOf("ALL") }
    val filtered = remember(trips, filter) {
        when (filter) {
            "ACTIVE" -> trips.filter { it.status in setOf("REQUESTED", "ACCEPTED", "ARRIVED", "IN_PROGRESS") }
            "REPORTED" -> trips.filter { it.isReported }
            "CANCELLED" -> trips.filter { it.status == "CANCELLED" }
            else -> trips
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("ALL", "ACTIVE", "REPORTED", "CANCELLED").forEach { key ->
                    FilterChip(
                        selected = filter == key,
                        onClick = { filter = key },
                        label = { Text(key) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = MaterialTheme.colorScheme.primary,
                            selectedLabelColor = MaterialTheme.colorScheme.onPrimary
                        )
                    )
                }
            }
        }
        items(filtered, key = { it.id }) { trip ->
            val rider = users.firstOrNull { it.id == trip.riderId }
            val driver = trip.driverId?.let { dId -> users.firstOrNull { it.id == dId } }
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Trip #${trip.id} • ${trip.vehicleType}", style = MaterialTheme.typography.titleMedium)
                        StatusPill(trip.status, highlighted = trip.status == "IN_PROGRESS" || trip.status == "COMPLETED")
                    }
                    Text("${trip.pickupName} → ${trip.dropoffName}", style = MaterialTheme.typography.bodyMedium)
                    Text("Rider: ${rider?.fullName ?: "#${trip.riderId}"} • Driver: ${driver?.fullName ?: "Unassigned"}", style = MaterialTheme.typography.bodySmall)
                    Text("${formatDistance(trip.distanceMeters)} • ${formatNgn(trip.fareNgn)} • ${formatTimestamp(trip.createdAt)}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (trip.isReported) {
                        StatusPill("REPORTED DISPUTE", highlighted = true)
                    }
                    if (trip.status !in setOf("COMPLETED", "CANCELLED")) {
                        OutlinedButton(
                            onClick = { onCancelTrip(trip.id, "Cancelled by Admin operations") },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) { Text("Cancel Trip (Audited)") }
                    }
                }
            }
        }
    }
}

@Composable
fun AdminComplaintsScreen(
    complaints: List<ComplaintEntity>,
    users: List<UserEntity>,
    onUpdateComplaint: (Long, ComplaintStatus, String, Boolean) -> Unit
) {
    var activeComplaint by remember { mutableStateOf<ComplaintEntity?>(null) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item { Text("Complaints & Safety Reports (${complaints.size})", style = MaterialTheme.typography.titleLarge) }
        if (complaints.isEmpty()) {
            item { Text("No complaints reported.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        }
        items(complaints, key = { it.id }) { c ->
            val reporter = users.firstOrNull { it.id == c.reporterUserId }
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
                    .clickable { activeComplaint = c }
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${c.category} • #${c.id}", style = MaterialTheme.typography.titleSmall)
                        StatusPill(c.status, highlighted = c.status == "ESCALATED" || c.status == "OPEN")
                    }
                    Text(c.description, style = MaterialTheme.typography.bodyMedium)
                    Text("By: ${reporter?.fullName ?: "#${c.reporterUserId}"} • Trip: ${c.tripId ?: "—"}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (c.investigationNotes.isNotBlank()) {
                        Text("Notes:\n${c.investigationNotes}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                    }
                }
            }
        }
    }

    activeComplaint?.let { comp ->
        var status by remember { mutableStateOf(runCatching { ComplaintStatus.valueOf(comp.status) }.getOrDefault(ComplaintStatus.INVESTIGATING)) }
        var note by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { activeComplaint = null },
            title = { Text("Update Complaint #${comp.id}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        ComplaintStatus.entries.forEach { st ->
                            FilterChip(
                                selected = status == st,
                                onClick = { status = st },
                                label = { Text(st.label) }
                            )
                        }
                    }
                    OutlinedTextField(value = note, onValueChange = { note = it }, label = { Text("Internal Investigation Note") }, minLines = 2, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                Button(onClick = {
                    onUpdateComplaint(comp.id, status, note, true)
                    activeComplaint = null
                }) { Text("Save & Assign to Me") }
            },
            dismissButton = { TextButton(onClick = { activeComplaint = null }) { Text("Cancel") } }
        )
    }
}

@Composable
fun AdminAnnouncementsScreen(
    announcements: List<AnnouncementEntity>,
    onSendAnnouncement: (String, String, AnnouncementType, AnnouncementAudience) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }
    var type by remember { mutableStateOf(AnnouncementType.GENERAL) }
    var audience by remember { mutableStateOf(AnnouncementAudience.ALL) }
    var showPreview by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Broadcast Announcement", style = MaterialTheme.typography.titleLarge)
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = body, onValueChange = { body = it }, label = { Text("Message") }, minLines = 3, modifier = Modifier.fillMaxWidth())
                    Text("Audience", style = MaterialTheme.typography.labelMedium)
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AnnouncementAudience.entries.forEach { aud ->
                            FilterChip(selected = audience == aud, onClick = { audience = aud }, label = { Text(aud.label) })
                        }
                    }
                    Text("Category", style = MaterialTheme.typography.labelMedium)
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AnnouncementType.entries.forEach { t ->
                            FilterChip(selected = type == t, onClick = { type = t }, label = { Text(t.label) })
                        }
                    }
                    Button(
                        onClick = { showPreview = true },
                        enabled = title.isNotBlank() && body.isNotBlank(),
                        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                    ) { Text("Preview & Broadcast") }
                }
            }
        }
        item { Text("Sent History (${announcements.size})", style = MaterialTheme.typography.titleMedium) }
        items(announcements, key = { it.id }) { ann ->
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(ann.title, style = MaterialTheme.typography.titleSmall)
                        StatusPill(ann.audience)
                    }
                    Text(ann.body, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("${ann.type} • ${formatTimestamp(ann.createdAt)}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }

    if (showPreview) {
        ConfirmActionDialog(
            title = "Preview: $title",
            message = "Audience: ${audience.label}\nType: ${type.label}\n\n$body",
            confirmLabel = "Send Broadcast",
            onConfirm = {
                onSendAnnouncement(title, body, type, audience)
                title = ""
                body = ""
                showPreview = false
            },
            onDismiss = { showPreview = false }
        )
    }
}
