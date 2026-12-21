/* =====================================================================
   Campus Rider — Main Application Logic (Bingham University, Karu)
   Pure HTML/CSS/JS SPA with localStorage persistence
   ===================================================================== */

(() => {
  'use strict';
  const S = window.CRSecurity;
  const D = window.CRData;
  const M = window.CRMap;
  const A = window.CRAdmin;

  const STORAGE_KEY = 'campus_rider_bhu_v1';

  let state = loadState();
  let currentView = 'welcome';
  let authRole = 'RIDER';
  let authMode = 'login';
  let riderTab = 'ride';
  let driverTab = 'dispatch';
  let historyFilter = 'ALL';
  let pickupId = 'loc_portfolio';
  let dropoffId = 'loc_ict';
  let selectedVehicle = 'KEKE';
  let routeInfo = null;
  let welcomeSlide = 0;
  let welcomeTimer = null;
  let parcelDraft = { recipientName: '', recipientPhone: '', note: '' };
  let dismissedAnnIds = new Set();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.locations)) return parsed;
      }
    } catch (_) {}
    const initial = D.createInitialState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      toast('Storage limit reached — try a smaller ID image.');
    }
  }

  function getUser() {
    if (!state.currentUserId) return null;
    return state.users.find((u) => u.id === state.currentUserId) || null;
  }

  function logAudit(action, detail) {
    const actor = getUser();
    state.auditLogs.unshift({
      id: S.uid('aud'),
      actor: actor ? actor.name : 'System',
      action,
      detail,
      createdAt: Date.now()
    });
    if (state.auditLogs.length > 200) state.auditLogs.length = 200;
  }

  function toast(msg, variant = 'purple') {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const el = document.createElement('div');
    el.className = `toast ${variant === 'dark' ? 'dark' : ''}`;
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function openModal(html) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `<div class="modal-card">${html}</div>`;
    root.classList.remove('hidden');
    root.onclick = (e) => { if (e.target === root) closeModal(); };
    root.querySelectorAll('[data-close-modal]').forEach((b) => { b.onclick = closeModal; });
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = state.theme === 'dark' ? '#09090D' : '#F7F6FB';
    if (window.CampusRiderBridge && typeof window.CampusRiderBridge.setTheme === 'function') {
      window.CampusRiderBridge.setTheme(state.theme === 'dark');
    }
    save();
  }

  function showView(viewId) {
    currentView = viewId;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.classList.add('active');

    if (viewId === 'welcome') startWelcomeCarousel();
    else stopWelcomeCarousel();

    if (viewId === 'rider') initRiderView();
    if (viewId === 'driver') initDriverView();
    if (viewId === 'admin') initAdminView();
  }

  /* ==================== WELCOME ==================== */
  function setWelcomeSlide(idx) {
    welcomeSlide = idx % 3;
    document.querySelectorAll('.highlight-card').forEach((c) => c.classList.toggle('active', Number(c.dataset.slide) === welcomeSlide));
    document.querySelectorAll('.highlight-dots .dot').forEach((d) => d.classList.toggle('active', Number(d.dataset.dot) === welcomeSlide));
  }

  function startWelcomeCarousel() {
    stopWelcomeCarousel();
    welcomeTimer = setInterval(() => setWelcomeSlide(welcomeSlide + 1), 3600);
  }

  function stopWelcomeCarousel() {
    if (welcomeTimer) { clearInterval(welcomeTimer); welcomeTimer = null; }
  }

  /* ==================== AUTH ==================== */
  function populateUniversities() {
    const sel = document.getElementById('auth-university');
    if (!sel) return;
    sel.innerHTML = D.NIGERIAN_PRIVATE_UNIVERSITIES
      .map((u) => `<option value="${S.escapeHtml(u)}">${S.escapeHtml(u)}</option>`)
      .join('');
    sel.value = 'Bingham University, Karu';
  }

  function syncAuthUI() {
    const isSignup = authMode === 'signup';
    document.getElementById('auth-heading').textContent = isSignup ? 'Create your account' : 'Welcome back';
    document.getElementById('auth-subheading').textContent = isSignup
      ? `Register as a ${authRole === 'DRIVER' ? 'Campus Driver' : 'Student Rider'} using your phone number.`
      : 'Sign in with your phone number to continue.';
    document.getElementById('btn-auth-submit').textContent = isSignup ? `Create ${authRole === 'DRIVER' ? 'Driver' : 'Rider'} Account` : 'Sign In';

    document.querySelectorAll('.role-tab').forEach((t) => {
      const active = t.dataset.authRole === authRole;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.mode-pill').forEach((p) => p.classList.toggle('active', p.dataset.authMode === authMode));
    document.querySelectorAll('.signup-only').forEach((e) => e.classList.toggle('hidden', !isSignup));
    document.querySelectorAll('.rider-signup-only').forEach((e) => e.classList.toggle('hidden', !isSignup || authRole !== 'RIDER'));
    document.querySelectorAll('.driver-signup-only').forEach((e) => e.classList.toggle('hidden', !isSignup || authRole !== 'DRIVER'));
    document.getElementById('auth-error').classList.add('hidden');
  }

  function showAuthError(msg) {
    const el = document.getElementById('auth-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function handleAuthSubmit(e) {
    e.preventDefault();
    const phone = S.normalizePhone(document.getElementById('auth-phone').value);
    const password = document.getElementById('auth-password').value;

    if (!phone || phone.length < 10) {
      return showAuthError('Please enter a valid Nigerian phone number (e.g. 0803 123 4567).');
    }
    if (!password || password.length < 6) {
      return showAuthError('Password must be at least 6 characters.');
    }

    if (authMode === 'login') {
      // IMPORTANT: Admins sign in through EITHER Rider or Driver tab and route straight to Admin Control Centre!
      const user = state.users.find((u) => S.normalizePhone(u.phone) === phone);
      if (!user || user.passwordHash !== S.hashPassword(password)) {
        return showAuthError('Invalid phone number or password.');
      }
      if (user.status === 'SUSPENDED') {
        return showAuthError('This account has been suspended. Please contact Campus Admin.');
      }
      state.currentUserId = user.id;
      save();
      toast(`Welcome back, ${user.name}!`);
      routeByRole(user);
    } else {
      const name = document.getElementById('auth-fullname').value.trim();
      const email = document.getElementById('auth-email').value.trim();
      const university = document.getElementById('auth-university').value;
      const matric = document.getElementById('auth-matric').value.trim();
      const vehicleType = document.getElementById('auth-vehicle').value;
      const plateNumber = document.getElementById('auth-plate').value.trim();

      if (name.length < 2) return showAuthError('Please enter your full name.');
      if (state.users.some((u) => S.normalizePhone(u.phone) === phone)) {
        return showAuthError('An account with this phone number already exists.');
      }

      const newUser = {
        id: S.uid('usr'),
        name,
        phone,
        email,
        university,
        matric: authRole === 'RIDER' ? matric : plateNumber,
        role: authRole,
        status: 'ACTIVE',
        passwordHash: S.hashPassword(password),
        idStatus: authRole === 'RIDER' ? 'NONE' : 'APPROVED',
        idImage: '',
        idRejectReason: '',
        savedHomeId: 'loc_new_boys',
        savedFacultyId: 'loc_ict',
        paymentPref: 'Cash',
        pinEnabled: authRole === 'RIDER',
        boardingPin: S.generatePin(),
        emergencyName: '',
        emergencyPhone: '',
        inviteCode: S.generateInviteCode(name),
        vehicleType: authRole === 'DRIVER' ? vehicleType : undefined,
        plateNumber: authRole === 'DRIVER' ? (plateNumber || 'PENDING') : undefined,
        driverVerified: false,
        driverFlagged: false,
        isOnline: false,
        lat: 8.9554 + (Math.random() - 0.5) * 0.002,
        lng: 7.6994 + (Math.random() - 0.5) * 0.002,
        rating: 5.0,
        createdAt: Date.now()
      };
      state.users.push(newUser);
      state.currentUserId = newUser.id;
      logAudit('USER_SIGNUP', `New ${authRole} registered: ${name} (${S.formatPhone(phone)}).`);
      save();
      toast(`Account created! Welcome to Campus Rider.`);
      routeByRole(newUser);
    }
  }

  function routeByRole(user) {
    if (!user) return showView('welcome');
    if (user.role === 'ADMIN') showView('admin');
    else if (user.role === 'DRIVER') showView('driver');
    else showView('rider');
  }

  function logout() {
    state.currentUserId = null;
    save();
    M.destroy('rider');
    M.destroy('driver');
    M.destroy('admin');
    showView('welcome');
    toast('Signed out');
  }

  /* ==================== FARE CALC ==================== */
  function estimateFare(vehicleKey, distKm, durMin) {
    const f = state.fares[vehicleKey] || state.fares.KEKE;
    const raw = f.baseFare + distKm * f.perKm + durMin * f.perMin;
    let total = Math.max(f.minFare, Math.round(raw / 10) * 10);
    if (f.promoPct > 0) total = Math.max(f.minFare, Math.round((total * (100 - f.promoPct)) / 100 / 10) * 10);
    const commission = Math.round((total * f.commissionPct) / 100);
    return { total, commission, driverEarn: total - commission, promoPct: f.promoPct, promoLabel: f.promoLabel };
  }

  function renderAnnouncementStrip(barId, role) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    const ann = state.announcements.find((a) => !dismissedAnnIds.has(a.id) && (a.audience === 'ALL' || a.audience === role));
    if (!ann) { bar.classList.add('hidden'); return; }
    bar.innerHTML = `<span><strong>${S.escapeHtml(ann.title)}:</strong> ${S.escapeHtml(ann.body)}</span><button aria-label="Dismiss">&times;</button>`;
    bar.querySelector('button').onclick = () => { dismissedAnnIds.add(ann.id); bar.classList.add('hidden'); };
    bar.classList.remove('hidden');
  }

  /* ==================== RIDER MODE ==================== */
  function initRiderView() {
    riderTab = riderTab || 'ride';
    switchRiderTab(riderTab);
  }

  function switchRiderTab(tab) {
    riderTab = tab;
    document.querySelectorAll('[data-rider-tab]').forEach((b) => b.classList.toggle('active', b.dataset.riderTab === tab));
    document.querySelectorAll('#view-rider .tab-panel').forEach((p) => p.classList.remove('active'));
    document.getElementById(`rider-tab-${tab}`)?.classList.add('active');

    if (tab === 'ride') {
      const layer = state.lowBandwidth ? 'dark' : 'street';
      M.create('rider', 'rider-map', layer);
      syncLayerButtons('rider', layer);
      refreshRiderMapAndSheet();
      M.invalidate('rider');
    } else if (tab === 'history') {
      renderRiderHistory();
    } else if (tab === 'account') {
      renderAccountPanel('rider-account-root', getUser());
    }
  }

  function renderPopularBar() {
    const bar = document.getElementById('rider-popular-bar');
    if (!bar) return;
    const popular = state.locations.filter((l) => l.popular);
    bar.innerHTML = popular.map((l) => `
      <button class="loc-chip ${l.status === 'VERIFIED' ? '' : 'approx'} ${l.id === dropoffId ? 'active' : ''}" data-pop-loc="${l.id}">
        <span class="chip-dot"></span>
        <span>${S.escapeHtml(l.name)}</span>
      </button>
    `).join('');
    bar.querySelectorAll('[data-pop-loc]').forEach((chip) => {
      chip.onclick = () => {
        dropoffId = chip.dataset.popLoc;
        const loc = state.locations.find((x) => x.id === dropoffId);
        if (loc) M.flyTo('rider', loc.lat, loc.lng, 17);
        refreshRiderMapAndSheet();
      };
    });
  }

  function getActiveRiderTrip(user) {
    if (!user) return null;
    return state.trips.find((t) => t.riderId === user.id && ['SEARCHING', 'ACCEPTED', 'ARRIVING', 'IN_PROGRESS'].includes(t.status)) || null;
  }

  async function refreshRiderMapAndSheet() {
    const user = getUser();
    if (!user) return;
    renderAnnouncementStrip('rider-announcement-bar', 'RIDER');
    renderPopularBar();

    const activeTrip = getActiveRiderTrip(user);
    const pId = activeTrip ? activeTrip.pickupId : pickupId;
    const dId = activeTrip ? activeTrip.dropoffId : dropoffId;
    const pickup = state.locations.find((l) => l.id === pId) || state.locations[0];
    const dropoff = state.locations.find((l) => l.id === dId) || state.locations[1];

    M.renderLocations('rider', state.locations, {
      pickupId: pickup?.id,
      dropoffId: dropoff?.id,
      onSetPickup: (id) => { pickupId = id; refreshRiderMapAndSheet(); },
      onSetDropoff: (id) => { dropoffId = id; refreshRiderMapAndSheet(); }
    });
    M.renderDrivers('rider', state.users.filter((u) => u.role === 'DRIVER'));

    // Render sheet immediately with fallback estimate, then update from real OSRM route
    const fallbackKm = Math.max(0.2, Number((S.haversineKm(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng) * 1.18).toFixed(2)));
    routeInfo = { distanceKm: fallbackKm, durationMin: Math.max(2, Math.round(fallbackKm * 4) + 1), source: 'APPROX' };
    renderRiderSheet(user, pickup, dropoff, activeTrip);

    if (pickup && dropoff && pickup.id !== dropoff.id) {
      const osrm = await M.drawRoute('rider', pickup, dropoff, selectedVehicle);
      if (osrm && riderTab === 'ride' && currentView === 'rider') {
        routeInfo = osrm;
        renderRiderSheet(user, pickup, dropoff, getActiveRiderTrip(user));
      }
    }
  }

  function renderRiderSheet(user, pickup, dropoff, activeTrip) {
    const panel = document.getElementById('rider-booking-panel');
    if (!panel) return;

    // Active Trip / Searching Radar State
    if (activeTrip) {
      if (activeTrip.status === 'SEARCHING') {
        panel.innerHTML = `
          <div class="sheet-handle"></div>
          <div class="radar-card">
            <div class="radar-stage">
              <div class="radar-ring"></div>
              <div class="radar-ring r2"></div>
              <div class="radar-ring r3"></div>
              <div class="radar-sweep"></div>
              <div class="radar-core">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>
              </div>
            </div>
            <h3>Searching for a nearby ${S.escapeHtml(activeTrip.vehicleType)}…</h3>
            <p style="margin:0;color:var(--text-muted);font-size:0.84rem;">${S.escapeHtml(activeTrip.pickupName)} → ${S.escapeHtml(activeTrip.dropoffName)} • <strong>${S.formatNgn(activeTrip.fareNgn)}</strong></p>
            ${user.pinEnabled ? `<div class="badge badge-soft">Boarding PIN: ${S.escapeHtml(activeTrip.boardingPin)}</div>` : ''}
            <div class="row-gap" style="width:100%;">
              <button class="btn btn-secondary btn-block" id="btn-cancel-active-trip">Cancel Request</button>
            </div>
            <small style="color:var(--text-faint);">Drivers online in Driver Mode can accept this request live.</small>
          </div>
        `;
        document.getElementById('btn-cancel-active-trip').onclick = () => {
          activeTrip.status = 'CANCELLED';
          save();
          toast('Trip request cancelled');
          refreshRiderMapAndSheet();
        };
        return;
      }

      // Accepted / Arriving / In Progress
      panel.innerHTML = `
        <div class="sheet-handle"></div>
        <div class="surface-card" style="border-color:var(--purple-bright);">
          <div class="row-between">
            <span class="badge badge-purple">${S.escapeHtml(activeTrip.status.replace('_', ' '))}</span>
            <strong>${S.formatNgn(activeTrip.fareNgn)}</strong>
          </div>
          <div>
            <h3>Driver: ${S.escapeHtml(activeTrip.driverName || 'Assigned Driver')}</h3>
            <p>${S.escapeHtml(activeTrip.vehicleType)} • ${S.escapeHtml(activeTrip.pickupName)} → ${S.escapeHtml(activeTrip.dropoffName)}</p>
          </div>
          ${user.pinEnabled ? `
            <div class="row-between" style="padding:10px 12px;border-radius:12px;background:var(--accent-soft);">
              <span style="font-size:0.82rem;font-weight:700;">Share Boarding PIN</span>
              <strong style="font-family:var(--font-display);font-size:1.2rem;letter-spacing:0.15em;">${S.escapeHtml(activeTrip.boardingPin)}</strong>
            </div>
          ` : ''}
          ${activeTrip.vehicleType === 'PARCEL' ? `
            <div style="font-size:0.82rem;color:var(--text-muted);background:var(--bg-elevated);padding:10px;border-radius:12px;">
              <strong>Recipient:</strong> ${S.escapeHtml(activeTrip.parcelRecipientName)} (${S.formatPhone(activeTrip.parcelRecipientPhone)})
              ${activeTrip.parcelNote ? `<br/>Note: ${S.escapeHtml(activeTrip.parcelNote)}` : ''}
            </div>
          ` : ''}
          <button class="btn btn-secondary btn-sm" id="btn-cancel-accepted">Cancel Trip</button>
        </div>
      `;
      document.getElementById('btn-cancel-accepted').onclick = () => {
        activeTrip.status = 'CANCELLED';
        save();
        toast('Trip cancelled');
        refreshRiderMapAndSheet();
      };
      return;
    }

    // Student ID Gate until Admin approves
    if (user.idStatus !== 'APPROVED') {
      const isPending = user.idStatus === 'PENDING';
      const isRejected = user.idStatus === 'REJECTED';
      panel.innerHTML = `
        <div class="sheet-handle"></div>
        <div class="gate-card">
          <span class="badge ${isPending ? 'badge-invert' : 'badge-purple'}" style="align-self:center;">
            ${isPending ? 'Pending Admin Approval' : isRejected ? 'ID Rejected' : 'Student ID Required'}
          </span>
          <h3>${isPending ? 'Verification in Progress' : 'Upload Your Student ID Card'}</h3>
          <p>${isPending
            ? 'Your ID card is in the Admin review queue. Booking unlocks automatically once approved.'
            : isRejected
              ? `Reason: ${S.escapeHtml(user.idRejectReason || 'Please upload a clearer photo.')}`
              : 'For campus safety, booking Keke, Bike, and Parcel deliveries unlocks after an Admin approves your Bingham Student ID card.'
          }</p>
          ${user.idImage ? `<img src="${S.escapeHtml(user.idImage)}" alt="Uploaded Student ID" class="id-preview-thumb" />` : ''}
          <label class="btn btn-primary btn-block" style="cursor:pointer;">
            <input type="file" accept="image/*" id="rider-id-file" hidden />
            <span>${isPending ? 'Replace ID Photo' : 'Upload Student ID Photo'}</span>
          </label>
        </div>
      `;
      document.getElementById('rider-id-file').onchange = (e) => handleIdCardUpload(e.target.files?.[0], user, () => refreshRiderMapAndSheet());
      return;
    }

    // Normal Booking Sheet
    const dist = routeInfo ? routeInfo.distanceKm : 0.8;
    const dur = routeInfo ? routeInfo.durationMin : 4;
    const kekeFare = estimateFare('KEKE', dist, dur);
    const bikeFare = estimateFare('BIKE', dist, dur);
    const parcelFare = estimateFare('PARCEL', dist, dur);
    const activeFare = selectedVehicle === 'BIKE' ? bikeFare : selectedVehicle === 'PARCEL' ? parcelFare : kekeFare;

    const optionsHtml = (selectedId) => state.locations.map((l) =>
      `<option value="${l.id}" ${l.id === selectedId ? 'selected' : ''}>${S.escapeHtml(l.name)}${l.status !== 'VERIFIED' ? ' (Approx)' : ''}</option>`
    ).join('');

    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="route-card">
        <div class="route-inputs">
          <div class="route-pick">
            <span class="pin-dot pickup"></span>
            <select id="sel-pickup" aria-label="Pickup location">${optionsHtml(pickup.id)}</select>
          </div>
          <div class="route-pick">
            <span class="pin-dot dropoff"></span>
            <select id="sel-dropoff" aria-label="Dropoff location">${optionsHtml(dropoff.id)}</select>
          </div>
        </div>
        <button class="icon-btn" id="btn-swap-locs" aria-label="Swap pickup and dropoff" title="Swap">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m7 16-4-4 4-4M17 8l4 4-4 4M3 12h18"/></svg>
        </button>
      </div>

      <div class="row-gap" style="gap:6px;">
        <button class="loc-chip" id="btn-quick-home"><span class="chip-dot"></span>Saved Hostel</button>
        <button class="loc-chip" id="btn-quick-faculty"><span class="chip-dot"></span>Saved Faculty</button>
      </div>

      <div class="vehicle-grid">
        <button class="vehicle-card ${selectedVehicle === 'KEKE' ? 'active' : ''}" data-veh="KEKE">
          <strong>Keke</strong>
          <span>${S.formatNgn(kekeFare.total)}</span>
          <small>${dur} min</small>
        </button>
        <button class="vehicle-card ${selectedVehicle === 'BIKE' ? 'active' : ''}" data-veh="BIKE">
          <strong>Bike</strong>
          <span>${S.formatNgn(bikeFare.total)}</span>
          <small>${Math.max(2, dur - 1)} min</small>
        </button>
        <button class="vehicle-card ${selectedVehicle === 'PARCEL' ? 'active' : ''}" data-veh="PARCEL">
          <strong>Send Parcel</strong>
          <span>${S.formatNgn(parcelFare.total)}</span>
          <small>Door drop</small>
        </button>
      </div>

      ${selectedVehicle === 'PARCEL' ? `
        <div class="surface-card" style="padding:12px;gap:8px;">
          <strong style="font-size:0.84rem;">Parcel Recipient Details</strong>
          <div class="grid-2">
            <div class="field"><label>Recipient Name *</label><input id="parcel-name" value="${S.escapeHtml(parcelDraft.recipientName)}" placeholder="e.g. David Eze" /></div>
            <div class="field"><label>Recipient Phone *</label><input id="parcel-phone" type="tel" value="${S.escapeHtml(parcelDraft.recipientPhone)}" placeholder="0814 222 9900" /></div>
          </div>
          <div class="field"><label>Optional Note</label><input id="parcel-note" value="${S.escapeHtml(parcelDraft.note)}" placeholder="e.g. Leave with porter at gate" /></div>
        </div>
      ` : ''}

      <div class="route-summary-row">
        <span>${dist.toFixed(2)} km • ${dur} min • <span style="color:var(--accent-bright);">${routeInfo?.source === 'OSRM' ? 'OSRM Road Route' : 'Campus Estimate'}</span></span>
        <strong>${S.formatNgn(activeFare.total)}</strong>
      </div>

      <button id="btn-book-ride" class="btn btn-primary btn-lg btn-block">
        ${selectedVehicle === 'PARCEL' ? `Send Parcel • ${S.formatNgn(activeFare.total)}` : `Book ${selectedVehicle === 'BIKE' ? 'Bike' : 'Keke'} • ${S.formatNgn(activeFare.total)}`}
      </button>
    `;

    document.getElementById('sel-pickup').onchange = (e) => { pickupId = e.target.value; refreshRiderMapAndSheet(); };
    document.getElementById('sel-dropoff').onchange = (e) => { dropoffId = e.target.value; refreshRiderMapAndSheet(); };
    document.getElementById('btn-swap-locs').onclick = () => { [pickupId, dropoffId] = [dropoffId, pickupId]; refreshRiderMapAndSheet(); };
    document.getElementById('btn-quick-home').onclick = () => { if (user.savedHomeId) { pickupId = user.savedHomeId; refreshRiderMapAndSheet(); } };
    document.getElementById('btn-quick-faculty').onclick = () => { if (user.savedFacultyId) { dropoffId = user.savedFacultyId; refreshRiderMapAndSheet(); } };

    panel.querySelectorAll('[data-veh]').forEach((b) => {
      b.onclick = () => { selectedVehicle = b.dataset.veh; renderRiderSheet(user, pickup, dropoff, null); };
    });

    if (selectedVehicle === 'PARCEL') {
      document.getElementById('parcel-name').oninput = (e) => { parcelDraft.recipientName = e.target.value; };
      document.getElementById('parcel-phone').oninput = (e) => { parcelDraft.recipientPhone = e.target.value; };
      document.getElementById('parcel-note').oninput = (e) => { parcelDraft.note = e.target.value; };
    }

    document.getElementById('btn-book-ride').onclick = () => {
      if (pickup.id === dropoff.id) return toast('Pickup and dropoff must be different.');
      if (selectedVehicle === 'PARCEL') {
        if (!parcelDraft.recipientName.trim()) return toast('Enter the parcel recipient name.');
        if (S.normalizePhone(parcelDraft.recipientPhone).length < 10) return toast('Enter a valid recipient phone number.');
      }

      const trip = {
        id: S.uid('trp'),
        riderId: user.id,
        riderName: user.name,
        driverId: null,
        driverName: '',
        vehicleType: selectedVehicle,
        pickupId: pickup.id,
        pickupName: pickup.name,
        dropoffId: dropoff.id,
        dropoffName: dropoff.name,
        distanceKm: dist,
        durationMin: dur,
        fareNgn: activeFare.total,
        commissionNgn: activeFare.commission,
        driverEarnNgn: activeFare.driverEarn,
        paymentMethod: user.paymentPref || 'Cash',
        status: 'SEARCHING',
        boardingPin: user.boardingPin || S.generatePin(),
        rating: 0,
        parcelRecipientName: selectedVehicle === 'PARCEL' ? parcelDraft.recipientName.trim() : '',
        parcelRecipientPhone: selectedVehicle === 'PARCEL' ? S.normalizePhone(parcelDraft.recipientPhone) : '',
        parcelNote: selectedVehicle === 'PARCEL' ? parcelDraft.note.trim() : '',
        createdAt: Date.now()
      };
      state.trips.unshift(trip);
      parcelDraft = { recipientName: '', recipientPhone: '', note: '' };
      save();
      toast('Searching for nearest campus driver…');
      refreshRiderMapAndSheet();
    };
  }

  function handleIdCardUpload(file, user, done) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Please choose an image file.');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Compress to keep localStorage fast & reliable
        const canvas = document.createElement('canvas');
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        user.idImage = canvas.toDataURL('image/jpeg', 0.78);
        user.idStatus = 'PENDING';
        user.idRejectReason = '';
        logAudit('ID_UPLOADED', `${user.name} uploaded a Student ID card for review.`);
        save();
        toast('Student ID submitted for Admin approval!');
        done();
      };
      img.onerror = () => toast('Could not read that image.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function renderRiderHistory() {
    const user = getUser();
    const list = document.getElementById('rider-history-list');
    if (!list || !user) return;
    const trips = state.trips.filter((t) => {
      if (t.riderId !== user.id) return false;
      if (historyFilter === 'PARCEL') return t.vehicleType === 'PARCEL';
      if (historyFilter === 'RIDE') return t.vehicleType !== 'PARCEL';
      return true;
    });

    list.innerHTML = trips.map((t) => `
      <div class="surface-card">
        <div class="row-between">
          <div class="row-gap" style="gap:6px;">
            <span class="badge ${t.vehicleType === 'PARCEL' ? 'badge-invert' : 'badge-purple'}">${S.escapeHtml(t.vehicleType)}</span>
            <span class="badge badge-soft">${S.escapeHtml(t.status)}</span>
          </div>
          <strong>${S.formatNgn(t.fareNgn)}</strong>
        </div>
        <div>
          <strong style="font-size:0.96rem;">${S.escapeHtml(t.pickupName)} → ${S.escapeHtml(t.dropoffName)}</strong>
          <p>${S.formatDateTime(t.createdAt)} • ${t.distanceKm} km • ${S.escapeHtml(t.paymentMethod)}${t.driverName ? ` • Driver: ${S.escapeHtml(t.driverName)}` : ''}</p>
          ${t.parcelRecipientName ? `<p style="color:var(--accent-bright);">Recipient: ${S.escapeHtml(t.parcelRecipientName)} (${S.formatPhone(t.parcelRecipientPhone)})</p>` : ''}
        </div>
        <div class="row-gap">
          ${t.status === 'COMPLETED' && !t.rating ? `<button class="btn btn-primary btn-xs" data-rate-trip="${t.id}">Rate 5★</button>` : t.rating ? `<span class="badge badge-dark">Rated ${t.rating}★</span>` : ''}
          <button class="btn btn-outline-purple btn-xs" data-complaint-trip="${t.id}">Report Issue</button>
        </div>
      </div>
    `).join('') || `<div class="empty-state"><strong>No trips yet</strong><p>Book your first Keke, Bike, or Parcel delivery from the Ride tab.</p></div>`;

    list.querySelectorAll('[data-rate-trip]').forEach((b) => {
      b.onclick = () => {
        const t = state.trips.find((x) => x.id === b.dataset.rateTrip);
        if (!t) return;
        t.rating = 5;
        save();
        toast('Thanks for rating 5★!');
        renderRiderHistory();
      };
    });
    list.querySelectorAll('[data-complaint-trip]').forEach((b) => {
      b.onclick = () => openComplaintModal(b.dataset.complaintTrip);
    });
  }

  function openComplaintModal(tripId) {
    const user = getUser();
    openModal(`
      <h3>Report an Issue</h3>
      <form id="new-cmp-form" class="form-stack">
        <div class="field"><label>Subject</label><input id="cmp-subj" required placeholder="e.g. Route or pickup issue" /></div>
        <div class="field"><label>Details</label><textarea id="cmp-det" required placeholder="Describe what happened..."></textarea></div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Submit Report</button>
        </div>
      </form>
    `);
    document.getElementById('new-cmp-form').onsubmit = (e) => {
      e.preventDefault();
      state.complaints.unshift({
        id: S.uid('cmp'),
        userId: user.id,
        userName: user.name,
        tripId: tripId || '',
        subject: document.getElementById('cmp-subj').value.trim(),
        details: document.getElementById('cmp-det').value.trim(),
        status: 'OPEN',
        adminNote: '',
        createdAt: Date.now()
      });
      save();
      closeModal();
      toast('Complaint submitted to Admin');
    };
  }

  /* ==================== DRIVER MODE ==================== */
  function initDriverView() {
    switchDriverTab(driverTab || 'dispatch');
  }

  function switchDriverTab(tab) {
    driverTab = tab;
    document.querySelectorAll('[data-driver-tab]').forEach((b) => b.classList.toggle('active', b.dataset.driverTab === tab));
    document.querySelectorAll('#view-driver .tab-panel').forEach((p) => p.classList.remove('active'));
    document.getElementById(`driver-tab-${tab}`)?.classList.add('active');

    if (tab === 'dispatch') {
      M.create('driver', 'driver-map', state.lowBandwidth ? 'dark' : 'street');
      syncLayerButtons('driver', state.lowBandwidth ? 'dark' : 'street');
      refreshDriverDispatch();
      M.invalidate('driver');
    } else if (tab === 'earnings') {
      renderDriverEarnings();
    } else if (tab === 'account') {
      renderAccountPanel('driver-account-root', getUser());
    }
  }

  function refreshDriverDispatch() {
    const user = getUser();
    if (!user) return;
    renderAnnouncementStrip('driver-announcement-bar', 'DRIVER');

    const toggle = document.getElementById('btn-driver-online-toggle');
    const lbl = document.getElementById('driver-online-label');
    if (toggle && lbl) {
      toggle.classList.toggle('online', !!user.isOnline);
      toggle.setAttribute('aria-pressed', String(!!user.isOnline));
      lbl.textContent = user.isOnline ? 'Online • Accepting' : 'Offline • Go Online';
    }

    const earned = state.trips
      .filter((t) => t.driverId === user.id && t.status === 'COMPLETED')
      .reduce((sum, t) => sum + Number(t.driverEarnNgn || 0), 0);
    const pill = document.getElementById('driver-quick-earnings');
    if (pill) pill.textContent = `${S.formatNgn(earned)} earned`;

    const active = state.trips.find((t) => t.driverId === user.id && ['ACCEPTED', 'ARRIVING', 'IN_PROGRESS'].includes(t.status));
    const openReqs = state.trips.filter((t) => t.status === 'SEARCHING');

    M.renderLocations('driver', state.locations, {
      pickupId: active?.pickupId,
      dropoffId: active?.dropoffId
    });
    M.renderDrivers('driver', state.users.filter((u) => u.role === 'DRIVER'));
    if (active) {
      const p = state.locations.find((l) => l.id === active.pickupId);
      const d = state.locations.find((l) => l.id === active.dropoffId);
      if (p && d) M.drawRoute('driver', p, d, active.vehicleType);
    } else {
      M.clearRoute('driver');
    }

    const panel = document.getElementById('driver-dispatch-panel');
    if (!panel) return;

    if (active) {
      const nextStep = active.status === 'ACCEPTED'
        ? { status: 'ARRIVING', label: 'Mark Arriving at Pickup' }
        : active.status === 'ARRIVING'
          ? { status: 'IN_PROGRESS', label: 'Start Trip' }
          : { status: 'COMPLETED', label: `Complete • Earn ${S.formatNgn(active.driverEarnNgn)}` };

      panel.innerHTML = `
        <div class="sheet-handle"></div>
        <div class="surface-card" style="border-color:var(--purple-bright);">
          <div class="row-between">
            <span class="badge badge-purple">${S.escapeHtml(active.vehicleType)} • ${S.escapeHtml(active.status.replace('_', ' '))}</span>
            <strong>${S.formatNgn(active.driverEarnNgn)} net</strong>
          </div>
          <h3>${S.escapeHtml(active.pickupName)} → ${S.escapeHtml(active.dropoffName)}</h3>
          <p>Rider: <strong>${S.escapeHtml(active.riderName)}</strong> • ${active.distanceKm} km • ${S.escapeHtml(active.paymentMethod)}</p>
          ${active.boardingPin ? `<div class="badge badge-soft">Boarding PIN Check: ${S.escapeHtml(active.boardingPin)}</div>` : ''}
          ${active.vehicleType === 'PARCEL' ? `
            <div class="inline-alert">
              <strong>Parcel Recipient:</strong> ${S.escapeHtml(active.parcelRecipientName)} (${S.formatPhone(active.parcelRecipientPhone)})
              ${active.parcelNote ? `<br/>Note: ${S.escapeHtml(active.parcelNote)}` : ''}
            </div>
          ` : ''}
          <button id="btn-advance-trip" class="btn btn-primary btn-lg btn-block">${S.escapeHtml(nextStep.label)}</button>
        </div>
      `;
      document.getElementById('btn-advance-trip').onclick = () => {
        active.status = nextStep.status;
        if (nextStep.status === 'COMPLETED') {
          state.transactions.unshift({
            id: S.uid('tx'),
            tripId: active.id,
            userId: active.riderId,
            userName: active.riderName,
            type: 'FARE',
            amountNgn: active.fareNgn,
            status: 'PAID',
            note: `${active.vehicleType}: ${active.pickupName} → ${active.dropoffName}`,
            createdAt: Date.now()
          });
          state.transactions.unshift({
            id: S.uid('tx'),
            tripId: active.id,
            userId: user.id,
            userName: user.name,
            type: 'COMMISSION',
            amountNgn: active.commissionNgn,
            status: 'SETTLED',
            note: `Platform fee for ${active.id}`,
            createdAt: Date.now()
          });
          toast(`Completed! Earned ${S.formatNgn(active.driverEarnNgn)}`);
        } else {
          toast(`Trip marked ${nextStep.status.replace('_', ' ')}`);
        }
        save();
        refreshDriverDispatch();
      };
      return;
    }

    if (!user.isOnline) {
      panel.innerHTML = `
        <div class="sheet-handle"></div>
        <div class="empty-state">
          <strong>You are currently offline</strong>
          <p>Tap <strong>Go Online</strong> above to start receiving Keke, Bike &amp; Parcel dispatch requests.</p>
        </div>
      `;
      return;
    }

    panel.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="row-between"><h3>Incoming Requests (${openReqs.length})</h3><span class="badge badge-soft">Live Dispatch</span></div>
      ${openReqs.map((t) => `
        <div class="surface-card">
          <div class="row-between">
            <span class="badge ${t.vehicleType === 'PARCEL' ? 'badge-invert' : 'badge-purple'}">${S.escapeHtml(t.vehicleType)}</span>
            <strong>${S.formatNgn(t.driverEarnNgn)} net</strong>
          </div>
          <strong style="font-size:0.95rem;">${S.escapeHtml(t.pickupName)} → ${S.escapeHtml(t.dropoffName)}</strong>
          <p>${S.escapeHtml(t.riderName)} • ${t.distanceKm} km • Fare ${S.formatNgn(t.fareNgn)} (${S.escapeHtml(t.paymentMethod)})</p>
          ${t.parcelRecipientName ? `<p style="color:var(--accent-bright);">Parcel to: ${S.escapeHtml(t.parcelRecipientName)} • ${S.formatPhone(t.parcelRecipientPhone)}</p>` : ''}
          <button class="btn btn-primary btn-sm btn-block" data-accept-trip="${t.id}">Accept Request</button>
        </div>
      `).join('') || `<div class="empty-state"><strong>Listening for campus requests…</strong><p>New rider &amp; parcel jobs will appear here automatically.</p></div>`}
    `;

    panel.querySelectorAll('[data-accept-trip]').forEach((b) => {
      b.onclick = () => {
        const t = state.trips.find((x) => x.id === b.dataset.acceptTrip);
        if (!t || t.status !== 'SEARCHING') return;
        t.driverId = user.id;
        t.driverName = user.name;
        t.status = 'ACCEPTED';
        save();
        toast(`Accepted ${t.vehicleType} request!`);
        refreshDriverDispatch();
      };
    });
  }

  function renderDriverEarnings() {
    const user = getUser();
    const root = document.getElementById('driver-earnings-root');
    if (!root || !user) return;
    const myDone = state.trips.filter((t) => t.driverId === user.id && t.status === 'COMPLETED');
    const gross = myDone.reduce((s, t) => s + Number(t.fareNgn || 0), 0);
    const net = myDone.reduce((s, t) => s + Number(t.driverEarnNgn || 0), 0);
    const comm = myDone.reduce((s, t) => s + Number(t.commissionNgn || 0), 0);
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const bars = [200, 450, 320, 600, 820, 510, Math.max(200, net)];
    const maxB = Math.max(...bars);

    root.innerHTML = `
      <div class="account-container">
        <div class="page-header"><div><h2>Earnings Summary</h2><p>${S.escapeHtml(user.vehicleType || 'KEKE')} • Plate ${S.escapeHtml(user.plateNumber || 'PENDING')}</p></div></div>
        <div class="stat-grid">
          <div class="stat-box"><small>Net Earnings</small><strong>${S.formatNgn(net)}</strong></div>
          <div class="stat-box"><small>Gross Fares</small><strong>${S.formatNgn(gross)}</strong></div>
          <div class="stat-box"><small>Platform Fee</small><strong>${S.formatNgn(comm)}</strong></div>
          <div class="stat-box"><small>Completed Trips</small><strong>${myDone.length}</strong></div>
        </div>
        <div class="surface-card">
          <h3>Weekly Payout Trend</h3>
          <div class="chart-bars">
            ${days.map((d, i) => `<div class="chart-col"><div class="chart-bar" style="height:${Math.round((bars[i] / maxB) * 100)}%"></div><small>${d}</small></div>`).join('')}
          </div>
        </div>
        <div class="surface-card">
          <h3>Completed Jobs</h3>
          ${myDone.map((t) => `
            <div class="row-between" style="border-bottom:1px solid var(--border);padding-bottom:8px;">
              <div><strong>${S.escapeHtml(t.pickupName)} → ${S.escapeHtml(t.dropoffName)}</strong><br/><small style="color:var(--text-faint);">${S.escapeHtml(t.vehicleType)} • ${S.formatDateTime(t.createdAt)}</small></div>
              <strong>+${S.formatNgn(t.driverEarnNgn)}</strong>
            </div>
          `).join('') || `<p>No completed trips yet.</p>`}
        </div>
      </div>
    `;
  }

  /* ==================== SHARED ACCOUNT TAB & SETTINGS ==================== */
  function renderAccountPanel(rootId, user) {
    const root = document.getElementById(rootId);
    if (!root || !user) return;
    const isDriver = user.role === 'DRIVER';
    const myTrips = state.trips.filter((t) => (isDriver ? t.driverId === user.id : t.riderId === user.id));
    const completed = myTrips.filter((t) => t.status === 'COMPLETED');
    const moneyTotal = completed.reduce((s, t) => s + Number(isDriver ? t.driverEarnNgn : t.fareNgn), 0);

    const locOptions = (selId) => state.locations.map((l) => `<option value="${l.id}" ${l.id === selId ? 'selected' : ''}>${S.escapeHtml(l.name)}</option>`).join('');

    root.innerHTML = `
      <div class="account-container">
        <div class="surface-card">
          <div class="row-between">
            <div class="row-gap">
              <div class="avatar-circle">${S.escapeHtml(S.initials(user.name))}</div>
              <div>
                <h3 style="font-size:1.15rem;">${S.escapeHtml(user.name)}</h3>
                <p>${S.formatPhone(user.phone)}${user.email ? ` • ${S.escapeHtml(user.email)}` : ''}</p>
                <p style="font-size:0.78rem;color:var(--accent-bright);font-weight:700;">${S.escapeHtml(user.university)}</p>
              </div>
            </div>
            <div class="row-gap" style="gap:6px;">
              <span class="badge badge-purple">${S.escapeHtml(user.role)}</span>
              ${!isDriver ? `<span class="badge badge-soft">ID: ${S.escapeHtml(user.idStatus)}</span>` : `<span class="badge badge-soft">${user.driverVerified ? 'Verified' : 'Unverified'}</span>`}
            </div>
          </div>
          <div class="stat-grid">
            <div class="stat-box"><small>Total Trips</small><strong>${myTrips.length}</strong></div>
            <div class="stat-box"><small>Completed</small><strong>${completed.length}</strong></div>
            <div class="stat-box"><small>${isDriver ? 'Net Earned' : 'Total Spent'}</small><strong>${S.formatNgn(moneyTotal)}</strong></div>
            <div class="stat-box"><small>Rating</small><strong>${user.rating || 4.9}★</strong></div>
          </div>
        </div>

        ${!isDriver ? `
          <div class="surface-card">
            <div class="row-between"><h3>Student ID Verification</h3><span class="badge ${user.idStatus === 'APPROVED' ? 'badge-purple' : 'badge-invert'}">${S.escapeHtml(user.idStatus)}</span></div>
            ${user.idRejectReason ? `<div class="inline-alert">Rejected: ${S.escapeHtml(user.idRejectReason)}</div>` : ''}
            ${user.idImage ? `<img src="${S.escapeHtml(user.idImage)}" alt="Your Student ID" class="id-preview-thumb" style="max-width:340px;" />` : `<p>Upload your Bingham Student ID card to unlock unlimited rides.</p>`}
            <label class="btn btn-outline-purple btn-sm" style="align-self:flex-start;cursor:pointer;">
              <input type="file" accept="image/*" id="${rootId}-id-upload" hidden />
              <span>${user.idImage ? 'Update ID Card Photo' : 'Upload ID Card Photo'}</span>
            </label>
          </div>
        ` : ''}

        <div class="surface-card">
          <h3>Saved Campus Places</h3>
          <div class="grid-2">
            <div class="field"><label>Saved Hostel / Home</label><select id="${rootId}-home">${locOptions(user.savedHomeId)}</select></div>
            <div class="field"><label>Saved Faculty / Office</label><select id="${rootId}-fac">${locOptions(user.savedFacultyId)}</select></div>
          </div>
          <button class="btn btn-secondary btn-sm" id="${rootId}-save-places" style="align-self:flex-start;">Save Places</button>
        </div>

        <div class="surface-card">
          <h3>Payment Preferences</h3>
          <div class="filter-pills">
            ${['Cash', 'Campus Wallet', 'Bank Transfer'].map((m) => `
              <button class="pill ${user.paymentPref === m ? 'active' : ''}" data-pay-pref="${m}">${m}</button>
            `).join('')}
          </div>
        </div>

        <div class="surface-card">
          <h3>Safety Center</h3>
          <div class="switch-row">
            <div><strong style="font-size:0.9rem;">4-Digit Boarding PIN</strong><p>Require drivers to verify your PIN before departure.</p></div>
            <button class="switch ${user.pinEnabled ? 'on' : ''}" id="${rootId}-pin-toggle" aria-label="Toggle 4-digit boarding PIN"></button>
          </div>
          <div class="pin-display">
            ${String(user.boardingPin || '0000').split('').map((d) => `<div class="pin-digit">${S.escapeHtml(d)}</div>`).join('')}
          </div>
          <button class="btn btn-outline-purple btn-xs" id="${rootId}-pin-regen" style="align-self:center;">Regenerate PIN</button>
          <div class="grid-2" style="margin-top:8px;">
            <div class="field"><label>Emergency Contact Name</label><input id="${rootId}-emg-name" value="${S.escapeHtml(user.emergencyName || '')}" placeholder="e.g. Campus Security" /></div>
            <div class="field"><label>Emergency Phone</label><input id="${rootId}-emg-phone" type="tel" value="${S.escapeHtml(user.emergencyPhone || '')}" placeholder="0803 000 9911" /></div>
          </div>
          <div class="row-gap">
            <button class="btn btn-secondary btn-sm" id="${rootId}-save-emg">Save Contact</button>
            ${user.emergencyPhone ? `<a class="btn btn-primary btn-sm" href="tel:${S.normalizePhone(user.emergencyPhone)}">Call Emergency Contact</a>` : ''}
          </div>
        </div>

        <div class="surface-card">
          <h3>Invite Friends &amp; Share Code</h3>
          <p>Share your Campus Rider code with coursemates at Bingham University.</p>
          <div class="invite-code-box">
            <code>${S.escapeHtml(user.inviteCode || 'CR-BHU-100')}</code>
            <div class="row-gap" style="gap:6px;">
              <button class="btn btn-secondary btn-xs" id="${rootId}-copy-inv">Copy</button>
              <button class="btn btn-primary btn-xs" id="${rootId}-share-inv">Share</button>
            </div>
          </div>
        </div>

        <div class="surface-card">
          <h3>Help &amp; FAQs</h3>
          <div>
            ${D.FAQS.map((f) => `<details class="faq-item"><summary>${S.escapeHtml(f.q)}</summary><p>${S.escapeHtml(f.a)}</p></details>`).join('')}
          </div>
        </div>

        <div class="surface-card">
          <h3>Account Settings</h3>
          <div class="switch-row">
            <div><strong style="font-size:0.9rem;">Dark Mode</strong><p>Switch between black/purple dark mode and crisp light mode.</p></div>
            <button class="switch ${state.theme === 'dark' ? 'on' : ''}" id="${rootId}-dark-toggle" aria-label="Toggle dark mode"></button>
          </div>
          <div class="switch-row">
            <div><strong style="font-size:0.9rem;">Low-Bandwidth Map</strong><p>Use lightweight dark map tiles by default.</p></div>
            <button class="switch ${state.lowBandwidth ? 'on' : ''}" id="${rootId}-lb-toggle" aria-label="Toggle low bandwidth map"></button>
          </div>
          <div class="row-gap" style="margin-top:6px;">
            <button class="btn btn-outline-purple btn-sm" id="${rootId}-change-pwd">Change Password</button>
            <button class="btn btn-secondary btn-sm" id="${rootId}-logout">Sign Out</button>
            <button class="btn btn-danger-inverted btn-sm" id="${rootId}-delete-acc">Delete Account</button>
          </div>
        </div>
      </div>
    `;

    const idUpload = document.getElementById(`${rootId}-id-upload`);
    if (idUpload) idUpload.onchange = (e) => handleIdCardUpload(e.target.files?.[0], user, () => renderAccountPanel(rootId, user));

    document.getElementById(`${rootId}-save-places`).onclick = () => {
      user.savedHomeId = document.getElementById(`${rootId}-home`).value;
      user.savedFacultyId = document.getElementById(`${rootId}-fac`).value;
      save();
      toast('Saved Hostel & Faculty places');
    };
    root.querySelectorAll('[data-pay-pref]').forEach((b) => {
      b.onclick = () => { user.paymentPref = b.dataset.payPref; save(); toast(`Default payment: ${user.paymentPref}`); renderAccountPanel(rootId, user); };
    });
    document.getElementById(`${rootId}-pin-toggle`).onclick = () => {
      user.pinEnabled = !user.pinEnabled;
      save();
      renderAccountPanel(rootId, user);
    };
    document.getElementById(`${rootId}-pin-regen`).onclick = () => {
      user.boardingPin = S.generatePin();
      save();
      toast(`New boarding PIN: ${user.boardingPin}`);
      renderAccountPanel(rootId, user);
    };
    document.getElementById(`${rootId}-save-emg`).onclick = () => {
      user.emergencyName = document.getElementById(`${rootId}-emg-name`).value.trim();
      user.emergencyPhone = S.normalizePhone(document.getElementById(`${rootId}-emg-phone`).value);
      save();
      toast('Emergency contact saved');
      renderAccountPanel(rootId, user);
    };
    const invMsg = `Ride across Bingham University, Karu with Campus Rider! Use my invite code: ${user.inviteCode}`;
    document.getElementById(`${rootId}-copy-inv`).onclick = () => S.copyText(user.inviteCode).then(() => toast('Invite code copied'));
    document.getElementById(`${rootId}-share-inv`).onclick = () => S.shareContent('Join Campus Rider', invMsg).then(() => toast('Invite ready to share'));
    document.getElementById(`${rootId}-dark-toggle`).onclick = () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      renderAccountPanel(rootId, user);
    };
    document.getElementById(`${rootId}-lb-toggle`).onclick = () => {
      state.lowBandwidth = !state.lowBandwidth;
      save();
      renderAccountPanel(rootId, user);
    };
    document.getElementById(`${rootId}-logout`).onclick = logout;
    document.getElementById(`${rootId}-change-pwd`).onclick = () => openChangePasswordModal(user);
    document.getElementById(`${rootId}-delete-acc`).onclick = () => openDeleteAccountModal(user);
  }

  function openChangePasswordModal(user) {
    openModal(`
      <h3>Change Password</h3>
      <form id="chg-pwd-form" class="form-stack">
        <div class="field"><label>Current Password</label><input id="cp-old" type="password" required /></div>
        <div class="field"><label>New Password (min 6 chars)</label><input id="cp-new" type="password" minlength="6" required /></div>
        <div class="field"><label>Confirm New Password</label><input id="cp-cfm" type="password" minlength="6" required /></div>
        <div id="cp-err" class="inline-alert hidden"></div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Update Password</button>
        </div>
      </form>
    `);
    document.getElementById('chg-pwd-form').onsubmit = (e) => {
      e.preventDefault();
      const err = document.getElementById('cp-err');
      const oldP = document.getElementById('cp-old').value;
      const newP = document.getElementById('cp-new').value;
      const cfmP = document.getElementById('cp-cfm').value;
      if (user.passwordHash !== S.hashPassword(oldP)) {
        err.textContent = 'Current password is incorrect.'; err.classList.remove('hidden'); return;
      }
      if (newP !== cfmP) {
        err.textContent = 'New passwords do not match.'; err.classList.remove('hidden'); return;
      }
      user.passwordHash = S.hashPassword(newP);
      logAudit('PASSWORD_CHANGED', `${user.name} updated their password.`);
      save();
      closeModal();
      toast('Password updated successfully');
    };
  }

  function openDeleteAccountModal(user) {
    openModal(`
      <h3>Delete Account</h3>
      <p style="font-size:0.86rem;color:var(--text-muted);">This permanently removes your Campus Rider account. Enter your password to confirm.</p>
      <form id="del-acc-form" class="form-stack">
        <div class="field"><label>Confirm Password</label><input id="del-pwd" type="password" required placeholder="Enter your password" /></div>
        <div id="del-err" class="inline-alert hidden"></div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-danger-inverted btn-sm">Permanently Delete</button>
        </div>
      </form>
    `);
    document.getElementById('del-acc-form').onsubmit = (e) => {
      e.preventDefault();
      const pwd = document.getElementById('del-pwd').value;
      const err = document.getElementById('del-err');
      if (user.passwordHash !== S.hashPassword(pwd)) {
        err.textContent = 'Password did not match. Account was not deleted.';
        err.classList.remove('hidden');
        return;
      }
      state.users = state.users.filter((u) => u.id !== user.id);
      logAudit('ACCOUNT_DELETED', `User ${user.name} deleted their own account.`);
      closeModal();
      logout();
      toast('Account deleted permanently', 'dark');
    };
  }

  /* ==================== ADMIN INIT ==================== */
  function initAdminView() {
    A.render({
      state,
      user: getUser(),
      save,
      toast,
      openModal,
      closeModal,
      logAudit
    });
  }

  /* ==================== MAP LAYER & SEARCH HELPERS ==================== */
  function syncLayerButtons(target, layer) {
    document.querySelectorAll(`[data-map-target="${target}"]`).forEach((b) => {
      b.classList.toggle('active', b.dataset.mapLayer === layer);
    });
  }

  function wireSearch() {
    const input = document.getElementById('rider-map-search');
    const clearBtn = document.getElementById('btn-clear-search');
    const box = document.getElementById('rider-search-results');
    if (!input || !box) return;

    const update = () => {
      const q = input.value.trim().toLowerCase();
      clearBtn.classList.toggle('hidden', !q);
      if (!q) { box.classList.add('hidden'); return; }
      const hits = state.locations.filter((l) =>
        l.name.toLowerCase().includes(q) || l.category.toLowerCase().includes(q) || (l.plusCode || '').toLowerCase().includes(q)
      );
      box.innerHTML = hits.map((l) => `
        <div class="search-item" data-search-pick="${l.id}">
          <div>
            <strong>${S.escapeHtml(l.name)}</strong>
            <small>${S.escapeHtml(l.category)} • ${l.status === 'VERIFIED' ? 'Verified' : 'Approximate'}</small>
          </div>
          <span class="badge ${l.status === 'VERIFIED' ? 'badge-purple' : 'badge-outline'}">${l.status === 'VERIFIED' ? 'PIN' : 'APPROX'}</span>
        </div>
      `).join('') || `<div class="search-item"><small>No campus landmarks match "${S.escapeHtml(q)}"</small></div>`;
      box.classList.remove('hidden');
      box.querySelectorAll('[data-search-pick]').forEach((row) => {
        row.onclick = () => {
          dropoffId = row.dataset.searchPick;
          const loc = state.locations.find((x) => x.id === dropoffId);
          if (loc) { input.value = loc.name; M.flyTo('rider', loc.lat, loc.lng, 17); }
          box.classList.add('hidden');
          clearBtn.classList.remove('hidden');
          refreshRiderMapAndSheet();
        };
      });
    };

    input.oninput = update;
    input.onfocus = update;
    clearBtn.onclick = () => { input.value = ''; clearBtn.classList.add('hidden'); box.classList.add('hidden'); };
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-box')) box.classList.add('hidden');
    });
  }

  /* ==================== ANDROID BACK BUTTON HANDLER ==================== */
  window.campusRiderHandleBack = () => {
    const modal = document.getElementById('modal-root');
    if (modal && !modal.classList.contains('hidden')) { closeModal(); return true; }
    const sidebar = document.getElementById('admin-sidebar');
    if (sidebar && sidebar.classList.contains('open')) { sidebar.classList.remove('open'); return true; }
    if (currentView === 'auth') { showView('welcome'); return true; }
    if (currentView === 'rider' && riderTab !== 'ride') { switchRiderTab('ride'); return true; }
    if (currentView === 'driver' && driverTab !== 'dispatch') { switchDriverTab('dispatch'); return true; }
    return false;
  };

  /* ==================== BOOTSTRAP ==================== */
  function init() {
    applyTheme(state.theme || 'dark');
    populateUniversities();
    wireSearch();

    // Theme toggles across all views
    document.querySelectorAll('[data-action="toggle-theme"]').forEach((b) => {
      b.onclick = () => applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    // Welcome events
    document.querySelectorAll('.highlight-dots .dot').forEach((d) => {
      d.onclick = () => { setWelcomeSlide(Number(d.dataset.dot)); startWelcomeCarousel(); };
    });
    document.getElementById('btn-get-started').onclick = () => { authMode = 'signup'; authRole = 'RIDER'; syncAuthUI(); showView('auth'); };
    document.getElementById('btn-sign-in').onclick = () => { authMode = 'login'; authRole = 'RIDER'; syncAuthUI(); showView('auth'); };

    // Auth events
    document.getElementById('btn-auth-back').onclick = () => showView('welcome');
    document.querySelectorAll('.role-tab').forEach((t) => {
      t.onclick = () => { authRole = t.dataset.authRole; syncAuthUI(); };
    });
    document.querySelectorAll('.mode-pill').forEach((p) => {
      p.onclick = () => { authMode = p.dataset.authMode; syncAuthUI(); };
    });
    document.querySelectorAll('[data-toggle-pwd]').forEach((btn) => {
      btn.onclick = () => {
        const input = document.getElementById(btn.dataset.togglePwd);
        if (!input) return;
        const hidden = input.type === 'password';
        input.type = hidden ? 'text' : 'password';
        btn.textContent = hidden ? 'Hide' : 'Show';
      };
    });
    document.getElementById('auth-form').onsubmit = handleAuthSubmit;

    // Rider nav & controls
    document.querySelectorAll('[data-rider-tab]').forEach((b) => { b.onclick = () => switchRiderTab(b.dataset.riderTab); });
    document.querySelectorAll('[data-history-filter]').forEach((b) => {
      b.onclick = () => {
        historyFilter = b.dataset.historyFilter;
        document.querySelectorAll('[data-history-filter]').forEach((x) => x.classList.toggle('active', x === b));
        renderRiderHistory();
      };
    });
    document.getElementById('btn-rider-fit').onclick = () => M.fitCampus('rider');
    document.getElementById('btn-rider-locate').onclick = () => {
      if (!navigator.geolocation) return toast('GPS unavailable on this device');
      navigator.geolocation.getCurrentPosition(
        (pos) => M.setUserLocation('rider', pos.coords.latitude, pos.coords.longitude),
        () => toast('Enable location permission to see your position')
      );
    };

    // Driver nav & controls
    document.querySelectorAll('[data-driver-tab]').forEach((b) => { b.onclick = () => switchDriverTab(b.dataset.driverTab); });
    document.getElementById('btn-driver-fit').onclick = () => M.fitCampus('driver');
    document.getElementById('btn-driver-online-toggle').onclick = () => {
      const user = getUser();
      if (!user) return;
      user.isOnline = !user.isOnline;
      save();
      toast(user.isOnline ? 'You are now Online!' : 'You are now Offline');
      refreshDriverDispatch();
    };

    // Layer switchers (Rider & Driver)
    document.querySelectorAll('[data-map-layer]').forEach((btn) => {
      btn.onclick = () => {
        const target = btn.dataset.mapTarget;
        const layer = btn.dataset.mapLayer;
        M.setLayer(target, layer);
        syncLayerButtons(target, layer);
      };
    });

    // Admin events
    document.getElementById('btn-admin-menu').onclick = () => document.getElementById('admin-sidebar').classList.toggle('open');
    document.getElementById('btn-admin-logout').onclick = logout;
    document.getElementById('btn-admin-logout-top').onclick = logout;

    // Restore session or start on Welcome
    const existing = getUser();
    if (existing) routeByRole(existing);
    else showView('welcome');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
