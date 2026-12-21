package com.example.ui.screens.admin

import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.Cancel
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.ElectricRickshaw
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.PendingActions
import androidx.compose.material.icons.filled.ReportProblem
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.local.AnnouncementEntity
import com.example.data.local.AuditLogEntity
import com.example.data.local.CampusLocationEntity
import com.example.data.local.CampusRoadEntity
import com.example.data.local.ComplaintEntity
import com.example.data.local.DriverProfileEntity
import com.example.data.local.FareConfigEntity
import com.example.data.local.TransactionEntity
import com.example.data.local.TripEntity
import com.example.data.local.UserEntity
import com.example.data.model.AccountStatus
import com.example.data.model.AdminDashboardStats
import com.example.data.model.AdminPermission
import com.example.data.model.AdminRole
import com.example.data.model.AnnouncementAudience
import com.example.data.model.AnnouncementType
import com.example.data.model.ComplaintStatus
import com.example.data.model.DriverVerificationStatus
import com.example.data.model.IdCardStatus
import com.example.data.model.MapLayerStyle
import com.example.data.model.VehicleType
import com.example.data.security.AdminRbac
import com.example.ui.components.KpiMetricCard
import com.example.ui.components.PurpleBarChart
import com.example.ui.components.PurpleLineChart
import com.example.ui.components.StatusPill
import com.example.ui.components.UserAvatar
import com.example.ui.components.formatNgn
import com.example.ui.components.formatTimestamp
import kotlinx.coroutines.launch

