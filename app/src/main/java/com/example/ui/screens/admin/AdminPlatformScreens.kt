package com.example.ui.screens.admin

import android.content.Intent
import android.net.Uri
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Sync
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.local.AuditLogEntity
import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadEntity
import com.example.data.local.CampusSeedData
import com.example.data.local.FareConfigEntity
import com.example.data.local.TransactionEntity
import com.example.data.local.UserEntity
import com.example.data.model.AdminPermission
import com.example.data.model.AdminRole
import com.example.data.model.LocationCategory
import com.example.data.model.MapLayerStyle
import com.example.data.model.PaymentStatus
import com.example.data.model.VehicleType
import com.example.data.model.VerificationStatus
import com.example.data.security.AdminRbac
import com.example.ui.components.CampusMapView
import com.example.ui.components.ConfirmActionDialog
import com.example.ui.components.KpiMetricCard
import com.example.ui.components.StatusPill
import com.example.ui.components.VerificationBadge
import com.example.ui.components.formatNgn
import com.example.ui.components.formatTimestamp
import java.util.Locale

@Composable
fun AdminMapManagerScreen(
    locations: List<CampusLocationEntity>,
    roads: List<CampusRoadEntity>,
    mapLayerStyle: MapLayerStyle,
    darkMode: Boolean,
    isBusy: Boolean,
    onSelectMapLayerStyle: (MapLayerStyle) -> Unit,
    onAddLocation: (CampusLocationEntity) -> Unit,
    onUpdateLocation: (CampusLocationEntity, Boolean) -> Unit,
    onDeleteLocation: (Long) -> Unit,
    onAddRoad: (CampusRoadEntity) -> Unit,
    onDeleteRoad: (Long) -> Unit,
    onSyncOsm: () -> Unit
) {
    var editingLocation by remember { mutableStateOf<CampusLocationEntity?>(null) }
    var showAddRoadDialog by remember { mutableStateOf(false) }
    var pendingVerifiedOverwrite by remember { mutableStateOf<CampusLocationEntity?>(null) }
    var search by remember { mutableStateOf("") }

    val filtered = remember(locations, search) {
        locations.filter { search.isBlank() || it.name.contains(search, true) || it.category.contains(search, true) }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = {
                        editingLocation = CampusLocationEntity(
                            name = "",
                            category = LocationCategory.FACILITY.name,
                            latitude = CampusSeedData.CAMPUS_CENTER_LAT,
                            longitude = CampusSeedData.CAMPUS_CENTER_LNG,
                            verificationStatus = VerificationStatus.APPROXIMATE.name
                        )
                    },
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Filled.Add, contentDescription = null)
                    Spacer(Modifier.width(4.dp))
                    Text("Add Place")
                }
                OutlinedButton(
                    onClick = { showAddRoadDialog = true },
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) { Text("Add Road") }
                OutlinedButton(
                    onClick = onSyncOsm,
                    enabled = !isBusy,
                    modifier = Modifier.heightIn(min = 48.dp).testTag("admin_osm_sync_button")
                ) {
                    Icon(Icons.Filled.Sync, contentDescription = "Sync OpenStreetMap")
                }
            }
        }

        // Interactive Map Preview — Tap map to drop a new pin at exact Lat/Lng!
        item {
            Row(
                modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                MapLayerStyle.entries.forEach { layer ->
                    FilterChip(
                        selected = mapLayerStyle == layer,
                        onClick = { onSelectMapLayerStyle(layer) },
                        label = { Text(layer.label) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = MaterialTheme.colorScheme.primary,
                            selectedLabelColor = MaterialTheme.colorScheme.onPrimary
                        ),
                        modifier = Modifier.heightIn(min = 48.dp)
                    )
                }
            }
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(250.dp)
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            ) {
                CampusMapView(
                    locations = locations,
                    roads = roads,
                    mapLayerStyle = mapLayerStyle,
                    lowBandwidthMode = false,
                    darkMapFilter = darkMode,
                    onLocationMarkerClick = { loc -> editingLocation = loc },
                    onMapTap = { pt ->
                        editingLocation = CampusLocationEntity(
                            name = "",
                            category = LocationCategory.FACILITY.name,
                            latitude = pt.latitude,
                            longitude = pt.longitude,
                            verificationStatus = VerificationStatus.UNVERIFIED.name
                        )
                    },
                    modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(16.dp))
                )
            }
            Text(
                "Switch to Satellite to inspect real building roofs. Tap anywhere on the map to drop a pin, or tap a marker to edit coordinates.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                placeholder = { Text("Filter ${locations.size} campus locations…") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
        }

        items(filtered, key = { it.id }) { loc ->
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
                    .clickable { editingLocation = loc }
            ) {
                Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(loc.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                        Text(
                            "${loc.category} • ${String.format(Locale.US, "%.6f, %.6f", loc.latitude, loc.longitude)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    VerificationBadge(loc.verificationStatus)
                    Spacer(Modifier.width(6.dp))
                    StatusPill(if (loc.isActive) "ON" else "OFF", highlighted = loc.isActive)
                }
            }
        }

        item {
            Spacer(Modifier.height(6.dp))
            Text("Roads & Pedestrian Pathways (${roads.size})", style = MaterialTheme.typography.titleMedium)
        }
        items(roads, key = { it.id }) { road ->
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth().border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            ) {
                Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(road.name, style = MaterialTheme.typography.titleSmall)
                        Text("${road.roadType} • ${road.verificationStatus}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    TextButton(onClick = { onDeleteRoad(road.id) }) { Text("Remove") }
                }
            }
        }
    }

    editingLocation?.let { target ->
        val isNew = target.id == 0L
        var name by remember(target.id, target.latitude) { mutableStateOf(target.name) }
        var desc by remember(target.id) { mutableStateOf(target.description) }
        var latText by remember(target.id, target.latitude) { mutableStateOf(target.latitude.toString()) }
        var lngText by remember(target.id, target.longitude) { mutableStateOf(target.longitude.toString()) }
        var cat by remember(target.id) { mutableStateOf(runCatching { LocationCategory.valueOf(target.category) }.getOrDefault(LocationCategory.FACILITY)) }
        var verif by remember(target.id) { mutableStateOf(runCatching { VerificationStatus.valueOf(target.verificationStatus) }.getOrDefault(VerificationStatus.APPROXIMATE)) }
        var active by remember(target.id) { mutableStateOf(target.isActive) }
        var popular by remember(target.id) { mutableStateOf(target.isPopular) }

        AlertDialog(
            onDismissRequest = { editingLocation = null },
            title = { Text(if (isNew) "Add Campus Location" else "Edit ${target.name}") },
            text = {
                val ctx = LocalContext.current
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Description") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = latText, onValueChange = { latText = it }, label = { Text("Latitude") }, singleLine = true, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = lngText, onValueChange = { lngText = it }, label = { Text("Longitude") }, singleLine = true, modifier = Modifier.weight(1f))
                    }
                    OutlinedButton(
                        onClick = {
                            val search = Uri.encode("${name.ifBlank { "Bingham University" }}, Bingham University Karu, Nigeria")
                            val uri = Uri.parse("https://www.google.com/maps/search/?api=1&query=$search")
                            runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                        },
                        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                    ) {
                        Text("Check on Google Maps")
                    }
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        VerificationStatus.entries.forEach { vs ->
                            FilterChip(selected = verif == vs, onClick = { verif = vs }, label = { Text(vs.label) })
                        }
                    }
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        LocationCategory.entries.forEach { c ->
                            FilterChip(selected = cat == c, onClick = { cat = c }, label = { Text(c.label) })
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("Active on Map")
                        Switch(checked = active, onCheckedChange = { active = it })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("Show in Popular Bar")
                        Switch(checked = popular, onCheckedChange = { popular = it })
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    val lat = latText.toDoubleOrNull() ?: target.latitude
                    val lng = lngText.toDoubleOrNull() ?: target.longitude
                    val updated = target.copy(
                        name = name.trim(),
                        description = desc.trim(),
                        latitude = lat,
                        longitude = lng,
                        category = cat.name,
                        verificationStatus = verif.name,
                        isActive = active,
                        isPopular = popular
                    )
                    if (isNew) {
                        onAddLocation(updated)
                        editingLocation = null
                    } else if (target.verificationStatus == VerificationStatus.VERIFIED.name &&
                        (lat != target.latitude || lng != target.longitude)
                    ) {
                        pendingVerifiedOverwrite = updated
                        editingLocation = null
                    } else {
                        onUpdateLocation(updated, false)
                        editingLocation = null
                    }
                }) { Text(if (isNew) "Add" else "Save") }
            },
            dismissButton = {
                Row {
                    if (!isNew) {
                        TextButton(onClick = { onDeleteLocation(target.id); editingLocation = null }) { Text("Delete") }
                    }
                    TextButton(onClick = { editingLocation = null }) { Text("Cancel") }
                }
            }
        )
    }

    pendingVerifiedOverwrite?.let { pending ->
        ConfirmActionDialog(
            title = "Overwrite Verified Coordinates?",
            message = "\"${pending.name}\" is marked VERIFIED. Are you sure you want to change its coordinates to ${pending.latitude}, ${pending.longitude}?",
            confirmLabel = "Confirm Overwrite",
            onConfirm = {
                onUpdateLocation(pending, true)
                pendingVerifiedOverwrite = null
            },
            onDismiss = { pendingVerifiedOverwrite = null }
        )
    }

    if (showAddRoadDialog) {
        var rName by remember { mutableStateOf("") }
        var rType by remember { mutableStateOf("ROAD") }
        var coords by remember { mutableStateOf("8.955338,7.703891;8.955939,7.705106") }
        AlertDialog(
            onDismissRequest = { showAddRoadDialog = false },
            title = { Text("Add Road / Walkway") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = rName, onValueChange = { rName = it }, label = { Text("Name") }, modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = rType == "ROAD", onClick = { rType = "ROAD" }, label = { Text("Road") })
                        FilterChip(selected = rType == "FOOTWAY", onClick = { rType = "FOOTWAY" }, label = { Text("Footway") })
                    }
                    OutlinedTextField(value = coords, onValueChange = { coords = it }, label = { Text("Coordinates (lat,lng;lat,lng)") }, minLines = 2, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                Button(onClick = {
                    onAddRoad(CampusRoadEntity(name = rName, roadType = rType, coordinatesJson = coords, verificationStatus = VerificationStatus.APPROXIMATE.name))
                    showAddRoadDialog = false
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { showAddRoadDialog = false }) { Text("Cancel") } }
        )
    }
}

