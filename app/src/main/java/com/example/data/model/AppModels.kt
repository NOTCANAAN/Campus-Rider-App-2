package com.example.data.model

enum class UserRole(val label: String) {
    RIDER("Rider"),
    DRIVER("Driver"),
    ADMIN("Admin")
}

enum class AdminRole(val label: String, val summary: String) {
    SUPER_ADMIN("Super Administrator", "Full platform control, admin accounts, permissions & audit logs"),
    OPERATIONS_ADMIN("Operations Administrator", "Users, drivers, live trips & complaints"),
    FINANCE_ADMIN("Finance Administrator", "Transactions, refunds, revenue & fare reports"),
    MAP_ADMIN("Map Administrator", "Campus buildings, hostels, roads & coordinate verification"),
    SUPPORT_ADMIN("Support Administrator", "View accounts, handle complaints & relevant trips")
}

enum class AdminPermission {
    MANAGE_USERS,
    MANAGE_DRIVERS,
    MANAGE_TRIPS,
    MANAGE_MAP,
    MANAGE_PRICING,
    MANAGE_FINANCE,
    MANAGE_COMPLAINTS,
    SEND_ANNOUNCEMENTS,
    VIEW_AUDIT_LOGS,
    MANAGE_ADMINS
}

enum class AccountStatus(val label: String) {
    ACTIVE("Active"),
    SUSPENDED("Suspended"),
    BANNED("Banned")
}

enum class DriverVerificationStatus(val label: String) {
    PENDING("Pending"),
    APPROVED("Approved"),
    REJECTED("Rejected"),
    SUSPENDED("Suspended")
}

enum class IdCardStatus(val label: String) {
    NOT_UPLOADED("Not Uploaded"),
    PENDING("Pending Approval"),
    APPROVED("Approved"),
    REJECTED("Rejected")
}

enum class VehicleType(val label: String, val shortLabel: String) {
    KEKE("Keke Napep", "Keke"),
    BIKE("Campus Bike", "Bike"),
    PARCEL("Send Parcel", "Parcel");

    companion object {
        val driverVehicles: List<VehicleType> = listOf(KEKE, BIKE)
    }
}

enum class MapLayerStyle(val label: String) {
    STREET("Street"),
    SATELLITE("Satellite"),
    DARK("Dark")
}

enum class TripStatus(val label: String) {
    REQUESTED("Searching Driver"),
    ACCEPTED("Driver Assigned"),
    ARRIVED("Driver Arrived"),
    IN_PROGRESS("In Progress"),
    COMPLETED("Completed"),
    CANCELLED("Cancelled")
}

enum class LocationCategory(val label: String) {
    HOSTEL("Hostels"),
    FACULTY("Faculties"),
    LECTURE_HALL("Lecture Halls"),
    CAFETERIA("Cafeterias"),
    SHOP("Shops & Plazas"),
    WORSHIP("Chapel"),
    LIBRARY("Library"),
    ICT("ICT Centre"),
    ADMIN("Senate & Admin"),
    SPORTS("Sports"),
    BANK("Banks & ATMs"),
    GATE("Gates & Security"),
    JUNCTION("Junctions"),
    FACILITY("Facilities")
}

enum class VerificationStatus(val label: String) {
    VERIFIED("Verified"),
    APPROXIMATE("Approximate"),
    UNVERIFIED("Unverified")
}

enum class RouteMode(val osrmProfile: String, val label: String) {
    DRIVING("driving", "Drive"),
    WALKING("foot", "Walk")
}

enum class PaymentStatus(val label: String) {
    SUCCESSFUL("Successful"),
    PENDING("Pending"),
    FAILED("Failed"),
    REFUNDED("Refunded")
}

enum class ComplaintCategory(val label: String) {
    DRIVER("Driver Issue"),
    PASSENGER("Passenger Issue"),
    UNSAFE_DRIVING("Unsafe Driving"),
    HARASSMENT("Harassment"),
    INCORRECT_FARE("Incorrect Fare"),
    PAYMENT("Payment Problem"),
    LOST_ITEM("Lost Belongings"),
    OTHER("Other")
}

enum class ComplaintStatus(val label: String) {
    OPEN("Open"),
    INVESTIGATING("Investigating"),
    ESCALATED("Escalated"),
    RESOLVED("Resolved")
}

enum class AnnouncementType(val label: String) {
    GENERAL("General"),
    SERVICE_INTERRUPTION("Service Alert"),
    CAMPUS_UPDATE("Campus Update"),
    EMERGENCY("Emergency"),
    MAINTENANCE("Maintenance")
}

enum class AnnouncementAudience(val label: String) {
    ALL("All Users"),
    RIDERS("All Riders"),
    DRIVERS("All Drivers"),
    ADMINS("Administrators")
}

data class LatLngPoint(
    val latitude: Double,
    val longitude: Double
)

data class RouteResult(
    val points: List<LatLngPoint>,
    val distanceMeters: Double,
    val durationSeconds: Double,
    val mode: RouteMode,
    val isLiveOsrm: Boolean,
    val sourceLabel: String
)

data class FareEstimate(
    val vehicleType: VehicleType,
    val totalFareNgn: Double,
    val baseFareNgn: Double,
    val distanceFareNgn: Double,
    val timeFareNgn: Double,
    val commissionNgn: Double,
    val driverPayoutNgn: Double,
    val promoDiscountNgn: Double
)

data class AdminDashboardStats(
    val totalUsers: Int = 0,
    val totalDrivers: Int = 0,
    val verifiedDrivers: Int = 0,
    val unverifiedDrivers: Int = 0,
    val activeOnlineDrivers: Int = 0,
    val activeTrips: Int = 0,
    val completedTrips: Int = 0,
    val cancelledTrips: Int = 0,
    val totalRevenueNgn: Double = 0.0,
    val platformCommissionsNgn: Double = 0.0,
    val pendingDriverApplications: Int = 0,
    val pendingIdApprovals: Int = 0,
    val pendingComplaints: Int = 0,
    val dailyTripsSeries: List<Pair<String, Int>> = emptyList(),
    val revenueSeries: List<Pair<String, Double>> = emptyList(),
    val registrationSeries: List<Pair<String, Int>> = emptyList(),
    val cancellationRatePercent: Double = 0.0,
    val driverUtilizationPercent: Double = 0.0
)

enum class PreferredPaymentMethod(val label: String, val subtitle: String) {
    CASH("Cash to Driver", "Pay directly in Naira when your trip or parcel completes"),
    TRANSFER("Bank Transfer", "Instant transfer to the driver's verified account at drop-off"),
    CAMPUS_WALLET("Campus Pay", "Preferred digital receipt mode for quick campus rides")
}

data class AccountSettingsState(
    val savedHomeLocationId: Long? = null,
    val savedFacultyLocationId: Long? = null,
    val emergencyContactName: String = "",
    val emergencyContactPhone: String = "",
    val ridePinEnabled: Boolean = false,
    val ridePinCode: String = "4829",
    val pushAlertsEnabled: Boolean = true,
    val preferredPayment: PreferredPaymentMethod = PreferredPaymentMethod.CASH
)

sealed interface UiNotice {
    data class Info(val message: String) : UiNotice
    data class Success(val message: String) : UiNotice
    data class Error(val message: String) : UiNotice
}
