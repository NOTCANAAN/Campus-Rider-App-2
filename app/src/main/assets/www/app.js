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
  let accountSubpage = 'home';
  let historyFilter = 'ALL';
  let pickupId = 'loc_portfolio';
  let dropoffId = 'loc_ict';
  let selectedVehicle = 'KEKE';
  let riderSheetMode = 'home';
  let focusInlineSearch = false;
  let routeInfo = null;
  let welcomeSlide = 0;
  let welcomeTimer = null;
  let parcelDraft = { recipientName: '', recipientPhone: '', note: '' };
  let dismissedAnnIds = new Set();

  function ensureSeededAdmin(targetState) {
    if (!targetState || !Array.isArray(targetState.users)) return;
    const hasAdmin = targetState.users.some((u) => u && u.role === 'ADMIN');
    if (!hasAdmin) {
      const defaults = D.createInitialState();
      const adminSeed = defaults.users.find((u) => u.role === 'ADMIN');
      if (adminSeed) targetState.users.unshift(adminSeed);
    }
    if (Array.isArray(targetState.locations)) {
      const defaults = D.createDefaultLocations();
      defaults.forEach((loc) => {
        if (!targetState.locations.some((existing) => existing.id === loc.id)) {
          targetState.locations.push(loc);
        }
      });
    }
  }

  function readPersistedRaw() {
    if (window.CampusRiderBridge && typeof window.CampusRiderBridge.loadState === 'function') {
      try {
        const nativeRaw = window.CampusRiderBridge.loadState();
        if (nativeRaw && nativeRaw.length > 2) return nativeRaw;
      } catch (_) {}
    }
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (_) {
      return null;
    }
  }

  function writePersistedRaw(json) {
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (_) {}
    if (window.CampusRiderBridge && typeof window.CampusRiderBridge.saveState === 'function') {
      try {
        window.CampusRiderBridge.saveState(json);
      } catch (_) {}
    }
  }

  function loadState() {
    try {
      const raw = readPersistedRaw();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.locations)) {
          ensureSeededAdmin(parsed);
          return parsed;
        }
      }
    } catch (_) {}
    const initial = D.createInitialState();
    writePersistedRaw(JSON.stringify(initial));
    return initial;
  }

  function save() {
    try {
      writePersistedRaw(JSON.stringify(state));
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

    const phoneInput = document.getElementById('auth-phone');
    const phoneLabel = document.getElementById('auth-phone-label');
    const phonePrefix = document.getElementById('auth-phone-prefix');
    if (phoneInput && phoneLabel && phonePrefix) {
      if (isSignup) {
        phoneLabel.innerHTML = 'Phone Number <span class="req">*</span>';
        phonePrefix.textContent = '+234';
        phonePrefix.classList.remove('hidden');
        phoneInput.type = 'tel';
        phoneInput.setAttribute('inputmode', 'tel');
        phoneInput.placeholder = '0803 123 4567';
      } else {
        phoneLabel.innerHTML = 'Phone Number or Email <span class="req">*</span>';
        phonePrefix.textContent = '+234';
        phonePrefix.classList.add('hidden');
        phoneInput.type = 'text';
        phoneInput.setAttribute('inputmode', 'text');
        phoneInput.placeholder = '0803 123 4567 or email';
      }
    }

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
    const rawIdentifier = document.getElementById('auth-phone').value.trim();
    const isEmailInput = rawIdentifier.includes('@');
    const phone = S.normalizePhone(rawIdentifier);
    const rawPassword = document.getElementById('auth-password').value;
    const trimmedPassword = rawPassword.trim();

    if (authMode === 'login') {
      if (!rawIdentifier || (!isEmailInput && phone.length < 10)) {
        return showAuthError('Enter a valid Nigerian phone number (e.g. 0800 000 0001) or email.');
      }
      if (!trimmedPassword || trimmedPassword.length < 6) {
        return showAuthError('Password must be at least 6 characters.');
      }
      // IMPORTANT: Admins sign in through EITHER Rider or Driver tab and route straight to Admin Control Centre!
      const user = state.users.find((u) => {
        if (isEmailInput) return (u.email || '').trim().toLowerCase() === rawIdentifier.toLowerCase();
        return S.normalizePhone(u.phone) === phone;
      });
      const pwdMatches = user && (
        user.passwordHash === S.hashPassword(rawPassword) ||
        user.passwordHash === S.hashPassword(trimmedPassword)
      );
      if (!user || !pwdMatches) {
        return showAuthError('Invalid phone/email or password. Check caps/spaces and try again.');
      }
      if (user.status === 'SUSPENDED') {
        return showAuthError('This account has been suspended. Please contact Campus Admin.');
      }
      state.currentUserId = user.id;
      save();
      toast(`Welcome back, ${user.name}!`);
      routeByRole(user);
    } else {
      if (!phone || phone.length < 10) {
        return showAuthError('Please enter a valid Nigerian phone number (e.g. 0803 123 4567).');
      }
      if (!trimmedPassword || trimmedPassword.length < 6) {
        return showAuthError('Password must be at least 6 characters.');
      }
      const password = trimmedPassword;
      const name = document.getElementById('auth-fullname').value.trim();
      const email = document.getElementById('auth-email').value.trim();
      const university = document.getElementById('auth-university').value;
      const matric = document.getElementById('auth-matric').value.trim();
      const vehicleType = document.getElementById('auth-vehicle').value;
      const plateNumber = document.getElementById('auth-plate').value.trim();

      if (name.length < 2) return showAuthError('Please enter your full name.');
      if (state.users.some((u) => S.normalizePhone(u.phone) === phone)) {
        return showAuthError('An account with this phone number already exists. Tap "Sign In" above.');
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
        avatarImage: '',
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
    accountSubpage = 'home';
    riderSheetMode = 'home';
    focusInlineSearch = false;
    save();
    M.destroy('rider');
    M.destroy('driver');
    M.destroy('admin');
    const pwdEl = document.getElementById('auth-password');
    if (pwdEl) pwdEl.value = '';
    const errEl = document.getElementById('auth-error');
    if (errEl) errEl.classList.add('hidden');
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

  function getPreferredMapLayer() {
    if (state.mapLayer === 'street' || state.mapLayer === 'satellite' || state.mapLayer === 'dark') {
      return state.mapLayer;
    }
    return state.lowBandwidth ? 'dark' : 'street';
  }

  function switchRiderTab(tab) {
    riderTab = tab;
    document.querySelectorAll('[data-rider-tab]').forEach((b) => b.classList.toggle('active', b.dataset.riderTab === tab));
    document.querySelectorAll('#view-rider .tab-panel').forEach((p) => p.classList.remove('active'));
    document.getElementById(`rider-tab-${tab}`)?.classList.add('active');

    if (tab === 'ride') {
      const layer = getPreferredMapLayer();
      M.create('rider', 'rider-map', layer);
      syncLayerButtons('rider', layer);
      refreshRiderMapAndSheet();
      M.invalidate('rider');
    } else if (tab === 'history') {
      renderRiderHistory();
    } else if (tab === 'account') {
      accountSubpage = 'home';
      renderAccountPanel('rider-account-root', getUser());
    }
  }

  /* ==================== DRAGGABLE BOTTOM SHEET ==================== */
  const sheetSnaps = { rider: 'half', driver: 'peek' };
  const PEEK_DEFAULT = 112;
  const PEEK_WITH_SUGGEST = 154;

  function getPeekHeight(panel) {
    if (panel && panel.classList.contains('is-home')) return 98;
    return panel && panel.querySelector('.sheet-suggest-row') ? PEEK_WITH_SUGGEST : PEEK_DEFAULT;
  }

  function getSheetMetrics(panel) {
    const workspace = panel.closest('.map-workspace');
    const totalH = (workspace && workspace.clientHeight) || window.innerHeight || 720;
    const sheetH = panel.offsetHeight || Math.round(totalH * 0.86);
    const peekH = getPeekHeight(panel);
    const maxTranslate = Math.max(0, sheetH - peekH);
    const isHome = panel && panel.classList.contains('is-home');
    const halfRatio = isHome ? 0.60 : 0.56;
    const halfMin = isHome ? 412 : 352;
    const halfVisible = Math.min(sheetH, Math.max(halfMin, Math.round(totalH * halfRatio)));
    const halfTranslate = Math.max(0, sheetH - halfVisible);
    return { sheetH, peekH, maxTranslate, halfTranslate };
  }

  function applySheetSnap(kind, snap) {
    const panel = document.getElementById(kind === 'driver' ? 'driver-dispatch-panel' : 'rider-booking-panel');
    if (!panel) return;
    sheetSnaps[kind] = snap;
    const workspace = panel.closest('.map-workspace');
    if (window.innerWidth >= 860) {
      panel.classList.remove('is-peek');
      panel.style.removeProperty('--sheet-translate');
      if (workspace) workspace.style.removeProperty('--sheet-visible');
      return;
    }
    const { sheetH, peekH, maxTranslate, halfTranslate } = getSheetMetrics(panel);
    const translate = snap === 'expanded' ? 0 : snap === 'half' ? halfTranslate : maxTranslate;
    const visible = Math.max(peekH, sheetH - translate);
    panel.style.setProperty('--sheet-translate', `${translate}px`);
    if (workspace) workspace.style.setProperty('--sheet-visible', `${visible}px`);
    panel.classList.toggle('is-peek', snap === 'peek');
  }

  function cycleSheetSnap(kind) {
    const cur = sheetSnaps[kind];
    applySheetSnap(kind, cur === 'peek' ? 'half' : cur === 'half' ? 'expanded' : 'peek');
  }

  function bindSheetDrag(kind) {
    const panel = document.getElementById(kind === 'driver' ? 'driver-dispatch-panel' : 'rider-booking-panel');
    if (!panel) return;
    const handleZone = panel.querySelector('.sheet-drag-handle-zone');
    const bar = panel.querySelector('.where-to-bar');
    const workspace = panel.closest('.map-workspace');
    if (!workspace) return;

    let activePointerId = null;
    let startY = 0;
    let startTranslate = 0;
    let currentTranslate = 0;
    let lastY = 0;
    let lastTime = 0;
    let velocity = 0;
    let didDrag = false;
    let startedOnButton = false;
    let suppressClickUntil = 0;

    const readCurrentTranslate = () => {
      const raw = getComputedStyle(panel).getPropertyValue('--sheet-translate').trim();
      const parsed = parseFloat(raw);
      if (!Number.isNaN(parsed)) return parsed;
      const { maxTranslate, halfTranslate } = getSheetMetrics(panel);
      return sheetSnaps[kind] === 'expanded' ? 0 : sheetSnaps[kind] === 'half' ? halfTranslate : maxTranslate;
    };

    const beginPointerDrag = (e, fromButton) => {
      if (window.innerWidth >= 860) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      activePointerId = e.pointerId;
      startY = e.clientY;
      lastY = e.clientY;
      lastTime = Date.now();
      velocity = 0;
      didDrag = false;
      startedOnButton = fromButton;
      startTranslate = readCurrentTranslate();
      currentTranslate = startTranslate;
    };

    const movePointerDrag = (e) => {
      if (activePointerId !== e.pointerId) return;
      const dy = e.clientY - startY;
      if (!didDrag && Math.abs(dy) < 8) return;
      if (!didDrag) {
        didDrag = true;
        workspace.classList.add('sheet-dragging');
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (e.cancelable) e.preventDefault();
      const { sheetH, peekH, maxTranslate } = getSheetMetrics(panel);
      currentTranslate = Math.min(maxTranslate, Math.max(0, startTranslate + dy));
      const now = Date.now();
      const dt = Math.max(1, now - lastTime);
      velocity = (e.clientY - lastY) / dt;
      lastY = e.clientY;
      lastTime = now;
      const visible = Math.max(peekH, sheetH - currentTranslate);
      panel.style.setProperty('--sheet-translate', `${currentTranslate}px`);
      workspace.style.setProperty('--sheet-visible', `${visible}px`);
      panel.classList.toggle('is-peek', currentTranslate >= maxTranslate - 18);
    };

    const endPointerDrag = (e) => {
      if (activePointerId !== e.pointerId) return;
      activePointerId = null;
      workspace.classList.remove('sheet-dragging');
      if (!didDrag) {
        // Only cycle here when tapping the bare handle zone; button clicks are handled once by bar.onclick
        if (!startedOnButton) cycleSheetSnap(kind);
        return;
      }
      suppressClickUntil = Date.now() + 250;
      const { maxTranslate, halfTranslate } = getSheetMetrics(panel);
      let target = 'half';
      if (velocity < -0.42) {
        target = startTranslate <= halfTranslate + 24 ? 'expanded' : 'half';
      } else if (velocity > 0.42) {
        target = startTranslate >= halfTranslate - 24 ? 'peek' : 'half';
      } else {
        const dExp = Math.abs(currentTranslate);
        const dHalf = Math.abs(currentTranslate - halfTranslate);
        const dPeek = Math.abs(currentTranslate - maxTranslate);
        const minD = Math.min(dExp, dHalf, dPeek);
        target = minD === dExp ? 'expanded' : minD === dHalf ? 'half' : 'peek';
      }
      applySheetSnap(kind, target);
    };

    if (handleZone) {
      handleZone.addEventListener('pointerdown', (e) => beginPointerDrag(e, false));
      handleZone.addEventListener('pointermove', movePointerDrag);
      handleZone.addEventListener('pointerup', endPointerDrag);
      handleZone.addEventListener('pointercancel', endPointerDrag);
    }

    if (bar) {
      bar.addEventListener('pointerdown', (e) => beginPointerDrag(e, true));
      bar.addEventListener('pointermove', movePointerDrag);
      bar.addEventListener('pointerup', endPointerDrag);
      bar.addEventListener('pointercancel', endPointerDrag);
      bar.onclick = (e) => {
        if (Date.now() < suppressClickUntil) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if (bar.classList.contains('home-peek-bar')) {
          riderSheetMode = 'route';
          focusInlineSearch = true;
          sheetSnaps.rider = 'expanded';
          refreshRiderMapAndSheet();
          return;
        }
        cycleSheetSnap(kind);
      };
    }

    applySheetSnap(kind, sheetSnaps[kind]);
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
        riderSheetMode = 'route';
        const loc = state.locations.find((x) => x.id === dropoffId);
        if (loc) M.flyTo('rider', loc.lat, loc.lng, 17);
        if (sheetSnaps.rider === 'peek') sheetSnaps.rider = 'half';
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
    renderPopularBar();

    const activeTrip = getActiveRiderTrip(user);
    const pId = activeTrip ? activeTrip.pickupId : pickupId;
    const dId = activeTrip ? activeTrip.dropoffId : dropoffId;
    const pickup = state.locations.find((l) => l.id === pId) || state.locations[0];
    const dropoff = state.locations.find((l) => l.id === dId) || state.locations[1];

    M.renderLocations('rider', state.locations, {
      pickupId: pickup?.id,
      dropoffId: dropoff?.id,
      onSetPickup: (id) => {
        pickupId = id;
        riderSheetMode = 'route';
        if (sheetSnaps.rider === 'peek') sheetSnaps.rider = 'half';
        refreshRiderMapAndSheet();
      },
      onSetDropoff: (id) => {
        dropoffId = id;
        riderSheetMode = 'route';
        if (sheetSnaps.rider === 'peek') sheetSnaps.rider = 'half';
        refreshRiderMapAndSheet();
      }
    });
    M.renderDrivers('rider', state.users.filter((u) => u.role === 'DRIVER'));

    // Render sheet immediately with fallback estimate, then update from real OSRM route
    const fallbackKm = Math.max(0.2, Number((S.haversineKm(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng) * 1.18).toFixed(2)));
    routeInfo = { distanceKm: fallbackKm, durationMin: Math.max(2, Math.round(fallbackKm * 4) + 1), source: 'APPROX' };
    renderRiderSheet(user, pickup, dropoff, activeTrip);

    if (pickup && dropoff && pickup.id !== dropoff.id) {
      const osrm = await M.drawRoute('rider', pickup, dropoff, selectedVehicle);
      if (osrm && riderTab === 'ride' && currentView === 'rider' && document.activeElement?.id !== 'sheet-dest-search') {
        routeInfo = osrm;
        renderRiderSheet(user, pickup, dropoff, getActiveRiderTrip(user));
      }
    }
  }

  function buildSheetFrame(title, subtitle, pillLabel, bodyHtml, suggestHtml = '') {
    return `
      <div class="sheet-grab-area" aria-label="Drag to resize panel">
        <div class="sheet-drag-handle-zone" aria-hidden="true">
          <div class="sheet-handle"></div>
        </div>
        <button type="button" class="where-to-bar">
          <div class="where-to-left">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <div style="min-width:0;">
              <div class="where-to-title">${S.escapeHtml(title)}</div>
              ${subtitle ? `<span class="where-to-sub">${S.escapeHtml(subtitle)}</span>` : ''}
            </div>
          </div>
          <span class="where-to-pill">${S.escapeHtml(pillLabel)}</span>
        </button>
      </div>
      ${suggestHtml ? `<div class="sheet-suggest-row" aria-label="Suggested places">${suggestHtml}</div>` : ''}
      <div class="sheet-scroll-body">${bodyHtml}</div>
    `;
  }

  function buildSuggestedPlacesHtml(user) {
    const items = [];
    const seen = new Set();
    const pushLoc = (id, label, icon) => {
      if (!id || seen.has(id)) return;
      const loc = state.locations.find((l) => l.id === id);
      if (!loc) return;
      seen.add(id);
      items.push({ id: loc.id, label: label || loc.name, icon });
    };
    const homeIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
    const pinIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;

    if (user?.savedHomeId) pushLoc(user.savedHomeId, 'Hostel', homeIcon);
    if (user?.savedFacultyId) pushLoc(user.savedFacultyId, 'Faculty', pinIcon);
    ['loc_chapel', 'loc_ict', 'loc_big_cafe', 'loc_green_plaza'].forEach((id) => pushLoc(id, null, pinIcon));

    return items.slice(0, 6).map((item) => `
      <button type="button" class="suggest-chip ${item.id === dropoffId ? 'active' : ''}" data-suggest-loc="${item.id}">
        ${item.icon}
        <span>${S.escapeHtml(item.label)}</span>
      </button>
    `).join('');
  }

  function buildBoltPromoStripHtml(user) {
    const cards = [];
    const activeAnns = (state.announcements || []).filter(
      (a) => !dismissedAnnIds.has(a.id) && (a.audience === 'ALL' || a.audience === 'RIDER')
    );
    activeAnns.forEach((ann) => {
      cards.push({
        dismissId: ann.id,
        secondary: false,
        title: ann.title,
        body: ann.body,
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 11 3H4v7l9.59 9.59a2 2 0 0 0 2.82 0l4.18-4.18a2 2 0 0 0 0-2.82Z"/><circle cx="8.5" cy="8.5" r="1.5"/></svg>`
      });
    });

    const kekePromo = state.fares?.KEKE;
    const bikePromo = state.fares?.BIKE;
    const promoFare = (kekePromo?.promoPct > 0 ? kekePromo : bikePromo?.promoPct > 0 ? bikePromo : null);
    if (promoFare && !dismissedAnnIds.has('fare_promo_banner')) {
      cards.push({
        dismissId: 'fare_promo_banner',
        secondary: false,
        title: promoFare.promoLabel || `${promoFare.promoPct}% off campus rides`,
        body: `${promoFare.promoPct}% discount applied automatically at checkout.`,
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 11 3H4v7l9.59 9.59a2 2 0 0 0 2.82 0l4.18-4.18a2 2 0 0 0 0-2.82Z"/><circle cx="8.5" cy="8.5" r="1.5"/></svg>`
      });
    }

    if (user?.pinEnabled && !dismissedAnnIds.has('pin_safety_banner')) {
      cards.push({
        dismissId: 'pin_safety_banner',
        secondary: true,
        title: 'Boarding PIN protection',
        body: 'Verify your ride safely with your personal 4-digit PIN.',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>`
      });
    } else if (!dismissedAnnIds.has('verified_campus_banner')) {
      cards.push({
        dismissId: 'verified_campus_banner',
        secondary: true,
        title: 'Verified campus stops',
        body: 'Quick pickups across Bingham hostels, Chapel & ICT Centre.',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`
      });
    }

    if (!cards.length) return '';
    return `
      <div class="bolt-promo-strip" aria-label="Campus updates">
        ${cards.map((c) => `
          <div class="bolt-promo-card ${c.secondary ? 'secondary' : ''}">
            <div class="bolt-promo-icon ${c.secondary ? 'invert' : ''}" aria-hidden="true">${c.icon}</div>
            <div class="bolt-promo-copy">
              <strong>${S.escapeHtml(c.title)}</strong>
              <span>${S.escapeHtml(c.body)}</span>
            </div>
            <button type="button" class="bolt-promo-dismiss" data-dismiss-promo="${S.escapeHtml(c.dismissId)}" aria-label="Dismiss">&times;</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  function buildRecentDestinationsHtml(user) {
    const items = [];
    const seen = new Set();
    const pushLoc = (id, isRecent) => {
      if (!id || seen.has(id)) return;
      const loc = state.locations.find((l) => l.id === id);
      if (!loc) return;
      seen.add(id);
      items.push({ loc, isRecent });
    };

    const userTrips = (state.trips || []).filter((t) => t.riderId === user.id && t.dropoffId);
    userTrips.slice(0, 6).forEach((t) => pushLoc(t.dropoffId, true));
    if (user.savedFacultyId) pushLoc(user.savedFacultyId, false);
    if (user.savedHomeId) pushLoc(user.savedHomeId, false);
    ['loc_chapel', 'loc_ict', 'loc_new_boys', 'loc_big_cafe'].forEach((id) => pushLoc(id, false));

    const clockIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    const pinIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;

    return items.slice(0, 4).map(({ loc, isRecent }) => `
      <button type="button" class="bolt-dest-row" data-home-dest="${loc.id}">
        <span class="bolt-dest-icon" aria-hidden="true">${isRecent ? clockIcon : pinIcon}</span>
        <span class="bolt-dest-text">
          <strong>${S.escapeHtml(loc.name)}</strong>
          <small>${S.escapeHtml(loc.category)} • ${loc.status === 'VERIFIED' ? (loc.plusCode ? `${loc.plusCode} • Bingham` : 'Verified • Bingham') : 'Approximate • Bingham'}</small>
        </span>
      </button>
    `).join('');
  }

  function renderRiderHomeSheet(panel, user) {
    panel.classList.add('is-home');
    const hasPromo = (state.fares?.KEKE?.promoPct > 0) || (state.fares?.BIKE?.promoPct > 0);
    const promoStrip = buildBoltPromoStripHtml(user);
    const destRows = buildRecentDestinationsHtml(user);

    panel.innerHTML = `
      <div class="sheet-grab-area" aria-label="Drag to resize panel">
        <div class="sheet-drag-handle-zone" aria-hidden="true">
          <div class="sheet-handle"></div>
        </div>
        <button type="button" class="where-to-bar home-peek-bar">
          <div class="where-to-left">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <div style="min-width:0;">
              <div class="where-to-title">Where to?</div>
            </div>
          </div>
        </button>
      </div>
      <div class="sheet-scroll-body">
        ${promoStrip}
        <h2 class="bolt-home-heading">Let's get you on your way.</h2>

        <div class="bolt-service-grid" role="group" aria-label="Choose service">
          <button type="button" class="bolt-service-tile" data-home-service="KEKE">
            <span class="bolt-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 16H3.5v-6a4 4 0 0 1 4-4h6a3.5 3.5 0 0 1 3.1 1.9L19 12h1a1.5 1.5 0 0 1 1.5 1.5V16H19"/><path d="M3.5 12H19M10.5 6v6M9.2 16h5.6"/><circle cx="7" cy="16.5" r="2.2"/><circle cx="16.8" cy="16.5" r="2.2"/></svg>
            </span>
            <strong>Keke</strong>
          </button>

          <button type="button" class="bolt-service-tile" data-home-service="BIKE">
            ${hasPromo ? `<span class="bolt-tile-badge" aria-label="Promo available"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 11 3H4v7l9.59 9.59a2 2 0 0 0 2.82 0l4.18-4.18a2 2 0 0 0 0-2.82Z"/></svg></span>` : ''}
            <span class="bolt-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="16.5" r="2.5"/><circle cx="18" cy="16.5" r="2.5"/><path d="M8.5 16.5h4L16 11.5"/><path d="M5.5 12.5h4.8l1.6-2h3.7"/><path d="M18 16.5 14.6 8h2.2"/></svg>
            </span>
            <strong>Bike</strong>
          </button>

          <button type="button" class="bolt-service-tile" data-home-service="PARCEL">
            <span class="bolt-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>
            </span>
            <strong>Send Parcel</strong>
          </button>
        </div>

        <button type="button" class="bolt-where-btn" id="btn-home-where-to">
          <span class="bolt-where-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <span>Where to?</span>
          </span>
        </button>

        <div class="bolt-dest-list" aria-label="Recent and suggested destinations">
          ${destRows}
        </div>
      </div>
    `;

    bindSheetDrag('rider');

    panel.querySelectorAll('[data-dismiss-promo]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        dismissedAnnIds.add(btn.dataset.dismissPromo);
        renderRiderHomeSheet(panel, user);
      };
    });

    panel.querySelectorAll('[data-home-service]').forEach((tile) => {
      tile.onclick = () => {
        selectedVehicle = tile.dataset.homeService;
        riderSheetMode = 'route';
        sheetSnaps.rider = selectedVehicle === 'PARCEL' ? 'expanded' : 'half';
        refreshRiderMapAndSheet();
      };
    });

    document.getElementById('btn-home-where-to').onclick = () => {
      riderSheetMode = 'route';
      focusInlineSearch = true;
      sheetSnaps.rider = 'expanded';
      refreshRiderMapAndSheet();
    };

    panel.querySelectorAll('[data-home-dest]').forEach((row) => {
      row.onclick = () => {
        const targetId = row.dataset.homeDest;
        if (targetId === pickupId) {
          dropoffId = targetId;
          const fallback = state.locations.find((x) => x.id !== targetId);
          if (fallback) pickupId = fallback.id;
        } else {
          dropoffId = targetId;
        }
        const loc = state.locations.find((x) => x.id === targetId);
        if (loc) M.flyTo('rider', loc.lat, loc.lng, 17);
        riderSheetMode = 'route';
        sheetSnaps.rider = 'half';
        refreshRiderMapAndSheet();
      };
    });
  }

  function renderRiderSheet(user, pickup, dropoff, activeTrip) {
    const panel = document.getElementById('rider-booking-panel');
    if (!panel) return;

    // Active Trip / Searching Radar State
    if (activeTrip) {
      panel.classList.remove('is-home');
      if (sheetSnaps.rider === 'peek') sheetSnaps.rider = 'half';
      if (activeTrip.status === 'SEARCHING') {
        panel.innerHTML = buildSheetFrame(
          `Finding ${activeTrip.vehicleType}…`,
          `${activeTrip.pickupName} → ${activeTrip.dropoffName}`,
          S.formatNgn(activeTrip.fareNgn),
          `
          <div class="radar-card">
            <div class="radar-stage">
              <div class="radar-ring"></div>
              <div class="radar-ring r2"></div>
              <div class="radar-ring r3"></div>
              <div class="radar-sweep"></div>
              <div class="radar-core">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>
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
          `
        );
        bindSheetDrag('rider');
        document.getElementById('btn-cancel-active-trip').onclick = () => {
          activeTrip.status = 'CANCELLED';
          save();
          toast('Trip request cancelled');
          refreshRiderMapAndSheet();
        };
        return;
      }

      // Accepted / Arriving / In Progress
      panel.innerHTML = buildSheetFrame(
        activeTrip.driverName || 'Driver Assigned',
        `${activeTrip.pickupName} → ${activeTrip.dropoffName}`,
        activeTrip.status.replace('_', ' '),
        `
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
        `
      );
      bindSheetDrag('rider');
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
      panel.classList.remove('is-home');
      const isPending = user.idStatus === 'PENDING';
      const isRejected = user.idStatus === 'REJECTED';
      panel.innerHTML = buildSheetFrame(
        isPending ? 'ID Pending Review' : 'Verify Student ID',
        'Slide up to upload or check status',
        isPending ? 'Pending' : 'Required',
        `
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
        `
      );
      bindSheetDrag('rider');
      document.getElementById('rider-id-file').onchange = (e) => handleIdCardUpload(e.target.files?.[0], user, () => refreshRiderMapAndSheet());
      return;
    }

    // Bolt-inspired Home Sheet (default)
    if (riderSheetMode === 'home') {
      renderRiderHomeSheet(panel, user);
      return;
    }

    // Route & Booking Sheet (with inline destination search)
    panel.classList.remove('is-home');
    const dist = routeInfo ? routeInfo.distanceKm : 0.8;
    const dur = routeInfo ? routeInfo.durationMin : 4;
    const kekeFare = estimateFare('KEKE', dist, dur);
    const bikeFare = estimateFare('BIKE', dist, dur);
    const parcelFare = estimateFare('PARCEL', dist, dur);
    const activeFare = selectedVehicle === 'BIKE' ? bikeFare : selectedVehicle === 'PARCEL' ? parcelFare : kekeFare;

    const optionsHtml = (selectedId) => state.locations.map((l) =>
      `<option value="${l.id}" ${l.id === selectedId ? 'selected' : ''}>${S.escapeHtml(l.name)}${l.status !== 'VERIFIED' ? ' (Approx)' : ''}</option>`
    ).join('');

    const suggestHtml = buildSuggestedPlacesHtml(user);
    panel.innerHTML = `
      <div class="sheet-grab-area" aria-label="Drag to resize panel">
        <div class="sheet-drag-handle-zone" aria-hidden="true">
          <div class="sheet-handle"></div>
        </div>
        <div class="route-mode-header">
          <button type="button" class="route-back-btn" id="btn-route-back" aria-label="Back to home">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <div class="route-mode-title" style="flex:1;min-width:0;">Plan your ride</div>
          <span class="where-to-pill">${S.formatNgn(activeFare.total)}</span>
        </div>
      </div>
      <div class="sheet-suggest-row" aria-label="Suggested places">${suggestHtml}</div>
      <div class="sheet-scroll-body">
        <div class="inline-search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="sheet-dest-search" type="text" placeholder="Search Chapel, ICT, Hostels, Plus Code..." autocomplete="off" />
          <button type="button" id="btn-sheet-clear-search" class="clear-btn hidden" aria-label="Clear search">&times;</button>
          <div id="sheet-search-results" class="search-dropdown hidden"></div>
        </div>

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
          <button type="button" class="icon-btn" id="btn-swap-locs" aria-label="Swap pickup and dropoff" title="Swap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m7 16-4-4 4-4M17 8l4 4-4 4M3 12h18"/></svg>
          </button>
        </div>

        <div class="vehicle-grid">
          <button type="button" class="vehicle-card ${selectedVehicle === 'KEKE' ? 'active' : ''}" data-veh="KEKE">
            <strong>Keke</strong>
            <span>${S.formatNgn(kekeFare.total)}</span>
            <small>${dur} min</small>
          </button>
          <button type="button" class="vehicle-card ${selectedVehicle === 'BIKE' ? 'active' : ''}" data-veh="BIKE">
            <strong>Bike</strong>
            <span>${S.formatNgn(bikeFare.total)}</span>
            <small>${Math.max(2, dur - 1)} min</small>
          </button>
          <button type="button" class="vehicle-card ${selectedVehicle === 'PARCEL' ? 'active' : ''}" data-veh="PARCEL">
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

        <button type="button" id="btn-book-ride" class="btn btn-primary btn-lg btn-block">
          ${selectedVehicle === 'PARCEL' ? `Send Parcel • ${S.formatNgn(activeFare.total)}` : `Book ${selectedVehicle === 'BIKE' ? 'Bike' : 'Keke'} • ${S.formatNgn(activeFare.total)}`}
        </button>
      </div>
    `;

    bindSheetDrag('rider');

    document.getElementById('btn-route-back').onclick = () => {
      riderSheetMode = 'home';
      focusInlineSearch = false;
      sheetSnaps.rider = 'half';
      refreshRiderMapAndSheet();
    };

    const sInput = document.getElementById('sheet-dest-search');
    const sClear = document.getElementById('btn-sheet-clear-search');
    const sBox = document.getElementById('sheet-search-results');
    const updateInlineSearch = () => {
      const q = sInput.value.trim().toLowerCase();
      sClear.classList.toggle('hidden', !q);
      if (!q) { sBox.classList.add('hidden'); return; }
      const hits = state.locations.filter((l) =>
        l.name.toLowerCase().includes(q) || l.category.toLowerCase().includes(q) || (l.plusCode || '').toLowerCase().includes(q)
      );
      sBox.innerHTML = hits.map((l) => `
        <div class="search-item" data-inline-pick="${l.id}">
          <div>
            <strong>${S.escapeHtml(l.name)}</strong>
            <small>${S.escapeHtml(l.category)} • ${l.status === 'VERIFIED' ? 'Verified' : 'Approximate'}</small>
          </div>
          <span class="badge ${l.status === 'VERIFIED' ? 'badge-purple' : 'badge-outline'}">${l.status === 'VERIFIED' ? 'PIN' : 'APPROX'}</span>
        </div>
      `).join('') || `<div class="search-item"><small>No campus landmarks match "${S.escapeHtml(q)}"</small></div>`;
      sBox.classList.remove('hidden');
      sBox.querySelectorAll('[data-inline-pick]').forEach((row) => {
        row.onclick = () => {
          const targetId = row.dataset.inlinePick;
          if (targetId === pickupId) {
            dropoffId = targetId;
            const fallback = state.locations.find((x) => x.id !== targetId);
            if (fallback) pickupId = fallback.id;
          } else {
            dropoffId = targetId;
          }
          const loc = state.locations.find((x) => x.id === dropoffId);
          if (loc) M.flyTo('rider', loc.lat, loc.lng, 17);
          sBox.classList.add('hidden');
          sheetSnaps.rider = 'half';
          refreshRiderMapAndSheet();
        };
      });
    };
    sInput.oninput = updateInlineSearch;
    sInput.onfocus = () => {
      if (window.innerWidth < 860 && sheetSnaps.rider !== 'expanded') applySheetSnap('rider', 'expanded');
      updateInlineSearch();
    };
    sClear.onclick = () => { sInput.value = ''; sClear.classList.add('hidden'); sBox.classList.add('hidden'); };
    if (focusInlineSearch) {
      focusInlineSearch = false;
      setTimeout(() => sInput?.focus(), 120);
    }

    panel.querySelectorAll('[data-suggest-loc]').forEach((chip) => {
      chip.onclick = () => {
        const targetId = chip.dataset.suggestLoc;
        if (!targetId) return;
        if (targetId === pickupId) {
          dropoffId = targetId;
          const fallback = state.locations.find((x) => x.id !== targetId);
          if (fallback) pickupId = fallback.id;
        } else {
          dropoffId = targetId;
        }
        const loc = state.locations.find((x) => x.id === targetId);
        if (loc) M.flyTo('rider', loc.lat, loc.lng, 17);
        if (sheetSnaps.rider === 'peek') sheetSnaps.rider = 'half';
        refreshRiderMapAndSheet();
      };
    });

    document.getElementById('sel-pickup').onchange = (e) => { pickupId = e.target.value; refreshRiderMapAndSheet(); };
    document.getElementById('sel-dropoff').onchange = (e) => { dropoffId = e.target.value; refreshRiderMapAndSheet(); };
    document.getElementById('btn-swap-locs').onclick = () => { [pickupId, dropoffId] = [dropoffId, pickupId]; refreshRiderMapAndSheet(); };

    panel.querySelectorAll('[data-veh]').forEach((b) => {
      b.onclick = () => {
        selectedVehicle = b.dataset.veh;
        if (selectedVehicle === 'PARCEL') sheetSnaps.rider = 'expanded';
        renderRiderSheet(user, pickup, dropoff, null);
      };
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
      const layer = getPreferredMapLayer();
      M.create('driver', 'driver-map', layer);
      syncLayerButtons('driver', layer);
      refreshDriverDispatch();
      M.invalidate('driver');
    } else if (tab === 'earnings') {
      renderDriverEarnings();
    } else if (tab === 'account') {
      accountSubpage = 'home';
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

      if (sheetSnaps.driver === 'peek') sheetSnaps.driver = 'half';
      panel.innerHTML = buildSheetFrame(
        `Active ${active.vehicleType}`,
        `${active.pickupName} → ${active.dropoffName}`,
        S.formatNgn(active.driverEarnNgn),
        `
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
        `
      );
      bindSheetDrag('driver');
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
      panel.innerHTML = buildSheetFrame(
        'Driver Offline',
        'Tap Go Online to accept rides',
        'Offline',
        `
        <div class="empty-state">
          <strong>You are currently offline</strong>
          <p>Tap <strong>Go Online</strong> above to start receiving Keke, Bike &amp; Parcel dispatch requests.</p>
        </div>
        `
      );
      bindSheetDrag('driver');
      return;
    }

    panel.innerHTML = buildSheetFrame(
      `Incoming Requests (${openReqs.length})`,
      openReqs.length ? 'Slide up to review & accept jobs' : 'Listening near Bingham campus…',
      'Live',
      `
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
      `
    );

    bindSheetDrag('driver');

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

  /* ==================== AVATAR & BOLT-INSPIRED ACCOUNT ==================== */
  function acctIcon(name) {
    const map = {
      user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="9.5" r="2.7"/><path d="M7.2 18.2a5.5 5.5 0 0 1 9.6 0"/></svg>`,
      card: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10.5h18M7 14.5h3"/></svg>`,
      help: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.3 1-1.3 1.9M12 17h.01"/></svg>`,
      shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v6c0 4.6 3 8.1 7 9 4-.9 7-4.4 7-9V6l-7-3Z"/><path d="m9.2 12.2 1.9 1.9 3.8-4"/></svg>`,
      pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg>`,
      settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .7.4 1.3 1 1.5.2.1.3.1.5.1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`,
      invite: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`,
      chevron: `<svg class="acct-row-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>`,
      back: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
      star: `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>`,
      cameraAdd: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L8 6.5H5A2 2 0 0 0 3 8.5v9A2 2 0 0 0 5 19.5h14a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-3L14.5 4Z"/><circle cx="12" cy="13" r="3"/></svg>`,
      idCard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16a3 3 0 0 1 5 0M14 10h4M14 14h3"/></svg>`,
      check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg>`,
      key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/></svg>`,
      logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>`,
      trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>`
    };
    return map[name] || '';
  }

  function renderAvatarInner(user, sizePx = 36) {
    if (user && user.avatarImage) {
      return `<img src="${S.escapeHtml(user.avatarImage)}" alt="${S.escapeHtml(user.name || 'User')} profile photo" />`;
    }
    // Neutral grey person silhouette (never letter initials like "CD")
    return `<svg width="${sizePx}" height="${sizePx}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.2" r="4.1"/><path d="M4.5 20.2c0-4.1 3.4-6.9 7.5-6.9s7.5 2.8 7.5 6.9a.8.8 0 0 1-.8.8H5.3a.8.8 0 0 1-.8-.8Z"/></svg>`;
  }

  function handleAvatarUpload(file, user, done) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Please choose an image file.');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        user.avatarImage = canvas.toDataURL('image/jpeg', 0.8);
        save();
        toast('Profile photo updated');
        done();
      };
      img.onerror = () => toast('Could not read that image.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function renderAccountSubHeader(rootId, title) {
    return `
      <div class="acct-sub-header">
        <button type="button" class="icon-btn" id="${rootId}-back-home" aria-label="Back to Account">
          ${acctIcon('back')}
        </button>
        <h2>${S.escapeHtml(title)}</h2>
      </div>
    `;
  }

  function renderAccountPanel(rootId, user) {
    const root = document.getElementById(rootId);
    if (!root || !user) return;
    const isDriver = user.role === 'DRIVER';
    const myTrips = state.trips.filter((t) => (isDriver ? t.driverId === user.id : t.riderId === user.id));
    const completed = myTrips.filter((t) => t.status === 'COMPLETED');
    const moneyTotal = completed.reduce((s, t) => s + Number(isDriver ? t.driverEarnNgn : t.fareNgn), 0);
    const locOptions = (selId) => state.locations.map((l) => `<option value="${l.id}" ${l.id === selId ? 'selected' : ''}>${S.escapeHtml(l.name)}</option>`).join('');

    const bindBackHome = () => {
      const btn = document.getElementById(`${rootId}-back-home`);
      if (btn) btn.onclick = () => { accountSubpage = 'home'; renderAccountPanel(rootId, user); };
    };

    const bindAvatarPicker = (inputId) => {
      const input = document.getElementById(inputId);
      if (input) input.onchange = (e) => handleAvatarUpload(e.target.files?.[0], user, () => renderAccountPanel(rootId, user));
    };

    // ----- Sub-page: Profile (Photo, Personal Info, Stats, Student ID) -----
    if (accountSubpage === 'profile') {
      const uniOptions = D.NIGERIAN_PRIVATE_UNIVERSITIES
        .map((u) => `<option value="${S.escapeHtml(u)}" ${u === user.university ? 'selected' : ''}>${S.escapeHtml(u)}</option>`)
        .join('');

      root.innerHTML = `
        <div class="acct-wrap">
          ${renderAccountSubHeader(rootId, 'Profile')}

          <div class="surface-card">
            <div class="row-gap" style="align-items:center;">
              <div class="acct-avatar-circle lg">${renderAvatarInner(user, 44)}</div>
              <div style="flex:1;min-width:0;">
                <strong style="font-size:1.02rem;display:block;">${S.escapeHtml(user.name)}</strong>
                <p style="font-size:0.8rem;">${S.formatPhone(user.phone)}</p>
                <div class="row-gap" style="margin-top:8px;gap:8px;">
                  <label class="btn btn-primary btn-xs" style="cursor:pointer;">
                    <input type="file" accept="image/*" id="${rootId}-avatar-input" hidden />
                    <span>${user.avatarImage ? 'Change Photo' : 'Add Photo'}</span>
                  </label>
                  ${user.avatarImage ? `<button type="button" class="btn btn-secondary btn-xs" id="${rootId}-avatar-remove">Remove</button>` : ''}
                </div>
              </div>
            </div>
            <div class="stat-grid" style="margin-top:4px;">
              <div class="stat-box"><small>Total Trips</small><strong>${myTrips.length}</strong></div>
              <div class="stat-box"><small>Completed</small><strong>${completed.length}</strong></div>
              ${isDriver ? `<div class="stat-box"><small>Net Earned</small><strong>${S.formatNgn(moneyTotal)}</strong></div>` : ''}
              <div class="stat-box"><small>Rating</small><strong>${user.rating || 4.9}★</strong></div>
            </div>
          </div>

          <div class="surface-card">
            <h3>Personal Details</h3>
            <div class="field"><label>Full Name</label><input id="${rootId}-prof-name" value="${S.escapeHtml(user.name)}" /></div>
            <div class="field"><label>Email <span class="opt">(Optional)</span></label><input id="${rootId}-prof-email" type="email" value="${S.escapeHtml(user.email || '')}" placeholder="student@binghamuni.edu.ng" /></div>
            <div class="field"><label>University</label><select id="${rootId}-prof-uni">${uniOptions}</select></div>
            <div class="field"><label>${isDriver ? 'Plate / Reg No.' : 'Matric / Student ID'}</label><input id="${rootId}-prof-matric" value="${S.escapeHtml(isDriver ? (user.plateNumber || '') : (user.matric || ''))}" /></div>
            <button type="button" class="btn btn-primary btn-sm" id="${rootId}-save-profile" style="align-self:flex-start;">Save Changes</button>
          </div>

          ${!isDriver ? `
            <div class="surface-card">
              <div class="row-between"><h3>Student ID Verification</h3><span class="badge ${user.idStatus === 'APPROVED' ? 'badge-purple' : 'badge-invert'}">${S.escapeHtml(user.idStatus)}</span></div>
              ${user.idRejectReason ? `<div class="inline-alert">Rejected: ${S.escapeHtml(user.idRejectReason)}</div>` : ''}
              ${user.idImage ? `<img src="${S.escapeHtml(user.idImage)}" alt="Your Student ID" class="id-preview-thumb" style="max-width:340px;" />` : `<p>Upload your Bingham Student ID card to unlock rides.</p>`}
              <label class="btn btn-outline-purple btn-sm" style="align-self:flex-start;cursor:pointer;">
                <input type="file" accept="image/*" id="${rootId}-id-upload" hidden />
                <span>${user.idImage ? 'Update ID Card Photo' : 'Upload ID Card Photo'}</span>
              </label>
            </div>
          ` : ''}
        </div>
      `;
      bindBackHome();
      bindAvatarPicker(`${rootId}-avatar-input`);
      const rem = document.getElementById(`${rootId}-avatar-remove`);
      if (rem) rem.onclick = () => { user.avatarImage = ''; save(); toast('Profile photo removed'); renderAccountPanel(rootId, user); };
      const idUpload = document.getElementById(`${rootId}-id-upload`);
      if (idUpload) idUpload.onchange = (e) => handleIdCardUpload(e.target.files?.[0], user, () => renderAccountPanel(rootId, user));
      document.getElementById(`${rootId}-save-profile`).onclick = () => {
        const nextName = document.getElementById(`${rootId}-prof-name`).value.trim();
        if (nextName.length < 2) return toast('Enter a valid name.');
        user.name = nextName;
        user.email = document.getElementById(`${rootId}-prof-email`).value.trim();
        user.university = document.getElementById(`${rootId}-prof-uni`).value;
        const mVal = document.getElementById(`${rootId}-prof-matric`).value.trim();
        if (isDriver) user.plateNumber = mVal;
        else user.matric = mVal;
        save();
        toast('Profile saved');
        renderAccountPanel(rootId, user);
      };
      return;
    }

    // ----- Sub-page: Payment -----
    if (accountSubpage === 'payment') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${renderAccountSubHeader(rootId, 'Payment')}
          <div class="acct-menu-card">
            ${['Cash', 'Campus Wallet', 'Bank Transfer'].map((m) => `
              <button type="button" class="acct-pay-option ${user.paymentPref === m ? 'active' : ''}" data-pay-pref="${m}">
                <span>${m}</span>
                <span class="acct-pay-check">${user.paymentPref === m ? acctIcon('check') : ''}</span>
              </button>
            `).join('')}
          </div>
          <p style="font-size:0.8rem;color:var(--text-faint);margin:0 4px;">Selected method is used by default whenever you book a Keke, Bike, or Parcel delivery.</p>
        </div>
      `;
      bindBackHome();
      root.querySelectorAll('[data-pay-pref]').forEach((b) => {
        b.onclick = () => { user.paymentPref = b.dataset.payPref; save(); toast(`Default payment: ${user.paymentPref}`); renderAccountPanel(rootId, user); };
      });
      return;
    }

    // ----- Sub-page: Support -----
    if (accountSubpage === 'support') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${renderAccountSubHeader(rootId, 'Support')}
          <div class="surface-card">
            <h3>Help &amp; FAQs</h3>
            <div>
              ${D.FAQS.map((f) => `<details class="faq-item"><summary>${S.escapeHtml(f.q)}</summary><p>${S.escapeHtml(f.a)}</p></details>`).join('')}
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block" id="${rootId}-report-issue">Report an Issue</button>
        </div>
      `;
      bindBackHome();
      document.getElementById(`${rootId}-report-issue`).onclick = () => openComplaintModal('');
      return;
    }

    // ----- Sub-page: Safety -----
    if (accountSubpage === 'safety') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${renderAccountSubHeader(rootId, 'Safety')}
          <div class="surface-card">
            <div class="switch-row">
              <div><strong style="font-size:0.9rem;">4-Digit Boarding PIN</strong><p>Require drivers to verify your PIN before departure.</p></div>
              <button type="button" class="switch ${user.pinEnabled ? 'on' : ''}" id="${rootId}-pin-toggle" aria-label="Toggle 4-digit boarding PIN"></button>
            </div>
            <div class="pin-display">
              ${String(user.boardingPin || '0000').split('').map((d) => `<div class="pin-digit">${S.escapeHtml(d)}</div>`).join('')}
            </div>
            <button type="button" class="btn btn-outline-purple btn-xs" id="${rootId}-pin-regen" style="align-self:center;">Regenerate PIN</button>
          </div>
          <div class="surface-card">
            <h3>Emergency Contact</h3>
            <div class="grid-2">
              <div class="field"><label>Contact Name</label><input id="${rootId}-emg-name" value="${S.escapeHtml(user.emergencyName || '')}" placeholder="e.g. Campus Security" /></div>
              <div class="field"><label>Phone Number</label><input id="${rootId}-emg-phone" type="tel" value="${S.escapeHtml(user.emergencyPhone || '')}" placeholder="0803 000 9911" /></div>
            </div>
            <div class="row-gap">
              <button type="button" class="btn btn-secondary btn-sm" id="${rootId}-save-emg">Save Contact</button>
              ${user.emergencyPhone ? `<a class="btn btn-primary btn-sm" href="tel:${S.normalizePhone(user.emergencyPhone)}">Call Contact</a>` : ''}
            </div>
          </div>
        </div>
      `;
      bindBackHome();
      document.getElementById(`${rootId}-pin-toggle`).onclick = () => { user.pinEnabled = !user.pinEnabled; save(); renderAccountPanel(rootId, user); };
      document.getElementById(`${rootId}-pin-regen`).onclick = () => { user.boardingPin = S.generatePin(); save(); toast(`New boarding PIN: ${user.boardingPin}`); renderAccountPanel(rootId, user); };
      document.getElementById(`${rootId}-save-emg`).onclick = () => {
        user.emergencyName = document.getElementById(`${rootId}-emg-name`).value.trim();
        user.emergencyPhone = S.normalizePhone(document.getElementById(`${rootId}-emg-phone`).value);
        save();
        toast('Emergency contact saved');
        renderAccountPanel(rootId, user);
      };
      return;
    }

    // ----- Sub-page: Saved Places -----
    if (accountSubpage === 'places') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${renderAccountSubHeader(rootId, 'Saved places')}
          <div class="surface-card">
            <div class="field"><label>Saved Hostel / Home</label><select id="${rootId}-home">${locOptions(user.savedHomeId)}</select></div>
            <div class="field"><label>Saved Faculty / Office</label><select id="${rootId}-fac">${locOptions(user.savedFacultyId)}</select></div>
            <button type="button" class="btn btn-primary btn-sm" id="${rootId}-save-places" style="align-self:flex-start;">Save Places</button>
          </div>
        </div>
      `;
      bindBackHome();
      document.getElementById(`${rootId}-save-places`).onclick = () => {
        user.savedHomeId = document.getElementById(`${rootId}-home`).value;
        user.savedFacultyId = document.getElementById(`${rootId}-fac`).value;
        save();
        toast('Saved Hostel & Faculty places');
      };
      return;
    }

    // ----- Sub-page: Settings -----
    if (accountSubpage === 'settings') {
      const activeLayer = getPreferredMapLayer();
      root.innerHTML = `
        <div class="acct-wrap">
          ${renderAccountSubHeader(rootId, 'Settings')}
          <div class="surface-card" style="gap:10px;">
            <div>
              <strong style="font-size:0.9rem;">Map View</strong>
              <p style="margin:2px 0 0;font-size:0.8rem;color:var(--text-muted);">Choose how the campus map looks on your home screen.</p>
            </div>
            <div class="map-style-grid" role="group" aria-label="Map style">
              <button type="button" class="map-style-opt ${activeLayer === 'street' ? 'active' : ''}" data-set-map-layer="street">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>
                <span>Street</span>
              </button>
              <button type="button" class="map-style-opt ${activeLayer === 'satellite' ? 'active' : ''}" data-set-map-layer="satellite">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>
                <span>Satellite</span>
              </button>
              <button type="button" class="map-style-opt ${activeLayer === 'dark' ? 'active' : ''}" data-set-map-layer="dark">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div class="surface-card" style="gap:10px;">
            <div class="switch-row">
              <div><strong style="font-size:0.9rem;">Dark Mode</strong><p>Black &amp; purple dark mode or crisp light mode.</p></div>
              <button type="button" class="switch ${state.theme === 'dark' ? 'on' : ''}" id="${rootId}-dark-toggle" aria-label="Toggle dark mode"></button>
            </div>
            <div class="switch-row" style="border-top:1px solid var(--border);padding-top:12px;">
              <div><strong style="font-size:0.9rem;">Low-Bandwidth Map</strong><p>Use lightweight dark map tiles by default.</p></div>
              <button type="button" class="switch ${state.lowBandwidth ? 'on' : ''}" id="${rootId}-lb-toggle" aria-label="Toggle low bandwidth map"></button>
            </div>
          </div>

          <div class="acct-menu-card">
            <button type="button" class="acct-menu-row" id="${rootId}-change-pwd">
              <span class="acct-row-icon">${acctIcon('key')}</span>
              <span class="acct-row-text"><span class="acct-row-title">Change Password</span></span>
              ${acctIcon('chevron')}
            </button>
            <button type="button" class="acct-menu-row" id="${rootId}-logout">
              <span class="acct-row-icon">${acctIcon('logout')}</span>
              <span class="acct-row-text"><span class="acct-row-title">Sign Out</span></span>
              ${acctIcon('chevron')}
            </button>
            <button type="button" class="acct-menu-row" id="${rootId}-delete-acc">
              <span class="acct-row-icon accent">${acctIcon('trash')}</span>
              <span class="acct-row-text"><span class="acct-row-title">Delete Account</span><span class="acct-row-sub">Password-confirmed permanent removal</span></span>
              ${acctIcon('chevron')}
            </button>
          </div>
        </div>
      `;
      bindBackHome();
      root.querySelectorAll('[data-set-map-layer]').forEach((btn) => {
        btn.onclick = () => {
          const next = btn.dataset.setMapLayer;
          state.mapLayer = next;
          state.lowBandwidth = (next === 'dark');
          save();
          M.setLayer('rider', next);
          M.setLayer('driver', next);
          syncLayerButtons('driver', next);
          toast(`Map view set to ${next.charAt(0).toUpperCase() + next.slice(1)}`);
          renderAccountPanel(rootId, user);
        };
      });
      document.getElementById(`${rootId}-dark-toggle`).onclick = () => { applyTheme(state.theme === 'dark' ? 'light' : 'dark'); renderAccountPanel(rootId, user); };
      document.getElementById(`${rootId}-lb-toggle`).onclick = () => {
        state.lowBandwidth = !state.lowBandwidth;
        if (state.lowBandwidth) state.mapLayer = 'dark';
        else if (state.mapLayer === 'dark') state.mapLayer = 'street';
        save();
        const next = getPreferredMapLayer();
        M.setLayer('rider', next);
        M.setLayer('driver', next);
        syncLayerButtons('driver', next);
        renderAccountPanel(rootId, user);
      };
      document.getElementById(`${rootId}-change-pwd`).onclick = () => openChangePasswordModal(user);
      document.getElementById(`${rootId}-logout`).onclick = logout;
      document.getElementById(`${rootId}-delete-acc`).onclick = () => openDeleteAccountModal(user);
      return;
    }

    // ----- Sub-page: Invite Friends -----
    if (accountSubpage === 'invite') {
      root.innerHTML = `
        <div class="acct-wrap">
          ${renderAccountSubHeader(rootId, 'Invite Friends')}
          <div class="surface-card">
            <h3>Share Your Code</h3>
            <p>Invite coursemates at Bingham University to ride with Campus Rider.</p>
            <div class="invite-code-box">
              <code>${S.escapeHtml(user.inviteCode || 'CR-BHU-100')}</code>
              <div class="row-gap" style="gap:6px;">
                <button type="button" class="btn btn-secondary btn-xs" id="${rootId}-copy-inv">Copy</button>
                <button type="button" class="btn btn-primary btn-xs" id="${rootId}-share-inv">Share</button>
              </div>
            </div>
          </div>
        </div>
      `;
      bindBackHome();
      const invMsg = `Ride across Bingham University, Karu with Campus Rider! Use my invite code: ${user.inviteCode}`;
      document.getElementById(`${rootId}-copy-inv`).onclick = () => S.copyText(user.inviteCode).then(() => toast('Invite code copied'));
      document.getElementById(`${rootId}-share-inv`).onclick = () => S.shareContent('Join Campus Rider', invMsg).then(() => toast('Invite ready to share'));
      return;
    }

    // ----- Account Home (Bolt-inspired clean menu) -----
    const needsId = !isDriver && user.idStatus !== 'APPROVED';
    const profileSub = !isDriver
      ? (user.idStatus === 'APPROVED' ? '' : user.idStatus === 'PENDING' ? 'ID pending review' : user.idStatus === 'REJECTED' ? 'Re-upload Student ID' : 'Verify Student ID')
      : (user.driverVerified ? '' : 'Driver verification pending');

    const bannerTitle = user.idStatus === 'PENDING' ? 'Student ID under review' : user.idStatus === 'REJECTED' ? 'Student ID needs re-upload' : 'Verify your Student ID';
    const bannerDesc = user.idStatus === 'PENDING'
      ? 'Admin is reviewing your card. Booking unlocks once approved.'
      : user.idStatus === 'REJECTED'
        ? (user.idRejectReason || 'Please upload a clearer photo of your Student ID.')
        : 'Upload your Bingham Student ID card to unlock Keke, Bike & Parcel bookings.';
    const bannerCta = user.idStatus === 'PENDING' ? 'View status' : 'Upload now';

    root.innerHTML = `
      <div class="acct-wrap">
        <h1 class="acct-page-title">Account</h1>

        <div class="acct-header-row">
          <div class="acct-user-meta">
            <h2 class="acct-user-name">${S.escapeHtml(user.name)}</h2>
            <div class="acct-rating-row">
              ${acctIcon('star')}
              <span>${S.escapeHtml(String(user.rating || 4.9))}</span>
            </div>
            <p class="acct-uni-sub">${S.escapeHtml(user.university || 'Bingham University, Karu')}</p>
          </div>
          <label class="acct-avatar-btn" for="${rootId}-home-avatar" aria-label="Upload profile photo" title="Upload profile photo">
            <input type="file" accept="image/*" id="${rootId}-home-avatar" hidden />
            <span class="acct-avatar-circle">${renderAvatarInner(user, 34)}</span>
            <span class="acct-cam-badge">${acctIcon('cameraAdd')}</span>
          </label>
        </div>

        ${needsId ? `
          <button type="button" class="acct-banner" data-acct-nav="profile">
            <span class="acct-banner-icon">${acctIcon('idCard')}</span>
            <span class="acct-banner-body">
              <strong>${S.escapeHtml(bannerTitle)}</strong>
              <p>${S.escapeHtml(bannerDesc)}</p>
              <span class="acct-banner-cta">${S.escapeHtml(bannerCta)}</span>
            </span>
          </button>
        ` : ''}

        <div class="acct-menu-card">
          <button type="button" class="acct-menu-row" data-acct-nav="profile">
            <span class="acct-row-icon">${acctIcon('user')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Profile</span>
              ${profileSub ? `<span class="acct-row-sub accent">${S.escapeHtml(profileSub)}</span>` : ''}
            </span>
            ${acctIcon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-acct-nav="payment">
            <span class="acct-row-icon">${acctIcon('card')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Payment</span>
              <span class="acct-row-sub">${S.escapeHtml(user.paymentPref || 'Cash')}</span>
            </span>
            ${acctIcon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-acct-nav="support">
            <span class="acct-row-icon">${acctIcon('help')}</span>
            <span class="acct-row-text"><span class="acct-row-title">Support</span></span>
            ${acctIcon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-acct-nav="safety">
            <span class="acct-row-icon">${acctIcon('shield')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Safety</span>
              <span class="acct-row-sub">${user.pinEnabled ? 'Boarding PIN on' : 'Boarding PIN off'}</span>
            </span>
            ${acctIcon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-acct-nav="places">
            <span class="acct-row-icon">${acctIcon('pin')}</span>
            <span class="acct-row-text"><span class="acct-row-title">Saved places</span></span>
            ${acctIcon('chevron')}
          </button>
          <button type="button" class="acct-menu-row" data-acct-nav="settings">
            <span class="acct-row-icon">${acctIcon('settings')}</span>
            <span class="acct-row-text"><span class="acct-row-title">Settings</span></span>
            ${acctIcon('chevron')}
          </button>
        </div>

        <div class="acct-menu-card">
          <button type="button" class="acct-menu-row" data-acct-nav="invite">
            <span class="acct-row-icon accent">${acctIcon('invite')}</span>
            <span class="acct-row-text">
              <span class="acct-row-title">Invite Friends</span>
              <span class="acct-row-sub">Share code ${S.escapeHtml(user.inviteCode || 'CR-BHU-100')}</span>
            </span>
            ${acctIcon('chevron')}
          </button>
        </div>
      </div>
    `;

    bindAvatarPicker(`${rootId}-home-avatar`);
    root.querySelectorAll('[data-acct-nav]').forEach((btn) => {
      btn.onclick = () => {
        accountSubpage = btn.dataset.acctNav;
        renderAccountPanel(rootId, user);
      };
    });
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
    const user = getUser();
    if (!user) return showView('welcome');
    try {
      A.render({
        state,
        user,
        save,
        toast,
        openModal,
        closeModal,
        logAudit
      });
    } catch (err) {
      toast('Admin panel error: ' + (err && err.message ? err.message : 'Unable to render'));
    }
  }

  /* ==================== MAP LAYER & SEARCH HELPERS ==================== */
  function syncLayerButtons(target, layer) {
    document.querySelectorAll(`[data-map-target="${target}"]`).forEach((b) => {
      b.classList.toggle('active', b.dataset.mapLayer === layer);
    });
  }

  function wireSearch() {
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.inline-search-box')) {
        const inlineBox = document.getElementById('sheet-search-results');
        if (inlineBox) inlineBox.classList.add('hidden');
      }
    });
  }

  /* ==================== ANDROID BACK BUTTON HANDLER ==================== */
  window.campusRiderHandleBack = () => {
    const modal = document.getElementById('modal-root');
    if (modal && !modal.classList.contains('hidden')) { closeModal(); return true; }
    const sidebar = document.getElementById('admin-sidebar');
    if (sidebar && sidebar.classList.contains('open')) { sidebar.classList.remove('open'); return true; }
    if (currentView === 'auth') { showView('welcome'); return true; }
    if (currentView === 'rider' && riderTab === 'ride' && riderSheetMode === 'route') {
      riderSheetMode = 'home';
      focusInlineSearch = false;
      sheetSnaps.rider = 'half';
      refreshRiderMapAndSheet();
      return true;
    }
    if (currentView === 'rider' && riderTab === 'ride' && window.innerWidth < 860 && sheetSnaps.rider !== 'peek') {
      applySheetSnap('rider', 'peek'); return true;
    }
    if (currentView === 'driver' && driverTab === 'dispatch' && window.innerWidth < 860 && sheetSnaps.driver !== 'peek') {
      applySheetSnap('driver', 'peek'); return true;
    }
    if (currentView === 'rider' && riderTab === 'account' && accountSubpage !== 'home') {
      accountSubpage = 'home'; renderAccountPanel('rider-account-root', getUser()); return true;
    }
    if (currentView === 'driver' && driverTab === 'account' && accountSubpage !== 'home') {
      accountSubpage = 'home'; renderAccountPanel('driver-account-root', getUser()); return true;
    }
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

    window.addEventListener('resize', () => {
      if (currentView === 'rider' && riderTab === 'ride') applySheetSnap('rider', sheetSnaps.rider);
      if (currentView === 'driver' && driverTab === 'dispatch') applySheetSnap('driver', sheetSnaps.driver);
    });

    // Restore session or start on Welcome
    const existing = getUser();
    if (existing) routeByRole(existing);
    else showView('welcome');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
