/* =====================================================================
   Campus Rider — Admin Operations & Customer Care Module
   NO graphs, NO charts, NO complex tables — simple stat cards, clean lists,
   search bars, filters, and individual detail pages.
   ===================================================================== */

window.CRAdminOps = (() => {
  'use strict';
  const S = window.CRSecurity;
  const D = window.CRData;
  const RBAC = window.CRRBAC;

  let cmpSearch = '';
  let cmpStatusFilter = 'ALL';
  let cmpCatFilter = 'ALL';
  let cmpAssignFilter = 'ALL';
  let selectedComplaintId = null;
  let rideSearch = '';
  let rideStatusFilter = 'ALL';
  let selectedRideId = null;

  function statusBadgeClass(status) {
    if (status === 'Resolved' || status === 'Closed' || status === 'COMPLETED' || status === 'RESOLVED' || status === 'SETTLED') return 'badge-purple';
    if (status === 'Escalated' || status === 'ACTIVE' || status === 'PENDING') return 'badge-invert';
    if (status === 'Under Review' || status === 'Awaiting Response' || status === 'RECOMMENDED') return 'badge-soft';
    return 'badge-outline';
  }

  function setComplaintFilter(opts = {}) {
    if (opts.category !== undefined) cmpCatFilter = opts.category;
    if (opts.status !== undefined) cmpStatusFilter = opts.status;
    if (opts.resetDetail) selectedComplaintId = null;
  }

  function ensureComplaintArrays(c) {
    if (!Array.isArray(c.replies)) c.replies = [];
    if (!Array.isArray(c.internalNotes)) c.internalNotes = [];
    if (!Array.isArray(c.history)) c.history = [];
    if (!Array.isArray(c.attachments)) c.attachments = [];
  }

  function addHistory(c, action, actorName) {
    ensureComplaintArrays(c);
    c.history.unshift({ action, actor: actorName, createdAt: Date.now() });
    c.updatedAt = Date.now();
  }

  function renderComplaints(el, ctx, options = {}) {
    const gate = RBAC.requirePermission(ctx.state, ctx.user, 'complaints.manage', 'Customer Care & Complaints');
    if (!gate.ok) { el.innerHTML = `<div class="empty-state"><strong>Access Restricted</strong><p>${S.escapeHtml(gate.error)}</p></div>`; return; }

    const lockedCat = options.lockedCategory || '';
    const titleLabel = options.title || 'Customer Care & Complaints';
    const admins = ctx.state.users.filter((u) => RBAC.isAdmin(u) && u.status === 'ACTIVE');

    if (selectedComplaintId) {
      const c = (ctx.state.complaints || []).find((x) => x.id === selectedComplaintId);
      if (c) {
        renderComplaintDetail(el, ctx, c, admins, titleLabel, options);
        return;
      }
      selectedComplaintId = null;
    }

    const q = cmpSearch.trim().toLowerCase();
    const effectiveCat = lockedCat || cmpCatFilter;
    const all = ctx.state.complaints || [];
    const list = all.filter((c) => {
      if (effectiveCat !== 'ALL' && c.category !== effectiveCat) return false;
      if (cmpStatusFilter !== 'ALL' && c.status !== cmpStatusFilter) return false;
      if (cmpAssignFilter === 'UNASSIGNED' && c.assignedAdminId) return false;
      if (cmpAssignFilter !== 'ALL' && cmpAssignFilter !== 'UNASSIGNED' && c.assignedAdminId !== cmpAssignFilter) return false;
      if (q) {
        const hay = `${c.refNumber || ''} ${c.subject || ''} ${c.userName || ''} ${c.driverName || ''} ${c.tripId || ''} ${c.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));

    const openCount = all.filter((c) => !['Resolved', 'Closed'].includes(c.status) && (!lockedCat || c.category === lockedCat)).length;
    const escCount = all.filter((c) => c.status === 'Escalated' && (!lockedCat || c.category === lockedCat)).length;

    el.innerHTML = `
      <div class="kpi-grid compact">
        <div class="kpi-card"><small>Open Tickets</small><strong>${openCount}</strong><span>Needs follow-up</span></div>
        <div class="kpi-card"><small>Escalated</small><strong>${escCount}</strong><span>Priority attention</span></div>
        <div class="kpi-card"><small>Showing</small><strong>${list.length}</strong><span>${lockedCat || 'All categories'}</span></div>
      </div>

      <div class="surface-card">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <h3>${S.escapeHtml(titleLabel)}</h3>
          <button type="button" class="btn btn-primary btn-sm" id="cc-new-btn">+ Log New Case</button>
        </div>
        <div class="admin-filter-bar">
          <input id="cc-search" class="admin-search" type="text" placeholder="Search ref #, subject, student, driver, ride ID…" value="${S.escapeHtml(cmpSearch)}" />
          ${!lockedCat ? `
            <select id="cc-cat-filter" class="admin-select">
              <option value="ALL">All Categories</option>
              ${D.COMPLAINT_CATEGORIES.map((cat) => `<option value="${S.escapeHtml(cat)}" ${cmpCatFilter === cat ? 'selected' : ''}>${S.escapeHtml(cat)}</option>`).join('')}
            </select>
          ` : ''}
          <select id="cc-assign-filter" class="admin-select">
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED" ${cmpAssignFilter === 'UNASSIGNED' ? 'selected' : ''}>Unassigned</option>
            ${admins.map((a) => `<option value="${a.id}" ${cmpAssignFilter === a.id ? 'selected' : ''}>${S.escapeHtml(a.name)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-pills">
          <button type="button" class="pill ${cmpStatusFilter === 'ALL' ? 'active' : ''}" data-cc-status="ALL">All</button>
          ${D.COMPLAINT_STATUSES.map((st) => `<button type="button" class="pill ${cmpStatusFilter === st ? 'active' : ''}" data-cc-status="${S.escapeHtml(st)}">${S.escapeHtml(st)}</button>`).join('')}
        </div>
      </div>

      <div class="admin-list">
        ${list.map((c) => `
          <button type="button" class="admin-list-card" data-open-cmp="${c.id}">
            <div class="row-between" style="width:100%;">
              <div class="row-gap" style="gap:6px;flex-wrap:wrap;">
                <span class="badge badge-dark">${S.escapeHtml(c.refNumber || c.id)}</span>
                <span class="badge badge-soft">${S.escapeHtml(c.category || 'Trip Issue')}</span>
              </div>
              <span class="badge ${statusBadgeClass(c.status)}">${S.escapeHtml(c.status)}</span>
            </div>
            <strong>${S.escapeHtml(c.subject)}</strong>
            <div class="admin-list-meta">
              <span>${S.escapeHtml(c.userName || 'Unknown')}${c.driverName ? ` • Driver: ${S.escapeHtml(c.driverName)}` : ''}${c.tripId ? ` • Ride: ${S.escapeHtml(c.tripId)}` : ''}</span>
              <span>${c.assignedAdminName ? `Assigned: ${S.escapeHtml(c.assignedAdminName)}` : 'Unassigned'} • ${S.formatDateTime(c.updatedAt || c.createdAt)}</span>
            </div>
          </button>
        `).join('') || `<div class="empty-state"><strong>No matching cases</strong><p>Try clearing filters or log a new customer care case.</p></div>`}
      </div>
    `;

    const sIn = document.getElementById('cc-search');
    sIn.oninput = (e) => {
      cmpSearch = e.target.value;
      const pos = sIn.selectionStart;
      renderComplaints(el, ctx, options);
      const next = document.getElementById('cc-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
    document.getElementById('cc-cat-filter')?.addEventListener('change', (e) => { cmpCatFilter = e.target.value; renderComplaints(el, ctx, options); });
    document.getElementById('cc-assign-filter')?.addEventListener('change', (e) => { cmpAssignFilter = e.target.value; renderComplaints(el, ctx, options); });
    el.querySelectorAll('[data-cc-status]').forEach((b) => {
      b.onclick = () => { cmpStatusFilter = b.dataset.ccStatus; renderComplaints(el, ctx, options); };
    });
    el.querySelectorAll('[data-open-cmp]').forEach((b) => {
      b.onclick = () => { selectedComplaintId = b.dataset.openCmp; renderComplaints(el, ctx, options); };
    });
    document.getElementById('cc-new-btn').onclick = () => openNewComplaintAdminModal(ctx, lockedCat, () => renderComplaints(el, ctx, options));
  }

  function renderComplaintDetail(el, ctx, c, admins, backLabel, options) {
    ensureComplaintArrays(c);
    const student = c.userId ? ctx.state.users.find((u) => u.id === c.userId) : null;
    const driver = c.driverId ? ctx.state.users.find((u) => u.id === c.driverId) : null;

    el.innerHTML = `
      <div class="row-between">
        <button type="button" class="btn btn-secondary btn-sm" id="cc-back-list">← Back to ${S.escapeHtml(backLabel)}</button>
        <span class="badge ${statusBadgeClass(c.status)}">${S.escapeHtml(c.status)}</span>
      </div>

      <div class="surface-card">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <div>
            <span class="badge badge-dark">${S.escapeHtml(c.refNumber || c.id)}</span>
            <span class="badge badge-soft" style="margin-left:6px;">${S.escapeHtml(c.category || 'Trip Issue')}</span>
            <h3 style="margin-top:8px;">${S.escapeHtml(c.subject)}</h3>
          </div>
          <small style="color:var(--text-faint);">Opened ${S.formatDateTime(c.createdAt)}</small>
        </div>
        <p style="margin:0;">${S.escapeHtml(c.details)}</p>
        ${c.attachments.length ? `
          <div class="row-gap" style="flex-wrap:wrap;">
            ${c.attachments.map((src) => {
              const safe = S.safeImageSrc(src);
              return safe ? `<img src="${S.escapeHtml(safe)}" alt="Complaint attachment" style="max-width:220px;border-radius:12px;border:1px solid var(--border);" />` : '';
            }).join('')}
          </div>
        ` : ''}

        <div class="admin-detail-grid">
          <div class="admin-detail-box">
            <small>Student / Reporter</small>
            <strong>${S.escapeHtml(c.userName || student?.name || '—')}</strong>
            <span>${S.formatPhone(c.userPhone || student?.phone || '')}</span>
          </div>
          <div class="admin-detail-box">
            <small>Driver</small>
            <strong>${S.escapeHtml(c.driverName || driver?.name || 'Not specified')}</strong>
            <span>${c.driverPhone || driver?.phone ? S.formatPhone(c.driverPhone || driver?.phone) : '—'}</span>
          </div>
          <div class="admin-detail-box">
            <small>Related Ride ID</small>
            <strong>${S.escapeHtml(c.tripId || 'None')}</strong>
            <span>${c.tripId ? 'Campus Ride Reference' : 'General ticket'}</span>
          </div>
          <div class="admin-detail-box">
            <small>Assigned Admin</small>
            <strong>${S.escapeHtml(c.assignedAdminName || 'Unassigned')}</strong>
            <span>Current owner</span>
          </div>
        </div>
      </div>

      <div class="surface-card">
        <h3>Workflow Controls</h3>
        <div class="admin-filter-bar">
          <select id="cc-assign-select" class="admin-select">
            <option value="">Unassigned</option>
            ${admins.map((a) => `<option value="${a.id}" ${c.assignedAdminId === a.id ? 'selected' : ''}>${S.escapeHtml(a.name)} (${RBAC.roleLabel(a)})</option>`).join('')}
          </select>
          <button type="button" class="btn btn-secondary btn-sm" id="cc-save-assign">Assign Admin</button>
        </div>
        <div class="row-gap" style="flex-wrap:wrap;">
          ${D.COMPLAINT_STATUSES.map((st) => `
            <button type="button" class="btn ${c.status === st ? 'btn-primary' : st === 'Escalated' ? 'btn-danger-inverted' : 'btn-outline-purple'} btn-xs" data-set-cstatus="${S.escapeHtml(st)}">${S.escapeHtml(st)}</button>
          `).join('')}
        </div>
      </div>

      <div class="grid-2" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));">
        <div class="surface-card">
          <h3>Public Replies (${c.replies.length})</h3>
          <div class="form-stack" style="gap:8px;">
            ${c.replies.map((r) => `
              <div class="admin-note-item public">
                <div class="row-between"><strong>${S.escapeHtml(r.author)}</strong><small>${S.formatDateTime(r.createdAt)}</small></div>
                <p style="margin:4px 0 0;">${S.escapeHtml(r.message)}</p>
              </div>
            `).join('') || `<small style="color:var(--text-faint);">No replies sent yet.</small>`}
          </div>
          <form id="cc-reply-form" class="form-stack" style="margin-top:8px;">
            <textarea id="cc-reply-input" required placeholder="Write a reply visible to the student/driver…"></textarea>
            <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;">Send Reply</button>
          </form>
        </div>

        <div class="surface-card">
          <h3>Private Internal Notes (${c.internalNotes.length})</h3>
          <div class="form-stack" style="gap:8px;">
            ${c.internalNotes.map((n) => `
              <div class="admin-note-item private">
                <div class="row-between"><strong>${S.escapeHtml(n.author)} • Internal</strong><small>${S.formatDateTime(n.createdAt)}</small></div>
                <p style="margin:4px 0 0;">${S.escapeHtml(n.message)}</p>
              </div>
            `).join('') || `<small style="color:var(--text-faint);">No internal notes yet. Only admins can see these.</small>`}
          </div>
          <form id="cc-note-form" class="form-stack" style="margin-top:8px;">
            <textarea id="cc-note-input" required placeholder="Add a private admin-only note…"></textarea>
            <button type="submit" class="btn btn-secondary btn-sm" style="align-self:flex-start;">Save Internal Note</button>
          </form>
        </div>
      </div>

      <div class="surface-card">
        <h3>Complaint History Timeline</h3>
        <div class="form-stack" style="gap:8px;">
          ${c.history.map((h) => `
            <div class="admin-timeline-row">
              <strong>${S.escapeHtml(h.action)}</strong>
              <small>${S.escapeHtml(h.actor)} • ${S.formatDateTime(h.createdAt)}</small>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('cc-back-list').onclick = () => { selectedComplaintId = null; renderComplaints(el, ctx, options); };

    document.getElementById('cc-save-assign').onclick = () => {
      const targetId = document.getElementById('cc-assign-select').value;
      const target = admins.find((a) => a.id === targetId);
      c.assignedAdminId = target ? target.id : '';
      c.assignedAdminName = target ? target.name : '';
      addHistory(c, target ? `Assigned to ${target.name}` : 'Unassigned case', ctx.user.name);
      RBAC.appendAudit(ctx.state, ctx.user, 'COMPLAINT_ASSIGNED', `Assigned ${c.refNumber} to ${c.assignedAdminName || 'Unassigned'}.`, c.id);
      ctx.save();
      ctx.toast('Assignment updated');
      renderComplaintDetail(el, ctx, c, admins, backLabel, options);
    };

    el.querySelectorAll('[data-set-cstatus]').forEach((b) => {
      b.onclick = () => {
        const nextStatus = b.dataset.setCstatus;
        if (c.status === nextStatus) return;
        c.status = nextStatus;
        addHistory(c, `Status changed to ${nextStatus}`, ctx.user.name);
        RBAC.appendAudit(ctx.state, ctx.user, 'COMPLAINT_STATUS', `Set ${c.refNumber} status to ${nextStatus}.`, c.id);
        if (c.userId && ctx.pushNotification) {
          ctx.pushNotification(c.userId, c.userRole || 'RIDER', 'SUPPORT', `Ticket ${c.refNumber}: ${nextStatus}`, c.subject, c.id);
        }
        ctx.save();
        ctx.toast(`Status updated to ${nextStatus}`);
        renderComplaintDetail(el, ctx, c, admins, backLabel, options);
      };
    });

    document.getElementById('cc-reply-form').onsubmit = (e) => {
      e.preventDefault();
      const message = document.getElementById('cc-reply-input').value.trim();
      if (!message) return;
      c.replies.push({ id: S.uid('rep'), author: ctx.user.name, role: RBAC.roleLabel(ctx.user), message, createdAt: Date.now() });
      addHistory(c, 'Sent public reply to reporter', ctx.user.name);
      if (c.status === 'New') c.status = 'Awaiting Response';
      if (c.userId && ctx.pushNotification) {
        ctx.pushNotification(c.userId, c.userRole || 'RIDER', 'SUPPORT', `Reply on ${c.refNumber}`, message, c.id);
      }
      RBAC.appendAudit(ctx.state, ctx.user, 'COMPLAINT_REPLY', `Replied to ${c.refNumber}.`, c.id);
      ctx.save();
      ctx.toast('Reply sent');
      renderComplaintDetail(el, ctx, c, admins, backLabel, options);
    };

    document.getElementById('cc-note-form').onsubmit = (e) => {
      e.preventDefault();
      const message = document.getElementById('cc-note-input').value.trim();
      if (!message) return;
      c.internalNotes.unshift({ id: S.uid('note'), author: ctx.user.name, message, createdAt: Date.now() });
      addHistory(c, 'Added private internal note', ctx.user.name);
      RBAC.appendAudit(ctx.state, ctx.user, 'COMPLAINT_NOTE', `Added internal note on ${c.refNumber}.`, c.id);
      ctx.save();
      ctx.toast('Internal note saved');
      renderComplaintDetail(el, ctx, c, admins, backLabel, options);
    };
  }

  function openNewComplaintAdminModal(ctx, lockedCat, onDone) {
    ctx.openModal(`
      <h3>Log Customer Care Case</h3>
      <form id="adm-new-cmp-form" class="form-stack">
        <div class="grid-2">
          <div class="field"><label>Category</label>
            <select id="adm-cmp-cat">
              ${D.COMPLAINT_CATEGORIES.map((cat) => `<option value="${S.escapeHtml(cat)}" ${lockedCat === cat ? 'selected' : ''}>${S.escapeHtml(cat)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Related Ride ID (optional)</label><input id="adm-cmp-trip" placeholder="e.g. trp_1001" /></div>
        </div>
        <div class="field"><label>Reporter Name</label><input id="adm-cmp-user" required placeholder="Student or Driver name" /></div>
        <div class="field"><label>Subject</label><input id="adm-cmp-subj" required placeholder="Short title" /></div>
        <div class="field"><label>Description</label><textarea id="adm-cmp-desc" required placeholder="Full complaint or support details…"></textarea></div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Create Case</button>
        </div>
      </form>
    `);
    document.getElementById('adm-new-cmp-form').onsubmit = (e) => {
      e.preventDefault();
      const refNumber = `CMP-${1001 + (ctx.state.complaints || []).length}`;
      const rec = {
        id: S.uid('cmp'),
        refNumber,
        category: document.getElementById('adm-cmp-cat').value,
        userId: '',
        userName: document.getElementById('adm-cmp-user').value.trim(),
        userPhone: '',
        userRole: 'RIDER',
        driverId: '',
        driverName: '',
        driverPhone: '',
        tripId: document.getElementById('adm-cmp-trip').value.trim(),
        subject: document.getElementById('adm-cmp-subj').value.trim(),
        details: document.getElementById('adm-cmp-desc').value.trim(),
        attachments: [],
        assignedAdminId: ctx.user.id,
        assignedAdminName: ctx.user.name,
        status: 'New',
        replies: [],
        internalNotes: [],
        history: [{ action: `Logged by ${ctx.user.name} (New)`, actor: ctx.user.name, createdAt: Date.now() }],
        adminNote: '',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      ctx.state.complaints.unshift(rec);
      RBAC.appendAudit(ctx.state, ctx.user, 'COMPLAINT_CREATED', `Logged case ${refNumber} (${rec.category}).`, rec.id);
      ctx.save();
      ctx.closeModal();
      ctx.toast(`Created ${refNumber}`);
      if (onDone) onDone();
    };
  }

  function renderRidesMonitor(el, ctx) {
    const gate = RBAC.requirePermission(ctx.state, ctx.user, 'rides.monitor', 'Ride Monitoring');
    if (!gate.ok) { el.innerHTML = `<div class="empty-state"><strong>Access Restricted</strong><p>${S.escapeHtml(gate.error)}</p></div>`; return; }

    if (selectedRideId) {
      const t = (ctx.state.trips || []).find((x) => x.id === selectedRideId);
      if (t) {
        const showFinance = RBAC.hasPermission(ctx.user, 'finance.view');
        el.innerHTML = `
          <button type="button" class="btn btn-secondary btn-sm" id="ride-back-btn">← Back to Rides</button>
          <div class="surface-card">
            <div class="row-between">
              <h3>Ride ${S.escapeHtml(t.id)}</h3>
              <span class="badge ${statusBadgeClass(t.status)}">${S.escapeHtml(t.status)}</span>
            </div>
            <div class="admin-detail-grid">
              <div class="admin-detail-box"><small>Student</small><strong>${S.escapeHtml(t.riderName || '—')}</strong></div>
              <div class="admin-detail-box"><small>Driver</small><strong>${S.escapeHtml(t.driverName || 'Unassigned')}</strong></div>
              <div class="admin-detail-box"><small>Pickup</small><strong>${S.escapeHtml(t.pickupName || '—')}</strong></div>
              <div class="admin-detail-box"><small>Destination</small><strong>${S.escapeHtml(t.dropoffName || '—')}</strong></div>
              <div class="admin-detail-box"><small>Vehicle</small><strong>${S.escapeHtml(t.vehicleType || 'KEKE')}</strong></div>
              <div class="admin-detail-box"><small>Distance / Time</small><strong>${t.distanceKm || 0} km • ${t.durationMin || 0} min</strong></div>
              ${showFinance ? `
                <div class="admin-detail-box"><small>Fare</small><strong>${S.formatNgn(t.fareNgn)}</strong></div>
                <div class="admin-detail-box"><small>Commission / Net</small><strong>${S.formatNgn(t.commissionNgn)} / ${S.formatNgn(t.driverEarnNgn)}</strong></div>
              ` : ''}
            </div>
            ${t.cancelReason ? `<div class="inline-alert">Cancel reason: ${S.escapeHtml(t.cancelReason)}</div>` : ''}
          </div>
        `;
        document.getElementById('ride-back-btn').onclick = () => { selectedRideId = null; renderRidesMonitor(el, ctx); };
        return;
      }
      selectedRideId = null;
    }

    const q = rideSearch.trim().toLowerCase();
    const list = (ctx.state.trips || []).filter((t) => {
      if (rideStatusFilter === 'ACTIVE' && !['SEARCHING', 'ACCEPTED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(t.status)) return false;
      if (['COMPLETED', 'CANCELLED'].includes(rideStatusFilter) && t.status !== rideStatusFilter) return false;
      if (q) {
        const hay = `${t.id} ${t.riderName || ''} ${t.driverName || ''} ${t.pickupName || ''} ${t.dropoffName || ''} ${t.vehicleType || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    el.innerHTML = `
      <div class="surface-card">
        <div class="admin-filter-bar">
          <input id="ride-search-input" class="admin-search" placeholder="Search ride ID, student, driver, route…" value="${S.escapeHtml(rideSearch)}" />
          <div class="filter-pills">
            ${[['ALL', 'All'], ['ACTIVE', 'Active'], ['COMPLETED', 'Completed'], ['CANCELLED', 'Cancelled']].map(([k, l]) =>
              `<button type="button" class="pill ${rideStatusFilter === k ? 'active' : ''}" data-rfilter="${k}">${l}</button>`
            ).join('')}
          </div>
        </div>
      </div>
      <div class="admin-list">
        ${list.map((t) => `
          <button type="button" class="admin-list-card" data-open-ride="${t.id}">
            <div class="row-between" style="width:100%;">
              <strong>${S.escapeHtml(t.id)} • ${S.escapeHtml(t.vehicleType)}</strong>
              <span class="badge ${statusBadgeClass(t.status)}">${S.escapeHtml(t.status)}</span>
            </div>
            <div>${S.escapeHtml(t.pickupName)} → ${S.escapeHtml(t.dropoffName)}</div>
            <div class="admin-list-meta">
              <span>Student: ${S.escapeHtml(t.riderName || '—')} • Driver: ${S.escapeHtml(t.driverName || 'Unassigned')}</span>
              <span>${S.formatDateTime(t.createdAt)}</span>
            </div>
          </button>
        `).join('') || `<div class="empty-state"><strong>No rides match this filter</strong></div>`}
      </div>
    `;

    const sIn = document.getElementById('ride-search-input');
    sIn.oninput = (e) => {
      rideSearch = e.target.value;
      const pos = sIn.selectionStart;
      renderRidesMonitor(el, ctx);
      const next = document.getElementById('ride-search-input');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
    el.querySelectorAll('[data-rfilter]').forEach((b) => { b.onclick = () => { rideStatusFilter = b.dataset.rfilter; renderRidesMonitor(el, ctx); }; });
    el.querySelectorAll('[data-open-ride]').forEach((b) => { b.onclick = () => { selectedRideId = b.dataset.openRide; renderRidesMonitor(el, ctx); }; });
  }

  function renderSafetyIncidents(el, ctx) {
    const gate = RBAC.requirePermission(ctx.state, ctx.user, 'safety.manage', 'Safety Incidents');
    if (!gate.ok) { el.innerHTML = `<div class="empty-state"><strong>Access Restricted</strong><p>${S.escapeHtml(gate.error)}</p></div>`; return; }

    const incidents = ctx.state.emergencyIncidents || [];
    el.innerHTML = `
      <div class="admin-list">
        ${incidents.map((inc) => `
          <div class="surface-card ${inc.status === 'ACTIVE' ? 'sos-admin-banner' : ''}">
            <div class="row-between">
              <div>
                <span class="badge badge-invert">${S.escapeHtml(inc.refNumber || inc.id)}</span>
                <h3 style="margin-top:6px;">${S.escapeHtml(inc.userName)} (${S.escapeHtml(inc.userRole)})</h3>
              </div>
              <span class="badge ${inc.status === 'ACTIVE' ? 'badge-invert' : 'badge-purple'}">${S.escapeHtml(inc.status)}</span>
            </div>
            <p style="margin:0;">${S.escapeHtml(inc.note)}</p>
            <small style="color:var(--text-faint);">Phone: ${S.formatPhone(inc.userPhone)} • Source: ${S.escapeHtml(inc.locationSource)} • ${S.formatDateTime(inc.createdAt)}</small>
            ${inc.adminResponse ? `<div class="inline-alert">Admin response: ${S.escapeHtml(inc.adminResponse)}</div>` : ''}
            <div class="row-gap" style="flex-wrap:wrap;">
              <a class="btn btn-outline-purple btn-xs" href="${S.googleMapsUrl(inc.lat, inc.lng)}" target="_blank" rel="noopener noreferrer">Open Map ↗</a>
              <a class="btn btn-secondary btn-xs" href="tel:${S.escapeHtml(S.normalizePhone(inc.userPhone))}">Call User</a>
              ${inc.status === 'ACTIVE' ? `<button type="button" class="btn btn-primary btn-xs" data-resolve-sos="${inc.id}">Mark Resolved</button>` : ''}
            </div>
          </div>
        `).join('') || `<div class="empty-state"><strong>No SOS incidents active</strong><p>All campus rides are currently clear.</p></div>`}
      </div>
    `;
    el.querySelectorAll('[data-resolve-sos]').forEach((b) => {
      b.onclick = () => {
        const inc = incidents.find((x) => x.id === b.dataset.resolveSos);
        if (!inc) return;
        ctx.openModal(`
          <h3>Resolve Safety Incident ${S.escapeHtml(inc.refNumber || inc.id)}</h3>
          <form id="sos-resolve-form" class="form-stack">
            <div class="field"><label>Response Note *</label><textarea id="sos-resp-note" required placeholder="Document actions taken and outcome…"></textarea></div>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Resolved</button>
          </form>
        `);
        document.getElementById('sos-resolve-form').onsubmit = (e) => {
          e.preventDefault();
          inc.status = 'RESOLVED';
          inc.adminResponse = document.getElementById('sos-resp-note').value.trim();
          inc.resolvedBy = ctx.user.name;
          inc.resolvedAt = Date.now();
          RBAC.appendAudit(ctx.state, ctx.user, 'SOS_RESOLVED', `Resolved ${inc.refNumber || inc.id}: ${inc.adminResponse}`, inc.id);
          ctx.save();
          ctx.closeModal();
          ctx.toast('SOS incident resolved');
          renderSafetyIncidents(el, ctx);
        };
      };
    });
  }

  function renderRefunds(el, ctx) {
    const gate = RBAC.requirePermission(ctx.state, ctx.user, 'refunds.review', 'Refund Request Review');
    if (!gate.ok) { el.innerHTML = `<div class="empty-state"><strong>Access Restricted</strong><p>${S.escapeHtml(gate.error)}</p></div>`; return; }

    const canSettle = RBAC.hasPermission(ctx.user, 'refunds.settle');
    const reqs = ctx.state.refundRequests || [];

    el.innerHTML = `
      <div class="admin-list">
        ${reqs.map((r) => `
          <div class="surface-card">
            <div class="row-between">
              <div>
                <span class="badge badge-dark">${S.escapeHtml(r.refNumber || r.id)}</span>
                <strong style="margin-left:6px;">${S.escapeHtml(r.userName)}</strong>
              </div>
              <span class="badge ${statusBadgeClass(r.status)}">${S.escapeHtml(r.status)}</span>
            </div>
            <div class="row-between" style="font-size:0.86rem;">
              <span>Ride: <strong>${S.escapeHtml(r.tripId || '—')}</strong></span>
              <strong>${S.formatNgn(r.amountNgn)}</strong>
            </div>
            <p style="margin:0;">${S.escapeHtml(r.reason)}</p>
            ${r.adminNote ? `<small style="color:var(--text-faint);">Review note: ${S.escapeHtml(r.adminNote)} (${S.escapeHtml(r.updatedBy || '')})</small>` : ''}
            <div class="row-gap" style="flex-wrap:wrap;">
              ${r.status !== 'SETTLED' && r.status !== 'REJECTED' ? `
                <button type="button" class="btn btn-outline-purple btn-xs" data-ref-act="${r.id}:RECOMMENDED">Recommend Refund</button>
                <button type="button" class="btn btn-secondary btn-xs" data-ref-act="${r.id}:REJECTED">Reject</button>
              ` : ''}
              ${canSettle && r.status !== 'SETTLED' ? `<button type="button" class="btn btn-primary btn-xs" data-ref-act="${r.id}:SETTLED">Approve &amp; Settle (Main Admin)</button>` : ''}
            </div>
          </div>
        `).join('') || `<div class="empty-state"><strong>No refund requests</strong></div>`}
      </div>
    `;

    el.querySelectorAll('[data-ref-act]').forEach((b) => {
      b.onclick = () => {
        const [id, decision] = b.dataset.refAct.split(':');
        const res = RBAC.settleRefund(ctx.state, ctx.user, id, decision, `Reviewed by ${RBAC.roleLabel(ctx.user)}`);
        if (!res.ok) return ctx.toast(res.error);
        ctx.save();
        ctx.toast(`Refund marked ${decision}`);
        renderRefunds(el, ctx);
      };
    });
  }

  return {
    setComplaintFilter,
    renderComplaints,
    renderRidesMonitor,
    renderSafetyIncidents,
    renderRefunds
  };
})();
