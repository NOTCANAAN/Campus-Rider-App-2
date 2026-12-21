package com.example.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.data.model.AccountSettingsState
import com.example.data.model.PreferredPaymentMethod
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "campus_rider_prefs")

class SessionPreferences(private val context: Context) {
    private val keyUserId = longPreferencesKey("active_user_id")
    private val keyDarkMode = booleanPreferencesKey("dark_mode")
    private val keyDataSaverMap = booleanPreferencesKey("low_bandwidth_map")
    private val keyHomeLocationId = longPreferencesKey("saved_home_location_id")
    private val keyFacultyLocationId = longPreferencesKey("saved_faculty_location_id")
    private val keyEmergencyName = stringPreferencesKey("emergency_contact_name")
    private val keyEmergencyPhone = stringPreferencesKey("emergency_contact_phone")
    private val keyRidePinEnabled = booleanPreferencesKey("ride_pin_enabled")
    private val keyRidePinCode = stringPreferencesKey("ride_pin_code")
    private val keyPushAlerts = booleanPreferencesKey("push_alerts_enabled")
    private val keyPreferredPayment = stringPreferencesKey("preferred_payment_method")

    val activeUserIdFlow: Flow<Long?> = context.dataStore.data.map { prefs ->
        val id = prefs[keyUserId] ?: -1L
        if (id > 0L) id else null
    }

    val darkModeFlow: Flow<Boolean> = context.dataStore.data.map { prefs ->
        prefs[keyDarkMode] ?: true
    }

    val lowBandwidthMapFlow: Flow<Boolean> = context.dataStore.data.map { prefs ->
        prefs[keyDataSaverMap] ?: true
    }

    val accountSettingsFlow: Flow<AccountSettingsState> = context.dataStore.data.map { prefs ->
        val homeId = prefs[keyHomeLocationId]?.takeIf { it > 0L }
        val facultyId = prefs[keyFacultyLocationId]?.takeIf { it > 0L }
        val payment = prefs[keyPreferredPayment]?.let {
            runCatching { PreferredPaymentMethod.valueOf(it) }.getOrNull()
        } ?: PreferredPaymentMethod.CASH
        AccountSettingsState(
            savedHomeLocationId = homeId,
            savedFacultyLocationId = facultyId,
            emergencyContactName = prefs[keyEmergencyName].orEmpty(),
            emergencyContactPhone = prefs[keyEmergencyPhone].orEmpty(),
            ridePinEnabled = prefs[keyRidePinEnabled] ?: false,
            ridePinCode = prefs[keyRidePinCode] ?: "4829",
            pushAlertsEnabled = prefs[keyPushAlerts] ?: true,
            preferredPayment = payment
        )
    }

    suspend fun setActiveUserId(userId: Long?) {
        context.dataStore.edit { prefs ->
            if (userId == null) prefs.remove(keyUserId) else prefs[keyUserId] = userId
        }
    }

    suspend fun setDarkMode(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[keyDarkMode] = enabled
        }
    }

    suspend fun setLowBandwidthMap(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[keyDataSaverMap] = enabled
        }
    }

    suspend fun setSavedHomeLocationId(locationId: Long?) {
        context.dataStore.edit { prefs ->
            if (locationId == null) prefs.remove(keyHomeLocationId) else prefs[keyHomeLocationId] = locationId
        }
    }

    suspend fun setSavedFacultyLocationId(locationId: Long?) {
        context.dataStore.edit { prefs ->
            if (locationId == null) prefs.remove(keyFacultyLocationId) else prefs[keyFacultyLocationId] = locationId
        }
    }

    suspend fun setEmergencyContact(name: String, phone: String) {
        context.dataStore.edit { prefs ->
            prefs[keyEmergencyName] = name.trim()
            prefs[keyEmergencyPhone] = phone.trim()
        }
    }

    suspend fun setRidePinEnabled(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[keyRidePinEnabled] = enabled
        }
    }

    suspend fun setRidePinCode(pin: String) {
        context.dataStore.edit { prefs ->
            prefs[keyRidePinCode] = pin
        }
    }

    suspend fun setPushAlertsEnabled(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[keyPushAlerts] = enabled
        }
    }

    suspend fun setPreferredPayment(method: PreferredPaymentMethod) {
        context.dataStore.edit { prefs ->
            prefs[keyPreferredPayment] = method.name
        }
    }
}
