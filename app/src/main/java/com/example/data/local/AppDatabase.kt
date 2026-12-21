package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        UserEntity::class,
        DriverProfileEntity::class,
        CampusLocationEntity::class,
        CampusRoadEntity::class,
        TripEntity::class,
        FareConfigEntity::class,
        TransactionEntity::class,
        ComplaintEntity::class,
        AnnouncementEntity::class,
        AuditLogEntity::class
    ],
    version = 3,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun userDao(): UserDao
    abstract fun driverProfileDao(): DriverProfileDao
    abstract fun campusLocationDao(): CampusLocationDao
    abstract fun campusRoadDao(): CampusRoadDao
    abstract fun tripDao(): TripDao
    abstract fun fareConfigDao(): FareConfigDao
    abstract fun transactionDao(): TransactionDao
    abstract fun complaintDao(): ComplaintDao
    abstract fun announcementDao(): AnnouncementDao
    abstract fun auditLogDao(): AuditLogDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE trips ADD COLUMN recipientName TEXT")
                db.execSQL("ALTER TABLE trips ADD COLUMN recipientPhone TEXT")
                db.execSQL("ALTER TABLE trips ADD COLUMN parcelNote TEXT")
                // Remove old fake straight-line approximate roads so real OSM tiles shine cleanly
                db.execSQL("DELETE FROM campus_roads WHERE osmSourceId IS NULL AND verificationStatus != 'VERIFIED'")
            }
        }

        private val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE users ADD COLUMN idCardStatus TEXT NOT NULL DEFAULT 'NOT_UPLOADED'")
                db.execSQL("ALTER TABLE users ADD COLUMN idCardRejectionReason TEXT")
                db.execSQL(
                    "UPDATE users SET idCardStatus = 'PENDING' " +
                        "WHERE idCardPhotoPath IS NOT NULL AND idCardPhotoPath != ''"
                )
                // Apply newly verified Google Maps Plus Code coordinates to existing campus seeds
                db.execSQL(
                    "UPDATE campus_locations SET latitude = 8.953912, longitude = 7.699703, " +
                        "plusCode = 'XM3X+HV8', verificationStatus = 'VERIFIED', " +
                        "description = 'Verified from Google Maps / Maptons Plus Code XM3X+HV8 (BHU Chapel).' " +
                        "WHERE name = 'Chapel'"
                )
                db.execSQL(
                    "UPDATE campus_locations SET latitude = 8.954187, longitude = 7.695141 " +
                        "WHERE name = 'ICT Centre' AND plusCode = 'XM3W+M3C'"
                )
                db.execSQL(
                    "UPDATE campus_locations SET latitude = 8.955938, longitude = 7.699438 " +
                        "WHERE name = 'Bingham Central Anchor' AND plusCode = 'XM4X+9Q'"
                )
                db.execSQL(
                    "INSERT INTO campus_locations (name, category, description, latitude, longitude, plusCode, verificationStatus, isPopular, isActive, osmSourceId, updatedAt) " +
                        "SELECT 'Bingham Animal House', 'FACILITY', 'Verified from Google Maps Plus Code XM5W+7XG.', 8.958187, 7.697453, 'XM5W+7XG', 'VERIFIED', 0, 1, NULL, strftime('%s','now')*1000 " +
                        "WHERE NOT EXISTS (SELECT 1 FROM campus_locations WHERE name = 'Bingham Animal House')"
                )
                db.execSQL(
                    "INSERT INTO campus_locations (name, category, description, latitude, longitude, plusCode, verificationStatus, isPopular, isActive, osmSourceId, updatedAt) " +
                        "SELECT 'Boys Hostel Area', 'HOSTEL', 'Verified from Google Maps Plus Code XM6X+PF7.', 8.961787, 7.698672, 'XM6X+PF7', 'VERIFIED', 1, 1, NULL, strftime('%s','now')*1000 " +
                        "WHERE NOT EXISTS (SELECT 1 FROM campus_locations WHERE name = 'Boys Hostel Area')"
                )
            }
        }

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "campus_rider.db"
                )
                    .addMigrations(MIGRATION_1_2, MIGRATION_2_3)
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}