@Composable
fun AdminPricingScreen(
    activeFares: List<FareConfigEntity>,
    fareHistory: List<FareConfigEntity>,
    onPublishFare: (VehicleType, Double, Double, Double, Double, Double, Double, Double, String?) -> Unit
) {
    var selectedVehicle by remember { mutableStateOf(VehicleType.KEKE) }
    val current = activeFares.firstOrNull { it.vehicleType == selectedVehicle.name }

    var minFare by remember(current?.id) { mutableStateOf((current?.minimumFareNgn ?: 150.0).toInt().toString()) }
    var baseFare by remember(current?.id) { mutableStateOf((current?.baseFareNgn ?: 100.0).toInt().toString()) }
    var perKm by remember(current?.id) { mutableStateOf((current?.perKmFareNgn ?: 120.0).toInt().toString()) }
    var perMin by remember(current?.id) { mutableStateOf((current?.perMinuteFareNgn ?: 15.0).toInt().toString()) }
    var commPct by remember(current?.id) { mutableStateOf((current?.commissionPercent ?: 12.0).toString()) }
    var cancelFee by remember(current?.id) { mutableStateOf((current?.cancellationFeeNgn ?: 50.0).toInt().toString()) }
    var promoPct by remember(current?.id) { mutableStateOf((current?.promoDiscountPercent ?: 0.0).toString()) }
    var promoLabel by remember(current?.id) { mutableStateOf(current?.promoLabel.orEmpty()) }

    val previewTotal = remember(minFare, baseFare, perKm, perMin, promoPct) {
        val raw = ((baseFare.toDoubleOrNull() ?: 0.0) + (perKm.toDoubleOrNull() ?: 0.0) * 1.2 + (perMin.toDoubleOrNull() ?: 0.0) * 4.0)
            .coerceAtLeast(minFare.toDoubleOrNull() ?: 0.0)
        val disc = raw * ((promoPct.toDoubleOrNull() ?: 0.0).coerceIn(0.0, 80.0) / 100.0)
        raw - disc
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                VehicleType.entries.forEach { vt ->
                    FilterChip(
                        selected = selectedVehicle == vt,
                        onClick = { selectedVehicle = vt },
                        label = { Text(vt.label) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = MaterialTheme.colorScheme.primary,
                            selectedLabelColor = MaterialTheme.colorScheme.onPrimary
                        )
                    )
                }
            }
        }
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("${selectedVehicle.label} Tariff Settings", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        NumField("Min Fare (₦)", minFare, { minFare = it }, Modifier.weight(1f))
                        NumField("Base Fare (₦)", baseFare, { baseFare = it }, Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        NumField("Per Km (₦)", perKm, { perKm = it }, Modifier.weight(1f))
                        NumField("Per Min (₦)", perMin, { perMin = it }, Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        NumField("Commission %", commPct, { commPct = it }, Modifier.weight(1f))
                        NumField("Cancel Fee (₦)", cancelFee, { cancelFee = it }, Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        NumField("Promo %", promoPct, { promoPct = it }, Modifier.weight(1f))
                        OutlinedTextField(value = promoLabel, onValueChange = { promoLabel = it }, label = { Text("Promo Label") }, singleLine = true, modifier = Modifier.weight(1f))
                    }
                    Surface(
                        color = MaterialTheme.colorScheme.primaryContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            "Preview (1.2 km / 4 min trip): ${formatNgn(previewTotal)}",
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                    Button(
                        onClick = {
                            onPublishFare(
                                selectedVehicle,
                                minFare.toDoubleOrNull() ?: 100.0,
                                baseFare.toDoubleOrNull() ?: 70.0,
                                perKm.toDoubleOrNull() ?: 100.0,
                                perMin.toDoubleOrNull() ?: 10.0,
                                commPct.toDoubleOrNull() ?: 12.0,
                                cancelFee.toDoubleOrNull() ?: 50.0,
                                promoPct.toDoubleOrNull() ?: 0.0,
                                promoLabel.ifBlank { null }
                            )
                        },
                        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                    ) { Text("Publish Pricing Configuration") }
                }
            }
        }
        item { Text("Pricing Audit History (${fareHistory.size})", style = MaterialTheme.typography.titleMedium) }
        items(fareHistory, key = { it.id }) { h ->
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth().border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            ) {
                Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("${h.vehicleType} • Min ₦${h.minimumFareNgn.toInt()} • Base ₦${h.baseFareNgn.toInt()} • ₦${h.perKmFareNgn.toInt()}/km", style = MaterialTheme.typography.bodySmall)
                        Text("Comm: ${h.commissionPercent}% • ${formatTimestamp(h.createdAt)}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    StatusPill(if (h.isActive) "ACTIVE" else "ARCHIVED", highlighted = h.isActive)
                }
            }
        }
    }
}

