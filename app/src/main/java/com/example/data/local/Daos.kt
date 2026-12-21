package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface UserDao {
    @Query("SELECT * FROM users ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<UserEntity>>

    @Query("SELECT * FROM users WHERE id = :id LIMIT 1")
    fun observeById(id: Long): Flow<UserEntity?>

    @Query("SELECT * FROM users WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): UserEntity?

    @Query("SELECT * FROM users WHERE phone = :phone LIMIT 1")
    suspend fun getByPhone(phone: String): UserEntity?

    @Query("SELECT COUNT(*) FROM users WHERE role = 'ADMIN' AND adminRole = 'SUPER_ADMIN'")
    suspend fun countSuperAdmins(): Int

    @Query("SELECT COUNT(*) FROM users WHERE role = 'ADMIN' AND adminRole = 'SUPER_ADMIN'")
    fun observeSuperAdminCount(): Flow<Int>

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(user: UserEntity): Long

    @Update
    suspend fun update(user: UserEntity)

    @Query("DELETE FROM users WHERE id = :id")
    suspend fun deleteById(id: Long)
}

@Dao
interface DriverProfileDao {
    @Query("SELECT * FROM driver_profiles ORDER BY updatedAt DESC")
    fun observeAll(): Flow<List<DriverProfileEntity>>

    @Query("SELECT * FROM driver_profiles WHERE userId = :userId LIMIT 1")
    fun observeByUserId(userId: Long): Flow<DriverProfileEntity?>

    @Query("SELECT * FROM driver_profiles WHERE userId = :userId LIMIT 1")
    suspend fun getByUserId(userId: Long): DriverProfileEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrReplace(profile: DriverProfileEntity): Long

    @Update
    suspend fun update(profile: DriverProfileEntity)

    @Query("DELETE FROM driver_profiles WHERE userId = :userId")
    suspend fun deleteByUserId(userId: Long)
}

@Dao
interface CampusLocationDao {
    @Query("SELECT * FROM campus_locations ORDER BY isPopular DESC, name ASC")
    fun observeAll(): Flow<List<CampusLocationEntity>>

    @Query("SELECT * FROM campus_locations WHERE isActive = 1 ORDER BY isPopular DESC, name ASC")
    fun observeActive(): Flow<List<CampusLocationEntity>>

    @Query("SELECT * FROM campus_locations WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): CampusLocationEntity?

    @Query("SELECT COUNT(*) FROM campus_locations")
    suspend fun count(): Int

    @Query("SELECT * FROM campus_locations WHERE osmSourceId = :osmId LIMIT 1")
    suspend fun getByOsmId(osmId: String): CampusLocationEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(location: CampusLocationEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(locations: List<CampusLocationEntity>)

    @Update
    suspend fun update(location: CampusLocationEntity)

    @Query("DELETE FROM campus_locations WHERE id = :id")
    suspend fun deleteById(id: Long)
}

@Dao
interface CampusRoadDao {
    @Query("SELECT * FROM campus_roads ORDER BY name ASC")
    fun observeAll(): Flow<List<CampusRoadEntity>>

    @Query("SELECT * FROM campus_roads WHERE isActive = 1 ORDER BY name ASC")
    fun observeActive(): Flow<List<CampusRoadEntity>>

    @Query("SELECT COUNT(*) FROM campus_roads")
    suspend fun count(): Int

    @Query("SELECT * FROM campus_roads WHERE osmSourceId = :osmId LIMIT 1")
    suspend fun getByOsmId(osmId: String): CampusRoadEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(road: CampusRoadEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(roads: List<CampusRoadEntity>)

    @Update
    suspend fun update(road: CampusRoadEntity)

    @Query("DELETE FROM campus_roads WHERE id = :id")
    suspend fun deleteById(id: Long)
}

@Dao
interface TripDao {
    @Query("SELECT * FROM trips ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<TripEntity>>

    @Query("SELECT * FROM trips WHERE riderId = :riderId ORDER BY createdAt DESC")
    fun observeByRider(riderId: Long): Flow<List<TripEntity>>

    @Query("SELECT * FROM trips WHERE driverId = :driverId ORDER BY createdAt DESC")
    fun observeByDriver(driverId: Long): Flow<List<TripEntity>>

    @Query("SELECT * FROM trips WHERE status = 'REQUESTED' ORDER BY createdAt ASC")
    fun observeOpenRequests(): Flow<List<TripEntity>>

    @Query("SELECT * FROM trips WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): TripEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(trip: TripEntity): Long

    @Update
    suspend fun update(trip: TripEntity)
}

@Dao
interface FareConfigDao {
    @Query("SELECT * FROM fare_configs ORDER BY createdAt DESC")
    fun observeAllHistory(): Flow<List<FareConfigEntity>>

    @Query("SELECT * FROM fare_configs WHERE isActive = 1")
    fun observeActive(): Flow<List<FareConfigEntity>>

    @Query("SELECT * FROM fare_configs WHERE vehicleType = :vehicleType AND isActive = 1 ORDER BY createdAt DESC LIMIT 1")
    suspend fun getActiveForVehicle(vehicleType: String): FareConfigEntity?

    @Query("UPDATE fare_configs SET isActive = 0 WHERE vehicleType = :vehicleType")
    suspend fun deactivateVehicleFares(vehicleType: String)

    @Query("SELECT COUNT(*) FROM fare_configs")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(config: FareConfigEntity): Long
}

@Dao
interface TransactionDao {
    @Query("SELECT * FROM transactions ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<TransactionEntity>>

    @Query("SELECT * FROM transactions WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): TransactionEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(tx: TransactionEntity): Long

    @Update
    suspend fun update(tx: TransactionEntity)
}

@Dao
interface ComplaintDao {
    @Query("SELECT * FROM complaints ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<ComplaintEntity>>

    @Query("SELECT * FROM complaints WHERE id = :id LIMIT 1")
    suspend fun getById(id: Long): ComplaintEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(complaint: ComplaintEntity): Long

    @Update
    suspend fun update(complaint: ComplaintEntity)
}

@Dao
interface AnnouncementDao {
    @Query("SELECT * FROM announcements ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<AnnouncementEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(announcement: AnnouncementEntity): Long
}

@Dao
interface AuditLogDao {
    @Query("SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT 500")
    fun observeRecent(): Flow<List<AuditLogEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(log: AuditLogEntity): Long
}