enum class AdminSection(
    val label: String,
    val icon: ImageVector,
    val requiredPermission: AdminPermission?
) {
    DASHBOARD("Dashboard", Icons.Filled.Dashboard, null),
    USERS("Users", Icons.Filled.Group, AdminPermission.MANAGE_USERS),
    DRIVERS("Drivers", Icons.Filled.ElectricRickshaw, AdminPermission.MANAGE_DRIVERS),
    TRIPS("Live Trips", Icons.Filled.Navigation, AdminPermission.MANAGE_TRIPS),
    MAP("Campus Map", Icons.Filled.Map, AdminPermission.MANAGE_MAP),
    PRICING("Fares & Pricing", Icons.Filled.LocalOffer, AdminPermission.MANAGE_PRICING),
    FINANCE("Payments", Icons.Filled.AccountBalanceWallet, AdminPermission.MANAGE_FINANCE),
    COMPLAINTS("Complaints", Icons.Filled.ReportProblem, AdminPermission.MANAGE_COMPLAINTS),
    ANNOUNCEMENTS("Announcements", Icons.Filled.Campaign, AdminPermission.SEND_ANNOUNCEMENTS),
    ROLES_AUDIT("Roles & Audit", Icons.Filled.AdminPanelSettings, AdminPermission.VIEW_AUDIT_LOGS)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminControlCentreScreen(
    adminUser: UserEntity,
    stats: AdminDashboardStats,
    users: List<UserEntity>,
    drivers: List<DriverProfileEntity>,
    trips: List<TripEntity>,
    locations: List<CampusLocationEntity>,
    roads: List<CampusRoadEntity>,
    activeFares: List<FareConfigEntity>,
    fareHistory: List<FareConfigEntity>,
    transactions: List<TransactionEntity>,
    complaints: List<ComplaintEntity>,
    announcements: List<AnnouncementEntity>,
    auditLogs: List<AuditLogEntity>,
    mapLayerStyle: MapLayerStyle,
    darkMode: Boolean,
    isBusy: Boolean,
    onSelectMapLayerStyle: (MapLayerStyle) -> Unit,
    onToggleDarkMode: () -> Unit,
    onLogout: () -> Unit,
    onSetUserStatus: (Long, AccountStatus, String?) -> Unit,
    onDeleteUser: (Long) -> Unit,
    onResetUserPassword: (Long, String) -> Unit,
    onEditUser: (Long, String, String?, String, String?) -> Unit,
    onReviewIdCard: (Long, IdCardStatus, String?) -> Unit,
    onVerifyDriver: (Long, DriverVerificationStatus, String?) -> Unit,
    onFlagDriver: (Long, Boolean, String?) -> Unit,
    onCancelTrip: (Long, String) -> Unit,
    onAddLocation: (CampusLocationEntity) -> Unit,
    onUpdateLocation: (CampusLocationEntity, Boolean) -> Unit,
    onDeleteLocation: (Long) -> Unit,
    onAddRoad: (CampusRoadEntity) -> Unit,
    onDeleteRoad: (Long) -> Unit,
    onSyncOsm: () -> Unit,
    onPublishFare: (VehicleType, Double, Double, Double, Double, Double, Double, Double, String?) -> Unit,
    onRefundTransaction: (Long, String) -> Unit,
    onExportCsv: () -> Intent?,
    onUpdateComplaint: (Long, ComplaintStatus, String, Boolean) -> Unit,
    onSendAnnouncement: (String, String, AnnouncementType, AnnouncementAudience) -> Unit,
    onCreateAdmin: (String, String, String?, String, AdminRole, Set<AdminPermission>) -> Unit,
    onUpdateAdminPerms: (Long, AdminRole, Set<AdminPermission>) -> Unit
) {
    val permissions = remember(adminUser) { AdminRbac.effectivePermissions(adminUser) }
    val allowedSections = remember(permissions) {
        AdminSection.entries.filter { it.requiredPermission == null || it.requiredPermission in permissions }
    }
    var selectedSection by remember { mutableStateOf(allowedSections.firstOrNull() ?: AdminSection.DASHBOARD) }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val isWide = maxWidth >= 840.dp

        val sidebarContent: @Composable () -> Unit = {
            AdminSidebar(
                adminUser = adminUser,
                sections = allowedSections,
                selected = selectedSection,
                onSelect = { section ->
                    selectedSection = section
                    scope.launch { drawerState.close() }
                },
                onToggleDarkMode = onToggleDarkMode,
                onLogout = onLogout
            )
        }

        val bodyContent: @Composable (Modifier) -> Unit = { mod ->
            Box(
                modifier = mod
                    .fillMaxSize()
                    .background(MaterialTheme.colorScheme.background)
            ) {
                when (selectedSection) {
                    AdminSection.DASHBOARD -> AdminDashboardHome(
                        stats = stats,
                        recentUsers = users.take(5),
                        recentTrips = trips.take(5),
                        recentTxs = transactions.take(5)
                    )
                    AdminSection.USERS -> AdminUsersScreen(
                        users = users,
                        trips = trips,
                        onSetStatus = onSetUserStatus,
                        onDelete = onDeleteUser,
                        onResetPassword = onResetUserPassword,
                        onEditUser = onEditUser,
                        onReviewIdCard = onReviewIdCard
                    )
                    AdminSection.DRIVERS -> AdminDriversScreen(
                        users = users,
                        drivers = drivers,
                        trips = trips,
                        onVerifyDriver = onVerifyDriver,
                        onFlagDriver = onFlagDriver
                    )
                    AdminSection.TRIPS -> AdminTripsScreen(
                        users = users,
                        trips = trips,
                        onCancelTrip = onCancelTrip
                    )
                    AdminSection.MAP -> AdminMapManagerScreen(
                        locations = locations,
                        roads = roads,
                        mapLayerStyle = mapLayerStyle,
                        darkMode = darkMode,
                        isBusy = isBusy,
                        onSelectMapLayerStyle = onSelectMapLayerStyle,
                        onAddLocation = onAddLocation,
                        onUpdateLocation = onUpdateLocation,
                        onDeleteLocation = onDeleteLocation,
                        onAddRoad = onAddRoad,
                        onDeleteRoad = onDeleteRoad,
                        onSyncOsm = onSyncOsm
                    )
                    AdminSection.PRICING -> AdminPricingScreen(
                        activeFares = activeFares,
                        fareHistory = fareHistory,
                        onPublishFare = onPublishFare
                    )
                    AdminSection.FINANCE -> AdminFinanceScreen(
                        transactions = transactions,
                        onRefund = onRefundTransaction,
                        onExportCsv = onExportCsv
                    )
                    AdminSection.COMPLAINTS -> AdminComplaintsScreen(
                        complaints = complaints,
                        users = users,
                        onUpdateComplaint = onUpdateComplaint
                    )
                    AdminSection.ANNOUNCEMENTS -> AdminAnnouncementsScreen(
                        announcements = announcements,
                        onSendAnnouncement = onSendAnnouncement
                    )
                    AdminSection.ROLES_AUDIT -> AdminRolesAndAuditScreen(
                        actor = adminUser,
                        users = users,
                        auditLogs = auditLogs,
                        canManageAdmins = AdminPermission.MANAGE_ADMINS in permissions,
                        onCreateAdmin = onCreateAdmin,
                        onUpdateAdminPerms = onUpdateAdminPerms
                    )
                }
            }
        }

        if (isWide) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .background(MaterialTheme.colorScheme.background)
                    .statusBarsPadding()
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.surface,
                    modifier = Modifier
                        .width(250.dp)
                        .fillMaxHeight()
                        .border(1.dp, MaterialTheme.colorScheme.outline)
                ) {
                    sidebarContent()
                }
                Column(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    TopAppBar(
                        title = { Text(selectedSection.label, style = MaterialTheme.typography.headlineMedium) },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface),
                        actions = {
                            StatusPill(
                                label = AdminRbac.adminRoleOf(adminUser)?.name?.replace("_", " ") ?: "ADMIN",
                                highlighted = true
                            )
                            Spacer(Modifier.width(12.dp))
                        }
                    )
                    bodyContent(Modifier.weight(1f))
                }
            }
        } else {
            ModalNavigationDrawer(
                drawerState = drawerState,
                drawerContent = {
                    ModalDrawerSheet(drawerContainerColor = MaterialTheme.colorScheme.surface) {
                        sidebarContent()
                    }
                }
            ) {
                Scaffold(
                    containerColor = MaterialTheme.colorScheme.background,
                    topBar = {
                        TopAppBar(
                            title = {
                                Column {
                                    Text(selectedSection.label, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(
                                        AdminRbac.adminRoleOf(adminUser)?.label ?: "Admin Control",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                            },
                            navigationIcon = {
                                IconButton(
                                    onClick = { scope.launch { drawerState.open() } },
                                    modifier = Modifier.testTag("admin_menu_button")
                                ) {
                                    Icon(Icons.Filled.Menu, contentDescription = "Open admin menu")
                                }
                            },
                            actions = {
                                IconButton(onClick = onToggleDarkMode) {
                                    Icon(Icons.Filled.DarkMode, contentDescription = "Toggle theme")
                                }
                            },
                            colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                        )
                    }
                ) { padding ->
                    bodyContent(Modifier.padding(padding))
                }
            }
        }
    }
}

@Composable
private fun AdminSidebar(
    adminUser: UserEntity,
    sections: List<AdminSection>,
    selected: AdminSection,
    onSelect: (AdminSection) -> Unit,
    onToggleDarkMode: () -> Unit,
    onLogout: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxHeight()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            UserAvatar(photoPath = adminUser.profilePhotoPath, size = 44.dp)
            Spacer(Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text("Campus Rider", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text(adminUser.fullName, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        HorizontalDivider(color = MaterialTheme.colorScheme.outline)
        Spacer(Modifier.height(6.dp))

        sections.forEach { sec ->
            val isActive = selected == sec
            Surface(
                color = if (isActive) MaterialTheme.colorScheme.primary else Color.Transparent,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .clickable { onSelect(sec) }
                    .testTag("admin_nav_${sec.name.lowercase()}")
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        sec.icon,
                        contentDescription = null,
                        tint = if (isActive) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(Modifier.width(12.dp))
                    Text(
                        sec.label,
                        style = MaterialTheme.typography.labelLarge,
                        color = if (isActive) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                    )
                }
            }
        }

        Spacer(Modifier.height(14.dp))
        HorizontalDivider(color = MaterialTheme.colorScheme.outline)
        Spacer(Modifier.height(6.dp))

        Surface(
            color = MaterialTheme.colorScheme.surfaceContainerHigh,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .clickable(onClick = onToggleDarkMode)
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(Icons.Filled.DarkMode, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(12.dp))
                Text("Toggle Theme", style = MaterialTheme.typography.labelLarge)
            }
        }
        Surface(
            color = MaterialTheme.colorScheme.onBackground,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .clickable(onClick = onLogout)
                .testTag("admin_sign_out_button")
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = MaterialTheme.colorScheme.background, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(12.dp))
                Text("Sign Out", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.background)
            }
        }
    }
}