@Composable
private fun NumField(label: String, value: String, onChange: (String) -> Unit, modifier: Modifier = Modifier) {
    OutlinedTextField(
        value = value,
        onValueChange = { s -> onChange(s.filter { it.isDigit() || it == '.' }) },
        label = { Text(label) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        modifier = modifier
    )
}

@Composable
fun AdminFinanceScreen(
    transactions: List<TransactionEntity>,
    onRefund: (Long, String) -> Unit,
    onExportCsv: () -> Intent?
) {
    val context = LocalContext.current
    var statusFilter by remember { mutableStateOf<String?>(null) }
    val filtered = remember(transactions, statusFilter) {
        transactions.filter { statusFilter == null || it.status == statusFilter }
    }
    val successTotal = transactions.filter { it.status == PaymentStatus.SUCCESSFUL.name }.sumOf { it.amountNgn }
    val commissionTotal = transactions.filter { it.status == PaymentStatus.SUCCESSFUL.name }.sumOf { it.commissionNgn }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                KpiMetricCard("Settled Revenue", formatNgn(successTotal), "${transactions.size} total tx", Icons.Filled.Download, accent = true, modifier = Modifier.weight(1f))
                KpiMetricCard("Commissions", formatNgn(commissionTotal), "Platform share", Icons.Filled.Download, modifier = Modifier.weight(1f))
            }
            Spacer(Modifier.height(8.dp))
            Button(
                onClick = {
                    val intent = onExportCsv()
                    if (intent != null) {
                        runCatching { context.startActivity(Intent.createChooser(intent, "Export Transactions CSV")) }
                    }
                },
                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
            ) {
                Icon(Icons.Filled.Download, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Export Transactions CSV")
            }
            Spacer(Modifier.height(8.dp))
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf(null to "All", "SUCCESSFUL" to "Success", "PENDING" to "Pending", "REFUNDED" to "Refunded").forEach { (k, lbl) ->
                    FilterChip(selected = statusFilter == k, onClick = { statusFilter = k }, label = { Text(lbl) })
                }
            }
        }
        items(filtered, key = { it.id }) { tx ->
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(tx.referenceCode, style = MaterialTheme.typography.titleSmall)
                        StatusPill(tx.status, highlighted = tx.status == "SUCCESSFUL")
                    }
                    Text("Trip #${tx.tripId} • ${formatNgn(tx.amountNgn)} (Comm ${formatNgn(tx.commissionNgn)} / Driver ${formatNgn(tx.driverPayoutNgn)})", style = MaterialTheme.typography.bodySmall)
                    Text(formatTimestamp(tx.createdAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (tx.status == PaymentStatus.SUCCESSFUL.name) {
                        OutlinedButton(
                            onClick = { onRefund(tx.id, "Refunded via Admin Finance") },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) { Text("Process Refund") }
                    }
                }
            }
        }
    }
}

