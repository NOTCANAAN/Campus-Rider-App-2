package com.example.data.local

import com.example.data.model.LocationCategory
import com.example.data.model.VerificationStatus

/**
 * Real geographical anchor coordinates for Bingham University, Karu, Nasarawa State, Nigeria.
 * - Verified points use user-supplied GPS coordinates or mathematically decoded Plus Codes.
 * - Other named campus landmarks requested by the user are placed relative to the verified
 *   campus footprint (8.9535–8.9578°N, 7.6945–7.7060°E) and explicitly marked APPROXIMATE
 *   or UNVERIFIED so administrators and OSM Overpass sync can refine and verify them.
 */
object CampusSeedData {

    // Main Bingham University Karu Campus center (Mapcarta / OSM node anchor 6FW9XM4X+9Q)
    const val CAMPUS_CENTER_LAT = 8.95597
    const val CAMPUS_CENTER_LNG = 7.69938

    // Bounding box for OpenStreetMap Overpass API sync & map clamping
    const val BBOX_SOUTH = 8.9480
    const val BBOX_WEST = 7.6880
    const val BBOX_NORTH = 8.9650
    const val BBOX_EAST = 7.7120

    val nigerianPrivateUniversities: List<String> = listOf(
        "Bingham University, Karu",
        "Achievers University, Owo",
        "Adeleke University, Ede",
        "Afe Babalola University, Ado-Ekiti",
        "African University of Science and Technology, Abuja",
        "Ajayi Crowther University, Oyo",
        "Al-Hikmah University, Ilorin",
        "Al-Qalam University, Katsina",
        "American University of Nigeria, Yola",
        "Augustine University, Ilara",
        "Babcock University, Ilishan-Remo",
        "Baze University, Abuja",
        "Bells University of Technology, Ota",
        "Benson Idahosa University, Benin City",
        "Bowen University, Iwo",
        "Caleb University, Imota",
        "Caritas University, Enugu",
        "Chrisland University, Abeokuta",
        "Christopher University, Mowe",
        "Covenant University, Ota",
        "Crawford University, Igbesa",
        "Crescent University, Abeokuta",
        "Edwin Clark University, Kiagbodo",
        "Elizade University, Ilara-Mokin",
        "Evangel University, Akaeze",
        "Fountain University, Osogbo",
        "Godfrey Okoye University, Enugu",
        "Gregory University, Uturu",
        "Hallmark University, Ijebu-Itele",
        "Hezekiah University, Umudi",
        "Igbinedion University, Okada",
        "Joseph Ayo Babalola University, Ikeji-Arakeji",
        "Kings University, Ode-Omu",
        "Kola Daisi University, Ibadan",
        "Landmark University, Omu-Aran",
        "Lead City University, Ibadan",
        "Madonna University, Okija",
        "McPherson University, Seriki Sotayo",
        "Mountain Top University, Prayer City",
        "Nile University of Nigeria, Abuja",
        "Novena University, Ogume",
        "Obong University, Obong Ntak",
        "Oduduwa University, Ipetumodu",
        "Pan-Atlantic University, Lagos",
        "Paul University, Awka",
        "Redeemer's University, Ede",
        "Rhema University, Aba",
        "Salem University, Lokoja",
        "Skyline University Nigeria, Kano",
        "Summit University, Offa",
        "Tansian University, Umunya",
        "Veritas University, Abuja",
        "Wellspring University, Benin City",
        "Wesley University, Ondo",
        "Western Delta University, Oghara"
    )

    fun defaultFareConfigs(): List<FareConfigEntity> = listOf(
        FareConfigEntity(
            vehicleType = "KEKE",
            minimumFareNgn = 150.0,
            baseFareNgn = 100.0,
            perKmFareNgn = 120.0,
            perMinuteFareNgn = 15.0,
            commissionPercent = 12.0,
            cancellationFeeNgn = 50.0,
            promoDiscountPercent = 0.0,
            promoLabel = null,
            isActive = true
        ),
        FareConfigEntity(
            vehicleType = "BIKE",
            minimumFareNgn = 100.0,
            baseFareNgn = 70.0,
            perKmFareNgn = 90.0,
            perMinuteFareNgn = 10.0,
            commissionPercent = 10.0,
            cancellationFeeNgn = 50.0,
            promoDiscountPercent = 0.0,
            promoLabel = null,
            isActive = true
        ),
        FareConfigEntity(
            vehicleType = "PARCEL",
            minimumFareNgn = 150.0,
            baseFareNgn = 120.0,
            perKmFareNgn = 100.0,
            perMinuteFareNgn = 12.0,
            commissionPercent = 12.0,
            cancellationFeeNgn = 50.0,
            promoDiscountPercent = 0.0,
            promoLabel = null,
            isActive = true
        )
    )

