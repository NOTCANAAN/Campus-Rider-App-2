package com.example.data.security

import com.example.data.local.UserEntity
import com.example.data.model.AdminPermission
import com.example.data.model.AdminRole
import com.example.data.model.UserRole

object AdminRbac {
    fun defaultPermissions(role: AdminRole): Set<AdminPermission> = when (role) {
        AdminRole.SUPER_ADMIN -> AdminPermission.entries.toSet()
        AdminRole.OPERATIONS_ADMIN -> setOf(
            AdminPermission.MANAGE_USERS,
            AdminPermission.MANAGE_DRIVERS,
            AdminPermission.MANAGE_TRIPS,
            AdminPermission.MANAGE_COMPLAINTS,
            AdminPermission.SEND_ANNOUNCEMENTS
        )
        AdminRole.FINANCE_ADMIN -> setOf(
            AdminPermission.MANAGE_FINANCE,
            AdminPermission.MANAGE_PRICING
        )
        AdminRole.MAP_ADMIN -> setOf(
            AdminPermission.MANAGE_MAP
        )
        AdminRole.SUPPORT_ADMIN -> setOf(
            AdminPermission.MANAGE_USERS,
            AdminPermission.MANAGE_COMPLAINTS,
            AdminPermission.MANAGE_TRIPS
        )
    }

    fun effectivePermissions(user: UserEntity?): Set<AdminPermission> {
        if (user == null || user.role != UserRole.ADMIN.name) return emptySet()
        val role = user.adminRole?.let { runCatching { AdminRole.valueOf(it) }.getOrNull() }
            ?: return emptySet()
        val custom = user.customPermissionsCsv
            ?.split(",")
            ?.mapNotNull { token -> runCatching { AdminPermission.valueOf(token.trim()) }.getOrNull() }
            ?.toSet()
        return if (!custom.isNullOrEmpty()) {
            if (role == AdminRole.SUPER_ADMIN) AdminPermission.entries.toSet() else custom
        } else {
            defaultPermissions(role)
        }
    }

    fun hasPermission(user: UserEntity?, permission: AdminPermission): Boolean {
        return permission in effectivePermissions(user)
    }

    fun requirePermission(user: UserEntity?, permission: AdminPermission) {
        if (!hasPermission(user, permission)) {
            throw SecurityException("Permission denied: ${permission.name} required.")
        }
    }

    fun adminRoleOf(user: UserEntity?): AdminRole? {
        if (user == null || user.role != UserRole.ADMIN.name) return null
        return user.adminRole?.let { runCatching { AdminRole.valueOf(it) }.getOrNull() }
    }
}