@Composable
fun AdminRolesAndAuditScreen(
    actor: UserEntity,
    users: List<UserEntity>,
    auditLogs: List<AuditLogEntity>,
    canManageAdmins: Boolean,
    onCreateAdmin: (String, String, String?, String, AdminRole, Set<AdminPermission>) -> Unit,
    onUpdateAdminPerms: (Long, AdminRole, Set<AdminPermission>) -> Unit
) {
    var showCreateDialog by remember { mutableStateOf(false) }
    val admins = remember(users) { users.filter { it.role == "ADMIN" } }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        if (canManageAdmins) {
            item {
                Button(
                    onClick = { showCreateDialog = true },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Filled.Add, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text("Create Administrator Account")
                }
            }
            item { Text("Administrators (${admins.size})", style = MaterialTheme.typography.titleMedium) }
            items(admins, key = { it.id }) { adm ->
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(adm.fullName, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            StatusPill(adm.adminRole ?: "ADMIN", highlighted = adm.adminRole == "SUPER_ADMIN")
                        }
                        Text("${adm.phone} • Effective perms: ${AdminRbac.effectivePermissions(adm).size}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }

        item {
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            Spacer(Modifier.height(6.dp))
            Text("Immutable Audit Log (${auditLogs.size})", style = MaterialTheme.typography.titleLarge)
        }
        items(auditLogs, key = { it.id }) { log ->
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth().border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(log.action, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        Text(formatTimestamp(log.createdAt), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text("${log.actorName} → ${log.affectedRecord}", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Medium)
                    if (log.beforeValue != null || log.afterValue != null) {
                        Text(
                            "Before: ${log.beforeValue ?: "—"} | After: ${log.afterValue ?: "—"}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }

    if (showCreateDialog) {
        var name by remember { mutableStateOf("") }
        var phone by remember { mutableStateOf("") }
        var email by remember { mutableStateOf("") }
        var pw by remember { mutableStateOf("") }
        var role by remember { mutableStateOf(AdminRole.OPERATIONS_ADMIN) }
        var selectedPerms by remember(role) { mutableStateOf(AdminRbac.defaultPermissions(role)) }

        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("New Administrator") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Full Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Phone Number") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email (Optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = pw, onValueChange = { pw = it }, label = { Text("Password (min 8 chars)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AdminRole.entries.forEach { r ->
                            FilterChip(selected = role == r, onClick = { role = r }, label = { Text(r.name.substringBefore("_")) })
                        }
                    }
                    Text(role.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (role != AdminRole.SUPER_ADMIN) {
                        AdminPermission.entries.take(6).forEach { perm ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Checkbox(
                                    checked = perm in selectedPerms,
                                    onCheckedChange = { checked ->
                                        selectedPerms = if (checked) selectedPerms + perm else selectedPerms - perm
                                    }
                                )
                                Text(perm.name, style = MaterialTheme.typography.labelSmall)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    onCreateAdmin(name, phone, email.ifBlank { null }, pw, role, selectedPerms)
                    showCreateDialog = false
                }) { Text("Create") }
            },
            dismissButton = { TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") } }
        )
    }
}
