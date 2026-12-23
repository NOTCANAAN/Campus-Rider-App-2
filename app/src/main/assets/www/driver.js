/* =====================================================================
   Campus Rider — Complete 5-Tab Driver Dashboard & Dispatch Engine
   Tabs: Home • Rides • Earnings (Wallet & Commission) • Alerts • Profile
   Includes: Incoming request notifications, Accept/Decline, Active ride,
   Arrived, 4-digit PIN Start Trip, Complete Trip, History, Wallet,
   Vehicle details, Document verification, Driver SOS & Support/Complaints
   ===================================================================== */

window.CRDriver = (() => {
  'use strict';
  const S = window.CRSecurity;
  const D = window.CRData;
  const M = window.CRMap;
  const Safety = window.CRSafety;

  let historyFilter = 'ALL'; // ALL | TODAY | WEEK | COMPLETED | CANCELLED

  function getTimeoutMs(state) {
    const sec = Number(state?.platformSettings?.requestTimeoutSec || 30);
    return Math.max(10, Math.min(120, sec)) * 1000;
  }

  function isDriverEligibleForTrip(driver, trip, busyIds) {
    if (!D.isDriverAvailable(driver, busyIds)) return false;
    const declined = Array.isArray(trip.declinedDriverIds) ? trip.declinedDriverIds : [];
    if (declined.includes(driver.id)) return false;
    if (trip.vehicleType !== 'PARCEL' && driver.vehicleType !== trip.vehicleType) return false;
    return true;
  }

  function findNextEligibleDriver(state, trip) {
    const busyIds = D.getBusyDriverIds(state.trips);
    const pickup = (state.locations || []).find((l) => l.id === trip.pickupId);
    const candidates = (state.users || []).filter((u) => isDriverEligibleForTrip(u, trip, busyIds));
    if (!candidates.length) return null;
    if (trip.preferredDriverId) {
      const pref = candidates.find((c) => c.id === trip.preferredDriverId);
      if (pref) return pref;
    }
    if (pickup) {
      candidates.sort((a, b) =>
        S.haversineKm(a.lat, a.lng, pickup.lat, pickup.lng) - S.haversineKm(b.lat, b.lng, pickup.lat, pickup.lng)
      );
    }
    return candidates[0];
  }

  function offerNextEligibleDriver(state, trip, now = Date.now()) {
    if (!trip || trip.status !== 'SEARCHING' || trip.driverId) return null;
    const next = findNextEligibleDriver(state, trip);
    if (next) {
      trip.offerDriverId = next.id;
      trip.offerExpiresAt = now + getTimeoutMs(state);
      return next;
    }
    trip.offerDriverId = null;
    trip.offerExpiresAt = null;
    return null;
  }

  function getActiveDriverTrip(state, driverId) {
    return (state.trips || []).find(
      (t) => t.driverId === driverId && ['ACCEPTED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(t.status)
    ) || null;
  }

  function acceptTrip(state, driver, tripId, now = Date.now()) {
    if (!driver || driver.role !== 'DRIVER') return { ok: false, error: 'Driver account required.' };
    if (driver.status !== 'ACTIVE' || driver.driverFlagged) return { ok: false, error: 'Account is suspended or flagged.' };
    if (!driver.driverVerified) return { ok: false, error: 'Your driver documents must be verified before accepting rides.' };
    if (!driver.isOnline) return { ok: false, error: 'Go online to accept ride requests.' };
    if (getActiveDriverTrip(state, driver.id)) return { ok: false, error: 'Finish your current active ride first.' };

    const trip = (state.trips || []).find((t) => t.id === tripId);
    if (!trip) return { ok: false, error: 'Ride request not found.' };
    if (trip.status !== 'SEARCHING' || trip.driverId) {
      return { ok: false, error: 'This ride has already been accepted by another driver.' };
    }
    if (trip.vehicleType !== 'PARCEL' && driver.vehicleType !== trip.vehicleType) {
      return { ok: false, error: `This request requires a ${trip.vehicleType}.` };
    }

    trip.driverId = driver.id;
    trip.driverName = driver.name;
    trip.status = 'ACCEPTED';
    trip.acceptedAt = now;
    trip.offerDriverId = driver.id;
    trip.offerExpiresAt = null;
    if (!trip.boardingPin) trip.boardingPin = S.generatePin();
    trip.pinVerified = false;
    return { ok: true, trip };
  }

  function declineTrip(state, driver, tripId, now = Date.now()) {
    const trip = (state.trips || []).find((t) => t.id === tripId);
    if (!trip || trip.status !== 'SEARCHING') return { ok: false, error: 'Request no longer available.' };
    if (!Array.isArray(trip.declinedDriverIds)) trip.declinedDriverIds = [];
    if (!trip.declinedDriverIds.includes(driver.id)) trip.declinedDriverIds.push(driver.id);
    const next = offerNextEligibleDriver(state, trip, now);
    return { ok: true, trip, nextDriver: next };
  }

  function markArrived(state, driver, tripId, now = Date.now()) {
    const trip = (state.trips || []).find((t) => t.id === tripId && t.driverId === driver.id);
    if (!trip) return { ok: false, error: 'Active ride not found.' };
    if (!['ACCEPTED', 'ARRIVING'].includes(trip.status)) return { ok: false, error: 'Cannot mark arrived in current status.' };
    trip.status = 'ARRIVED';
    trip.arrivedAt = now;
    return { ok: true, trip };
  }

  function verifyPinAndStart(state, driver, tripId, enteredPin, now = Date.now()) {
    const trip = (state.trips || []).find((t) => t.id === tripId && t.driverId === driver.id);
    if (!trip) return { ok: false, error: 'Active ride not found.' };
    if (!['ARRIVED', 'ACCEPTED', 'ARRIVING'].includes(trip.status)) {
      return { ok: false, error: 'Trip cannot be started right now.' };
    }
    const cleanPin = String(enteredPin || '').trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      return { ok: false, error: 'Enter the 4-digit Ride PIN shown on the student screen.' };
    }
    if (cleanPin !== String(trip.boardingPin || '').trim()) {
      return { ok: false, error: 'Incorrect Ride PIN. Ask the student to confirm their 4-digit PIN.' };
    }
    trip.pinVerified = true;
    trip.status = 'IN_PROGRESS';
    trip.startedAt = now;
    return { ok: true, trip };
  }

  function completeTrip(state, driver, tripId, paymentConfirmed = true, now = Date.now()) {
    const trip = (state.trips || []).find((t) => t.id === tripId && t.driverId === driver.id);
    if (!trip) return { ok: false, error: 'Active ride not found.' };
    if (trip.status !== 'IN_PROGRESS' || !trip.pinVerified) {
      return { ok: false, error: 'Cannot complete a trip before verifying the Ride PIN and starting it.' };
    }
    const pct = Number(trip.commissionPct || state.fares?.[trip.vehicleType]?.commissionPct || state.platformSettings?.commissionPct || 15);
    const split = D.computeCommission(trip.fareNgn, pct);
    trip.commissionPct = split.commissionPct;
    trip.commissionNgn = split.commissionNgn;
    trip.driverEarnNgn = split.driverEarnNgn;
    trip.paymentConfirmed = !!paymentConfirmed;
    trip.status = 'COMPLETED';
    trip.completedAt = now;

    if (!Array.isArray(state.commissions)) state.commissions = [];
    const alreadyLogged = state.commissions.some((c) => c.tripId === trip.id);
    if (!alreadyLogged) {
      const isCash = (trip.paymentMethod || 'Cash') === 'Cash';
      state.commissions.unshift({
        id: S.uid('com'),
        tripId: trip.id,
        driverId: driver.id,
        driverName: driver.name,
        fareNgn: split.fareNgn,
        commissionPct: split.commissionPct,
        commissionNgn: split.commissionNgn,
        driverEarnNgn: split.driverEarnNgn,
        paymentMethod: trip.paymentMethod || 'Cash',
        status: isCash ? 'OWED' : 'SETTLED',
        createdAt: now,
        settledAt: isCash ? null : now
      });
      if (!Array.isArray(state.transactions)) state.transactions = [];
      state.transactions.unshift({
        id: S.uid('tx'),
        tripId: trip.id,
        userId: trip.riderId,
        userName: trip.riderName || 'Student',
        type: 'FARE',
        amountNgn: split.fareNgn,
        status: 'PAID',
        note: `${trip.vehicleType}: ${trip.pickupName} → ${trip.dropoffName}`,
        createdAt: now
      });
      state.transactions.unshift({
        id: S.uid('tx'),
        tripId: trip.id,
        userId: driver.id,
        userName: driver.name,
        type: 'COMMISSION',
        amountNgn: split.commissionNgn,
        status: isCash ? 'OWED' : 'SETTLED',
        note: `${split.commissionPct}% platform commission`,
        createdAt: now
      });
    }

    Safety.expireShareLinksForTrip(state, trip.id);
    return { ok: true, trip, split, duplicatePrevented: alreadyLogged };
  }

  function cancelTrip(state, driver, tripId, reason, now = Date.now()) {
    const trip = (state.trips || []).find((t) => t.id === tripId && t.driverId === driver.id);
    if (!trip) return { ok: false, error: 'Trip not found.' };
    if (['COMPLETED', 'CANCELLED'].includes(trip.status)) return { ok: false, error: 'Trip already ended.' };
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) return { ok: false, error: 'Please provide a cancellation reason.' };
    trip.status = 'CANCELLED';
    trip.cancelReason = cleanReason;
    trip.cancelledBy = 'DRIVER';
    trip.cancelledAt = now;
    Safety.expireShareLinksForTrip(state, trip.id);
    return { ok: true, trip };
  }

  function tickRequests(state, now = Date.now()) {
    let changed = 0;
    (state.trips || []).forEach((trip) => {
      if (trip.status !== 'SEARCHING' || trip.driverId) return;
      if (trip.offerDriverId && trip.offerExpiresAt && now >= trip.offerExpiresAt) {
        if (!Array.isArray(trip.declinedDriverIds)) trip.declinedDriverIds = [];
        if (!trip.declinedDriverIds.includes(trip.offerDriverId)) trip.declinedDriverIds.push(trip.offerDriverId);
        offerNextEligibleDriver(state, trip, now);
        changed++;
      } else if (!trip.offerDriverId) {
        if (offerNextEligibleDriver(state, trip, now)) changed++;
      }
    });
    return changed;
  }

  function computeEarningsSummary(state, driverId, now = Date.now()) {
    const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
    const weekAgo = now - 7 * 24 * 3600 * 1000;
    const completed = (state.trips || []).filter((t) => t.driverId === driverId && t.status === 'COMPLETED');
    const sum = (arr, fn) => arr.reduce((s, t) => s + Number(fn(t) || 0), 0);

    const todayTrips = completed.filter((t) => (t.completedAt || t.createdAt) >= dayStart.getTime());
    const weekTrips = completed.filter((t) => (t.completedAt || t.createdAt) >= weekAgo);
    const commRows = (state.commissions || []).filter((c) => c.driverId === driverId);
    const cashOwed = commRows.filter((c) => c.status === 'OWED').reduce((s, c) => s + Number(c.commissionNgn || 0), 0);
    const cashSettled = commRows.filter((c) => c.status === 'SETTLED').reduce((s, c) => s + Number(c.commissionNgn || 0), 0);
    const withdrawals = (state.withdrawals || []).filter((w) => w.driverId === driverId);
    const withdrawnTotal = withdrawals.filter((w) => w.status !== 'REJECTED').reduce((s, w) => s + Number(w.amountNgn || 0), 0);
    const totalEarnings = sum(completed, (t) => t.driverEarnNgn);
    const grossFares = sum(completed, (t) => t.fareNgn);
    const totalCommission = sum(completed, (t) => t.commissionNgn);
    const walletBalance = Math.max(0, totalEarnings - cashOwed - withdrawnTotal);

    return {
      completedCount: completed.length,
      todayEarnings: sum(todayTrips, (t) => t.driverEarnNgn),
      weekEarnings: sum(weekTrips, (t) => t.driverEarnNgn),
      grossFares,
      totalEarnings,
      totalCommission,
      cashOwed,
      cashSettled,
      walletBalance,
      withdrawals,
      commRows
    };
  }

  function updateNotifBadge(state, driverId) {
    const unread = (state.notifications || []).filter((n) => n.userId === driverId && !n.read).length;
    const badge = document.getElementById('driver-notif-badge');
    if (badge) {
      badge.textContent = String(unread);
      badge.classList.toggle('hidden', unread === 0);
    }
    return unread;
  }

  function renderHome(ctx) {
    const driver = ctx.currentUser();
    if (!driver) return;
    const state = ctx.state;
    const unreadCount = updateNotifBadge(state, driver.id);
    const summary = computeEarningsSummary(state, driver.id);
    const active = getActiveDriverTrip(state, driver.id);

    const toggle = document.getElementById('btn-driver-online-toggle');
    const lbl = document.getElementById('driver-online-label');
    if (toggle && lbl) {
      toggle.classList.toggle('online', !!driver.isOnline);
      toggle.setAttribute('aria-pressed', String(!!driver.isOnline));
      lbl.textContent = driver.isOnline ? 'Online' : 'Offline';
    }
    const pill = document.getElementById('driver-quick-earnings');
    if (pill) pill.textContent = `${S.formatNgn(summary.todayEarnings)} today`;

    const openReqs = (state.trips || []).filter((t) =>
      t.status === 'SEARCHING' && !t.driverId &&
      driver.isOnline && driver.driverVerified && !driver.driverFlagged && driver.status === 'ACTIVE' &&
      (t.vehicleType === 'PARCEL' || t.vehicleType === driver.vehicleType) &&
      !(Array.isArray(t.declinedDriverIds) && t.declinedDriverIds.includes(driver.id))
    );

    M.renderLocations('driver', state.locations, {
      pickupId: active?.pickupId,
      dropoffId: active?.dropoffId
    });
    M.renderDrivers('driver', state.users.filter((u) => u.role === 'DRIVER'), {
      onlyDriverId: driver.id,
      privacyRound: false
    });
    if (active) {
      const p = state.locations.find((l) => l.id === active.pickupId);
      const d = state.locations.find((l) => l.id === active.dropoffId);
      if (p && d) M.drawRoute('driver', p, d, active.vehicleType);
    } else {
      M.clearRoute('driver');
    }

    const panel = document.getElementById('driver-dispatch-panel');
    if (!panel) return;

    const docStatusBadge = driver.driverVerified
      ? `<span class="badge badge-purple">Verified</span>`
      : driver.docStatus === 'PENDING'
        ? `<span class="badge badge-invert">Pending Review</span>`
        : `<span class="badge badge-outline">Unverified</span>`;

    const reqsHtml = openReqs.map((t) => {
      const rider = state.users.find((u) => u.id === t.riderId);
      const secLeft = t.offerExpiresAt ? Math.max(0, Math.ceil((t.offerExpiresAt - Date.now()) / 1000)) : null;
      const pct = Number(t.commissionPct || state.fares?.[t.vehicleType]?.commissionPct || state.platformSettings?.commissionPct || 15);
      const split = D.computeCommission(t.fareNgn, pct);
      return `
        <div class="surface-card req-card">
          <div class="row-between">
            <div class="row-gap" style="gap:8px;">
              <div class="drv-avatar xs">${Safety.avatarHtml(rider, 32)}</div>
              <div>
                <strong style="font-size:0.88rem;">${S.escapeHtml(t.riderName || 'Student')}</strong>
                <div style="font-size:0.72rem;color:var(--text-faint);">${S.escapeHtml(t.vehicleType)} • ${t.distanceKm || 0.8} km</div>
              </div>
            </div>
            ${secLeft !== null ? `<span class="badge badge-invert countdown-pill">${secLeft}s</span>` : `<span class="badge badge-purple">New</span>`}
          </div>
          <div class="req-route">
            <div><strong>Pickup:</strong> ${S.escapeHtml(t.pickupName)}</div>
            <div><strong>Dropoff:</strong> ${S.escapeHtml(t.dropoffName)}</div>
          </div>
          <div class="row-between" style="font-size:0.82rem;">
            <span>Fare: <strong>${S.formatNgn(split.fareNgn)}</strong> (${S.escapeHtml(t.paymentMethod || 'Cash')})</span>
            <span>You earn: <strong>${S.formatNgn(split.driverEarnNgn)}</strong></span>
          </div>
          <div class="grid-2">
            <button type="button" class="btn btn-secondary btn-sm" data-drv-decline="${t.id}">Decline</button>
            <button type="button" class="btn btn-primary btn-sm" data-drv-accept="${t.id}">Accept Ride</button>
          </div>
        </div>
      `;
    }).join('');

    panel.innerHTML = ctx.buildSheetFrame(
      active ? 'Active Ride' : (driver.isOnline ? `Requests (${openReqs.length})` : 'Offline'),
      active ? `${active.pickupName} → ${active.dropoffName}` : `${S.escapeHtml(driver.vehicleType || 'KEKE')} • ${S.escapeHtml(driver.plateNumber || 'Pending')}`,
      active ? active.status.replace('_', ' ') : (driver.isOnline ? 'Live' : 'Offline'),
      `
        <div class="drv-home-header">
          <div class="drv-avatar sm">${Safety.avatarHtml(driver, 40)}</div>
          <div style="flex:1;min-width:0;">
            <div class="row-gap" style="gap:6px;flex-wrap:wrap;">
              <strong>${S.escapeHtml(driver.name)}</strong>
              ${docStatusBadge}
            </div>
            <small style="color:var(--text-faint);">${S.escapeHtml(driver.vehicleModel || driver.vehicleType)} • ${S.escapeHtml(driver.plateNumber || 'Pending')}</small>
          </div>
          <button type="button" class="btn btn-outline-purple btn-xs" id="drv-home-sos">SOS</button>
        </div>

        <div class="drv-kpi-strip">
          <div class="drv-kpi"><small>Today</small><strong>${S.formatNgn(summary.todayEarnings)}</strong></div>
          <div class="drv-kpi"><small>Trips</small><strong>${summary.completedCount}</strong></div>
          <div class="drv-kpi"><small>Rating</small><strong>${Number(driver.rating || 5.0).toFixed(1)}★</strong></div>
          <button type="button" class="drv-kpi clickable" id="drv-kpi-alerts"><small>Alerts</small><strong>${unreadCount}</strong></button>
        </div>

        ${!driver.driverVerified ? `
          <div class="inline-alert">
            Your driver verification is <strong>${S.escapeHtml(driver.docStatus || 'PENDING')}</strong>. Upload your documents in <strong>Profile</strong> and wait for Admin approval before going online.
          </div>
        ` : ''}

        ${active ? `
          <div class="surface-card req-card">
            <div class="row-between">
              <span class="badge badge-purple">${S.escapeHtml(active.status.replace('_', ' '))}</span>
              <strong>${S.formatNgn(active.driverEarnNgn || D.computeCommission(active.fareNgn, 15).driverEarnNgn)} net</strong>
            </div>
            <strong>${S.escapeHtml(active.pickupName)} → ${S.escapeHtml(active.dropoffName)}</strong>
            <p style="margin:0;font-size:0.82rem;color:var(--text-muted);">Student: ${S.escapeHtml(active.riderName || 'Student')}</p>
            <button type="button" class="btn btn-primary btn-sm btn-block" id="drv-open-active-ride">Open Active Ride Screen</button>
          </div>
        ` : driver.isOnline ? (reqsHtml || `<div class="empty-state"><strong>Listening for requests…</strong><p>Incoming ride &amp; parcel jobs will appear here automatically.</p></div>`) : `
          <div class="empty-state">
            <strong>You are offline</strong>
            <p>Tap <strong>Offline</strong> at the top of the map to go online and receive requests.</p>
          </div>
        `}
      `
    );

    ctx.bindSheetDrag('driver');
    document.getElementById('drv-home-sos')?.addEventListener('click', () => Safety.openSafetyCenter(ctx, { activeTrip: active }));
    document.getElementById('drv-kpi-alerts')?.addEventListener('click', () => ctx.switchDriverTab('notifications'));
    document.getElementById('drv-open-active-ride')?.addEventListener('click', () => ctx.switchDriverTab('rides'));

    panel.querySelectorAll('[data-drv-accept]').forEach((b) => {
      b.onclick = () => {
        const res = acceptTrip(state, driver, b.dataset.drvAccept);
        if (!res.ok) return ctx.toast(res.error);
        ctx.pushNotification(res.trip.riderId, 'RIDER', 'RIDE', 'Driver assigned!', `${driver.name} accepted your ${res.trip.vehicleType} request.`, res.trip.id);
        ctx.saveState();
        ctx.toast('Ride accepted!');
        ctx.switchDriverTab('rides');
      };
    });

    panel.querySelectorAll('[data-drv-decline]').forEach((b) => {
      b.onclick = () => {
        const res = declineTrip(state, driver, b.dataset.drvDecline);
        if (!res.ok) return ctx.toast(res.error);
        ctx.saveState();
        ctx.toast(res.nextDriver ? 'Declined — offered to next driver' : 'Request declined');
        renderHome(ctx);
      };
    });
  }

  function renderRides(ctx) {
    const driver = ctx.currentUser();
    const root = document.getElementById('driver-rides-root');
    if (!root || !driver) return;
    const state = ctx.state;
    const active = getActiveDriverTrip(state, driver.id);
    const allMine = (state.trips || []).filter((t) => t.driverId === driver.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
    const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const filtered = allMine.filter((t) => {
      if (historyFilter === 'TODAY') return (t.completedAt || t.createdAt) >= dayStart.getTime();
      if (historyFilter === 'WEEK') return (t.completedAt || t.createdAt) >= weekAgo;
      if (historyFilter === 'COMPLETED') return t.status === 'COMPLETED';
      if (historyFilter === 'CANCELLED') return t.status === 'CANCELLED';
      return true;
    });

    const rider = active ? state.users.find((u) => u.id === active.riderId) : null;
    const riderPhone = rider ? S.normalizePhone(rider.phone) : '';

    root.innerHTML = `
      <div class="account-container">
        <div class="page-header">
          <div><h2>Active Ride &amp; History</h2><p>Step-by-step ride management and completed jobs</p></div>
          <button type="button" class="btn btn-outline-purple btn-xs" id="drv-rides-sos">Emergency SOS</button>
        </div>

        ${active ? `
          <div class="surface-card req-card">
            <div class="row-between">
              <div class="row-gap" style="gap:10px;">
                <div class="drv-avatar sm">${Safety.avatarHtml(rider, 40)}</div>
                <div>
                  <strong>${S.escapeHtml(active.riderName || 'Student')}</strong>
                  <div style="font-size:0.76rem;color:var(--text-faint);">${S.escapeHtml(active.vehicleType)} • ${S.escapeHtml(active.paymentMethod || 'Cash')}</div>
                </div>
              </div>
              <span class="badge badge-purple">${S.escapeHtml(active.status.replace('_', ' '))}</span>
            </div>

            <div class="step-tracker">
              <div class="step-pill ${['ACCEPTED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(active.status) ? 'done' : ''}">1. Accepted</div>
              <div class="step-pill ${['ARRIVED', 'IN_PROGRESS'].includes(active.status) ? 'done' : ''}">2. Arrived</div>
              <div class="step-pill ${active.status === 'IN_PROGRESS' ? 'done' : ''}">3. Start Trip</div>
              <div class="step-pill">4. Complete</div>
            </div>

            <div class="req-route">
              <div><strong>Pickup:</strong> ${S.escapeHtml(active.pickupName)}</div>
              <div><strong>Destination:</strong> ${S.escapeHtml(active.dropoffName)}</div>
              <div><strong>Fare:</strong> ${S.formatNgn(active.fareNgn)} • <strong>Net Earn:</strong> ${S.formatNgn(active.driverEarnNgn || D.computeCommission(active.fareNgn, 15).driverEarnNgn)}</div>
            </div>

            <div class="grid-3">
              ${riderPhone ? `<a class="btn btn-secondary btn-sm" href="tel:${S.escapeHtml(riderPhone)}">Call</a>` : `<button class="btn btn-secondary btn-sm" disabled>Call</button>`}
              <button type="button" class="btn btn-outline-purple btn-sm" id="drv-btn-chat">Chat</button>
              <button type="button" class="btn btn-secondary btn-sm" id="drv-btn-support">Report</button>
            </div>

            ${['ACCEPTED', 'ARRIVING'].includes(active.status) ? `
              <button type="button" class="btn btn-primary btn-block" id="drv-btn-arrived">Mark Arrived at Pickup</button>
            ` : ''}

            ${['ACCEPTED', 'ARRIVING', 'ARRIVED'].includes(active.status) ? `
              <form id="drv-pin-form" class="form-stack" style="gap:8px;padding:12px;border-radius:12px;background:var(--card-2);border:1px solid var(--border);">
                <label for="drv-pin-input" style="font-size:0.82rem;font-weight:700;">Enter Student's 4-Digit Ride PIN to Start Trip</label>
                <div class="row-gap">
                  <input id="drv-pin-input" type="text" inputmode="numeric" maxlength="4" placeholder="e.g. 5924" style="flex:1;letter-spacing:0.25em;font-weight:800;text-align:center;" required />
                  <button type="submit" class="btn btn-primary btn-sm">Start Trip</button>
                </div>
              </form>
            ` : ''}

            ${active.status === 'IN_PROGRESS' ? `
              <button type="button" class="btn btn-primary btn-lg btn-block" id="drv-btn-complete">Complete Trip &amp; Confirm ${S.escapeHtml(active.paymentMethod || 'Cash')}</button>
            ` : `
              <button type="button" class="btn btn-secondary btn-sm btn-block" disabled title="Verify PIN and start trip first">Complete Trip (Locked until trip starts)</button>
            `}

            <button type="button" class="btn btn-danger-inverted btn-sm btn-block" id="drv-btn-cancel-ride">Cancel Ride with Reason</button>
          </div>
        ` : `<div class="surface-card"><p style="margin:0;color:var(--text-muted);">No active ride right now. Open <strong>Home</strong> to accept incoming requests.</p></div>`}

        <div class="surface-card">
          <div class="row-between" style="flex-wrap:wrap;gap:8px;">
            <h3>Ride History (${filtered.length})</h3>
            <div class="filter-pills">
              ${[['ALL', 'All'], ['TODAY', 'Today'], ['WEEK', '7 Days'], ['COMPLETED', 'Completed'], ['CANCELLED', 'Cancelled']].map(([k, l]) =>
                `<button type="button" class="pill ${historyFilter === k ? 'active' : ''}" data-drv-hfilter="${k}">${l}</button>`
              ).join('')}
            </div>
          </div>
          <div class="form-stack" style="gap:8px;">
            ${filtered.map((t) => `
              <div class="drv-history-item">
                <div class="row-between">
                  <strong>${S.escapeHtml(t.pickupName)} → ${S.escapeHtml(t.dropoffName)}</strong>
                  <span class="badge ${t.status === 'COMPLETED' ? 'badge-purple' : t.status === 'CANCELLED' ? 'badge-outline' : 'badge-soft'}">${S.escapeHtml(t.status)}</span>
                </div>
                <div class="row-between" style="font-size:0.8rem;color:var(--text-muted);">
                  <span>${S.escapeHtml(t.vehicleType)} • ${S.escapeHtml(t.riderName || 'Student')} • ${S.formatDateTime(t.completedAt || t.createdAt)}</span>
                  <strong>${t.status === 'COMPLETED' ? `+${S.formatNgn(t.driverEarnNgn)}` : S.formatNgn(t.fareNgn)}</strong>
                </div>
                ${t.cancelReason ? `<small style="color:var(--text-faint);">Reason: ${S.escapeHtml(t.cancelReason)}</small>` : ''}
              </div>
            `).join('') || `<p style="color:var(--text-faint);margin:0;">No rides match this filter.</p>`}
          </div>
        </div>
      </div>
    `;

    document.getElementById('drv-rides-sos').onclick = () => Safety.openSafetyCenter(ctx, { activeTrip: active });
    if (active) {
      document.getElementById('drv-btn-chat')?.addEventListener('click', () => Safety.openChatModal(ctx, active));
      document.getElementById('drv-btn-support')?.addEventListener('click', () => Safety.openReportProblemModal(ctx, active));
      document.getElementById('drv-btn-arrived')?.addEventListener('click', () => {
        const res = markArrived(state, driver, active.id);
        if (!res.ok) return ctx.toast(res.error);
        ctx.pushNotification(active.riderId, 'RIDER', 'RIDE', 'Driver has arrived', `${driver.name} is waiting at ${active.pickupName}.`, active.id);
        ctx.saveState();
        ctx.toast('Marked arrived at pickup');
        renderRides(ctx);
      });
      document.getElementById('drv-pin-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const pin = document.getElementById('drv-pin-input').value;
        const res = verifyPinAndStart(state, driver, active.id, pin);
        if (!res.ok) return ctx.toast(res.error);
        ctx.pushNotification(active.riderId, 'RIDER', 'RIDE', 'Trip started', `Enjoy your ride to ${active.dropoffName}!`, active.id);
        ctx.saveState();
        ctx.toast('PIN verified — trip started!');
        renderRides(ctx);
      });
      document.getElementById('drv-btn-complete')?.addEventListener('click', () => {
        const res = completeTrip(state, driver, active.id, true);
        if (!res.ok) return ctx.toast(res.error);
        ctx.pushNotification(active.riderId, 'RIDER', 'RIDE', 'Trip completed', `Fare ${S.formatNgn(res.split.fareNgn)} (${active.paymentMethod || 'Cash'}).`, active.id);
        ctx.saveState();
        ctx.toast(`Completed! Earned ${S.formatNgn(res.split.driverEarnNgn)} (${res.split.commissionPct}% fee: ${S.formatNgn(res.split.commissionNgn)})`);
        renderRides(ctx);
      });
      document.getElementById('drv-btn-cancel-ride')?.addEventListener('click', () => {
        ctx.openModal(`
          <h3>Cancel Ride</h3>
          <form id="drv-cancel-form" class="form-stack">
            <div class="field"><label for="drv-cancel-reason">Cancellation Reason *</label><textarea id="drv-cancel-reason" required placeholder="e.g. Student unreachable, vehicle issue..."></textarea></div>
            <div class="row-gap" style="justify-content:flex-end;">
              <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Keep Ride</button>
              <button type="submit" class="btn btn-danger-inverted btn-sm">Confirm Cancel</button>
            </div>
          </form>
        `);
        document.getElementById('drv-cancel-form').onsubmit = (e) => {
          e.preventDefault();
          const reason = document.getElementById('drv-cancel-reason').value.trim();
          const res = cancelTrip(state, driver, active.id, reason);
          if (!res.ok) return ctx.toast(res.error);
          ctx.pushNotification(active.riderId, 'RIDER', 'RIDE', 'Ride cancelled by driver', reason, active.id);
          ctx.saveState();
          ctx.closeModal();
          ctx.toast('Ride cancelled');
          renderRides(ctx);
        };
      });
    }

    root.querySelectorAll('[data-drv-hfilter]').forEach((b) => {
      b.onclick = () => { historyFilter = b.dataset.drvHfilter; renderRides(ctx); };
    });
  }

  function renderEarnings(ctx) {
    const driver = ctx.currentUser();
    const root = document.getElementById('driver-earnings-root');
    if (!root || !driver) return;
    const sum = computeEarningsSummary(ctx.state, driver.id);
    const pctDefault = Number(ctx.state.fares?.[driver.vehicleType]?.commissionPct || ctx.state.platformSettings?.commissionPct || 15);

    root.innerHTML = `
      <div class="account-container">
        <div class="page-header">
          <div><h2>Earnings &amp; Wallet</h2><p>${S.escapeHtml(driver.vehicleType || 'KEKE')} • ${pctDefault}% platform commission</p></div>
        </div>

        <div class="stat-grid">
          <div class="stat-box"><small>Wallet Balance</small><strong>${S.formatNgn(sum.walletBalance)}</strong></div>
          <div class="stat-box"><small>Today's Earnings</small><strong>${S.formatNgn(sum.todayEarnings)}</strong></div>
          <div class="stat-box"><small>Total Net Earned</small><strong>${S.formatNgn(sum.totalEarnings)}</strong></div>
          <div class="stat-box"><small>Gross Fares</small><strong>${S.formatNgn(sum.grossFares)}</strong></div>
        </div>

        <div class="surface-card" style="border-color:var(--accent-bright);">
          <div class="row-between">
            <div>
              <h3>Cash Commission Owed</h3>
              <p style="margin:0;font-size:0.82rem;color:var(--text-muted);">15% fee from cash trips collected directly from riders</p>
            </div>
            <strong style="font-size:1.3rem;">${S.formatNgn(sum.cashOwed)}</strong>
          </div>
          <div class="row-between" style="font-size:0.8rem;color:var(--text-faint);">
            <span>Total Commission Charged: ${S.formatNgn(sum.totalCommission)}</span>
            <span>Settled: ${S.formatNgn(sum.cashSettled)}</span>
          </div>
        </div>

        <div class="surface-card">
          <h3>Request Wallet Withdrawal</h3>
          <form id="drv-withdraw-form" class="form-stack">
            <div class="grid-2">
              <div class="field"><label>Amount (₦)</label><input id="drv-wd-amount" type="number" min="100" max="${Math.max(100, sum.walletBalance)}" placeholder="e.g. 500" required /></div>
              <div class="field"><label>Bank &amp; Account</label><input id="drv-wd-bank" placeholder="e.g. GTBank 0123456789" required /></div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;" ${sum.walletBalance < 100 ? 'disabled' : ''}>Submit Withdrawal Request</button>
          </form>
          ${sum.withdrawals.length ? `
            <div class="form-stack" style="gap:6px;margin-top:6px;">
              ${sum.withdrawals.map((w) => `
                <div class="row-between" style="font-size:0.82rem;border-top:1px solid var(--border);padding-top:8px;">
                  <span>${S.formatNgn(w.amountNgn)} • ${S.escapeHtml(w.bankInfo)}</span>
                  <span class="badge ${w.status === 'PAID' ? 'badge-purple' : 'badge-soft'}">${S.escapeHtml(w.status)}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="surface-card">
          <h3>Commission Breakdown (${sum.commRows.length})</h3>
          <div class="form-stack" style="gap:8px;">
            ${sum.commRows.map((c) => `
              <div class="drv-history-item">
                <div class="row-between">
                  <strong>Trip ${S.escapeHtml(c.tripId)}</strong>
                  <span class="badge ${c.status === 'SETTLED' ? 'badge-purple' : 'badge-invert'}">${S.escapeHtml(c.status)}</span>
                </div>
                <div class="row-between" style="font-size:0.8rem;color:var(--text-muted);">
                  <span>Fare ${S.formatNgn(c.fareNgn)} • Fee ${c.commissionPct}% (${S.formatNgn(c.commissionNgn)})</span>
                  <strong>Net ${S.formatNgn(c.driverEarnNgn)}</strong>
                </div>
              </div>
            `).join('') || `<p style="color:var(--text-faint);margin:0;">Complete a ride to see commission breakdown.</p>`}
          </div>
        </div>
      </div>
    `;

    document.getElementById('drv-withdraw-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const amt = Number(document.getElementById('drv-wd-amount').value);
      const bank = document.getElementById('drv-wd-bank').value.trim();
      if (!amt || amt < 100 || amt > sum.walletBalance) return ctx.toast('Enter a valid amount within your wallet balance.');
      if (!bank) return ctx.toast('Enter bank & account details.');
      if (!Array.isArray(ctx.state.withdrawals)) ctx.state.withdrawals = [];
      ctx.state.withdrawals.unshift({
        id: S.uid('wd'),
        driverId: driver.id,
        driverName: driver.name,
        amountNgn: amt,
        bankInfo: bank,
        status: 'PENDING',
        createdAt: Date.now()
      });
      ctx.saveState();
      ctx.toast('Withdrawal request submitted');
      renderEarnings(ctx);
    });
  }

  function renderNotifications(ctx) {
    const driver = ctx.currentUser();
    const root = document.getElementById('driver-notifications-root');
    if (!root || !driver) return;
    const list = (ctx.state.notifications || []).filter((n) => n.userId === driver.id);
    updateNotifBadge(ctx.state, driver.id);

    root.innerHTML = `
      <div class="account-container">
        <div class="page-header">
          <div><h2>Notifications &amp; Alerts</h2><p>Ride requests, updates, and Admin messages</p></div>
          <button type="button" class="btn btn-secondary btn-xs" id="drv-mark-all-read">Mark All Read</button>
        </div>
        <div class="form-stack" style="gap:8px;">
          ${list.map((n) => `
            <div class="surface-card notif-card ${n.read ? '' : 'unread'}" data-read-notif="${n.id}" style="cursor:pointer;gap:4px;">
              <div class="row-between">
                <strong>${S.escapeHtml(n.title)}</strong>
                <small style="color:var(--text-faint);">${S.formatDateTime(n.createdAt)}</small>
              </div>
              <p style="margin:0;font-size:0.84rem;color:var(--text-muted);">${S.escapeHtml(n.body)}</p>
            </div>
          `).join('') || `<div class="empty-state"><strong>No notifications yet</strong><p>Incoming ride alerts and updates will appear here.</p></div>`}
        </div>
      </div>
    `;

    document.getElementById('drv-mark-all-read').onclick = () => {
      list.forEach((n) => { n.read = true; });
      ctx.saveState();
      renderNotifications(ctx);
    };
    root.querySelectorAll('[data-read-notif]').forEach((el) => {
      el.onclick = () => {
        const n = list.find((x) => x.id === el.dataset.readNotif);
        if (n) { n.read = true; ctx.saveState(); renderNotifications(ctx); }
      };
    });
  }

  let profileSubpage = 'home';

  const DRV_ICONS = {
    vehicle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7.5" cy="17.5" r="2.2"/><circle cx="16.5" cy="17.5" r="2.2"/><path d="M9.7 17.5h4.6M4 12h16"/></svg>`,
    doc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>`
  };

  function handleProfileBack(ctx) {
    if (profileSubpage !== 'home') {
      profileSubpage = 'home';
      renderProfile(ctx);
      return true;
    }
    return false;
  }

  function renderProfile(ctx) {
    const driver = ctx.currentUser();
    const root = document.getElementById('driver-account-root');
    if (!root || !driver) return;
    const active = getActiveDriverTrip(ctx.state, driver.id);
    const myTrips = (ctx.state.trips || []).filter((t) => t.driverId === driver.id);
    const completed = myTrips.filter((t) => t.status === 'COMPLETED');
    const netTotal = completed.reduce((s, t) => s + Number(t.driverEarnNgn || 0), 0);

    const icon = (name) => DRV_ICONS[name] || (ctx.acctIcon ? ctx.acctIcon(name) : '');
    const avatarInner = (sizePx) => (ctx.renderAvatarInner ? ctx.renderAvatarInner(driver, sizePx) : Safety.avatarHtml(driver, sizePx));

    const subHeader = (title) => `
      <div class="acct-sub-header">
        <button type="button" class="icon-btn" id="drv-acct-back-home" aria-label="Back to Account">
          ${icon('back')}
        </button>
        <h2>${S.escapeHtml(title)}</h2>
      </div>
    `;

    const bindBackHome = () => {
      const btn = document.getElementById('drv-acct-back-home');
      if (btn) btn.onclick = () => { profileSubpage = 'home'; renderProfile(ctx); };
    };

    const bindAvatarPicker = (inputId) => {
      const input = document.getElementById(inputId);
      if (input) {
        input.onchange = (e) => {
          Safety.compressImageFile(e.target.files?.[0], 320, (dataUrl) => {
            if (!dataUrl) return;
            driver.avatarImage = dataUrl;
            ctx.saveState();
            ctx.toast('Profile photo updated');
            renderProfile(ctx);
          });
        };
      }
    };

    // ----- Sub-page: Profile (Photo, Stats, Personal Details) -----
    if (profileSubpage === 'profile') {
      const uniOptions = (D.NIGERIAN_PRIVATE_UNIVERSITIES || ['Bingham University, Karu'])
        .map((u) => `<option value="${S.escapeHtml(u)}" ${u === driver.university ? 'selected' : ''}>${S.escapeHtml(u)}</option>`)
        .join('');

      root.innerHTML = `
        <div class="acct-wrap">
          ${subHeader('Profile')}

          <div class="surface-card">
            <div class="row-gap" style="align-items:center;">
              <div class="acct-avatar-circle lg">${avatarInner(44)}</div>
              <div style="flex:1;min-width:0;">
                <strong style="font-size:1.02rem;display:block;">${S.escapeHtml(driver.name)}</strong>
                <p style="font-size:0.8rem;margin:2px 0 0;">${S.formatPhone(driver.phone)} • ${S.escapeHtml(driver.driverId || 'Driver')}</p>
                <div class="row-gap" style="margin-top:8px;gap:8px;">
                  <label class="btn btn-primary btn-xs" style="cursor:pointer;">
                    <input type="file" accept="image/*" id="drv-avatar-input" hidden />
                    <span>${driver.avatarImage ? 'Change Photo' : 'Add Photo'}</span>
                  </label>
                  ${driver.avatarImage ? `<button type="button" class="btn btn-secondary btn-xs" id="drv-avatar-remove">Remove</button>` : ''}
                </div>
              </div>
            </div>
            <div class="stat-grid" style="margin-top:4px;">
              <div class="stat-box"><small>Total Trips</small><strong>${myTrips.length}</strong></div>
              <div class="stat-box"><small>Completed</small><strong>${completed.length}</strong></div>
              <div class="stat-box"><small>Net Earned</small><strong>${S.formatNgn(netTotal)}</strong></div>
              <div class="stat-box"><small>Rating</small><strong>${Number(driver.rating || 5.0).toFixed(1)}★</strong></div>
            </div>
          </div>

          <div class="surface-card">
            <h3>Personal Details</h3>
            <div class="field"><label>Full Name</label><input id="drv-prof-name" value="${S.escapeHtml(driver.name)}" /></div>
            <div class="field"><label>Email <span class="opt">(Optional)</span></label><input id="drv-prof-email" type="email" value="${S.escapeHtml(driver.email || '')}" placeholder="driver@binghamuni.edu.ng" /></div>
            <div class="field"><label>University</label><select id="drv-prof-uni">${uniOptions}</select></div>
            <div class="field"><label>Driver ID</label><input value="${S.escapeHtml(driver.driverId || 'Assigned by Admin')}" disabled /></div>
            <button type="button" class="btn btn-primary btn-sm" id="drv-save-profile" style="align-self:flex-start;">Save Changes</button>
          </div>
        </div>
      `;
      bindBackHome();
      bindAvatarPicker('drv-avatar-input');
      const rem = document.getElementById('drv-avatar-remove');
      if (rem) rem.onclick = () => { driver.avatarImage = ''; ctx.saveState(); ctx.toast('Profile photo removed'); renderProfile(ctx); };
      document.getElementById('drv-save-profile').onclick = () => {
        const nextName = document.getElementById('drv-prof-name').value.trim();
        if (nextName.length < 2) return ctx.toast('Enter a valid name.');
        driver.name = nextName;
        driver.email = document.getElementById('drv-prof-email').value.trim();
        driver.university = document.getElementById('drv-prof-uni').value;
        ctx.saveState();
        ctx.toast('Profile saved');
        renderProfile(ctx);
      };
      return;
    }

    // ----- Sub-page: Vehicle Details -----
    if (profileSubpage === 'vehicle') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${subHeader('Vehicle details')}
          <form id="drv-vehicle-form" class="surface-card">
            <div class="field"><label>Category</label>
              <select id="drv-veh-type">
                <option value="KEKE" ${driver.vehicleType === 'KEKE' ? 'selected' : ''}>Keke Napep</option>
                <option value="BIKE" ${driver.vehicleType === 'BIKE' ? 'selected' : ''}>Motorcycle (Bike)</option>
                <option value="CAR" ${driver.vehicleType === 'CAR' ? 'selected' : ''}>Car</option>
              </select>
            </div>
            <div class="field"><label>Plate Number</label><input id="drv-veh-plate" value="${S.escapeHtml(driver.plateNumber || '')}" required /></div>
            <div class="field"><label>Vehicle Model</label><input id="drv-veh-model" value="${S.escapeHtml(driver.vehicleModel || '')}" required /></div>
            <div class="field"><label>Colour</label><input id="drv-veh-color" value="${S.escapeHtml(driver.vehicleColor || '')}" required /></div>
            <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;">Save Vehicle Details</button>
            <small style="color:var(--text-faint);">Changing vehicle details flags them for quick Admin review.</small>
          </form>
        </div>
      `;
      bindBackHome();
      document.getElementById('drv-vehicle-form').onsubmit = (e) => {
        e.preventDefault();
        driver.vehicleType = document.getElementById('drv-veh-type').value;
        driver.plateNumber = document.getElementById('drv-veh-plate').value.trim();
        driver.vehicleModel = document.getElementById('drv-veh-model').value.trim();
        driver.vehicleColor = document.getElementById('drv-veh-color').value.trim();
        driver.docStatus = 'PENDING';
        ctx.pushNotification('ADMIN', 'ADMIN', 'DRIVER_DOC', 'Vehicle details updated', `${driver.name} updated vehicle info — ready for review.`, driver.id);
        ctx.saveState();
        ctx.toast('Vehicle details saved and queued for review');
        renderProfile(ctx);
      };
      return;
    }

    // ----- Sub-page: Document Verification -----
    if (profileSubpage === 'documents') {
      const statusLabel = driver.driverVerified ? 'Verified' : (driver.docStatus || 'PENDING');
      root.innerHTML = `
        <div class="acct-wrap">
          ${subHeader('Documents')}
          <div class="surface-card">
            <div class="row-between">
              <h3>Driver Licence</h3>
              <span class="badge ${driver.driverVerified ? 'badge-purple' : 'badge-invert'}">${S.escapeHtml(statusLabel)}</span>
            </div>
            ${driver.licenseDoc
              ? `<img src="${S.escapeHtml(S.safeImageSrc(driver.licenseDoc))}" alt="Driver licence" class="id-preview-thumb" style="max-width:340px;" />`
              : `<p style="font-size:0.84rem;color:var(--text-muted);margin:0;">Upload a clear photo of your valid driver's licence.</p>`}
            <label class="btn btn-outline-purple btn-sm" style="align-self:flex-start;cursor:pointer;">
              <input type="file" accept="image/*" id="drv-license-file" hidden />
              <span>${driver.licenseDoc ? 'Replace Licence Photo' : 'Upload Licence Photo'}</span>
            </label>
          </div>

          <div class="surface-card">
            <h3>Vehicle Papers</h3>
            ${driver.vehicleDoc
              ? `<img src="${S.escapeHtml(S.safeImageSrc(driver.vehicleDoc))}" alt="Vehicle papers" class="id-preview-thumb" style="max-width:340px;" />`
              : `<p style="font-size:0.84rem;color:var(--text-muted);margin:0;">Upload your vehicle registration or campus permit paper.</p>`}
            <label class="btn btn-outline-purple btn-sm" style="align-self:flex-start;cursor:pointer;">
              <input type="file" accept="image/*" id="drv-vdoc-file" hidden />
              <span>${driver.vehicleDoc ? 'Replace Vehicle Papers' : 'Upload Vehicle Papers'}</span>
            </label>
          </div>
        </div>
      `;
      bindBackHome();
      document.getElementById('drv-license-file').onchange = (e) => {
        Safety.compressImageFile(e.target.files?.[0], 720, (dataUrl) => {
          if (!dataUrl) return;
          driver.licenseDoc = dataUrl;
          driver.docStatus = 'PENDING';
          ctx.pushNotification('ADMIN', 'ADMIN', 'DRIVER_DOC', 'Licence uploaded', `${driver.name} uploaded a driver's licence.`, driver.id);
          ctx.saveState();
          ctx.toast('Driver licence uploaded for Admin review');
          renderProfile(ctx);
        });
      };
      document.getElementById('drv-vdoc-file').onchange = (e) => {
        Safety.compressImageFile(e.target.files?.[0], 720, (dataUrl) => {
          if (!dataUrl) return;
          driver.vehicleDoc = dataUrl;
          driver.docStatus = 'PENDING';
          ctx.pushNotification('ADMIN', 'ADMIN', 'DRIVER_DOC', 'Vehicle paper uploaded', `${driver.name} uploaded vehicle papers.`, driver.id);
          ctx.saveState();
          ctx.toast('Vehicle papers uploaded for Admin review');
          renderProfile(ctx);
        });
      };
      return;
    }

    // ----- Sub-page: Support -----
    if (profileSubpage === 'support') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${subHeader('Support')}
          <div class="surface-card">
            <h3>Help &amp; FAQs</h3>
            <div>
              ${(D.FAQS || []).map((f) => `<details class="faq-item"><summary>${S.escapeHtml(f.q)}</summary><p>${S.escapeHtml(f.a)}</p></details>`).join('')}
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block" id="drv-open-support-tickets">My Support Tickets</button>
          <button type="button" class="btn btn-secondary btn-block" id="drv-report-issue">Report an Issue</button>
        </div>
      `;
      bindBackHome();
      document.getElementById('drv-open-support-tickets').onclick = () => Safety.openSupportCenterModal(ctx, active);
      document.getElementById('drv-report-issue').onclick = () => Safety.openReportProblemModal(ctx, active, 'Trip Issue');
      return;
    }

    // ----- Sub-page: Safety -----
    if (profileSubpage === 'safety') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${subHeader('Safety')}
          <div class="surface-card">
            <h3>Emergency Safety Centre</h3>
            <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">Alert Campus Rider Admin/Support during an incident or access quick Campus Security call links.</p>
            <button type="button" class="btn btn-primary btn-block" id="drv-open-sos">Open Safety &amp; SOS Centre</button>
          </div>
          <div class="surface-card">
            <h3>Emergency Contact</h3>
            <div class="grid-2">
              <div class="field"><label>Contact Name</label><input id="drv-emg-name" value="${S.escapeHtml(driver.emergencyName || '')}" placeholder="e.g. Campus Security" /></div>
              <div class="field"><label>Phone Number</label><input id="drv-emg-phone" type="tel" value="${S.escapeHtml(driver.emergencyPhone || '')}" placeholder="0803 000 9911" /></div>
            </div>
            <div class="row-gap">
              <button type="button" class="btn btn-secondary btn-sm" id="drv-save-emg">Save Contact</button>
              ${driver.emergencyPhone ? `<a class="btn btn-primary btn-sm" href="tel:${S.normalizePhone(driver.emergencyPhone)}">Call Contact</a>` : ''}
            </div>
          </div>
        </div>
      `;
      bindBackHome();
      document.getElementById('drv-open-sos').onclick = () => Safety.openSafetyCenter(ctx, { activeTrip: active });
      document.getElementById('drv-save-emg').onclick = () => {
        driver.emergencyName = document.getElementById('drv-emg-name').value.trim();
        driver.emergencyPhone = S.normalizePhone(document.getElementById('drv-emg-phone').value);
        ctx.saveState();
        ctx.toast('Emergency contact saved');
        renderProfile(ctx);
      };
      return;
    }

    // ----- Sub-page: Settings -----
    if (profileSubpage === 'settings') {
      const activeLayer = ctx.getPreferredMapLayer ? ctx.getPreferredMapLayer() : (ctx.state.mapLayer || 'street');
      root.innerHTML = `
        <div class="acct-wrap">
          ${subHeader('Settings')}
          <div class="surface-card" style="gap:10px;">
            <div>
              <strong style="font-size:0.9rem;">Map View</strong>
              <p style="margin:2px 0 0;font-size:0.8rem;color:var(--text-muted);">Choose how the campus map looks on your home screen.</p>
            </div>
            <div class="map-style-grid" role="group" aria-label="Map style">
              <button type="button" class="map-style-opt ${activeLayer === 'street' ? 'active' : ''}" data-drv-map-layer="street">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>
                <span>Street</span>
              </button>
              <button type="button" class="map-style-opt ${activeLayer === 'satellite' ? 'active' : ''}" data-drv-map-layer="satellite">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>
                <span>Satellite</span>
              </button>
              <button type="button" class="map-style-opt ${activeLayer === 'dark' ? 'active' : ''}" data-drv-map-layer="dark">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div class="surface-card" style="gap:10px;">
            <div class="switch-row">
              <div><strong style="font-size:0.9rem;">Dark Mode</strong><p>Black &amp; purple dark mode or crisp light mode.</p></div>
              <button type="button" class="switch ${ctx.state.theme === 'dark' ? 'on' : ''}" id="drv-dark-toggle" aria-label="Toggle dark mode"></button>
            </div>
            <div class="switch-row" style="border-top:1px solid var(--border);padding-top:12px;">
              <div><strong style="font-size:0.9rem;">Low-Bandwidth Map</strong><p>Use lightweight dark map tiles by default.</p></div>
              <button type="button" class="switch ${ctx.state.lowBandwidth ? 'on' : ''}" id="drv-lb-toggle" aria-label="Toggle low bandwidth map"></button>
            </div>
          </div>

          <div class="acct-menu-card">
            <button type="button" class="acct-menu-row" id="drv-change-pwd">
              <span class="acct-row-icon">${icon('key')}</span>
              <span class="acct-row-text"><span class="acct-row-title">Change Password</span></span>
              ${icon('chevron')}
            </button>
            <button type="button" class="acct-menu-row" id="drv-logout-btn">
              <span class="acct-row-icon">${icon('logout')}</span>
              <span class="acct-row-text"><span class="acct-row-title">Sign Out</span></span>
              ${icon('chevron')}
            </button>
            <button type="button" class="acct-menu-row" id="drv-delete-acc">
              <span class="acct-row-icon accent">${icon('trash')}</span>
              <span class="acct-row-text"><span class="acct-row-title">Delete Account</span><span class="acct-row-sub">Password-confirmed permanent removal</span></span>
              ${icon('chevron')}
            </button>
          </div>
        </div>
      `;
      bindBackHome();
      root.querySelectorAll('[data-drv-map-layer]').forEach((btn) => {
        btn.onclick = () => {
          if (ctx.setMapLayer) ctx.setMapLayer(btn.dataset.drvMapLayer);
          renderProfile(ctx);
        };
      });
      document.getElementById('drv-dark-toggle').onclick = () => { ctx.toggleTheme(); renderProfile(ctx); };
      document.getElementById('drv-lb-toggle').onclick = () => {
        if (ctx.toggleLowBandwidth) ctx.toggleLowBandwidth();
        renderProfile(ctx);
      };
      document.getElementById('drv-change-pwd').onclick = () => ctx.openChangePasswordModal && ctx.openChangePasswordModal(driver);
      document.getElementById('drv-logout-btn').onclick = () => ctx.logout();
      document.getElementById('drv-delete-acc').onclick = () => ctx.openDeleteAccountModal && ctx.openDeleteAccountModal(driver);
      return;
    }

    // ----- Sub-page: Invite Friends -----
    if (profileSubpage === 'invite') {
      const code = driver.inviteCode || 'CR-BHU-DRV';
      root.innerHTML = `
        <div class="acct-wrap">
          ${subHeader('Invite Friends')}
          <div class="surface-card">
            <h3>Share Your Code</h3>
            <p>Invite drivers and students at Bingham University to join Campus Rider.</p>
            <div class="invite-code-box">
              <code>${S.escapeHtml(code)}</code>
              <div class="row-gap" style="gap:6px;">
                <button type="button" class="btn btn-secondary btn-xs" id="drv-copy-inv">Copy</button>
                <button type="button" class="btn btn-primary btn-xs" id="drv-share-inv">Share</button>
              </div>
            </div>
          </div>
        </div>
      `;
      bindBackHome();
      const invMsg = `Ride or drive across Bingham University, Karu with Campus Rider! Use my invite code: ${code}`;
      document.getElementById('drv-copy-inv').onclick = () => S.copyText(code).then(() => ctx.toast('Invite code copied'));
      document.getElementById('drv-share-inv').onclick = () => S.shareContent('Join Campus Rider', invMsg).then(() => ctx.toast('Invite ready to share'));
      return;
    }

    // ----- Account Home (matches Rider Account layout) -----
    const needsDocs = !driver.driverVerified || driver.docStatus !== 'VERIFIED';
    const docSub = driver.driverVerified
      ? 'Verified'
      : driver.docStatus === 'PENDING'
        ? 'Pending review'
        : driver.docStatus === 'REJECTED'
          ? 'Re-upload documents'
          : 'Upload required';
    const vehSub = [Safety.vehicleLabel(driver.vehicleType), driver.plateNumber].filter(Boolean).join(' • ');
    const bannerTitle = driver.docStatus === 'PENDING'
      ? 'Documents under review'
      : driver.docStatus === 'REJECTED'
        ? 'Documents need re-upload'
        : 'Complete driver verification';
    const bannerDesc = driver.docStatus === 'PENDING'
      ? 'Admin is reviewing your licence and vehicle papers. Going online unlocks once approved.'
      : 'Upload your driver licence and vehicle papers to go online and accept rides.';
    const bannerCta = driver.docStatus === 'PENDING' ? 'View status' : 'Upload now';

    root.innerHTML = `
      <div class="acct-wrap">
        <h1 class="acct-page-title">Account</h1>

        <div class="acct-header-row">
          <div class="acct-user-meta">
            <h2 class="acct-user-name">${S.escapeHtml(driver.name)}</h2>
            <div class="acct-rating-row">
              ${icon('star')}
              <span>${Number(driver.rating || 5.0).toFixed(1)}</span>
            </div>
            <p class="acct-uni-sub">${S.escapeHtml(driver.university || 'Bingham University, Karu')}${driver.driverId ? ` • ${S.escapeHtml(driver.driverId)}` : ''}</p>
          </div>
          <label class="acct-avatar-btn" for="drv-home-avatar" aria-label="Upload profile photo" title="Upload profile photo">
            <input type="file" accept="image/*" id="drv-home-avatar" hidden />
            <span class="acct-avatar-circle">${avatarInner(34)}</span>
            <span class="acct-cam-badge">${icon('cameraAdd')}</span>
          </label>
        </div>

        ${needsDocs ? `
          <button type="button" class="acct-banner" data-drv-acct-nav="documents">
            <span class="acct-banner-icon">${icon('idCard')}</span>
            <span class="acct-banner-body">
              <strong>${S.escapeHtml(bannerTitle)}</strong>
              <p>${S.escapeHtml(bannerDesc)}</p>
              <span class="acct-banner-cta">${S.escapeHtml(bannerCta)}</span>
            </span>
          </button>
        ` : ''}

        <div class="acct-menu-card">
          <button type="button" class="acct-menu-row" data-drv-acct-nav="profile">
            <span class="acct-row-icon">${icon('user')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Profile</span>
              ${!driver.driverVerified ? `<span class="acct-row-sub accent">Driver verification pending</span>` : ''}
            </span>
            ${icon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-drv-acct-nav="vehicle">
            <span class="acct-row-icon">${icon('vehicle')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Vehicle details</span>
              ${vehSub ? `<span class="acct-row-sub">${S.escapeHtml(vehSub)}</span>` : ''}
            </span>
            ${icon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-drv-acct-nav="documents">
            <span class="acct-row-icon">${icon('doc')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Documents</span>
              <span class="acct-row-sub ${needsDocs ? 'accent' : ''}">${S.escapeHtml(docSub)}</span>
            </span>
            ${icon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-drv-acct-nav="support">
            <span class="acct-row-icon">${icon('help')}</span>
            <span class="acct-row-text"><span class="acct-row-title">Support</span></span>
            ${icon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-drv-acct-nav="safety">
            <span class="acct-row-icon">${icon('shield')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Safety</span>
              <span class="acct-row-sub">${driver.emergencyPhone ? 'Emergency contact saved' : 'SOS & emergency contact'}</span>
            </span>
            ${icon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-drv-acct-nav="settings">
            <span class="acct-row-icon">${icon('settings')}</span>
            <span class="acct-row-text"><span class="acct-row-title">Settings</span></span>
            ${icon('chevron')}
          </button>
        </div>

        <div class="acct-menu-card">
          <button type="button" class="acct-menu-row" data-drv-acct-nav="invite">
            <span class="acct-row-icon accent">${icon('invite')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Invite Friends</span>
              <span class="acct-row-sub">Share code ${S.escapeHtml(driver.inviteCode || 'CR-BHU-DRV')}</span>
            </span>
            ${icon('chevron')}
          </button>
        </div>
      </div>
    `;

    bindAvatarPicker('drv-home-avatar');
    root.querySelectorAll('[data-drv-acct-nav]').forEach((btn) => {
      btn.onclick = () => {
        profileSubpage = btn.dataset.drvAcctNav;
        renderProfile(ctx);
      };
    });
  }

  return {
    getActiveDriverTrip,
    acceptTrip,
    declineTrip,
    markArrived,
    verifyPinAndStart,
    completeTrip,
    cancelTrip,
    offerNextEligibleDriver,
    tickRequests,
    computeEarningsSummary,
    updateNotifBadge,
    handleProfileBack,
    renderHome,
    renderRides,
    renderEarnings,
    renderNotifications,
    renderProfile
  };
})();
