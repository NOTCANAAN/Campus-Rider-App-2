/* =====================================================================
   Campus Rider — Two-Level Admin Role-Based Access Control (RBAC)
   Roles: SUPER_ADMIN (Main Admin) & OPS_ADMIN (Operations Admin)
   Every privileged mutation is enforced through this layer and audited.
   ===================================================================== */

window.CRRBAC = (() => {
  'use strict';
  const S = window.CRSecurity;

  const ADMIN_ROLES = {
    SUPER_ADMIN: 'SUPER_ADMIN',
    OPS_ADMIN: 'OPS_ADMIN'
  };

  const PERMISSION_META = [
    // Customer Care permissions (allowed for Operations / Sub-Admin by default)
    { key: 'dashboard.view', label: 'View Customer Care Dashboard', group: 'Customer Care' },
    { key: 'complaints.manage', label: 'Customer Care & Complaints Workflow', group: 'Customer Care' },
    { key: 'support.manage', label: 'Manage Support Tickets', group: 'Customer Care' },
    { key: 'lost_property.manage', label: 'Manage Lost Property Reports', group: 'Customer Care' },
    { key: 'safety.manage', label: 'Manage Safety & SOS Incidents', group: 'Customer Care' },
    { key: 'refunds.review', label: 'Review Refund Requests', group: 'Customer Care' },
    { key: 'communications.send', label: 'Send Customer Announcements', group: 'Customer Care' },

    // Main Admin / Super Admin exclusive permissions (strictly locked away from Sub-Admin)
    { key: 'users.view', label: 'View Users & Drivers Overview', group: 'Super Admin Only', locked: true },
    { key: 'ids.review', label: 'Review & Approve Student ID Cards', group: 'Super Admin Only', locked: true },
    { key: 'drivers.review', label: 'Review & Approve Driver Applications & Docs', group: 'Super Admin Only', locked: true },
    { key: 'rides.monitor', label: 'Monitor Active & Past Rides', group: 'Super Admin Only', locked: true },
    { key: 'map.manage', label: 'Manage Campus Map Pins', group: 'Super Admin Only', locked: true },
    { key: 'finance.view', label: 'View Financial Records & Income', group: 'Super Admin Only', locked: true },
    { key: 'commissions.manage', label: 'Manage & Settle Platform Commissions', group: 'Super Admin Only', locked: true },
    { key: 'pricing.manage', label: 'Manage Ride Pricing & Fares', group: 'Super Admin Only', locked: true },
    { key: 'refunds.settle', label: 'Approve & Settle Financial Refunds', group: 'Super Admin Only', locked: true },
    { key: 'users.suspend', label: 'Suspend & Reactivate Accounts', group: 'Super Admin Only', locked: true },
    { key: 'passwords.reset', label: 'Reset User & Admin Passwords', group: 'Super Admin Only', locked: true },
    { key: 'admins.manage', label: 'Create, Remove & Manage Admins', group: 'Super Admin Only', locked: true },
    { key: 'roles.manage', label: 'Manage Roles & Permissions', group: 'Super Admin Only', locked: true },
    { key: 'settings.manage', label: 'Manage Platform Settings', group: 'Super Admin Only', locked: true },
    { key: 'audit.view', label: 'View Full Admin Activity Logs', group: 'Super Admin Only', locked: true }
  ];

  const LOCKED_SUPER_PERMS = new Set(PERMISSION_META.filter((p) => p.locked).map((p) => p.key));

  const DEFAULT_OPS_PERMISSIONS = PERMISSION_META
    .filter((p) => !p.locked)
    .map((p) => p.key);

  const ALL_PERMISSIONS = PERMISSION_META.map((p) => p.key);

  function isAdmin(user) {
    if (!user) return false;
    return user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'OPS_ADMIN';
  }

  function getAdminRole(user) {
    if (!isAdmin(user)) return null;
    if (user.adminRole === ADMIN_ROLES.OPS_ADMIN || user.role === 'OPS_ADMIN') return ADMIN_ROLES.OPS_ADMIN;
    // Preserve backward compatibility: legacy role === 'ADMIN' without adminRole is Main/Super Admin
    return ADMIN_ROLES.SUPER_ADMIN;
  }

  function isSuperAdmin(user) {
    return getAdminRole(user) === ADMIN_ROLES.SUPER_ADMIN;
  }

  function isOpsAdmin(user) {
    return getAdminRole(user) === ADMIN_ROLES.OPS_ADMIN;
  }

  function roleLabel(user) {
    const r = getAdminRole(user);
    if (r === ADMIN_ROLES.SUPER_ADMIN) return 'Main Admin';
    if (r === ADMIN_ROLES.OPS_ADMIN) return 'Operations Admin';
    return user?.role || 'User';
  }

  function getEffectivePermissions(user) {
    const r = getAdminRole(user);
    if (r === ADMIN_ROLES.SUPER_ADMIN) return [...ALL_PERMISSIONS];
    if (r === ADMIN_ROLES.OPS_ADMIN) {
      const custom = Array.isArray(user.permissions) ? user.permissions : DEFAULT_OPS_PERMISSIONS;
      // Hard security boundary: Ops Admin can NEVER hold locked Super Admin controls
      return custom.filter((p) => ALL_PERMISSIONS.includes(p) && !LOCKED_SUPER_PERMS.has(p));
    }
    return [];
  }

  function hasPermission(user, perm) {
    if (!user || user.status === 'SUSPENDED') return false;
    if (isSuperAdmin(user)) return true;
    if (!isOpsAdmin(user)) return false;
    if (LOCKED_SUPER_PERMS.has(perm)) return false;
    return getEffectivePermissions(user).includes(perm);
  }

  function appendAudit(state, actor, action, detail, targetId = '') {
    if (!state) return;
    if (!Array.isArray(state.auditLogs)) state.auditLogs = [];
    state.auditLogs.unshift({
      id: S.uid('aud'),
      actorId: actor?.id || 'system',
      actor: actor?.name || 'System',
      actorRole: actor ? roleLabel(actor) : 'System',
      action,
      targetId: targetId || '',
      detail,
      createdAt: Date.now()
    });
    if (state.auditLogs.length > 400) state.auditLogs.length = 400;
  }

  function requirePermission(state, actor, perm, actionLabel = perm) {
    if (!actor) return { ok: false, error: 'Authentication required.' };
    if (actor.status === 'SUSPENDED') return { ok: false, error: 'Your account is suspended.' };
    if (!hasPermission(actor, perm)) {
      appendAudit(
        state,
        actor,
        'PERMISSION_DENIED',
        `Blocked ${roleLabel(actor)} from "${actionLabel}" (requires ${perm}).`
      );
      return { ok: false, error: `Access denied: ${roleLabel(actor)} does not have permission for this action.` };
    }
    return { ok: true };
  }

  function canModifyTarget(actor, target) {
    if (!actor || !target) return { ok: false, error: 'Invalid account.' };
    if (isOpsAdmin(actor) && isAdmin(target)) {
      return { ok: false, error: 'Operations Admin cannot modify administrator accounts.' };
    }
    return { ok: true };
  }

  /* ==================== GUARDED PRIVILEGED ACTIONS ==================== */

  function createAdminAccount(state, actor, payload) {
    const gate = requirePermission(state, actor, 'admins.manage', 'Create Admin Account');
    if (!gate.ok) return gate;

    const name = String(payload?.name || '').trim();
    const phone = S.normalizePhone(payload?.phone || '');
    const email = String(payload?.email || '').trim().toLowerCase();
    const adminRole = payload?.adminRole === ADMIN_ROLES.SUPER_ADMIN
      ? ADMIN_ROLES.SUPER_ADMIN
      : ADMIN_ROLES.OPS_ADMIN;
    const rawPassword = String(payload?.password || '');

    if (name.length < 2) return { ok: false, error: 'Enter the admin full name.' };
    if (phone.length < 10) return { ok: false, error: 'Enter a valid Nigerian phone number.' };
    if (rawPassword.length < 8) return { ok: false, error: 'Admin password must be at least 8 characters.' };
    if (state.users.some((u) => S.normalizePhone(u.phone) === phone)) {
      return { ok: false, error: 'An account with this phone number already exists.' };
    }
    if (email && state.users.some((u) => (u.email || '').trim().toLowerCase() === email)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const requestedPerms = Array.isArray(payload?.permissions)
      ? payload.permissions.filter((p) => ALL_PERMISSIONS.includes(p) && !LOCKED_SUPER_PERMS.has(p))
      : [...DEFAULT_OPS_PERMISSIONS];

    const newAdmin = {
      id: S.uid('adm'),
      name,
      phone,
      email,
      university: 'Bingham University, Karu',
      matric: adminRole === ADMIN_ROLES.SUPER_ADMIN ? 'ADM-SUP' : 'ADM-OPS',
      role: 'ADMIN',
      adminRole,
      permissions: adminRole === ADMIN_ROLES.SUPER_ADMIN ? [...ALL_PERMISSIONS] : requestedPerms,
      status: 'ACTIVE',
      passwordHash: S.hashPassword(rawPassword),
      mustChangePassword: true,
      idStatus: 'APPROVED',
      idImage: '',
      avatarImage: '',
      createdByAdminId: actor.id,
      createdAt: Date.now()
    };

    state.users.unshift(newAdmin);
    appendAudit(
      state,
      actor,
      'ADMIN_CREATED',
      `Created ${adminRole === ADMIN_ROLES.SUPER_ADMIN ? 'Main Admin' : 'Operations Admin'} account for ${name} (${S.formatPhone(phone)}).`,
      newAdmin.id
    );
    return { ok: true, admin: S.sanitizeUser(newAdmin) };
  }

  function removeAdminAccount(state, actor, targetId) {
    const gate = requirePermission(state, actor, 'admins.manage', 'Remove Admin Account');
    if (!gate.ok) return gate;

    if (actor.id === targetId) return { ok: false, error: 'You cannot remove your own admin account.' };
    const target = state.users.find((u) => u.id === targetId);
    if (!target || !isAdmin(target)) return { ok: false, error: 'Admin account not found.' };

    const remainingSupers = state.users.filter((u) => u.id !== targetId && isSuperAdmin(u) && u.status === 'ACTIVE');
    if (isSuperAdmin(target) && remainingSupers.length === 0) {
      return { ok: false, error: 'Cannot remove the last active Main Admin account.' };
    }

    state.users = state.users.filter((u) => u.id !== targetId);
    appendAudit(state, actor, 'ADMIN_REMOVED', `Removed ${roleLabel(target)} account: ${target.name}.`, targetId);
    return { ok: true };
  }

  function updateAdminPermissions(state, actor, targetId, nextAdminRole, nextPerms) {
    const gate = requirePermission(state, actor, 'roles.manage', 'Update Admin Role & Permissions');
    if (!gate.ok) return gate;

    const target = state.users.find((u) => u.id === targetId);
    if (!target || !isAdmin(target)) return { ok: false, error: 'Admin account not found.' };
    if (target.id === actor.id && nextAdminRole !== ADMIN_ROLES.SUPER_ADMIN) {
      return { ok: false, error: 'You cannot demote your own Main Admin account.' };
    }

    const activeSupers = state.users.filter((u) => u.id !== targetId && isSuperAdmin(u) && u.status === 'ACTIVE');
    if (isSuperAdmin(target) && nextAdminRole !== ADMIN_ROLES.SUPER_ADMIN && activeSupers.length === 0) {
      return { ok: false, error: 'At least one active Main Admin must remain.' };
    }

    const safeRole = nextAdminRole === ADMIN_ROLES.SUPER_ADMIN ? ADMIN_ROLES.SUPER_ADMIN : ADMIN_ROLES.OPS_ADMIN;
    target.adminRole = safeRole;
    target.permissions = safeRole === ADMIN_ROLES.SUPER_ADMIN
      ? [...ALL_PERMISSIONS]
      : (Array.isArray(nextPerms) ? nextPerms : DEFAULT_OPS_PERMISSIONS)
        .filter((p) => ALL_PERMISSIONS.includes(p) && !LOCKED_SUPER_PERMS.has(p));

    appendAudit(
      state,
      actor,
      'ROLE_UPDATED',
      `Updated ${target.name} to ${safeRole === ADMIN_ROLES.SUPER_ADMIN ? 'Main Admin' : 'Operations Admin'} (${target.permissions.length} perms).`,
      target.id
    );
    return { ok: true, admin: S.sanitizeUser(target) };
  }

  function resetUserPassword(state, actor, targetId) {
    const gate = requirePermission(state, actor, 'passwords.reset', 'Reset Password');
    if (!gate.ok) return gate;

    const target = state.users.find((u) => u.id === targetId);
    if (!target) return { ok: false, error: 'User account not found.' };

    const tempPassword = S.generateTempPassword();
    target.passwordHash = S.hashPassword(tempPassword);
    target.mustChangePassword = true;
    target.passwordResetAt = Date.now();
    target.passwordResetBy = actor.id;

    // Never log or store plaintext temporary passwords!
    appendAudit(
      state,
      actor,
      isAdmin(target) ? 'ADMIN_PASSWORD_RESET' : 'PASSWORD_RESET',
      `Issued one-time temporary password reset for ${target.name} (${S.formatPhone(target.phone)}). Must change on next login.`,
      target.id
    );
    return { ok: true, tempPassword, target: S.sanitizeUser(target) };
  }

  function setUserStatus(state, actor, targetId, nextStatus, reason = '') {
    const gate = requirePermission(state, actor, 'users.suspend', 'Suspend or Reactivate User');
    if (!gate.ok) return gate;

    const target = state.users.find((u) => u.id === targetId);
    if (!target) return { ok: false, error: 'User account not found.' };
    if (target.id === actor.id && nextStatus === 'SUSPENDED') {
      return { ok: false, error: 'You cannot suspend your own account.' };
    }
    const targetCheck = canModifyTarget(actor, target);
    if (!targetCheck.ok) return targetCheck;

    const safeStatus = nextStatus === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
    if (isSuperAdmin(target) && safeStatus === 'SUSPENDED') {
      const activeSupers = state.users.filter((u) => u.id !== targetId && isSuperAdmin(u) && u.status === 'ACTIVE');
      if (activeSupers.length === 0) return { ok: false, error: 'Cannot suspend the last active Main Admin.' };
    }

    target.status = safeStatus;
    if (safeStatus === 'SUSPENDED' && target.role === 'DRIVER') {
      target.isOnline = false;
    }
    appendAudit(
      state,
      actor,
      safeStatus === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      `Set ${target.name} (${roleLabel(target)}) status to ${safeStatus}.${reason ? ` Reason: ${reason}` : ''}`,
      target.id
    );
    return { ok: true, user: S.sanitizeUser(target) };
  }

  function updateFareConfig(state, actor, key, updates) {
    const gate = requirePermission(state, actor, 'pricing.manage', 'Update Ride Pricing & Commission');
    if (!gate.ok) return gate;

    if (!state.fares || !state.fares[key]) return { ok: false, error: 'Unknown vehicle category.' };
    const next = {
      ...state.fares[key],
      minFare: Math.max(0, Number(updates.minFare) || 0),
      baseFare: Math.max(0, Number(updates.baseFare) || 0),
      perKm: Math.max(0, Number(updates.perKm) || 0),
      perMin: Math.max(0, Number(updates.perMin) || 0),
      commissionPct: Math.min(50, Math.max(0, Number(updates.commissionPct) || 0)),
      cancelFee: Math.max(0, Number(updates.cancelFee) || 0),
      promoPct: Math.min(90, Math.max(0, Number(updates.promoPct) || 0)),
      promoLabel: String(updates.promoLabel || '').trim()
    };
    state.fares[key] = next;
    appendAudit(
      state,
      actor,
      'FARE_UPDATE',
      `Updated ${key} fare config (Min ${S.formatNgn(next.minFare)}, ${next.commissionPct}% commission).`,
      key
    );
    return { ok: true, fare: next };
  }

  function updatePlatformSettings(state, actor, updates) {
    const gate = requirePermission(state, actor, 'settings.manage', 'Update Platform Settings');
    if (!gate.ok) return gate;

    const commissionPct = Math.min(50, Math.max(0, Number(updates.commissionPct ?? state.platformSettings?.commissionPct ?? 15)));
    const requestTimeoutSec = Math.min(120, Math.max(10, Number(updates.requestTimeoutSec ?? state.platformSettings?.requestTimeoutSec ?? 30)));
    state.platformSettings = {
      ...(state.platformSettings || {}),
      commissionPct,
      requestTimeoutSec,
      emergencyPhone: String(updates.emergencyPhone || '112').trim(),
      campusSecurityPhone: String(updates.campusSecurityPhone || '08030009911').trim(),
      supportPhone: String(updates.supportPhone || '08030009911').trim(),
      supportEmail: String(updates.supportEmail || 'support@binghamuni.edu.ng').trim(),
      platformNotice: String(updates.platformNotice || '').trim()
    };

    if (updates.applyCommissionToAll && state.fares) {
      Object.keys(state.fares).forEach((k) => {
        state.fares[k].commissionPct = commissionPct;
      });
    }

    appendAudit(
      state,
      actor,
      'SETTINGS_UPDATED',
      `Updated platform settings (${commissionPct}% default commission, ${requestTimeoutSec}s request timeout).`
    );
    return { ok: true, settings: state.platformSettings };
  }

  function settleCommission(state, actor, commissionId) {
    const gate = requirePermission(state, actor, 'commissions.manage', 'Settle Cash Commission');
    if (!gate.ok) return gate;

    const row = (state.commissions || []).find((c) => c.id === commissionId);
    if (!row) return { ok: false, error: 'Commission record not found.' };
    if (row.status === 'SETTLED') return { ok: false, error: 'Commission is already settled.' };

    row.status = 'SETTLED';
    row.settledAt = Date.now();
    row.settledBy = actor.id;
    appendAudit(
      state,
      actor,
      'COMMISSION_SETTLED',
      `Marked ${S.formatNgn(row.commissionNgn)} cash commission settled for ${row.driverName} (${row.tripId}).`,
      row.id
    );
    return { ok: true, commission: row };
  }

  function settleRefund(state, actor, refundId, decision, note = '') {
    const perm = decision === 'SETTLED' ? 'refunds.settle' : 'refunds.review';
    const gate = requirePermission(state, actor, perm, decision === 'SETTLED' ? 'Settle Refund Payout' : 'Review Refund Request');
    if (!gate.ok) return gate;

    const req = (state.refundRequests || []).find((r) => r.id === refundId);
    if (!req) return { ok: false, error: 'Refund request not found.' };
    req.status = decision;
    req.adminNote = String(note || '').trim();
    req.updatedAt = Date.now();
    req.updatedBy = actor.name;

    if (decision === 'SETTLED' && req.transactionId) {
      const tx = (state.transactions || []).find((t) => t.id === req.transactionId);
      if (tx) tx.status = 'REFUNDED';
    }
    appendAudit(
      state,
      actor,
      `REFUND_${decision}`,
      `Refund ${req.refNumber || req.id} (${S.formatNgn(req.amountNgn)}) set to ${decision}.${note ? ` Note: ${note}` : ''}`,
      req.id
    );
    return { ok: true, refund: req };
  }

  return {
    ADMIN_ROLES,
    PERMISSION_META,
    DEFAULT_OPS_PERMISSIONS,
    ALL_PERMISSIONS,
    LOCKED_SUPER_PERMS: Array.from(LOCKED_SUPER_PERMS),
    isAdmin,
    getAdminRole,
    isSuperAdmin,
    isOpsAdmin,
    roleLabel,
    getEffectivePermissions,
    hasPermission,
    appendAudit,
    requirePermission,
    canModifyTarget,
    createAdminAccount,
    removeAdminAccount,
    updateAdminPermissions,
    resetUserPassword,
    setUserStatus,
    updateFareConfig,
    updatePlatformSettings,
    settleCommission,
    settleRefund
  };
})();