    /**
     * Exact verified coordinates + clearly labelled Approximate / Unverified campus buildings.
     * Decoded Plus Codes:
     * - 6FW9XM3W+M3C (ICT Centre) = 8.954188, 7.695141
     * - 6FW9XP43+4HJ (New Boys Hostel) = 8.955338, 7.703891
     * - 6FW9XM4X+9Q  (Main Campus Anchor) = 8.955970, 7.699380
     */
    fun defaultLocations(): List<CampusLocationEntity> = listOf(
        // ===== VERIFIED LOCATIONS =====
        CampusLocationEntity(
            name = "Portfolio Hostel",
            category = LocationCategory.HOSTEL.name,
            description = "Verified GPS reference hostel on the eastern residential wing.",
            latitude = 8.955939,
            longitude = 7.705106,
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Newest Hostel",
            category = LocationCategory.HOSTEL.name,
            description = "Verified GPS reference hostel adjacent to Portfolio Hostel.",
            latitude = 8.956392,
            longitude = 7.704899,
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = true
        ),
        // Verified from Google Maps / Maptons Plus Codes:
        // - 6FW9XM3X+HV8 (BHU Chapel) = 8.953912, 7.699703
        // - 6FW9XM3W+M3C (ICT Centre) = 8.954187, 7.695141
        // - 6FW9XP43+4HJ (New Boys Hostel) = 8.955338, 7.703891
        // - 6FW9XM4X+9Q  (Main Campus Anchor) = 8.955938, 7.699438
        // - 6FW9XM5W+7XG (Animal House) = 8.958187, 7.697453
        // - 6FW9XM6X+PF7 (Boys Hostel Area) = 8.961787, 7.698672
        CampusLocationEntity(
            name = "ICT Centre",
            category = LocationCategory.ICT.name,
            description = "Decoded from verified Plus Code XM3W+M3C, Nasarawa 961105.",
            latitude = 8.954187,
            longitude = 7.695141,
            plusCode = "XM3W+M3C",
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "New Boys Hostel",
            category = LocationCategory.HOSTEL.name,
            description = "Decoded from verified Plus Code XP43+4HJ, New Nyanya 961103.",
            latitude = 8.955338,
            longitude = 7.703891,
            plusCode = "XP43+4HJ",
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Bingham Central Anchor",
            category = LocationCategory.ADMIN.name,
            description = "OSM/Mapcarta campus reference anchor (6FW9XM4X+9Q).",
            latitude = 8.955938,
            longitude = 7.699438,
            plusCode = "XM4X+9Q",
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Bingham Animal House",
            category = LocationCategory.FACILITY.name,
            description = "Verified from Google Maps Plus Code XM5W+7XG.",
            latitude = 8.958187,
            longitude = 7.697453,
            plusCode = "XM5W+7XG",
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Boys Hostel Area",
            category = LocationCategory.HOSTEL.name,
            description = "Verified from Google Maps Plus Code XM6X+PF7.",
            latitude = 8.961787,
            longitude = 7.698672,
            plusCode = "XM6X+PF7",
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = true
        ),

        // ===== HOSTELS (Relative campus layout — marked Approximate/Unverified for Admin verification) =====
        CampusLocationEntity(
            name = "Old Boys Hostel",
            category = LocationCategory.HOSTEL.name,
            description = "Approximate location — verify exact pin in Admin Map Manager or OSM sync.",
            latitude = 8.95505,
            longitude = 7.70260,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Newest Boys Hostel",
            category = LocationCategory.HOSTEL.name,
            description = "Approximate location near New Boys Hostel cluster.",
            latitude = 8.95615,
            longitude = 7.70420,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Old Girls Hostel",
            category = LocationCategory.HOSTEL.name,
            description = "Approximate location — verify exact pin via OSM sync or Admin.",
            latitude = 8.95470,
            longitude = 7.70090,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Girls Hostel 1",
            category = LocationCategory.HOSTEL.name,
            description = "Approximate location on female hostel lane.",
            latitude = 8.95495,
            longitude = 7.70140,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Girls Hostel 2",
            category = LocationCategory.HOSTEL.name,
            description = "Approximate location on female hostel lane.",
            latitude = 8.95515,
            longitude = 7.70185,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Girls Hostel 3",
            category = LocationCategory.HOSTEL.name,
            description = "Approximate location on female hostel lane.",
            latitude = 8.95540,
            longitude = 7.70225,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Newest Girls Hostel",
            category = LocationCategory.HOSTEL.name,
            description = "Unverified pin — awaiting field GPS verification.",
            latitude = 8.95665,
            longitude = 7.70345,
            verificationStatus = VerificationStatus.UNVERIFIED.name,
            isPopular = true
        ),

        // ===== WORSHIP, ADMIN, LIBRARY, GATES, PLAZA =====
        CampusLocationEntity(
            name = "Chapel",
            category = LocationCategory.WORSHIP.name,
            description = "Verified from Google Maps / Maptons Plus Code XM3X+HV8 (BHU Chapel).",
            latitude = 8.953912,
            longitude = 7.699703,
            plusCode = "XM3X+HV8",
            verificationStatus = VerificationStatus.VERIFIED.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Green Plaza",
            category = LocationCategory.SHOP.name,
            description = "Student hangout & shopping plaza — approximate pin.",
            latitude = 8.95545,
            longitude = 7.69970,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Senate Building",
            category = LocationCategory.ADMIN.name,
            description = "Central administrative block — approximate pin.",
            latitude = 8.95635,
            longitude = 7.69820,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "University Library",
            category = LocationCategory.LIBRARY.name,
            description = "Main campus library — approximate pin.",
            latitude = 8.95585,
            longitude = 7.69780,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Main Security Gate",
            category = LocationCategory.GATE.name,
            description = "Primary entrance off Abuja–Keffi Expressway — approximate pin.",
            latitude = 8.95370,
            longitude = 7.69460,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Eastern Gate",
            category = LocationCategory.GATE.name,
            description = "Unverified secondary gate near residential zone.",
            latitude = 8.95690,
            longitude = 7.70580,
            verificationStatus = VerificationStatus.UNVERIFIED.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Sports Complex & Football Field",
            category = LocationCategory.SPORTS.name,
            description = "Approximate athletic field coordinate.",
            latitude = 8.95715,
            longitude = 7.70110,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Campus Bank & ATM Point",
            category = LocationCategory.BANK.name,
            description = "Unverified banking / ATM kiosk near Green Plaza.",
            latitude = 8.95520,
            longitude = 7.69895,
            verificationStatus = VerificationStatus.UNVERIFIED.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Central Walkway Junction",
            category = LocationCategory.JUNCTION.name,
            description = "Key campus road intersection connecting hostels to academic core.",
            latitude = 8.95560,
            longitude = 7.70035,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),

        // ===== CAFETERIAS =====
        CampusLocationEntity(
            name = "Big Cafe",
            category = LocationCategory.CAFETERIA.name,
            description = "Main student cafeteria — approximate pin.",
            latitude = 8.95565,
            longitude = 7.70085,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Munch Box",
            category = LocationCategory.CAFETERIA.name,
            description = "Campus eatery — approximate pin.",
            latitude = 8.95535,
            longitude = 7.70020,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "S.S Special",
            category = LocationCategory.CAFETERIA.name,
            description = "Student food spot — approximate pin.",
            latitude = 8.95515,
            longitude = 7.69960,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Nabis",
            category = LocationCategory.CAFETERIA.name,
            description = "Cafeteria & refreshments — approximate pin.",
            latitude = 8.95580,
            longitude = 7.70135,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Omega",
            category = LocationCategory.CAFETERIA.name,
            description = "Unverified cafeteria pin — verify via Admin Map Manager.",
            latitude = 8.95595,
            longitude = 7.70210,
            verificationStatus = VerificationStatus.UNVERIFIED.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "NGK",
            category = LocationCategory.CAFETERIA.name,
            description = "Unverified food spot — verify exact pin.",
            latitude = 8.95485,
            longitude = 7.70010,
            verificationStatus = VerificationStatus.UNVERIFIED.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Ultimate",
            category = LocationCategory.CAFETERIA.name,
            description = "Unverified eatery near hostel corridor.",
            latitude = 8.95620,
            longitude = 7.70280,
            verificationStatus = VerificationStatus.UNVERIFIED.name,
            isPopular = false
        ),

        // ===== FACULTIES & SCHOOLS =====
        CampusLocationEntity(
            name = "Faculty of Computing",
            category = LocationCategory.FACULTY.name,
            description = "Near ICT Centre — approximate coordinate.",
            latitude = 8.95455,
            longitude = 7.69575,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Faculty of Political Science",
            category = LocationCategory.FACULTY.name,
            description = "Social Sciences wing — approximate coordinate.",
            latitude = 8.95525,
            longitude = 7.69670,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Faculty of Medicine",
            category = LocationCategory.FACULTY.name,
            description = "College of Health Sciences — approximate coordinate.",
            latitude = 8.95665,
            longitude = 7.69640,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        ),
        CampusLocationEntity(
            name = "Faculty of Pharmacy",
            category = LocationCategory.FACULTY.name,
            description = "Pharmaceutical Sciences — approximate coordinate.",
            latitude = 8.95695,
            longitude = 7.69705,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Faculty of Physiology",
            category = LocationCategory.FACULTY.name,
            description = "Basic Medical Sciences wing — approximate coordinate.",
            latitude = 8.95645,
            longitude = 7.69740,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "School of Basic Sciences",
            category = LocationCategory.FACULTY.name,
            description = "Pre-clinical & foundational sciences — approximate coordinate.",
            latitude = 8.95495,
            longitude = 7.69695,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = false
        ),
        CampusLocationEntity(
            name = "Main Lecture Hall Complex",
            category = LocationCategory.LECTURE_HALL.name,
            description = "Primary lecture theatres — approximate coordinate.",
            latitude = 8.95545,
            longitude = 7.69725,
            verificationStatus = VerificationStatus.APPROXIMATE.name,
            isPopular = true
        )
    )

    // Only real OpenStreetMap-synced or admin-verified roads are drawn on the map
    // so approximate straight lines never cut across actual campus buildings.
    fun defaultRoads(): List<CampusRoadEntity> = emptyList()
}
