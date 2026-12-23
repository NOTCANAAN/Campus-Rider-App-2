/* =====================================================================
   Campus Rider — Two-Level Admin Control Centre
   Roles: Main Admin / Super Admin (Full Access) & Operations Admin (Daily Ops)
   Design: Simple statistic cards, clean lists, search bars, filters & detail pages
   NO graphs, NO charts, NO complex data tables.
   ===================================================================== */

window.CRAdmin = (() => {
  'use strict';
  const S = window.CRSecurity;
  const D = window.CRData;
  const M = window.CRMap;
  const RBAC = window.CRRBAC;
  const Ops = window.CRAdminOps;
  const Safety = window.CRSafety;

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', perm: 'dashboard.view', sub: 'Platform overview for Bingham University, Karu' },
    { id: 'emergencies', label: 'Safety & SOS', perm: 'safety.manage', sub: 'Emergency SOS alerts and incident response' },
    { id: 'complaints', label: 'Customer Care', perm: 'complaints.manage', sub: 'Complaints, replies, internal notes & status tracking' },
    { id: 'support', label: 'Support Tickets', perm: 'support.manage', sub: 'Student and driver support tickets' },
    { id: 'lost', label: 'Lost Property', perm: 'lost_property.manage', sub: 'Track items reported missing in campus rides' },
    { id: 'refunds', label: 'Refund Requests', perm: 'refunds.review', sub: 'Review requests (settlement requires Main Admin)' },
    { id: 'announcements', label: 'Communication', perm: 'communications.send', sub: 'Broadcast alerts to students and drivers' },

    // Main Admin / Super Admin exclusive sections (hidden & blocked for Sub-Admin)
    { id: 'rides', label: 'Ride Monitor', perm: 'rides.monitor', superOnly: true, sub: 'Live active, completed and cancelled rides' },
    { id: 'ids', label: 'Student IDs', perm: 'ids.review', superOnly: true, sub: 'Verify uploaded student identity cards' },
    { id: 'drivers', label: 'Drivers & Docs', perm: 'drivers.review', superOnly: true, sub: 'Verify driver applications, docs and status' },
    { id: 'users', label: 'Users Overview', perm: 'users.view', superOnly: true, sub: 'Search, inspect, suspend or reset accounts' },
    { id: 'map', label: 'Map Manager', perm: 'map.manage', superOnly: true, sub: 'Verify campus pins & check on Google Maps' },
    { id: 'finance', label: 'Finance & Income', perm: 'finance.view', superOnly: true, sub: 'Platform income, commissions, driver earnings & CSV' },
    { id: 'fares', label: 'Pricing & Fares', perm: 'pricing.manage', superOnly: true, sub: 'Ride pricing, promos and commission percentages' },
    { id: 'admins', label: 'Admins & Roles', perm: 'admins.manage', superOnly: true, sub: 'Create admins, reset passwords & manage permissions' },
    { id: 'settings', label: 'Platform Settings', perm: 'settings.manage', superOnly: true, sub: 'Commission defaults, timeouts & emergency lines' },
    { id: 'audit', label: 'Activity Logs', perm: 'audit.view', superOnly: true, sub: 'Immutable trail of admin and security actions' }
  ];

  let activeSection = 'dashboard';
  let userSearch = '';
  let userRoleFilter = 'ALL';
  let selectedUserId = null;
  let driverSearch = '';
  let driverFilter = 'ALL';
  let selectedDriverId = null;
  let mapFilter = 'ALL';
  let auditSearch = '';

  function visibleNavItems(user) {
    return NAV_ITEMS.filter((item) => RBAC.hasPermission(user, item.perm));
  }

  function badgeCount(state, id) {
    if (id === 'emergencies') return (state.emergencyIncidents || []).filter((i) => i.status === 'ACTIVE').length;
    if (id === 'ids') return (state.users || []).filter((u) => u.role === 'RIDER' && u.idStatus === 'PENDING').length;
    if (id === 'drivers') return (state.users || []).filter((u) => u.role === 'DRIVER' && !u.driverVerified).length;
    if (id === 'complaints') return (state.complaints || []).filter((c) => !['Resolved', 'Closed'].includes(c.status)).length;
    if (id === 'support') return (state.complaints || []).filter((c) => c.category === 'Support Ticket' && !['Resolved', 'Closed'].includes(c.status)).length;
    if (id === 'lost') return (state.complaints || []).filter((c) => c.category === 'Lost Property' && !['Resolved', 'Closed'].includes(c.status)).length;
    if (id === 'refunds') return (state.refundRequests || []).filter((r) => r.status === 'PENDING' || r.status === 'RECOMMENDED').length;
    if (id === 'map') return (state.locations || []).filter((l) => l.status !== 'VERIFIED').length;
    return 0;
  }

  function renderNav(ctx) {
    const nav = document.getElementById('admin-nav');
    if (!nav) return;
    const allowed = visibleNavItems(ctx.user);
    if (!allowed.some((i) => i.id === activeSection)) activeSection = allowed[0]?.id || 'dashboard';

    const opsItems = allowed.filter((i) => !i.superOnly);
    const supItems = allowed.filter((i) => i.superOnly);

    const btnHtml = (item) => {
      const count = badgeCount(ctx.state, item.id);
      return `<button class="admin-nav-btn ${activeSection === item.id ? 'active' : ''}" data-admin-section="${item.id}">
        <span>${S.escapeHtml(item.label)}</span>
        ${count > 0 ? `<span class="nav-count">${count}</span>` : ''}
      </button>`;
    };

    nav.innerHTML = `
      <div class="admin-nav-group-label">Customer Care</div>
      ${opsItems.map(btnHtml).join('')}
      ${supItems.length ? `<div class="admin-nav-group-label" style="margin-top:10px;">Main Admin Controls</div>${supItems.map(btnHtml).join('')}` : ''}
    `;

    nav.querySelectorAll('[data-admin-section]').forEach((btn) => {
      btn.onclick = () => {
        const next = btn.dataset.adminSection;
        const meta = NAV_ITEMS.find((i) => i.id === next);
        if (!meta || !RBAC.hasPermission(ctx.user, meta.perm)) {
          RBAC.appendAudit(ctx.state, ctx.user, 'PERMISSION_DENIED', `Blocked navigation to ${next}.`);
          ctx.save();
          ctx.toast('Access denied for your admin role.');
          return;
        }
        activeSection = next;
        selectedUserId = null;
        selectedDriverId = null;
        if (next === 'complaints') Ops.setComplaintFilter({ category: 'ALL', resetDetail: true });
        if (next === 'support') Ops.setComplaintFilter({ category: 'Support Ticket', resetDetail: true });
        if (next === 'lost') Ops.setComplaintFilter({ category: 'Lost Property', resetDetail: true });
        document.getElementById('admin-sidebar')?.classList.remove('open');
        render(ctx);
      };
    });
  }

  function render(ctx) {
    if (!RBAC.isAdmin(ctx.user)) {
      const content = document.getElementById('admin-content');
      if (content) content.innerHTML = `<div class="empty-state"><strong>Admin access required</strong></div>`;
      return;
    }

    const roleChip = document.getElementById('admin-role-chip');
    if (roleChip) {
      roleChip.textContent = RBAC.roleLabel(ctx.user);
      roleChip.className = `badge ${RBAC.isSuperAdmin(ctx.user) ? 'badge-purple' : 'badge-soft'}`;
    }

    renderNav(ctx);
    const meta = NAV_ITEMS.find((i) => i.id === activeSection) || NAV_ITEMS[0];
    document.getElementById('admin-page-title').textContent = meta.label;
    document.getElementById('admin-page-subtitle').textContent =
      meta.id === 'dashboard' && !RBAC.isSuperAdmin(ctx.user)
        ? 'Customer care, support tickets, safety alerts & refund reviews'
        : meta.sub;
    const content = document.getElementById('admin-content');
    if (!content) return;

    if (activeSection !== 'map') M.destroy('admin');

    // Hard RBAC check before rendering any section
    const permCheck = RBAC.requirePermission(ctx.state, ctx.user, meta.perm, meta.label);
    if (!permCheck.ok) {
      content.innerHTML = `<div class="empty-state"><strong>Access Restricted</strong><p>${S.escapeHtml(permCheck.error)}</p></div>`;
      ctx.save();
      return;
    }

    switch (activeSection) {
      case 'dashboard': renderDashboard(content, ctx); break;
      case 'emergencies': Ops.renderSafetyIncidents(content, ctx); break;
      case 'complaints': Ops.renderComplaints(content, ctx, { title: 'Customer Care & Complaints' }); break;
      case 'support': Ops.renderComplaints(content, ctx, { lockedCategory: 'Support Ticket', title: 'Support Tickets' }); break;
      case 'lost': Ops.renderComplaints(content, ctx, { lockedCategory: 'Lost Property', title: 'Lost Property Reports' }); break;
      case 'refunds': Ops.renderRefunds(content, ctx); break;
      case 'rides': Ops.renderRidesMonitor(content, ctx); break;
      case 'ids': renderIds(content, ctx); break;
      case 'drivers': renderDrivers(content, ctx); break;
      case 'users': renderUsers(content, ctx); break;
      case 'map': renderMapManager(content, ctx); break;
      case 'announcements': renderAnnouncements(content, ctx); break;
      case 'finance': renderFinance(content, ctx); break;
      case 'fares': renderFares(content, ctx); break;
      case 'admins': renderAdmins(content, ctx); break;
      case 'settings': renderSettings(content, ctx); break;
      case 'audit': renderAudit(content, ctx); break;
    }
  }

  function renderDashboard(el, ctx) {
    const s = ctx.state;
    const isSuper = RBAC.isSuperAdmin(ctx.user);

    const activeSos = (s.emergencyIncidents || []).filter((i) => i.status === 'ACTIVE');
    const openComplaints = (s.complaints || []).filter((c) => !['Resolved', 'Closed'].includes(c.status)).length;
    const openSupport = (s.complaints || []).filter((c) => c.category === 'Support Ticket' && !['Resolved', 'Closed'].includes(c.status)).length;
    const openLost = (s.complaints || []).filter((c) => c.category === 'Lost Property' && !['Resolved', 'Closed'].includes(c.status)).length;
    const escalatedCases = (s.complaints || []).filter((c) => c.status === 'Escalated').length;
    const pendingRefunds = (s.refundRequests || []).filter((r) => r.status === 'PENDING' || r.status === 'RECOMMENDED').length;

    // Platform user, ride, approval, and financial stats ONLY computed & rendered for Main Admin
    const nonAdminUsers = isSuper ? s.users.filter((u) => !RBAC.isAdmin(u)) : [];
    const totalUsers = isSuper ? nonAdminUsers.length : 0;
    const totalStudents = isSuper ? s.users.filter((u) => u.role === 'RIDER').length : 0;
    const totalDrivers = isSuper ? s.users.filter((u) => u.role === 'DRIVER').length : 0;
    const verifiedDrivers = isSuper ? s.users.filter((u) => u.role === 'DRIVER' && u.driverVerified).length : 0;
    const onlineDrivers = isSuper ? s.users.filter((u) => u.role === 'DRIVER' && u.isOnline).length : 0;
    const completedRides = isSuper ? s.trips.filter((t) => t.status === 'COMPLETED') : [];
    const cancelledRides = isSuper ? s.trips.filter((t) => t.status === 'CANCELLED').length : 0;
    const activeRides = isSuper ? s.trips.filter((t) => ['SEARCHING', 'ACCEPTED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(t.status)).length : 0;
    const pendingIds = isSuper ? s.users.filter((u) => u.role === 'RIDER' && u.idStatus === 'PENDING').length : 0;
    const platformIncome = isSuper
      ? (s.commissions || []).reduce((sum, c) => sum + Number(c.commissionNgn || 0), 0)
      : 0;
    const outstandingComm = isSuper
      ? (s.commissions || []).filter((c) => c.status === 'OWED').reduce((sum, c) => sum + Number(c.commissionNgn || 0), 0)
      : 0;
    const driverEarnings = isSuper
      ? completedRides.reduce((sum, t) => sum + Number(t.driverEarnNgn || 0), 0)
      : 0;

    el.innerHTML = `
      ${activeSos.length ? `
        <div class="surface-card sos-admin-banner">
          <div class="row-between" style="flex-wrap:wrap;gap:8px;">
            <div>
              <strong>${activeSos.length} ACTIVE EMERGENCY SOS ALERT${activeSos.length > 1 ? 'S' : ''}</strong>
              <p style="margin:2px 0 0;font-size:0.82rem;">Immediate attention required — open Safety &amp; SOS to respond.</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-quick="emergencies">Open Safety &amp; SOS</button>
          </div>
        </div>
      ` : ''}

      ${isSuper ? `
        <div class="kpi-grid">
          <div class="kpi-card highlight"><small>Registered Users</small><strong>${totalUsers}</strong><span>Students &amp; drivers (excl. admins)</span></div>
          <div class="kpi-card"><small>Total Students</small><strong>${totalStudents}</strong><span>${pendingIds} pending ID</span></div>
          <div class="kpi-card"><small>Total Drivers</small><strong>${totalDrivers}</strong><span>${totalDrivers - verifiedDrivers} awaiting review</span></div>
          <div class="kpi-card"><small>Verified Drivers</small><strong>${verifiedDrivers}</strong><span>Approved to operate</span></div>
          <div class="kpi-card"><small>Online Drivers</small><strong>${onlineDrivers}</strong><span>Active right now</span></div>
          <div class="kpi-card"><small>Completed Rides</small><strong>${completedRides.length}</strong><span>All completed trips</span></div>
          <div class="kpi-card"><small>Cancelled Rides</small><strong>${cancelledRides}</strong><span>Recorded cancellations</span></div>
          <div class="kpi-card"><small>Active Rides</small><strong>${activeRides}</strong><span>In queue or in progress</span></div>
          <div class="kpi-card highlight"><small>Platform Income</small><strong>${S.formatNgn(platformIncome)}</strong><span>Total commission earned</span></div>
          <div class="kpi-card"><small>Outstanding Commissions</small><strong>${S.formatNgn(outstandingComm)}</strong><span>Cash commissions owed</span></div>
          <div class="kpi-card"><small>Driver Earnings</small><strong>${S.formatNgn(driverEarnings)}</strong><span>Total net payouts</span></div>
        </div>
      ` : `
        <div class="kpi-grid">
          <div class="kpi-card highlight"><small>Open Customer Care</small><strong>${openComplaints}</strong><span>Complaints &amp; cases</span></div>
          <div class="kpi-card"><small>Support Tickets</small><strong>${openSupport}</strong><span>Open support requests</span></div>
          <div class="kpi-card"><small>Lost Property</small><strong>${openLost}</strong><span>Items awaiting follow-up</span></div>
          <div class="kpi-card"><small>Safety Alerts</small><strong>${activeSos.length}</strong><span>Active SOS incidents</span></div>
          <div class="kpi-card"><small>Refund Reviews</small><strong>${pendingRefunds}</strong><span>Pending review</span></div>
          <div class="kpi-card"><small>Escalated Cases</small><strong>${escalatedCases}</strong><span>Priority attention</span></div>
        </div>
      `}

      <div class="surface-card">
        <div class="row-between"><h3>Quick Actions</h3><span class="badge ${isSuper ? 'badge-purple' : 'badge-soft'}">${RBAC.roleLabel(ctx.user)}</span></div>
        <div class="row-gap" style="flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-quick="complaints">Customer Care (${openComplaints})</button>
          <button type="button" class="btn btn-secondary btn-sm" data-quick="support">Support Tickets (${openSupport})</button>
          <button type="button" class="btn btn-secondary btn-sm" data-quick="lost">Lost Property (${openLost})</button>
          <button type="button" class="btn btn-secondary btn-sm" data-quick="emergencies">Safety &amp; SOS (${activeSos.length})</button>
          <button type="button" class="btn btn-secondary btn-sm" data-quick="refunds">Refund Requests (${pendingRefunds})</button>
          <button type="button" class="btn btn-secondary btn-sm" data-quick="announcements">Communication</button>
          ${isSuper ? `<button type="button" class="btn btn-outline-purple btn-sm" data-quick="rides">Ride Monitor (${activeRides})</button>` : ''}
          ${isSuper ? `<button type="button" class="btn btn-outline-purple btn-sm" data-quick="drivers">Driver Applications</button>` : ''}
          ${isSuper ? `<button type="button" class="btn btn-outline-purple btn-sm" data-quick="ids">Student IDs (${pendingIds})</button>` : ''}
          ${isSuper ? `<button type="button" class="btn btn-outline-purple btn-sm" data-quick="admins">Admins &amp; Roles</button>` : ''}
          ${isSuper ? `<button type="button" class="btn btn-outline-purple btn-sm" data-quick="finance">Finance Records</button>` : ''}
        </div>
      </div>

      <div class="surface-card">
        <h3>Recent Customer Care Cases</h3>
        <div class="admin-list">
          ${(s.complaints || []).slice(0, 4).map((c) => `
            <div class="admin-list-card static">
              <div class="row-between" style="width:100%;">
                <strong>${S.escapeHtml(c.refNumber || c.id)} • ${S.escapeHtml(c.subject)}</strong>
                <span class="badge badge-soft">${S.escapeHtml(c.status)}</span>
              </div>
              <small style="color:var(--text-faint);">${S.escapeHtml(c.category)} • ${S.escapeHtml(c.userName)} • ${S.formatDateTime(c.createdAt)}</small>
            </div>
          `).join('') || `<p style="margin:0;color:var(--text-faint);">No customer care cases yet.</p>`}
        </div>
      </div>
    `;

    el.querySelectorAll('[data-quick]').forEach((b) => {
      b.onclick = () => { activeSection = b.dataset.quick; render(ctx); };
    });
  }

  function renderIds(el, ctx) {
    const riders = ctx.state.users.filter((u) => u.role === 'RIDER');
    const ordered = [...riders].sort((a, b) => ({ PENDING: 0, REJECTED: 1, NONE: 2, APPROVED: 3 }[a.idStatus] ?? 9) - ({ PENDING: 0, REJECTED: 1, NONE: 2, APPROVED: 3 }[b.idStatus] ?? 9));

    el.innerHTML = `<div class="admin-list">${ordered.map((u) => `
      <div class="surface-card">
        <div class="row-between">
          <div>
            <h3>${S.escapeHtml(u.name)}</h3>
            <p style="margin:0;">${S.formatPhone(u.phone)} • ${S.escapeHtml(u.matric || 'No Matric')}</p>
          </div>
          <span class="badge ${u.idStatus === 'APPROVED' ? 'badge-purple' : u.idStatus === 'PENDING' ? 'badge-invert' : 'badge-outline'}">${S.escapeHtml(u.idStatus)}</span>
        </div>
        ${S.safeImageSrc(u.idImage) ? `<img src="${S.escapeHtml(S.safeImageSrc(u.idImage))}" alt="Student ID for ${S.escapeHtml(u.name)}" class="id-preview-thumb" style="max-width:380px;" />` : `<small style="color:var(--text-faint);">No Student ID image uploaded yet.</small>`}
        ${u.idRejectReason ? `<div class="inline-alert">Rejection reason: ${S.escapeHtml(u.idRejectReason)}</div>` : ''}
        <div class="row-gap">
          ${u.idImage && u.idStatus !== 'APPROVED' ? `<button class="btn btn-primary btn-sm" data-approve-id="${u.id}">Approve ID</button>` : ''}
          ${u.idImage && u.idStatus !== 'REJECTED' ? `<button class="btn btn-secondary btn-sm" data-reject-id="${u.id}">Reject</button>` : ''}
        </div>
      </div>
    `).join('') || `<div class="empty-state"><strong>No students registered</strong></div>`}</div>`;

    el.querySelectorAll('[data-approve-id]').forEach((b) => {
      b.onclick = () => {
        const u = ctx.state.users.find((x) => x.id === b.dataset.approveId);
        if (!u) return;
        u.idStatus = 'APPROVED'; u.idRejectReason = '';
        RBAC.appendAudit(ctx.state, ctx.user, 'ID_APPROVED', `Approved Student ID for ${u.name}.`, u.id);
        ctx.save(); ctx.toast(`Approved ${u.name}`); render(ctx);
      };
    });
    el.querySelectorAll('[data-reject-id]').forEach((b) => {
      b.onclick = () => {
        const u = ctx.state.users.find((x) => x.id === b.dataset.rejectId);
        if (!u) return;
        ctx.openModal(`
          <h3>Reject Student ID</h3>
          <form id="reject-id-form" class="form-stack">
            <div class="field"><label>Reason</label><textarea id="reject-reason-input" required placeholder="Explain clearly so student can re-upload…"></textarea></div>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Reject</button>
          </form>
        `);
        document.getElementById('reject-id-form').onsubmit = (e) => {
          e.preventDefault();
          u.idStatus = 'REJECTED';
          u.idRejectReason = document.getElementById('reject-reason-input').value.trim();
          RBAC.appendAudit(ctx.state, ctx.user, 'ID_REJECTED', `Rejected Student ID for ${u.name}: ${u.idRejectReason}`, u.id);
          ctx.save(); ctx.closeModal(); ctx.toast('Student ID rejected'); render(ctx);
        };
      };
    });
  }

  function renderDrivers(el, ctx) {
    const canSuspend = RBAC.hasPermission(ctx.user, 'users.suspend');
    const canReset = RBAC.hasPermission(ctx.user, 'passwords.reset');

    if (selectedDriverId) {
      const d = ctx.state.users.find((u) => u.id === selectedDriverId && u.role === 'DRIVER');
      if (d) {
        const done = ctx.state.trips.filter((t) => t.driverId === d.id && t.status === 'COMPLETED').length;
        el.innerHTML = `
          <button type="button" class="btn btn-secondary btn-sm" id="drv-det-back">← Back to Drivers</button>
          <div class="surface-card">
            <div class="row-between">
              <div class="row-gap" style="gap:10px;">
                <div class="drv-avatar sm">${Safety.avatarHtml(d, 42)}</div>
                <div>
                  <h3>${S.escapeHtml(d.name)}</h3>
                  <small style="color:var(--text-faint);">${S.formatPhone(d.phone)} • ${S.escapeHtml(d.driverId || 'Driver')}</small>
                </div>
              </div>
              <div class="row-gap" style="gap:6px;">
                <span class="badge ${d.driverVerified ? 'badge-purple' : 'badge-invert'}">${d.driverVerified ? 'Verified' : 'Unverified'}</span>
                <span class="badge ${d.status === 'ACTIVE' ? 'badge-dark' : 'badge-outline'}">${S.escapeHtml(d.status)}</span>
              </div>
            </div>
            <div class="admin-detail-grid">
              <div class="admin-detail-box"><small>Vehicle</small><strong>${S.escapeHtml(d.vehicleType || 'KEKE')}</strong></div>
              <div class="admin-detail-box"><small>Model / Colour</small><strong>${S.escapeHtml(d.vehicleModel || '—')} • ${S.escapeHtml(d.vehicleColor || '—')}</strong></div>
              <div class="admin-detail-box"><small>Plate Number</small><strong>${S.escapeHtml(d.plateNumber || 'Pending')}</strong></div>
              <div class="admin-detail-box"><small>Completed / Rating</small><strong>${done} trips • ${Number(d.rating || 5).toFixed(1)}★</strong></div>
            </div>
            <div class="grid-2">
              <div><small style="color:var(--text-faint);">Driver's Licence</small>${S.safeImageSrc(d.licenseDoc) ? `<img src="${S.escapeHtml(S.safeImageSrc(d.licenseDoc))}" alt="Licence" style="width:100%;border-radius:10px;border:1px solid var(--border);margin-top:4px;" />` : `<p style="font-size:0.82rem;color:var(--text-faint);">Not uploaded</p>`}</div>
              <div><small style="color:var(--text-faint);">Vehicle Papers</small>${S.safeImageSrc(d.vehicleDoc) ? `<img src="${S.escapeHtml(S.safeImageSrc(d.vehicleDoc))}" alt="Vehicle papers" style="width:100%;border-radius:10px;border:1px solid var(--border);margin-top:4px;" />` : `<p style="font-size:0.82rem;color:var(--text-faint);">Not uploaded</p>`}</div>
            </div>
            <div class="row-gap" style="flex-wrap:wrap;">
              <button type="button" class="btn ${d.driverVerified ? 'btn-secondary' : 'btn-primary'} btn-sm" id="det-verify-drv">${d.driverVerified ? 'Revoke Verification' : 'Verify & Approve Driver'}</button>
              <button type="button" class="btn btn-outline-purple btn-sm" id="det-flag-drv">${d.driverFlagged ? 'Clear Flag' : 'Flag Driver'}</button>
              ${canReset ? `<button type="button" class="btn btn-secondary btn-sm" id="det-reset-drv">Reset Password</button>` : ''}
              ${canSuspend ? `<button type="button" class="btn btn-danger-inverted btn-sm" id="det-susp-drv">${d.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}</button>` : ''}
            </div>
          </div>
        `;
        document.getElementById('drv-det-back').onclick = () => { selectedDriverId = null; renderDrivers(el, ctx); };
        document.getElementById('det-verify-drv').onclick = () => {
          d.driverVerified = !d.driverVerified;
          d.docStatus = d.driverVerified ? 'VERIFIED' : 'PENDING';
          if (!d.driverVerified) d.isOnline = false;
          RBAC.appendAudit(ctx.state, ctx.user, 'DRIVER_VERIFY', `${d.driverVerified ? 'Verified' : 'Revoked verification for'} ${d.name}.`, d.id);
          ctx.save(); ctx.toast(`${d.name}: ${d.driverVerified ? 'Verified' : 'Unverified'}`); renderDrivers(el, ctx);
        };
        document.getElementById('det-flag-drv').onclick = () => {
          d.driverFlagged = !d.driverFlagged;
          if (d.driverFlagged) d.isOnline = false;
          RBAC.appendAudit(ctx.state, ctx.user, 'DRIVER_FLAG', `${d.driverFlagged ? 'Flagged' : 'Cleared flag on'} ${d.name}.`, d.id);
          ctx.save(); renderDrivers(el, ctx);
        };
        document.getElementById('det-reset-drv')?.addEventListener('click', () => handlePasswordReset(ctx, d.id));
        document.getElementById('det-susp-drv')?.addEventListener('click', () => {
          const res = RBAC.setUserStatus(ctx.state, ctx.user, d.id, d.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED');
          if (!res.ok) return ctx.toast(res.error);
          ctx.save(); ctx.toast(`${d.name} is now ${d.status}`); renderDrivers(el, ctx);
        });
        return;
      }
      selectedDriverId = null;
    }

    const q = driverSearch.trim().toLowerCase();
    const list = ctx.state.users.filter((u) => {
      if (u.role !== 'DRIVER') return false;
      if (driverFilter === 'VERIFIED' && !u.driverVerified) return false;
      if (driverFilter === 'PENDING' && u.driverVerified) return false;
      if (driverFilter === 'ONLINE' && !u.isOnline) return false;
      if (q && !`${u.name} ${u.phone} ${u.plateNumber || ''} ${u.vehicleType || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    el.innerHTML = `
      <div class="surface-card">
        <div class="admin-filter-bar">
          <input id="drv-search-in" class="admin-search" placeholder="Search driver name, phone, plate…" value="${S.escapeHtml(driverSearch)}" />
          <div class="filter-pills">
            ${[['ALL', 'All'], ['PENDING', 'Pending'], ['VERIFIED', 'Verified'], ['ONLINE', 'Online']].map(([k, l]) =>
              `<button type="button" class="pill ${driverFilter === k ? 'active' : ''}" data-dfilt="${k}">${l}</button>`
            ).join('')}
          </div>
        </div>
      </div>
      <div class="admin-list">
        ${list.map((d) => `
          <button type="button" class="admin-list-card" data-open-drv="${d.id}">
            <div class="row-between" style="width:100%;">
              <div class="row-gap" style="gap:10px;">
                <div class="drv-avatar xs">${Safety.avatarHtml(d, 32)}</div>
                <strong>${S.escapeHtml(d.name)}</strong>
              </div>
              <div class="row-gap" style="gap:4px;">
                <span class="badge ${d.isOnline ? 'badge-purple' : 'badge-dark'}">${d.isOnline ? 'Online' : 'Offline'}</span>
                <span class="badge ${d.driverVerified ? 'badge-soft' : 'badge-invert'}">${d.driverVerified ? 'Verified' : 'Pending'}</span>
              </div>
            </div>
            <div class="admin-list-meta">
              <span>${S.escapeHtml(d.vehicleType || 'KEKE')} • ${S.escapeHtml(d.plateNumber || 'Pending')} • ${S.formatPhone(d.phone)}</span>
              <span>Rating ${Number(d.rating || 5).toFixed(1)}★</span>
            </div>
          </button>
        `).join('') || `<div class="empty-state"><strong>No drivers match</strong></div>`}
      </div>
    `;
    const sIn = document.getElementById('drv-search-in');
    sIn.oninput = (e) => {
      driverSearch = e.target.value;
      const pos = sIn.selectionStart;
      renderDrivers(el, ctx);
      const next = document.getElementById('drv-search-in');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
    el.querySelectorAll('[data-dfilt]').forEach((b) => { b.onclick = () => { driverFilter = b.dataset.dfilt; renderDrivers(el, ctx); }; });
    el.querySelectorAll('[data-open-drv]').forEach((b) => { b.onclick = () => { selectedDriverId = b.dataset.openDrv; renderDrivers(el, ctx); }; });
  }

  function renderUsers(el, ctx) {
    const canSuspend = RBAC.hasPermission(ctx.user, 'users.suspend');
    const canReset = RBAC.hasPermission(ctx.user, 'passwords.reset');

    if (selectedUserId) {
      const raw = ctx.state.users.find((u) => u.id === selectedUserId);
      if (raw) {
        const u = S.sanitizeUser(raw);
        const rides = ctx.state.trips.filter((t) => t.riderId === u.id || t.driverId === u.id).length;
        el.innerHTML = `
          <button type="button" class="btn btn-secondary btn-sm" id="usr-back-btn">← Back to Directory</button>
          <div class="surface-card">
            <div class="row-between">
              <div>
                <h3>${S.escapeHtml(u.name)}</h3>
                <p style="margin:0;">${S.formatPhone(u.phone)}${u.email ? ` • ${S.escapeHtml(u.email)}` : ''}</p>
              </div>
              <span class="badge ${u.status === 'ACTIVE' ? 'badge-purple' : 'badge-invert'}">${S.escapeHtml(u.status)}</span>
            </div>
            <div class="admin-detail-grid">
              <div class="admin-detail-box"><small>Role</small><strong>${S.escapeHtml(RBAC.isAdmin(u) ? RBAC.roleLabel(u) : u.role)}</strong></div>
              <div class="admin-detail-box"><small>University</small><strong>${S.escapeHtml(u.university || '—')}</strong></div>
              <div class="admin-detail-box"><small>ID / Matric</small><strong>${S.escapeHtml(u.matric || '—')}</strong></div>
              <div class="admin-detail-box"><small>Trips Recorded</small><strong>${rides}</strong></div>
            </div>
            <small style="color:var(--text-faint);">Passwords are salted &amp; hashed — never displayed.</small>
            <div class="row-gap" style="flex-wrap:wrap;">
              ${canReset && (!RBAC.isAdmin(u) || RBAC.isSuperAdmin(ctx.user)) ? `<button type="button" class="btn btn-outline-purple btn-sm" id="usr-reset-btn">Reset Password</button>` : ''}
              ${canSuspend && u.id !== ctx.user.id && (!RBAC.isAdmin(u) || RBAC.isSuperAdmin(ctx.user)) ? `<button type="button" class="btn btn-danger-inverted btn-sm" id="usr-susp-btn">${u.status === 'SUSPENDED' ? 'Reactivate Account' : 'Suspend Account'}</button>` : ''}
            </div>
          </div>
        `;
        document.getElementById('usr-back-btn').onclick = () => { selectedUserId = null; renderUsers(el, ctx); };
        document.getElementById('usr-reset-btn')?.addEventListener('click', () => handlePasswordReset(ctx, u.id));
        document.getElementById('usr-susp-btn')?.addEventListener('click', () => {
          const res = RBAC.setUserStatus(ctx.state, ctx.user, u.id, u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED');
          if (!res.ok) return ctx.toast(res.error);
          ctx.save(); ctx.toast(`${u.name} is now ${res.user.status}`); renderUsers(el, ctx);
        });
        return;
      }
      selectedUserId = null;
    }

    const q = userSearch.trim().toLowerCase();
    const list = ctx.state.users.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (q && !`${u.name} ${u.phone} ${u.email || ''} ${u.matric || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }).map((u) => S.sanitizeUser(u));

    el.innerHTML = `
      <div class="surface-card">
        <div class="admin-filter-bar">
          <input id="usr-search-in" class="admin-search" placeholder="Search name, phone, email, matric…" value="${S.escapeHtml(userSearch)}" />
          <div class="filter-pills">
            ${[['ALL', 'All'], ['RIDER', 'Students'], ['DRIVER', 'Drivers'], ['ADMIN', 'Admins']].map(([k, l]) =>
              `<button type="button" class="pill ${userRoleFilter === k ? 'active' : ''}" data-ufilt="${k}">${l}</button>`
            ).join('')}
          </div>
        </div>
      </div>
      <div class="admin-list">
        ${list.map((u) => `
          <button type="button" class="admin-list-card" data-open-usr="${u.id}">
            <div class="row-between" style="width:100%;">
              <strong>${S.escapeHtml(u.name)}</strong>
              <div class="row-gap" style="gap:4px;">
                <span class="badge badge-soft">${S.escapeHtml(RBAC.isAdmin(u) ? RBAC.roleLabel(u) : u.role)}</span>
                <span class="badge ${u.status === 'ACTIVE' ? 'badge-dark' : 'badge-invert'}">${S.escapeHtml(u.status)}</span>
              </div>
            </div>
            <div class="admin-list-meta">
              <span>${S.formatPhone(u.phone)} • ${S.escapeHtml(u.matric || u.email || '—')}</span>
              <span>Tap for details</span>
            </div>
          </button>
        `).join('') || `<div class="empty-state"><strong>No users found</strong></div>`}
      </div>
    `;
    const sIn = document.getElementById('usr-search-in');
    sIn.oninput = (e) => {
      userSearch = e.target.value;
      const pos = sIn.selectionStart;
      renderUsers(el, ctx);
      const next = document.getElementById('usr-search-in');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
    el.querySelectorAll('[data-ufilt]').forEach((b) => { b.onclick = () => { userRoleFilter = b.dataset.ufilt; renderUsers(el, ctx); }; });
    el.querySelectorAll('[data-open-usr]').forEach((b) => { b.onclick = () => { selectedUserId = b.dataset.openUsr; renderUsers(el, ctx); }; });
  }

  function handlePasswordReset(ctx, targetId) {
    const res = RBAC.resetUserPassword(ctx.state, ctx.user, targetId);
    if (!res.ok) return ctx.toast(res.error);
    ctx.save();
    ctx.openModal(`
      <h3>Temporary Password Reset</h3>
      <p style="font-size:0.84rem;color:var(--text-muted);">One-time temporary password for <strong>${S.escapeHtml(res.target.name)}</strong>. They will be required to change it on their next login.</p>
      <div class="invite-code-box">
        <code>${S.escapeHtml(res.tempPassword)}</code>
        <button type="button" class="btn btn-primary btn-xs" id="btn-copy-tmp">Copy</button>
      </div>
      <div class="row-gap" style="justify-content:flex-end;">
        <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Done</button>
      </div>
    `);
    document.getElementById('btn-copy-tmp').onclick = () => S.copyText(res.tempPassword).then(() => ctx.toast('Copied'));
  }

  function renderAdmins(el, ctx) {
    const gate = RBAC.requirePermission(ctx.state, ctx.user, 'admins.manage', 'Admin Management');
    if (!gate.ok) { el.innerHTML = `<div class="empty-state"><strong>Main Admin Only</strong><p>${S.escapeHtml(gate.error)}</p></div>`; return; }

    const admins = ctx.state.users.filter((u) => RBAC.isAdmin(u)).map((u) => S.sanitizeUser(u));
    el.innerHTML = `
      <div class="surface-card">
        <div class="row-between">
          <h3>Admin Accounts (${admins.length})</h3>
          <button type="button" class="btn btn-primary btn-sm" id="btn-create-admin">+ Create Admin</button>
        </div>
        <p style="margin:0;font-size:0.82rem;color:var(--text-muted);">Operations / Sub-Admins only access Customer Care, Support Tickets, Lost Property, Safety/SOS, Refund Reviews, and Communication. They cannot view users, approve IDs or drivers, monitor rides, or access finance, pricing, settings, or password resets.</p>
      </div>
      <div class="admin-list">
        ${admins.map((a) => {
          const isSup = RBAC.isSuperAdmin(a);
          return `
            <div class="surface-card">
              <div class="row-between">
                <div>
                  <h3>${S.escapeHtml(a.name)}</h3>
                  <small style="color:var(--text-faint);">${S.formatPhone(a.phone)}${a.email ? ` • ${S.escapeHtml(a.email)}` : ''}</small>
                </div>
                <div class="row-gap" style="gap:6px;">
                  <span class="badge ${isSup ? 'badge-purple' : 'badge-soft'}">${RBAC.roleLabel(a)}</span>
                  <span class="badge ${a.status === 'ACTIVE' ? 'badge-dark' : 'badge-invert'}">${S.escapeHtml(a.status)}</span>
                </div>
              </div>
              <div class="row-gap" style="flex-wrap:wrap;">
                <button type="button" class="btn btn-outline-purple btn-xs" data-adm-perms="${a.id}">Role &amp; Permissions</button>
                <button type="button" class="btn btn-secondary btn-xs" data-adm-reset="${a.id}">Reset Password</button>
                ${a.id !== ctx.user.id ? `<button type="button" class="btn btn-danger-inverted btn-xs" data-adm-rem="${a.id}">Remove</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('btn-create-admin').onclick = () => {
      ctx.openModal(`
        <h3>Create Admin Account</h3>
        <form id="new-adm-form" class="form-stack">
          <div class="field"><label>Full Name</label><input id="na-name" required placeholder="e.g. Grace Bello" /></div>
          <div class="grid-2">
            <div class="field"><label>Phone Number</label><input id="na-phone" type="tel" required placeholder="0800 000 0003" /></div>
            <div class="field"><label>Email (Optional)</label><input id="na-email" type="email" placeholder="grace@binghamuni.edu.ng" /></div>
          </div>
          <div class="grid-2">
            <div class="field"><label>Admin Role</label>
              <select id="na-role">
                <option value="OPS_ADMIN">Operations Admin</option>
                <option value="SUPER_ADMIN">Main Admin (Super Admin)</option>
              </select>
            </div>
            <div class="field"><label>Initial Password (min 8 chars)</label><input id="na-pwd" type="password" minlength="8" required /></div>
          </div>
          <small style="color:var(--text-faint);">New admins are required to change this password on first login.</small>
          <button type="submit" class="btn btn-primary btn-sm">Create Account</button>
        </form>
      `);
      document.getElementById('new-adm-form').onsubmit = (e) => {
        e.preventDefault();
        const res = RBAC.createAdminAccount(ctx.state, ctx.user, {
          name: document.getElementById('na-name').value,
          phone: document.getElementById('na-phone').value,
          email: document.getElementById('na-email').value,
          adminRole: document.getElementById('na-role').value,
          password: document.getElementById('na-pwd').value
        });
        if (!res.ok) return ctx.toast(res.error);
        ctx.save(); ctx.closeModal(); ctx.toast('Admin account created'); renderAdmins(el, ctx);
      };
    };

    el.querySelectorAll('[data-adm-reset]').forEach((b) => { b.onclick = () => handlePasswordReset(ctx, b.dataset.admReset); });
    el.querySelectorAll('[data-adm-rem]').forEach((b) => {
      b.onclick = () => {
        const res = RBAC.removeAdminAccount(ctx.state, ctx.user, b.dataset.admRem);
        if (!res.ok) return ctx.toast(res.error);
        ctx.save(); ctx.toast('Admin removed'); renderAdmins(el, ctx);
      };
    });
    el.querySelectorAll('[data-adm-perms]').forEach((b) => {
      b.onclick = () => {
        const target = ctx.state.users.find((u) => u.id === b.dataset.admPerms);
        if (!target) return;
        const curRole = RBAC.getAdminRole(target);
        const curPerms = new Set(RBAC.getEffectivePermissions(target));
        ctx.openModal(`
          <h3>Permissions: ${S.escapeHtml(target.name)}</h3>
          <form id="perm-edit-form" class="form-stack">
            <div class="field"><label>Role Level</label>
              <select id="pe-role">
                <option value="OPS_ADMIN" ${curRole === 'OPS_ADMIN' ? 'selected' : ''}>Operations Admin</option>
                <option value="SUPER_ADMIN" ${curRole === 'SUPER_ADMIN' ? 'selected' : ''}>Main Admin (Super Admin)</option>
              </select>
            </div>
            <div class="form-stack" style="gap:6px;max-height:240px;overflow-y:auto;">
              ${RBAC.PERMISSION_META.filter((p) => !p.locked).map((p) => `
                <label class="row-gap" style="font-size:0.84rem;cursor:pointer;">
                  <input type="checkbox" name="perm" value="${p.key}" ${curPerms.has(p.key) ? 'checked' : ''} /> ${S.escapeHtml(p.label)}
                </label>
              `).join('')}
            </div>
            <small style="color:var(--text-faint);">Users, Student IDs, Driver approvals, Ride Monitor, Map Manager, Finance, password resets, settings &amp; admin management are strictly locked to Main Admin.</small>
            <button type="submit" class="btn btn-primary btn-sm">Save Permissions</button>
          </form>
        `);
        document.getElementById('perm-edit-form').onsubmit = (e) => {
          e.preventDefault();
          const role = document.getElementById('pe-role').value;
          const checked = Array.from(e.target.querySelectorAll('input[name="perm"]:checked')).map((i) => i.value);
          const res = RBAC.updateAdminPermissions(ctx.state, ctx.user, target.id, role, checked);
          if (!res.ok) return ctx.toast(res.error);
          ctx.save(); ctx.closeModal(); ctx.toast('Permissions updated'); renderAdmins(el, ctx);
        };
      };
    });
  }

  function renderFinance(el, ctx) {
    const gate = RBAC.requirePermission(ctx.state, ctx.user, 'finance.view', 'Financial Records');
    if (!gate.ok) { el.innerHTML = `<div class="empty-state"><strong>Main Admin Only</strong><p>${S.escapeHtml(gate.error)}</p></div>`; return; }

    const comms = ctx.state.commissions || [];
    const totalIncome = comms.reduce((s, c) => s + Number(c.commissionNgn || 0), 0);
    const owed = comms.filter((c) => c.status === 'OWED').reduce((s, c) => s + Number(c.commissionNgn || 0), 0);
    const settled = comms.filter((c) => c.status === 'SETTLED').reduce((s, c) => s + Number(c.commissionNgn || 0), 0);
    const driverEarn = ctx.state.trips.filter((t) => t.status === 'COMPLETED').reduce((s, t) => s + Number(t.driverEarnNgn || 0), 0);

    el.innerHTML = `
      <div class="kpi-grid compact">
        <div class="kpi-card highlight"><small>Platform Income</small><strong>${S.formatNgn(totalIncome)}</strong><span>All commissions</span></div>
        <div class="kpi-card"><small>Outstanding Cash Comm</small><strong>${S.formatNgn(owed)}</strong><span>To collect from drivers</span></div>
        <div class="kpi-card"><small>Settled Comm</small><strong>${S.formatNgn(settled)}</strong><span>Collected</span></div>
        <div class="kpi-card"><small>Driver Earnings</small><strong>${S.formatNgn(driverEarn)}</strong><span>Net driver share</span></div>
      </div>

      <div class="surface-card">
        <div class="row-between">
          <h3>Commission Ledger (${comms.length})</h3>
          <button type="button" class="btn btn-outline-purple btn-xs" id="btn-export-fin-csv">Export CSV</button>
        </div>
        <div class="admin-list">
          ${comms.map((c) => `
            <div class="admin-list-card static">
              <div class="row-between" style="width:100%;">
                <strong>${S.escapeHtml(c.driverName)} • ${S.escapeHtml(c.tripId)}</strong>
                <span class="badge ${c.status === 'SETTLED' ? 'badge-purple' : 'badge-invert'}">${S.escapeHtml(c.status)}</span>
              </div>
              <div class="row-between" style="width:100%;font-size:0.82rem;color:var(--text-muted);">
                <span>Fare ${S.formatNgn(c.fareNgn)} • ${c.commissionPct}% Fee: <strong>${S.formatNgn(c.commissionNgn)}</strong></span>
                ${c.status === 'OWED' ? `<button type="button" class="btn btn-primary btn-xs" data-settle-com="${c.id}">Mark Settled</button>` : `<small>${S.formatDateTime(c.settledAt)}</small>`}
              </div>
            </div>
          `).join('') || `<p style="margin:0;color:var(--text-faint);">No commission entries yet.</p>`}
        </div>
      </div>
    `;

    el.querySelectorAll('[data-settle-com]').forEach((b) => {
      b.onclick = () => {
        const res = RBAC.settleCommission(ctx.state, ctx.user, b.dataset.settleCom);
        if (!res.ok) return ctx.toast(res.error);
        ctx.save(); ctx.toast('Commission settled'); renderFinance(el, ctx);
      };
    });
    document.getElementById('btn-export-fin-csv').onclick = () => {
      const header = 'ID,Trip,Driver,FareNGN,CommissionPct,CommissionNGN,DriverEarnNGN,Status';
      const rows = comms.map((c) => [c.id, c.tripId, `"${(c.driverName || '').replace(/"/g, '""')}"`, c.fareNgn, c.commissionPct, c.commissionNgn, c.driverEarnNgn, c.status].join(','));
      const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'campus-rider-commissions.csv'; a.click(); URL.revokeObjectURL(url);
      ctx.toast('CSV exported');
    };
  }

  function renderFares(el, ctx) {
    const keys = ['KEKE', 'BIKE', 'CAR', 'PARCEL'];
    el.innerHTML = keys.map((k) => {
      const f = ctx.state.fares[k] || D.createDefaultFares()[k];
      return `
        <form class="surface-card fare-form" data-fare-key="${k}">
          <div class="row-between"><h3>${S.escapeHtml(f.label)}</h3><span class="badge badge-soft">${k}</span></div>
          <div class="grid-3">
            <div class="field"><label>Min Fare (₦)</label><input name="minFare" type="number" min="0" value="${f.minFare}" /></div>
            <div class="field"><label>Base Fare (₦)</label><input name="baseFare" type="number" min="0" value="${f.baseFare}" /></div>
            <div class="field"><label>Per km (₦)</label><input name="perKm" type="number" min="0" value="${f.perKm}" /></div>
            <div class="field"><label>Per min (₦)</label><input name="perMin" type="number" min="0" value="${f.perMin}" /></div>
            <div class="field"><label>Commission (%)</label><input name="commissionPct" type="number" min="0" max="50" value="${f.commissionPct}" /></div>
            <div class="field"><label>Cancel Fee (₦)</label><input name="cancelFee" type="number" min="0" value="${f.cancelFee}" /></div>
          </div>
          <div class="grid-2">
            <div class="field"><label>Promo Discount (%)</label><input name="promoPct" type="number" min="0" max="90" value="${f.promoPct}" /></div>
            <div class="field"><label>Promo Label</label><input name="promoLabel" value="${S.escapeHtml(f.promoLabel || '')}" /></div>
          </div>
          <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;">Publish ${k} Fare</button>
        </form>
      `;
    }).join('');
    el.querySelectorAll('.fare-form').forEach((form) => {
      form.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const res = RBAC.updateFareConfig(ctx.state, ctx.user, form.dataset.fareKey, Object.fromEntries(fd.entries()));
        if (!res.ok) return ctx.toast(res.error);
        ctx.save(); ctx.toast(`${form.dataset.fareKey} pricing updated`);
      };
    });
  }

  function renderSettings(el, ctx) {
    const s = ctx.state.platformSettings || D.createDefaultPlatformSettings();
    el.innerHTML = `
      <form id="adm-settings-form" class="surface-card">
        <h3>Platform Settings</h3>
        <div class="grid-2">
          <div class="field"><label>Default Commission (%)</label><input id="st-comm" type="number" min="0" max="50" value="${s.commissionPct}" /></div>
          <div class="field"><label>Request Timeout (seconds)</label><input id="st-timeout" type="number" min="10" max="120" value="${s.requestTimeoutSec}" /></div>
          <div class="field"><label>Emergency Phone</label><input id="st-emg" value="${S.escapeHtml(s.emergencyPhone)}" /></div>
          <div class="field"><label>Campus Security Phone</label><input id="st-sec" value="${S.escapeHtml(s.campusSecurityPhone)}" /></div>
          <div class="field"><label>Support Phone</label><input id="st-sup-ph" value="${S.escapeHtml(s.supportPhone)}" /></div>
          <div class="field"><label>Support Email</label><input id="st-sup-em" value="${S.escapeHtml(s.supportEmail)}" /></div>
        </div>
        <label class="row-gap" style="font-size:0.84rem;cursor:pointer;"><input id="st-apply-all" type="checkbox" /> Apply default commission % to all vehicle fares</label>
        <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;">Save Settings</button>
      </form>
    `;
    document.getElementById('adm-settings-form').onsubmit = (e) => {
      e.preventDefault();
      const res = RBAC.updatePlatformSettings(ctx.state, ctx.user, {
        commissionPct: document.getElementById('st-comm').value,
        requestTimeoutSec: document.getElementById('st-timeout').value,
        emergencyPhone: document.getElementById('st-emg').value,
        campusSecurityPhone: document.getElementById('st-sec').value,
        supportPhone: document.getElementById('st-sup-ph').value,
        supportEmail: document.getElementById('st-sup-em').value,
        applyCommissionToAll: document.getElementById('st-apply-all').checked
      });
      if (!res.ok) return ctx.toast(res.error);
      ctx.save(); ctx.toast('Platform settings saved');
    };
  }

  function renderMapManager(el, ctx) {
    const filtered = ctx.state.locations.filter((l) => mapFilter === 'ALL' || l.status === mapFilter);
    el.innerHTML = `
      <div class="surface-card">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <h3>Campus Pins (${ctx.state.locations.length})</h3>
          <div class="row-gap">
            <div class="filter-pills">
              <button class="pill ${mapFilter === 'ALL' ? 'active' : ''}" data-map-filter="ALL">All</button>
              <button class="pill ${mapFilter === 'VERIFIED' ? 'active' : ''}" data-map-filter="VERIFIED">Verified</button>
              <button class="pill ${mapFilter === 'APPROXIMATE' ? 'active' : ''}" data-map-filter="APPROXIMATE">Approx</button>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-add-location">+ Add Pin</button>
          </div>
        </div>
        <div id="admin-map" class="admin-map-preview"></div>
      </div>
      <div class="admin-list">
        ${filtered.map((l) => `
          <div class="admin-list-card static">
            <div class="row-between" style="width:100%;">
              <strong>${S.escapeHtml(l.name)}</strong>
              <span class="badge ${l.status === 'VERIFIED' ? 'badge-purple' : 'badge-outline'}">${l.status === 'VERIFIED' ? 'Verified' : 'Approx'}</span>
            </div>
            <small style="color:var(--text-faint);">${S.escapeHtml(l.category)} • ${Number(l.lat).toFixed(6)}, ${Number(l.lng).toFixed(6)}</small>
            <div class="row-gap" style="flex-wrap:wrap;">
              <a class="btn btn-outline-purple btn-xs" href="${S.googleMapsUrl(l.lat, l.lng)}" target="_blank" rel="noopener noreferrer">Google Maps ↗</a>
              <button class="btn btn-secondary btn-xs" data-edit-loc="${l.id}">Edit</button>
              <button class="btn btn-primary btn-xs" data-toggle-verify="${l.id}">${l.status === 'VERIFIED' ? 'Mark Approx' : 'Verify'}</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    M.create('admin', 'admin-map', 'street');
    M.renderLocations('admin', filtered, { onSelectAdmin: (id) => openLocationModal(ctx, ctx.state.locations.find((x) => x.id === id)) });
    M.invalidate('admin');
    el.querySelectorAll('[data-map-filter]').forEach((p) => { p.onclick = () => { mapFilter = p.dataset.mapFilter; render(ctx); }; });
    document.getElementById('btn-add-location').onclick = () => openLocationModal(ctx, null);
    el.querySelectorAll('[data-edit-loc]').forEach((b) => { b.onclick = () => openLocationModal(ctx, ctx.state.locations.find((x) => x.id === b.dataset.editLoc)); });
    el.querySelectorAll('[data-toggle-verify]').forEach((b) => {
      b.onclick = () => {
        const l = ctx.state.locations.find((x) => x.id === b.dataset.toggleVerify);
        if (!l) return;
        l.status = l.status === 'VERIFIED' ? 'APPROXIMATE' : 'VERIFIED';
        RBAC.appendAudit(ctx.state, ctx.user, 'MAP_VERIFY', `Marked "${l.name}" as ${l.status}.`, l.id);
        ctx.save(); render(ctx);
      };
    });
  }

  function openLocationModal(ctx, loc) {
    const isEdit = !!loc;
    const item = loc || { name: '', category: 'Hostel', lat: 8.955938, lng: 7.699438, plusCode: '', status: 'APPROXIMATE', popular: false };
    ctx.openModal(`
      <h3>${isEdit ? 'Edit Pin' : 'Add Pin'}</h3>
      <form id="loc-modal-form" class="form-stack">
        <div class="field"><label>Name</label><input id="loc-name" required value="${S.escapeHtml(item.name)}" /></div>
        <div class="grid-2">
          <div class="field"><label>Category</label><select id="loc-cat">${['Hostel', 'Worship', 'ICT', 'Cafeteria', 'Faculty', 'Library', 'Admin', 'Gate', 'Plaza', 'Facility', 'Landmark'].map((c) => `<option ${item.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label>Status</label><select id="loc-status"><option value="VERIFIED" ${item.status === 'VERIFIED' ? 'selected' : ''}>Verified</option><option value="APPROXIMATE" ${item.status !== 'VERIFIED' ? 'selected' : ''}>Approximate</option></select></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Latitude</label><input id="loc-lat" type="number" step="0.000001" required value="${item.lat}" /></div>
          <div class="field"><label>Longitude</label><input id="loc-lng" type="number" step="0.000001" required value="${item.lng}" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-sm">Save Pin</button>
      </form>
    `);
    document.getElementById('loc-modal-form').onsubmit = (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('loc-name').value.trim(),
        category: document.getElementById('loc-cat').value,
        status: document.getElementById('loc-status').value,
        lat: parseFloat(document.getElementById('loc-lat').value),
        lng: parseFloat(document.getElementById('loc-lng').value)
      };
      if (isEdit) Object.assign(loc, payload);
      else ctx.state.locations.push({ id: S.uid('loc'), ...payload });
      RBAC.appendAudit(ctx.state, ctx.user, isEdit ? 'MAP_UPDATE' : 'MAP_ADD', `${isEdit ? 'Updated' : 'Added'} pin "${payload.name}".`);
      ctx.save(); ctx.closeModal(); ctx.toast('Pin saved'); render(ctx);
    };
  }

  function renderAnnouncements(el, ctx) {
    el.innerHTML = `
      <form id="ann-form" class="surface-card">
        <h3>Send Communication / Broadcast</h3>
        <div class="grid-2">
          <div class="field"><label>Title</label><input id="ann-title" required /></div>
          <div class="field"><label>Audience</label><select id="ann-aud"><option value="ALL">All Users</option><option value="RIDER">Students Only</option><option value="DRIVER">Drivers Only</option></select></div>
        </div>
        <div class="field"><label>Message</label><textarea id="ann-body" required></textarea></div>
        <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;">Broadcast Message</button>
      </form>
      <div class="admin-list">
        ${ctx.state.announcements.map((a) => `
          <div class="surface-card">
            <div class="row-between"><strong>${S.escapeHtml(a.title)}</strong><span class="badge badge-soft">${S.escapeHtml(a.audience)}</span></div>
            <p style="margin:0;">${S.escapeHtml(a.body)}</p>
            <small style="color:var(--text-faint);">${S.escapeHtml(a.author)} • ${S.formatDateTime(a.createdAt)}</small>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById('ann-form').onsubmit = (e) => {
      e.preventDefault();
      const title = document.getElementById('ann-title').value.trim();
      const body = document.getElementById('ann-body').value.trim();
      const audience = document.getElementById('ann-aud').value;
      if (!title || !body) return;
      ctx.state.announcements.unshift({ id: S.uid('ann'), title, body, audience, author: ctx.user.name, createdAt: Date.now() });
      RBAC.appendAudit(ctx.state, ctx.user, 'ANNOUNCEMENT', `Broadcast "${title}" to ${audience}.`);
      ctx.save(); ctx.toast('Broadcast sent'); render(ctx);
    };
  }

  function renderAudit(el, ctx) {
    const q = auditSearch.trim().toLowerCase();
    const logs = (ctx.state.auditLogs || []).filter((l) =>
      !q || `${l.actor || ''} ${l.actorRole || ''} ${l.action || ''} ${l.detail || ''}`.toLowerCase().includes(q)
    );
    el.innerHTML = `
      <div class="surface-card">
        <input id="aud-search-in" class="admin-search" placeholder="Search actor, action, details…" value="${S.escapeHtml(auditSearch)}" />
      </div>
      <div class="admin-list">
        ${logs.map((l) => `
          <div class="admin-list-card static">
            <div class="row-between" style="width:100%;flex-wrap:wrap;gap:6px;">
              <div class="row-gap" style="gap:6px;">
                <span class="badge ${l.action === 'PERMISSION_DENIED' ? 'badge-invert' : 'badge-soft'}">${S.escapeHtml(l.action)}</span>
                <strong>${S.escapeHtml(l.actor)}</strong>
                ${l.actorRole ? `<small style="color:var(--text-faint);">(${S.escapeHtml(l.actorRole)})</small>` : ''}
              </div>
              <small style="color:var(--text-faint);">${S.formatDateTime(l.createdAt)}</small>
            </div>
            <div style="font-size:0.84rem;color:var(--text-muted);">${S.escapeHtml(l.detail)}</div>
          </div>
        `).join('') || `<div class="empty-state"><strong>No audit logs match</strong></div>`}
      </div>
    `;
    const sIn = document.getElementById('aud-search-in');
    sIn.oninput = (e) => {
      auditSearch = e.target.value;
      const pos = sIn.selectionStart;
      renderAudit(el, ctx);
      const next = document.getElementById('aud-search-in');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
  }

  return { render };
})();
