/* =====================================================================
   Campus Rider — Admin Control Centre Module
   KPIs, Student ID Review, Users & Password Reset, Driver Verification,
   Map Manager (with Google Maps links), Fare Config, Transactions,
   Complaints, Announcements & Audit Logs
   ===================================================================== */

window.CRAdmin = (() => {
  'use strict';
  const S = window.CRSecurity;
  const M = window.CRMap;

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', sub: 'Real-time overview for Bingham University, Karu' },
    { id: 'ids', label: 'Student IDs', sub: 'Review, approve, or reject uploaded student ID cards' },
    { id: 'users', label: 'Users & Passwords', sub: 'Manage accounts and generate temporary passwords' },
    { id: 'drivers', label: 'Drivers', sub: 'Verify, flag, and monitor campus riders & bikes' },
    { id: 'map', label: 'Map Manager', sub: 'Verify approximate pins & inspect on Google Maps' },
    { id: 'fares', label: 'Fare Config', sub: 'Configure live pricing, promos & platform commission' },
    { id: 'transactions', label: 'Transactions', sub: 'Audit fares, commissions, refunds & export CSV' },
    { id: 'complaints', label: 'Complaints', sub: 'Resolve rider and driver feedback reports' },
    { id: 'announcements', label: 'Announcements', sub: 'Broadcast alerts to Riders and Drivers' },
    { id: 'audit', label: 'Audit Logs', sub: 'Chronological record of admin actions' }
  ];

  let activeSection = 'dashboard';
  let userSearch = '';
  let mapFilter = 'ALL';

  function badgeCount(state, id) {
    if (id === 'ids') return state.users.filter((u) => u.role === 'RIDER' && u.idStatus === 'PENDING').length;
    if (id === 'drivers') return state.users.filter((u) => u.role === 'DRIVER' && !u.driverVerified).length;
    if (id === 'complaints') return state.complaints.filter((c) => c.status !== 'RESOLVED').length;
    if (id === 'map') return state.locations.filter((l) => l.status !== 'VERIFIED').length;
    return 0;
  }

  function renderNav(ctx) {
    const nav = document.getElementById('admin-nav');
    if (!nav) return;
    nav.innerHTML = NAV_ITEMS.map((item) => {
      const count = badgeCount(ctx.state, item.id);
      return `<button class="admin-nav-btn ${activeSection === item.id ? 'active' : ''}" data-admin-section="${item.id}">
        <span>${S.escapeHtml(item.label)}</span>
        ${count > 0 ? `<span class="nav-count">${count}</span>` : ''}
      </button>`;
    }).join('');
    nav.querySelectorAll('[data-admin-section]').forEach((btn) => {
      btn.onclick = () => {
        activeSection = btn.dataset.adminSection;
        document.getElementById('admin-sidebar')?.classList.remove('open');
        render(ctx);
      };
    });
  }

  function render(ctx) {
    renderNav(ctx);
    const meta = NAV_ITEMS.find((i) => i.id === activeSection) || NAV_ITEMS[0];
    document.getElementById('admin-page-title').textContent = meta.label;
    document.getElementById('admin-page-subtitle').textContent = meta.sub;
    const content = document.getElementById('admin-content');
    if (!content) return;

    if (activeSection !== 'map') M.destroy('admin');

    switch (activeSection) {
      case 'dashboard': renderDashboard(content, ctx); break;
      case 'ids': renderIds(content, ctx); break;
      case 'users': renderUsers(content, ctx); break;
      case 'drivers': renderDrivers(content, ctx); break;
      case 'map': renderMapManager(content, ctx); break;
      case 'fares': renderFares(content, ctx); break;
      case 'transactions': renderTransactions(content, ctx); break;
      case 'complaints': renderComplaints(content, ctx); break;
      case 'announcements': renderAnnouncements(content, ctx); break;
      case 'audit': renderAudit(content, ctx); break;
    }
  }

  function renderDashboard(el, ctx) {
    const s = ctx.state;
    const pendingIds = s.users.filter((u) => u.role === 'RIDER' && u.idStatus === 'PENDING').length;
    const activeTrips = s.trips.filter((t) => ['SEARCHING', 'ACCEPTED', 'ARRIVING', 'IN_PROGRESS'].includes(t.status)).length;
    const onlineDrivers = s.users.filter((u) => u.role === 'DRIVER' && u.isOnline).length;
    const totalRevenue = s.transactions.filter((t) => t.type === 'FARE' && t.status !== 'REFUNDED').reduce((sum, t) => sum + Number(t.amountNgn || 0), 0);
    const approxPins = s.locations.filter((l) => l.status !== 'VERIFIED').length;
    const openComplaints = s.complaints.filter((c) => c.status !== 'RESOLVED').length;

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const tripBars = [4, 7, 5, 9, 11, 6, Math.max(3, s.trips.length * 2)];
    const maxBar = Math.max(...tripBars);

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card highlight">
          <small>Pending Student IDs</small>
          <strong>${pendingIds}</strong>
          <span>${pendingIds > 0 ? 'Needs review' : 'All caught up'}</span>
        </div>
        <div class="kpi-card">
          <small>Total Users</small>
          <strong>${s.users.length}</strong>
          <span>${s.users.filter((u) => u.role === 'RIDER').length} riders • ${s.users.filter((u) => u.role === 'DRIVER').length} drivers</span>
        </div>
        <div class="kpi-card">
          <small>Active Trips</small>
          <strong>${activeTrips}</strong>
          <span>${s.trips.length} total recorded</span>
        </div>
        <div class="kpi-card">
          <small>Online Drivers</small>
          <strong>${onlineDrivers}</strong>
          <span>${s.users.filter((u) => u.role === 'DRIVER' && u.driverVerified).length} verified</span>
        </div>
        <div class="kpi-card">
          <small>Gross Fare Volume</small>
          <strong>${S.formatNgn(totalRevenue)}</strong>
          <span>Live ledger total</span>
        </div>
        <div class="kpi-card">
          <small>Approx Map Pins</small>
          <strong>${approxPins}</strong>
          <span>${s.locations.length - approxPins} verified Plus Codes</span>
        </div>
        <div class="kpi-card">
          <small>Open Complaints</small>
          <strong>${openComplaints}</strong>
          <span>${s.complaints.length} total tickets</span>
        </div>
      </div>

      <div class="grid-2" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));">
        <div class="surface-card">
          <div class="row-between"><h3>Weekly Ride Activity</h3><span class="badge badge-soft">Bingham Campus</span></div>
          <div class="chart-box">
            <div class="chart-bars">
              ${days.map((d, i) => `
                <div class="chart-col">
                  <div class="chart-bar" style="height:${Math.round((tripBars[i] / maxBar) * 100)}%" title="${tripBars[i]} trips"></div>
                  <small>${d}</small>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="surface-card">
          <h3>Quick Actions</h3>
          <div class="row-gap" style="flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" data-quick="ids">Review Pending IDs (${pendingIds})</button>
            <button class="btn btn-secondary btn-sm" data-quick="map">Verify Map Pins (${approxPins})</button>
            <button class="btn btn-secondary btn-sm" data-quick="drivers">Verify Drivers</button>
            <button class="btn btn-secondary btn-sm" data-quick="fares">Update Fares</button>
            <button class="btn btn-secondary btn-sm" data-quick="announcements">Broadcast Alert</button>
          </div>
          <p style="margin-top:6px;">Signed in as <strong>${S.escapeHtml(ctx.user.name)}</strong> (${S.formatPhone(ctx.user.phone)}).</p>
        </div>
      </div>

      <div class="surface-card">
        <div class="row-between"><h3>Recent Audit Activity</h3><button class="btn btn-ghost btn-xs" data-quick="audit">View All</button></div>
        <div class="form-stack" style="gap:8px;">
          ${s.auditLogs.slice(0, 5).map((l) => `
            <div class="row-between" style="border-bottom:1px solid var(--border);padding-bottom:8px;">
              <div>
                <span class="badge badge-soft">${S.escapeHtml(l.action)}</span>
                <span style="margin-left:8px;font-size:0.86rem;">${S.escapeHtml(l.detail)}</span>
              </div>
              <small style="color:var(--text-faint);">${S.formatDateTime(l.createdAt)}</small>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    el.querySelectorAll('[data-quick]').forEach((b) => {
      b.onclick = () => { activeSection = b.dataset.quick; render(ctx); };
    });
  }

  function renderIds(el, ctx) {
    const riders = ctx.state.users.filter((u) => u.role === 'RIDER');
    const ordered = [...riders].sort((a, b) => {
      const rank = { PENDING: 0, REJECTED: 1, NONE: 2, APPROVED: 3 };
      return (rank[a.idStatus] ?? 9) - (rank[b.idStatus] ?? 9);
    });

    el.innerHTML = ordered.map((u) => `
      <div class="surface-card">
        <div class="row-between">
          <div>
            <h3>${S.escapeHtml(u.name)}</h3>
            <p>${S.formatPhone(u.phone)} • ${S.escapeHtml(u.matric || 'No Matric')} • ${S.escapeHtml(u.university)}</p>
          </div>
          <span class="badge ${u.idStatus === 'APPROVED' ? 'badge-purple' : u.idStatus === 'PENDING' ? 'badge-invert' : 'badge-outline'}">${S.escapeHtml(u.idStatus)}</span>
        </div>
        ${u.idImage ? `<img src="${S.escapeHtml(u.idImage)}" alt="Student ID for ${S.escapeHtml(u.name)}" class="id-preview-thumb" style="max-width:420px;cursor:pointer;" data-preview-id="${u.id}" />` : `<p><em>No Student ID image uploaded yet.</em></p>`}
        ${u.idRejectReason ? `<div class="inline-alert">Rejection reason: ${S.escapeHtml(u.idRejectReason)}</div>` : ''}
        <div class="row-gap">
          ${u.idImage && u.idStatus !== 'APPROVED' ? `<button class="btn btn-primary btn-sm" data-approve-id="${u.id}">Approve ID</button>` : ''}
          ${u.idImage && u.idStatus !== 'REJECTED' ? `<button class="btn btn-secondary btn-sm" data-reject-id="${u.id}">Reject with Reason</button>` : ''}
          ${u.idImage ? `<button class="btn btn-ghost btn-sm" data-preview-id="${u.id}">Inspect Full Image</button>` : ''}
        </div>
      </div>
    `).join('') || `<div class="empty-state"><strong>No riders found</strong></div>`;

    el.querySelectorAll('[data-preview-id]').forEach((img) => {
      img.onclick = () => {
        const u = ctx.state.users.find((x) => x.id === img.dataset.previewId);
        if (!u || !u.idImage) return;
        ctx.openModal(`
          <h3>${S.escapeHtml(u.name)} — Student ID</h3>
          <img src="${S.escapeHtml(u.idImage)}" alt="Student ID" style="width:100%;border-radius:14px;border:1px solid var(--border);" />
          <p style="font-size:0.84rem;color:var(--text-muted);">${S.escapeHtml(u.matric || '')} • ${S.escapeHtml(u.university)}</p>
          <button class="btn btn-secondary btn-block" data-close-modal>Close</button>
        `);
      };
    });

    el.querySelectorAll('[data-approve-id]').forEach((btn) => {
      btn.onclick = () => {
        const u = ctx.state.users.find((x) => x.id === btn.dataset.approveId);
        if (!u) return;
        u.idStatus = 'APPROVED';
        u.idRejectReason = '';
        ctx.logAudit('ID_APPROVED', `Approved Student ID for ${u.name} (${S.formatPhone(u.phone)}).`);
        ctx.save();
        ctx.toast(`Approved ${u.name}'s Student ID`);
        render(ctx);
      };
    });

    el.querySelectorAll('[data-reject-id]').forEach((btn) => {
      btn.onclick = () => {
        const u = ctx.state.users.find((x) => x.id === btn.dataset.rejectId);
        if (!u) return;
        ctx.openModal(`
          <h3>Reject Student ID</h3>
          <p style="font-size:0.86rem;color:var(--text-muted);">Provide a clear reason for <strong>${S.escapeHtml(u.name)}</strong> so they can re-upload.</p>
          <form id="reject-id-form" class="form-stack">
            <div class="field">
              <label for="reject-reason-input">Reason</label>
              <textarea id="reject-reason-input" required placeholder="e.g. Image is blurry or matric number is not visible."></textarea>
            </div>
            <div class="row-gap" style="justify-content:flex-end;">
              <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Confirm Reject</button>
            </div>
          </form>
        `);
        document.getElementById('reject-id-form').onsubmit = (e) => {
          e.preventDefault();
          const reason = document.getElementById('reject-reason-input').value.trim();
          if (!reason) return;
          u.idStatus = 'REJECTED';
          u.idRejectReason = reason;
          ctx.logAudit('ID_REJECTED', `Rejected Student ID for ${u.name}: ${reason}`);
          ctx.save();
          ctx.closeModal();
          ctx.toast('Student ID rejected with reason');
          render(ctx);
        };
      };
    });
  }

  function renderUsers(el, ctx) {
    const q = userSearch.trim().toLowerCase();
    const list = ctx.state.users.filter((u) =>
      !q || u.name.toLowerCase().includes(q) || u.phone.includes(q) || (u.university || '').toLowerCase().includes(q) || u.role.toLowerCase().includes(q)
    );

    el.innerHTML = `
      <div class="surface-card">
        <div class="row-between">
          <h3>Directory (${list.length})</h3>
          <input id="admin-user-search" type="text" placeholder="Search name, phone, role..." value="${S.escapeHtml(userSearch)}" style="min-height:40px;padding:6px 12px;border-radius:12px;border:1px solid var(--border);background:var(--bg-elevated);min-width:220px;" />
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>User</th><th>Phone</th><th>Role</th><th>University</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${list.map((u) => `
                <tr>
                  <td><strong>${S.escapeHtml(u.name)}</strong><br/><small style="color:var(--text-faint);">${S.escapeHtml(u.matric || u.email || '—')}</small></td>
                  <td>${S.formatPhone(u.phone)}</td>
                  <td><span class="badge ${u.role === 'ADMIN' ? 'badge-purple' : 'badge-soft'}">${S.escapeHtml(u.role)}</span></td>
                  <td><small>${S.escapeHtml(u.university)}</small></td>
                  <td><span class="badge ${u.status === 'ACTIVE' ? 'badge-dark' : 'badge-invert'}">${S.escapeHtml(u.status)}</span></td>
                  <td>
                    <div class="row-gap" style="gap:6px;">
                      <button class="btn btn-outline-purple btn-xs" data-reset-pwd="${u.id}">Reset Pwd</button>
                      ${u.id !== ctx.user.id ? `<button class="btn btn-secondary btn-xs" data-toggle-status="${u.id}">${u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const searchInput = document.getElementById('admin-user-search');
    searchInput.oninput = (e) => {
      userSearch = e.target.value;
      const pos = searchInput.selectionStart;
      renderUsers(el, ctx);
      const next = document.getElementById('admin-user-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };

    el.querySelectorAll('[data-reset-pwd]').forEach((btn) => {
      btn.onclick = () => {
        const u = ctx.state.users.find((x) => x.id === btn.dataset.resetPwd);
        if (!u) return;
        const tempPwd = S.generateTempPassword();
        u.passwordHash = S.hashPassword(tempPwd);
        ctx.logAudit('PASSWORD_RESET', `Generated temporary password for ${u.name} (${S.formatPhone(u.phone)}).`);
        ctx.save();
        const shareMsg = `Campus Rider Password Reset\nAccount: ${u.name} (${S.formatPhone(u.phone)})\nTemporary Password: ${tempPwd}\nPlease change it in Account Settings after signing in.`;
        ctx.openModal(`
          <h3>Temporary Password Generated</h3>
          <p style="font-size:0.86rem;color:var(--text-muted);">Share this one-time temporary password securely with <strong>${S.escapeHtml(u.name)}</strong>.</p>
          <div class="invite-code-box">
            <code id="temp-pwd-val">${S.escapeHtml(tempPwd)}</code>
            <button class="btn btn-primary btn-xs" id="btn-copy-temp">Copy</button>
          </div>
          <div class="row-gap" style="justify-content:flex-end;">
            <button class="btn btn-outline-purple btn-sm" id="btn-share-temp">Share</button>
            <button class="btn btn-secondary btn-sm" data-close-modal>Done</button>
          </div>
        `);
        document.getElementById('btn-copy-temp').onclick = () => {
          S.copyText(tempPwd).then(() => ctx.toast('Temporary password copied'));
        };
        document.getElementById('btn-share-temp').onclick = () => {
          S.shareContent('Campus Rider Temporary Password', shareMsg).then(() => ctx.toast('Ready to share'));
        };
      };
    });

    el.querySelectorAll('[data-toggle-status]').forEach((btn) => {
      btn.onclick = () => {
        const u = ctx.state.users.find((x) => x.id === btn.dataset.toggleStatus);
        if (!u) return;
        u.status = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        ctx.logAudit('USER_STATUS', `Set ${u.name} status to ${u.status}.`);
        ctx.save();
        ctx.toast(`${u.name} is now ${u.status}`);
        render(ctx);
      };
    });
  }

  function renderDrivers(el, ctx) {
    const drivers = ctx.state.users.filter((u) => u.role === 'DRIVER');
    el.innerHTML = drivers.map((d) => {
      const done = ctx.state.trips.filter((t) => t.driverId === d.id && t.status === 'COMPLETED').length;
      return `
        <div class="surface-card">
          <div class="row-between">
            <div>
              <h3>${S.escapeHtml(d.name)}</h3>
              <p>${S.formatPhone(d.phone)} • ${S.escapeHtml(d.vehicleType || 'KEKE')} • Plate: ${S.escapeHtml(d.plateNumber || 'Pending')}</p>
            </div>
            <div class="row-gap" style="gap:6px;">
              <span class="badge ${d.isOnline ? 'badge-purple' : 'badge-dark'}">${d.isOnline ? 'Online' : 'Offline'}</span>
              <span class="badge ${d.driverVerified ? 'badge-soft' : 'badge-outline'}">${d.driverVerified ? 'Verified' : 'Unverified'}</span>
              ${d.driverFlagged ? `<span class="badge badge-invert">Flagged</span>` : ''}
            </div>
          </div>
          <p>Completed trips: <strong>${done}</strong> • Rating: <strong>${d.rating || 5.0}★</strong></p>
          <div class="row-gap">
            <button class="btn ${d.driverVerified ? 'btn-secondary' : 'btn-primary'} btn-sm" data-verify-driver="${d.id}">${d.driverVerified ? 'Revoke Verification' : 'Verify Driver'}</button>
            <button class="btn btn-outline-purple btn-sm" data-flag-driver="${d.id}">${d.driverFlagged ? 'Clear Flag' : 'Flag Driver'}</button>
          </div>
        </div>
      `;
    }).join('') || `<div class="empty-state"><strong>No drivers registered yet</strong></div>`;

    el.querySelectorAll('[data-verify-driver]').forEach((b) => {
      b.onclick = () => {
        const d = ctx.state.users.find((x) => x.id === b.dataset.verifyDriver);
        if (!d) return;
        d.driverVerified = !d.driverVerified;
        ctx.logAudit('DRIVER_VERIFY', `${d.driverVerified ? 'Verified' : 'Unverified'} driver ${d.name}.`);
        ctx.save();
        ctx.toast(`${d.name}: ${d.driverVerified ? 'Verified' : 'Verification removed'}`);
        render(ctx);
      };
    });

    el.querySelectorAll('[data-flag-driver]').forEach((b) => {
      b.onclick = () => {
        const d = ctx.state.users.find((x) => x.id === b.dataset.flagDriver);
        if (!d) return;
        d.driverFlagged = !d.driverFlagged;
        ctx.logAudit('DRIVER_FLAG', `${d.driverFlagged ? 'Flagged' : 'Cleared flag on'} driver ${d.name}.`);
        ctx.save();
        render(ctx);
      };
    });
  }

  function renderMapManager(el, ctx) {
    const filtered = ctx.state.locations.filter((l) => mapFilter === 'ALL' || l.status === mapFilter);
    el.innerHTML = `
      <div class="surface-card">
        <div class="row-between">
          <h3>Live Campus Pins (${ctx.state.locations.length})</h3>
          <div class="row-gap">
            <div class="filter-pills">
              <button class="pill ${mapFilter === 'ALL' ? 'active' : ''}" data-map-filter="ALL">All</button>
              <button class="pill ${mapFilter === 'VERIFIED' ? 'active' : ''}" data-map-filter="VERIFIED">Verified</button>
              <button class="pill ${mapFilter === 'APPROXIMATE' ? 'active' : ''}" data-map-filter="APPROXIMATE">Approximate</button>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-add-location">+ Add Location</button>
          </div>
        </div>
        <div id="admin-map" class="admin-map-preview"></div>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Location</th><th>Category</th><th>Coordinates</th><th>Status</th><th>Verify / Edit</th></tr></thead>
          <tbody>
            ${filtered.map((l) => `
              <tr>
                <td><strong>${S.escapeHtml(l.name)}</strong>${l.plusCode ? `<br/><small style="color:var(--accent-bright);">${S.escapeHtml(l.plusCode)}</small>` : ''}</td>
                <td>${S.escapeHtml(l.category)}</td>
                <td><small>${Number(l.lat).toFixed(6)}, ${Number(l.lng).toFixed(6)}</small></td>
                <td><span class="badge ${l.status === 'VERIFIED' ? 'badge-purple' : 'badge-outline'}">${l.status === 'VERIFIED' ? 'Verified' : 'Approximate'}</span></td>
                <td>
                  <div class="row-gap" style="gap:6px;">
                    <a class="btn btn-outline-purple btn-xs" href="${S.googleMapsUrl(l.lat, l.lng)}" target="_blank" rel="noopener noreferrer">Check on Google Maps ↗</a>
                    <button class="btn btn-secondary btn-xs" data-edit-loc="${l.id}">Edit</button>
                    <button class="btn btn-primary btn-xs" data-toggle-verify="${l.id}">${l.status === 'VERIFIED' ? 'Mark Approx' : 'Mark Verified'}</button>
                    <button class="btn btn-ghost btn-xs" data-del-loc="${l.id}">Del</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    M.create('admin', 'admin-map', 'street');
    M.renderLocations('admin', filtered, {
      onSelectAdmin: (locId) => openLocationModal(ctx, ctx.state.locations.find((x) => x.id === locId))
    });
    M.invalidate('admin');

    el.querySelectorAll('[data-map-filter]').forEach((p) => {
      p.onclick = () => { mapFilter = p.dataset.mapFilter; render(ctx); };
    });
    document.getElementById('btn-add-location').onclick = () => openLocationModal(ctx, null);
    el.querySelectorAll('[data-edit-loc]').forEach((b) => {
      b.onclick = () => openLocationModal(ctx, ctx.state.locations.find((x) => x.id === b.dataset.editLoc));
    });
    el.querySelectorAll('[data-toggle-verify]').forEach((b) => {
      b.onclick = () => {
        const l = ctx.state.locations.find((x) => x.id === b.dataset.toggleVerify);
        if (!l) return;
        l.status = l.status === 'VERIFIED' ? 'APPROXIMATE' : 'VERIFIED';
        ctx.logAudit('MAP_VERIFY', `Marked "${l.name}" as ${l.status}.`);
        ctx.save();
        ctx.toast(`${l.name} marked ${l.status}`);
        render(ctx);
      };
    });
    el.querySelectorAll('[data-del-loc]').forEach((b) => {
      b.onclick = () => {
        const l = ctx.state.locations.find((x) => x.id === b.dataset.delLoc);
        if (!l) return;
        ctx.state.locations = ctx.state.locations.filter((x) => x.id !== l.id);
        ctx.logAudit('MAP_DELETE', `Deleted location "${l.name}".`);
        ctx.save();
        render(ctx);
      };
    });
  }

  function openLocationModal(ctx, loc) {
    const isEdit = !!loc;
    const item = loc || { name: '', category: 'Hostel', lat: 8.955938, lng: 7.699438, plusCode: '', status: 'APPROXIMATE', popular: false, description: '' };
    ctx.openModal(`
      <h3>${isEdit ? 'Edit Campus Location' : 'Add Campus Location'}</h3>
      <form id="loc-modal-form" class="form-stack">
        <div class="field"><label>Name</label><input id="loc-name" required value="${S.escapeHtml(item.name)}" /></div>
        <div class="grid-2">
          <div class="field"><label>Category</label>
            <select id="loc-cat">
              ${['Hostel', 'Worship', 'ICT', 'Cafeteria', 'Faculty', 'Library', 'Admin', 'Gate', 'Plaza', 'Facility', 'Landmark'].map((c) => `<option ${item.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Status</label>
            <select id="loc-status">
              <option value="VERIFIED" ${item.status === 'VERIFIED' ? 'selected' : ''}>Verified</option>
              <option value="APPROXIMATE" ${item.status !== 'VERIFIED' ? 'selected' : ''}>Approximate</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Latitude</label><input id="loc-lat" type="number" step="0.000001" required value="${item.lat}" /></div>
          <div class="field"><label>Longitude</label><input id="loc-lng" type="number" step="0.000001" required value="${item.lng}" /></div>
        </div>
        <div class="field"><label>Plus Code (Optional)</label><input id="loc-plus" value="${S.escapeHtml(item.plusCode || '')}" placeholder="e.g. 6FW9XM3X+HV8" /></div>
        <label class="row-gap" style="font-size:0.86rem;cursor:pointer;">
          <input id="loc-pop" type="checkbox" ${item.popular ? 'checked' : ''} /> Show in Popular Locations Bar
        </label>
        <div class="row-gap" style="justify-content:space-between;">
          <a id="loc-gmaps-link" class="btn btn-outline-purple btn-xs" href="${S.googleMapsUrl(item.lat, item.lng)}" target="_blank" rel="noopener noreferrer">Check on Google Maps ↗</a>
          <div class="row-gap" style="gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Pin</button>
          </div>
        </div>
      </form>
    `);
    const updateLink = () => {
      const lat = document.getElementById('loc-lat').value || item.lat;
      const lng = document.getElementById('loc-lng').value || item.lng;
      document.getElementById('loc-gmaps-link').href = S.googleMapsUrl(lat, lng);
    };
    document.getElementById('loc-lat').oninput = updateLink;
    document.getElementById('loc-lng').oninput = updateLink;
    document.getElementById('loc-modal-form').onsubmit = (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('loc-name').value.trim(),
        category: document.getElementById('loc-cat').value,
        status: document.getElementById('loc-status').value,
        lat: parseFloat(document.getElementById('loc-lat').value),
        lng: parseFloat(document.getElementById('loc-lng').value),
        plusCode: document.getElementById('loc-plus').value.trim(),
        popular: document.getElementById('loc-pop').checked,
        description: `${document.getElementById('loc-status').value === 'VERIFIED' ? 'Verified' : 'Approximate until verified'} campus pin.`
      };
      if (isEdit) {
        Object.assign(loc, payload);
        ctx.logAudit('MAP_UPDATE', `Updated pin "${payload.name}" (${payload.status}).`);
      } else {
        ctx.state.locations.push({ id: S.uid('loc'), ...payload });
        ctx.logAudit('MAP_ADD', `Added new pin "${payload.name}" (${payload.status}).`);
      }
      ctx.save();
      ctx.closeModal();
      ctx.toast('Campus pin saved');
      render(ctx);
    };
  }

  function renderFares(el, ctx) {
    const keys = ['KEKE', 'BIKE', 'PARCEL'];
    el.innerHTML = keys.map((k) => {
      const f = ctx.state.fares[k];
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
            <div class="field"><label>Promo Label</label><input name="promoLabel" placeholder="e.g. Exam Week 10% Off" value="${S.escapeHtml(f.promoLabel || '')}" /></div>
          </div>
          <div class="row-between">
            <small style="color:var(--text-faint);">Updates apply instantly to Rider estimates.</small>
            <button type="submit" class="btn btn-primary btn-sm">Publish ${k} Fare</button>
          </div>
        </form>
      `;
    }).join('');

    el.querySelectorAll('.fare-form').forEach((form) => {
      form.onsubmit = (e) => {
        e.preventDefault();
        const k = form.dataset.fareKey;
        const fd = new FormData(form);
        ctx.state.fares[k] = {
          ...ctx.state.fares[k],
          minFare: Number(fd.get('minFare')) || 0,
          baseFare: Number(fd.get('baseFare')) || 0,
          perKm: Number(fd.get('perKm')) || 0,
          perMin: Number(fd.get('perMin')) || 0,
          commissionPct: Math.min(50, Math.max(0, Number(fd.get('commissionPct')) || 0)),
          cancelFee: Number(fd.get('cancelFee')) || 0,
          promoPct: Math.min(90, Math.max(0, Number(fd.get('promoPct')) || 0)),
          promoLabel: String(fd.get('promoLabel') || '').trim()
        };
        ctx.logAudit('FARE_UPDATE', `Updated ${k} fare config (Min ${S.formatNgn(ctx.state.fares[k].minFare)}, ${ctx.state.fares[k].commissionPct}% comm).`);
        ctx.save();
        ctx.toast(`${k} pricing published live`);
      };
    });
  }

  function renderTransactions(el, ctx) {
    el.innerHTML = `
      <div class="surface-card">
        <div class="row-between">
          <h3>Ledger (${ctx.state.transactions.length})</h3>
          <button class="btn btn-outline-purple btn-sm" id="btn-export-csv">Export CSV</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>User</th><th>Type</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${ctx.state.transactions.map((t) => `
                <tr>
                  <td><small>${S.formatDateTime(t.createdAt)}</small></td>
                  <td><strong>${S.escapeHtml(t.userName)}</strong><br/><small style="color:var(--text-faint);">${S.escapeHtml(t.note || '')}</small></td>
                  <td><span class="badge badge-soft">${S.escapeHtml(t.type)}</span></td>
                  <td><strong>${S.formatNgn(t.amountNgn)}</strong></td>
                  <td><span class="badge ${t.status === 'REFUNDED' ? 'badge-outline' : 'badge-purple'}">${S.escapeHtml(t.status)}</span></td>
                  <td>${t.status === 'PAID' && t.type === 'FARE' ? `<button class="btn btn-secondary btn-xs" data-refund="${t.id}">Refund</button>` : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-refund]').forEach((b) => {
      b.onclick = () => {
        const tx = ctx.state.transactions.find((x) => x.id === b.dataset.refund);
        if (!tx) return;
        tx.status = 'REFUNDED';
        ctx.logAudit('TX_REFUND', `Refunded ${S.formatNgn(tx.amountNgn)} to ${tx.userName}.`);
        ctx.save();
        ctx.toast('Transaction marked refunded');
        render(ctx);
      };
    });

    document.getElementById('btn-export-csv').onclick = () => {
      const header = 'ID,Date,User,Type,AmountNGN,Status,Note';
      const rows = ctx.state.transactions.map((t) =>
        [t.id, new Date(t.createdAt).toISOString(), `"${(t.userName || '').replace(/"/g, '""')}"`, t.type, t.amountNgn, t.status, `"${(t.note || '').replace(/"/g, '""')}"`].join(',')
      );
      const csv = [header, ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'campus-rider-transactions.csv';
      a.click();
      URL.revokeObjectURL(url);
      ctx.toast('CSV report exported');
    };
  }

  function renderComplaints(el, ctx) {
    el.innerHTML = ctx.state.complaints.map((c) => `
      <div class="surface-card">
        <div class="row-between">
          <div>
            <h3>${S.escapeHtml(c.subject)}</h3>
            <p>${S.escapeHtml(c.userName)} • ${S.formatDateTime(c.createdAt)}</p>
          </div>
          <span class="badge ${c.status === 'RESOLVED' ? 'badge-purple' : c.status === 'REVIEWING' ? 'badge-soft' : 'badge-invert'}">${S.escapeHtml(c.status)}</span>
        </div>
        <p>${S.escapeHtml(c.details)}</p>
        ${c.adminNote ? `<div class="inline-alert">Admin note: ${S.escapeHtml(c.adminNote)}</div>` : ''}
        <div class="row-gap">
          <button class="btn btn-secondary btn-xs" data-cmp-status="${c.id}:REVIEWING">Mark Reviewing</button>
          <button class="btn btn-primary btn-xs" data-cmp-resolve="${c.id}">Resolve with Note</button>
        </div>
      </div>
    `).join('') || `<div class="empty-state"><strong>No complaints open</strong><p>Campus rides are running smoothly.</p></div>`;

    el.querySelectorAll('[data-cmp-status]').forEach((b) => {
      b.onclick = () => {
        const [id, status] = b.dataset.cmpStatus.split(':');
        const c = ctx.state.complaints.find((x) => x.id === id);
        if (!c) return;
        c.status = status;
        ctx.logAudit('COMPLAINT_STATUS', `Set complaint "${c.subject}" to ${status}.`);
        ctx.save();
        render(ctx);
      };
    });

    el.querySelectorAll('[data-cmp-resolve]').forEach((b) => {
      b.onclick = () => {
        const c = ctx.state.complaints.find((x) => x.id === b.dataset.cmpResolve);
        if (!c) return;
        ctx.openModal(`
          <h3>Resolve Complaint</h3>
          <form id="cmp-resolve-form" class="form-stack">
            <div class="field"><label>Resolution Note</label><textarea id="cmp-note-input" required placeholder="Explain the resolution..."></textarea></div>
            <button type="submit" class="btn btn-primary">Mark Resolved</button>
          </form>
        `);
        document.getElementById('cmp-resolve-form').onsubmit = (e) => {
          e.preventDefault();
          c.status = 'RESOLVED';
          c.adminNote = document.getElementById('cmp-note-input').value.trim();
          ctx.logAudit('COMPLAINT_RESOLVED', `Resolved complaint "${c.subject}".`);
          ctx.save();
          ctx.closeModal();
          ctx.toast('Complaint resolved');
          render(ctx);
        };
      };
    });
  }

  function renderAnnouncements(el, ctx) {
    el.innerHTML = `
      <form id="ann-form" class="surface-card">
        <h3>Broadcast New Announcement</h3>
        <div class="grid-2">
          <div class="field"><label>Title</label><input id="ann-title" required placeholder="e.g. Chapel Service Traffic Advisory" /></div>
          <div class="field"><label>Audience</label>
            <select id="ann-aud"><option value="ALL">All Users</option><option value="RIDER">Riders Only</option><option value="DRIVER">Drivers Only</option></select>
          </div>
        </div>
        <div class="field"><label>Message</label><textarea id="ann-body" required placeholder="Write a short campus update..."></textarea></div>
        <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;">Publish Announcement</button>
      </form>

      <div class="form-stack">
        ${ctx.state.announcements.map((a) => `
          <div class="surface-card">
            <div class="row-between">
              <h3>${S.escapeHtml(a.title)}</h3>
              <span class="badge badge-soft">${S.escapeHtml(a.audience)}</span>
            </div>
            <p>${S.escapeHtml(a.body)}</p>
            <div class="row-between">
              <small style="color:var(--text-faint);">${S.escapeHtml(a.author)} • ${S.formatDateTime(a.createdAt)}</small>
              <button class="btn btn-ghost btn-xs" data-del-ann="${a.id}">Remove</button>
            </div>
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
      ctx.logAudit('ANNOUNCEMENT', `Broadcast "${title}" to ${audience}.`);
      ctx.save();
      ctx.toast('Announcement broadcasted');
      render(ctx);
    };

    el.querySelectorAll('[data-del-ann]').forEach((b) => {
      b.onclick = () => {
        ctx.state.announcements = ctx.state.announcements.filter((a) => a.id !== b.dataset.delAnn);
        ctx.save();
        render(ctx);
      };
    });
  }

  function renderAudit(el, ctx) {
    el.innerHTML = `
      <div class="surface-card">
        <h3>Immutable Audit Trail (${ctx.state.auditLogs.length})</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>
              ${ctx.state.auditLogs.map((l) => `
                <tr>
                  <td><small>${S.formatDateTime(l.createdAt)}</small></td>
                  <td><strong>${S.escapeHtml(l.actor)}</strong></td>
                  <td><span class="badge badge-soft">${S.escapeHtml(l.action)}</span></td>
                  <td>${S.escapeHtml(l.detail)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  return { render };
})();