@Composable
private fun AdminDashboardHome(
    stats: AdminDashboardStats,
    recentUsers: List<UserEntity>,
    recentTrips: List<TripEntity>,
    recentTxs: List<TransactionEntity>
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Live Platform Overview", style = MaterialTheme.typography.headlineLarge)
            Text(
                "All metrics computed live from the local SQLite database — zero fake records.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                KpiMetricCard("Total Users", "${stats.totalUsers}", "Registered accounts", Icons.Filled.Group, modifier = Modifier.weight(1f))
                KpiMetricCard("Total Revenue", formatNgn(stats.totalRevenueNgn), "Comm: ${formatNgn(stats.platformCommissionsNgn)}", Icons.Filled.TrendingUp, accent = true, modifier = Modifier.weight(1f))
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                KpiMetricCard("Drivers", "${stats.totalDrivers}", "${stats.verifiedDrivers} verified • ${stats.activeOnlineDrivers} online", Icons.Filled.ElectricRickshaw, modifier = Modifier.weight(1f))
                KpiMetricCard("Active Trips", "${stats.activeTrips}", "${stats.completedTrips} done • ${stats.cancelledTrips} cancel", Icons.Filled.Navigation, modifier = Modifier.weight(1f))
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                KpiMetricCard("Pending IDs", "${stats.pendingIdApprovals}", "Student ID review", Icons.Filled.PendingActions, accent = stats.pendingIdApprovals > 0, modifier = Modifier.weight(1f))
                KpiMetricCard("Driver Apps", "${stats.pendingDriverApplications}", "Awaiting approval", Icons.Filled.ElectricRickshaw, modifier = Modifier.weight(1f))
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                KpiMetricCard("Complaints", "${stats.pendingComplaints}", "Open / investigating", Icons.Filled.ReportProblem, modifier = Modifier.weight(1f))
                KpiMetricCard("Cancel Rate", String.format("%.1f%%", stats.cancellationRatePercent), "Of total trips", Icons.Filled.Cancel, modifier = Modifier.weight(1f))
            }
        }

        item {
            PurpleBarChart(
                title = "Trips — Last 5 Days",
                series = stats.dailyTripsSeries.map { it.first to it.second.toFloat() }
            )
        }
        item {
            PurpleBarChart(
                title = "Revenue (₦) — Last 5 Days",
                series = stats.revenueSeries.map { it.first to it.second.toFloat() },
                valueFormatter = { "₦${it.toInt()}" }
            )
        }
        item {
            PurpleLineChart(
                title = "User Registration Growth",
                series = stats.registrationSeries.map { it.first to it.second.toFloat() }
            )
        }

        item {
            Text("Recent Trip Activity", style = MaterialTheme.typography.titleMedium)
        }
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (recentTrips.isEmpty()) {
                        Text("No trips recorded yet.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    } else {
                        recentTrips.forEach { t ->
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("#${t.id} ${t.pickupName} → ${t.dropoffName}", style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                                Spacer(Modifier.width(8.dp))
                                StatusPill(label = t.status, highlighted = t.status == "COMPLETED")
                            }
                        }
                    }
                }
            }
        }

        item {
            Text("Recent Registrations & Transactions", style = MaterialTheme.typography.titleMedium)
        }
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    recentUsers.forEach { u ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("${u.fullName} (${u.phone})", style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                            StatusPill(label = u.role)
                        }
                    }
                    if (recentTxs.isNotEmpty()) {
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        recentTxs.forEach { tx ->
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("${tx.referenceCode} • ${formatTimestamp(tx.createdAt)}", style = MaterialTheme.typography.labelSmall, modifier = Modifier.weight(1f))
                                Text(formatNgn(tx.amountNgn), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                            }
                        }
                    }
                }
            }
        }
    }
}
