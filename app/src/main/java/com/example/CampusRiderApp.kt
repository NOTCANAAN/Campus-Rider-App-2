package com.example

import android.app.Application
import com.example.data.local.AppDatabase
import com.example.data.local.SessionPreferences
import com.example.data.remote.OverpassService
import com.example.data.remote.RoutingService
import com.example.data.repository.AdminRepository
import com.example.data.repository.AuthRepository
import com.example.data.repository.CampusRepository
import com.example.data.repository.RideRepository
import org.osmdroid.config.Configuration
import java.io.File

class CampusRiderApp : Application() {
    lateinit var database: AppDatabase
        private set
    lateinit var sessionPreferences: SessionPreferences
        private set
    lateinit var routingService: RoutingService
        private set
    lateinit var overpassService: OverpassService
        private set
    lateinit var authRepository: AuthRepository
        private set
    lateinit var campusRepository: CampusRepository
        private set
    lateinit var rideRepository: RideRepository
        private set
    lateinit var adminRepository: AdminRepository
        private set

    override fun onCreate() {
        super.onCreate()
        // Configure OSMDroid tile cache cleanly for low-end devices & slow networks
        Configuration.getInstance().apply {
            userAgentValue = "CampusRider/1.0 (BinghamUniversity; Karu)"
            osmdroidBasePath = File(filesDir, "osmdroid").apply { mkdirs() }
            osmdroidTileCache = File(cacheDir, "osmdroid_tiles").apply { mkdirs() }
            tileFileSystemCacheMaxBytes = 80L * 1024L * 1024L // 80 MB cache
            tileFileSystemCacheTrimBytes = 60L * 1024L * 1024L
        }

        database = AppDatabase.getInstance(this)
        sessionPreferences = SessionPreferences(this)
        routingService = RoutingService()
        overpassService = OverpassService()
        authRepository = AuthRepository(
            userDao = database.userDao(),
            driverDao = database.driverProfileDao(),
            auditDao = database.auditLogDao(),
            prefs = sessionPreferences
        )
        campusRepository = CampusRepository(
            locationDao = database.campusLocationDao(),
            roadDao = database.campusRoadDao(),
            fareConfigDao = database.fareConfigDao(),
            auditDao = database.auditLogDao(),
            overpassService = overpassService
        )
        rideRepository = RideRepository(
            tripDao = database.tripDao(),
            driverDao = database.driverProfileDao(),
            userDao = database.userDao(),
            transactionDao = database.transactionDao(),
            complaintDao = database.complaintDao(),
            announcementDao = database.announcementDao()
        )
        adminRepository = AdminRepository(
            userDao = database.userDao(),
            driverDao = database.driverProfileDao(),
            tripDao = database.tripDao(),
            transactionDao = database.transactionDao(),
            complaintDao = database.complaintDao(),
            announcementDao = database.announcementDao(),
            auditDao = database.auditLogDao()
        )
    }
}
