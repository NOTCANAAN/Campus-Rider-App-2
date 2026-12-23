/* =====================================================================
   Campus Rider — Bingham University Seed Data & State Migration
   Supports: Two-Level Admin (SUPER_ADMIN & OPS_ADMIN), Vehicles (KEKE/BIKE/CAR/PARCEL),
   Customer Care & Complaints, Refund Requests, Lost Property, Safety/SOS,
   15% Cash Commission Ledger, Wallet Withdrawals & Notifications
   ===================================================================== */

window.CRData = (() => {
  'use strict';
  const S = window.CRSecurity;
  const RBAC = window.CRRBAC;

  const CAMPUS_CENTER = [8.955938, 7.699438];
  const CAMPUS_BOUNDS = [[8.9522, 7.6932], [8.9630, 7.7068]];

  const COMPLAINT_STATUSES = [
    'New',
    'Under Review',
    'Awaiting Response',
    'Escalated',
    'Resolved',
    'Closed'
  ];

  const COMPLAINT_CATEGORIES = [
    'Trip Issue',
    'Driver Conduct',
    'Safety Incident',
    'Payment / Fare',
    'Refund Request',
    'Lost Property',
    'Support Ticket',
    'App Issue'
  ];

  const NIGERIAN_PRIVATE_UNIVERSITIES = [
    'Bingham University, Karu',
    'Achievers University, Owo',
    'Adeleke University, Ede',
    'Afe Babalola University, Ado-Ekiti',
    'African University of Science and Technology, Abuja',
    'Ajayi Crowther University, Oyo',
    'Al-Hikmah University, Ilorin',
    'Al-Qalam University, Katsina',
    'American University of Nigeria, Yola',
    'Augustine University, Ilara',
    'Babcock University, Ilishan-Remo',
    'Baze University, Abuja',
    'Bells University of Technology, Ota',
    'Benson Idahosa University, Benin City',
    'Bowen University, Iwo',
    'Caleb University, Imota',
    'Caritas University, Enugu',
    'Chrisland University, Abeokuta',
    'Christopher University, Mowe',
    'Covenant University, Ota',
    'Crawford University, Igbesa',
    'Crescent University, Abeokuta',
    'Edwin Clark University, Kiagbodo',
    'Elizade University, Ilara-Mokin',
    'Evangel University, Akaeze',
    'Fountain University, Osogbo',
    'Godfrey Okoye University, Enugu',
    'Gregory University, Uturu',
    'Hallmark University, Ijebu-Itele',
    'Hezekiah University, Umudi',
    'Igbinedion University, Okada',
    'Joseph Ayo Babalola University, Ikeji-Arakeji',
    'Kings University, Ode-Omu',
    'Kola Daisi University, Ibadan',
    'Landmark University, Omu-Aran',
    'Lead City University, Ibadan',
    'Madonna University, Okija',
    'McPherson University, Seriki Sotayo',
    'Mountain Top University, Prayer City',
    'Nile University of Nigeria, Abuja',
    'Novena University, Ogume',
    'Obong University, Obong Ntak',
    'Oduduwa University, Ipetumodu',
    'Pan-Atlantic University, Lagos',
    'Paul University, Awka',
    "Redeemer's University, Ede",
    'Rhema University, Aba',
    'Salem University, Lokoja',
    'Skyline University Nigeria, Kano',
    'Summit University, Offa',
    'Tansian University, Umunya',
    'Veritas University, Abuja',
    'Wellspring University, Benin City',
    'Wesley University, Ondo',
    'Western Delta University, Oghara'
  ];

  function createDefaultLocations() {
    return [
      // === VERIFIED BINGHAM UNIVERSITY PLUS CODE COORDINATES ===
      { id: 'loc_chapel', name: 'Chapel', category: 'Worship', lat: 8.953912, lng: 7.699703, plusCode: '6FW9XM3X+HV8', status: 'VERIFIED', popular: true, description: 'Verified BHU Chapel Plus Code coordinate.' },
      { id: 'loc_ict', name: 'ICT Centre', category: 'ICT', lat: 8.954187, lng: 7.695141, plusCode: '6FW9XM3W+M3C', status: 'VERIFIED', popular: true, description: 'Verified ICT Centre Plus Code coordinate.' },
      { id: 'loc_new_boys', name: 'New Boys Hostel', category: 'Hostel', lat: 8.955338, lng: 7.703891, plusCode: '6FW9XP43+4HJ', status: 'VERIFIED', popular: true, description: 'Verified New Boys Hostel Plus Code coordinate.' },
      { id: 'loc_portfolio', name: 'Portfolio Hostel', category: 'Hostel', lat: 8.955939, lng: 7.705106, plusCode: '', status: 'VERIFIED', popular: true, description: 'Verified eastern residential hostel GPS pin.' },
      { id: 'loc_newest_hostel', name: 'Newest Hostel', category: 'Hostel', lat: 8.956392, lng: 7.704899, plusCode: '', status: 'VERIFIED', popular: true, description: 'Verified Newest Hostel GPS pin near Portfolio Hostel.' },
      { id: 'loc_anchor', name: 'Main Campus Anchor', category: 'Landmark', lat: 8.955938, lng: 7.699438, plusCode: '6FW9XM4X+9Q', status: 'VERIFIED', popular: false, description: 'Verified central campus reference anchor.' },
      { id: 'loc_animal_house', name: 'Bingham Animal House', category: 'Facility', lat: 8.958187, lng: 7.697453, plusCode: '6FW9XM5W+7XG', status: 'VERIFIED', popular: false, description: 'Verified Animal House Plus Code coordinate.' },
      { id: 'loc_boys_area', name: 'Boys Hostel Area', category: 'Hostel', lat: 8.961787, lng: 7.698672, plusCode: '6FW9XM6X+PF7', status: 'VERIFIED', popular: true, description: 'Verified northern Boys Hostel Area Plus Code coordinate.' },

      // === APPROXIMATE CAMPUS MARKERS ===
      { id: 'loc_green_plaza', name: 'Green Plaza', category: 'Plaza', lat: 8.95545, lng: 7.69970, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Student hangout & shopping plaza — Approximate until verified.' },
      { id: 'loc_old_boys', name: 'Old Boys Hostel', category: 'Hostel', lat: 8.95505, lng: 7.70260, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Approximate until verified via Admin Map Manager.' },
      { id: 'loc_newest_boys', name: 'Newest Boys Hostel', category: 'Hostel', lat: 8.95615, lng: 7.70420, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Approximate until verified.' },
      { id: 'loc_old_girls', name: 'Old Girls Hostel', category: 'Hostel', lat: 8.95470, lng: 7.70090, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Approximate until verified.' },
      { id: 'loc_girls_1', name: 'Girls Hostel 1', category: 'Hostel', lat: 8.95495, lng: 7.70140, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Female hostel lane — Approximate until verified.' },
      { id: 'loc_girls_2', name: 'Girls Hostel 2', category: 'Hostel', lat: 8.95515, lng: 7.70185, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Female hostel lane — Approximate until verified.' },
      { id: 'loc_girls_3', name: 'Girls Hostel 3', category: 'Hostel', lat: 8.95540, lng: 7.70225, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Female hostel lane — Approximate until verified.' },
      { id: 'loc_newest_girls', name: 'Newest Girls Hostel', category: 'Hostel', lat: 8.95665, lng: 7.70345, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Approximate until verified.' },
      { id: 'loc_big_cafe', name: 'Big Cafe', category: 'Cafeteria', lat: 8.95565, lng: 7.70085, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Main student cafeteria — Approximate until verified.' },
      { id: 'loc_munch_box', name: 'Munch Box', category: 'Cafeteria', lat: 8.95535, lng: 7.70020, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Campus eatery — Approximate until verified.' },
      { id: 'loc_ss_special', name: 'S.S Special', category: 'Cafeteria', lat: 8.95515, lng: 7.69960, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Student food spot — Approximate until verified.' },
      { id: 'loc_nabis', name: 'Nabis', category: 'Cafeteria', lat: 8.95580, lng: 7.70135, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Cafeteria & refreshments — Approximate until verified.' },
      { id: 'loc_omega', name: 'Omega', category: 'Cafeteria', lat: 8.95595, lng: 7.70210, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Cafeteria — Approximate until verified.' },
      { id: 'loc_ngk', name: 'NGK', category: 'Cafeteria', lat: 8.95485, lng: 7.70010, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Student eatery — Approximate until verified.' },
      { id: 'loc_ultimate', name: 'Ultimate', category: 'Cafeteria', lat: 8.95620, lng: 7.70280, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Eatery near hostel corridor — Approximate until verified.' },
      { id: 'loc_etc_cafe', name: 'ETC Cafe', category: 'Cafeteria', lat: 8.95705, lng: 7.69890, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Campus cafeteria — Approximate until verified.' },
      { id: 'loc_indomie_plaza', name: 'Indomie Plaza', category: 'Plaza', lat: 8.95745, lng: 7.69885, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Student plaza & food spot — Approximate until verified.' },
      { id: 'loc_clinic', name: 'Bingham Clinic', category: 'Facility', lat: 8.95655, lng: 7.70015, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'University health clinic — Approximate until verified.' },
      { id: 'loc_senate', name: 'Senate Building', category: 'Admin', lat: 8.95635, lng: 7.69820, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Central administrative block — Approximate until verified.' },
      { id: 'loc_library', name: 'University Library', category: 'Library', lat: 8.95585, lng: 7.69780, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Main campus library — Approximate until verified.' },
      { id: 'loc_gate', name: 'Main Security Gate', category: 'Gate', lat: 8.95370, lng: 7.69460, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Primary gate off Abuja–Keffi Expressway — Approximate until verified.' },
      { id: 'loc_east_gate', name: 'Eastern Gate', category: 'Gate', lat: 8.95690, lng: 7.70580, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Secondary gate — Approximate until verified.' },
      { id: 'loc_fac_comp', name: 'Faculty of Computing', category: 'Faculty', lat: 8.95455, lng: 7.69575, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Near ICT Centre — Approximate until verified.' },
      { id: 'loc_fac_polsci', name: 'Faculty of Political Science', category: 'Faculty', lat: 8.95525, lng: 7.69670, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Social Sciences wing — Approximate until verified.' },
      { id: 'loc_fac_med', name: 'Faculty of Medicine', category: 'Faculty', lat: 8.95665, lng: 7.69640, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'College of Health Sciences — Approximate until verified.' },
      { id: 'loc_fac_pharm', name: 'Faculty of Pharmacy', category: 'Faculty', lat: 8.95695, lng: 7.69705, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Pharmaceutical Sciences — Approximate until verified.' },
      { id: 'loc_fac_phys', name: 'Faculty of Physiology', category: 'Faculty', lat: 8.95645, lng: 7.69740, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Basic Medical Sciences — Approximate until verified.' },
      { id: 'loc_basic_sci', name: 'School of Basic Sciences', category: 'Faculty', lat: 8.95495, lng: 7.69695, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Foundational sciences — Approximate until verified.' },
      { id: 'loc_lecture_hall', name: 'Main Lecture Hall Complex', category: 'Faculty', lat: 8.95545, lng: 7.69725, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Primary lecture theatres — Approximate until verified.' }
    ];
  }

  function createDefaultFares() {
    return {
      KEKE: { label: 'Keke Napep', minFare: 150, baseFare: 100, perKm: 120, perMin: 15, commissionPct: 15, cancelFee: 50, promoPct: 0, promoLabel: '' },
      BIKE: { label: 'Motorcycle (Bike)', minFare: 100, baseFare: 70, perKm: 90, perMin: 10, commissionPct: 15, cancelFee: 50, promoPct: 0, promoLabel: '' },
      CAR: { label: 'Car Ride', minFare: 300, baseFare: 200, perKm: 200, perMin: 25, commissionPct: 15, cancelFee: 100, promoPct: 0, promoLabel: '' },
      PARCEL: { label: 'Send Parcel', minFare: 150, baseFare: 120, perKm: 100, perMin: 12, commissionPct: 15, cancelFee: 50, promoPct: 0, promoLabel: '' }
    };
  }

  function createDefaultPlatformSettings() {
    return {
      commissionPct: 15,
      requestTimeoutSec: 30,
      emergencyPhone: '112',
      campusSecurityPhone: '08030009911',
      supportPhone: '08030009911',
      supportEmail: 'support@binghamuni.edu.ng',
      platformNotice: ''
    };
  }

  function computeCommission(fareNgn, pct = 15) {
    const fare = Math.max(0, Math.round(Number(fareNgn || 0)));
    const rate = Math.min(50, Math.max(0, Number(pct)));
    const commissionNgn = Math.round((fare * rate) / 100);
    return { fareNgn: fare, commissionPct: rate, commissionNgn, driverEarnNgn: Math.max(0, fare - commissionNgn) };
  }

  function getBusyDriverIds(trips) {
    const busy = new Set();
    (trips || []).forEach((t) => {
      if (t.driverId && ['ACCEPTED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(t.status)) {
        busy.add(t.driverId);
      }
    });
    return busy;
  }

  function isDriverAvailable(driver, busyDriverIds = new Set()) {
    if (!driver || driver.role !== 'DRIVER') return false;
    if (driver.status !== 'ACTIVE') return false;
    if (!driver.driverVerified) return false;
    if (driver.driverFlagged) return false;
    if (!driver.isOnline) return false;
    if (busyDriverIds.has(driver.id)) return false;
    if (typeof driver.lat !== 'number' || typeof driver.lng !== 'number') return false;
    return true;
  }

  function roundCoordForDiscovery(val) {
    return Math.round(Number(val) * 10000) / 10000;
  }

  function createSampleIdSvgDataUrl(name, matric) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="310" viewBox="0 0 520 310">
      <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#181822"/><stop offset="100%" stop-color="#3B1378"/></linearGradient></defs>
      <rect width="520" height="310" rx="22" fill="url(#bg)"/>
      <rect x="20" y="20" width="480" height="270" rx="14" fill="none" stroke="#A855F7" stroke-opacity="0.6" stroke-width="2"/>
      <text x="42" y="64" fill="#DDD6FE" font-family="sans-serif" font-size="14" font-weight="700" letter-spacing="2">BINGHAM UNIVERSITY • KARU</text>
      <text x="42" y="92" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="800">STUDENT IDENTITY CARD</text>
      <rect x="42" y="122" width="106" height="126" rx="12" fill="#2A243B" stroke="#7C3AED" stroke-width="2"/>
      <circle cx="95" cy="166" r="24" fill="#DDD6FE"/>
      <path d="M58 232c6-24 68-24 74 0" fill="#A855F7"/>
      <text x="172" y="152" fill="#A855F7" font-family="sans-serif" font-size="12" font-weight="700">FULL NAME</text>
      <text x="172" y="178" fill="#FFFFFF" font-family="sans-serif" font-size="20" font-weight="700">${S.escapeHtml(name)}</text>
      <text x="172" y="214" fill="#A855F7" font-family="sans-serif" font-size="12" font-weight="700">MATRIC NUMBER</text>
      <text x="172" y="240" fill="#DDD6FE" font-family="monospace" font-size="18" font-weight="700">${S.escapeHtml(matric)}</text>
      <rect x="380" y="220" width="96" height="34" rx="8" fill="#7C3AED"/>
      <text x="428" y="242" fill="#FFFFFF" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800">VALID ID</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  function createSampleDocSvgDataUrl(title, owner, number) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="290" viewBox="0 0 520 290">
      <rect width="520" height="290" rx="20" fill="#181822"/>
      <rect x="18" y="18" width="484" height="254" rx="14" fill="none" stroke="#7C3AED" stroke-width="2"/>
      <text x="38" y="60" fill="#A855F7" font-family="sans-serif" font-size="13" font-weight="800" letter-spacing="1.5">CAMPUS RIDER VERIFICATION DOC</text>
      <text x="38" y="96" fill="#FFFFFF" font-family="sans-serif" font-size="24" font-weight="800">${S.escapeHtml(title)}</text>
      <text x="38" y="146" fill="#B6B3C7" font-family="sans-serif" font-size="12" font-weight="700">HOLDER</text>
      <text x="38" y="172" fill="#FFFFFF" font-family="sans-serif" font-size="19" font-weight="700">${S.escapeHtml(owner)}</text>
      <text x="38" y="212" fill="#B6B3C7" font-family="sans-serif" font-size="12" font-weight="700">REFERENCE</text>
      <text x="38" y="238" fill="#DDD6FE" font-family="monospace" font-size="17" font-weight="700">${S.escapeHtml(number)}</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  function createInitialState() {
    const now = Date.now();
    const day = 24 * 3600 * 1000;

    const users = [
      {
        id: 'usr_admin',
        name: 'Campus Main Admin',
        phone: '08000000001',
        email: 'admin@binghamuni.edu.ng',
        university: 'Bingham University, Karu',
        matric: 'ADM-001',
        role: 'ADMIN',
        adminRole: RBAC.ADMIN_ROLES.SUPER_ADMIN,
        permissions: [...RBAC.ALL_PERMISSIONS],
        status: 'ACTIVE',
        passwordHash: S.hashPassword('Admin@2026'),
        mustChangePassword: false,
        idStatus: 'APPROVED',
        idImage: '',
        idRejectReason: '',
        savedHomeId: 'loc_anchor',
        savedFacultyId: 'loc_senate',
        paymentPref: 'Cash',
        pinEnabled: true,
        boardingPin: '4820',
        emergencyName: 'Bingham Security Unit',
        emergencyPhone: '08030009911',
        inviteCode: 'CR-ADMN-100',
        createdAt: now - 30 * day
      },
      {
        id: 'usr_ops_admin',
        name: 'Customer Care Admin',
        phone: '08000000002',
        email: 'ops@binghamuni.edu.ng',
        university: 'Bingham University, Karu',
        matric: 'ADM-OPS-001',
        role: 'ADMIN',
        adminRole: RBAC.ADMIN_ROLES.OPS_ADMIN,
        permissions: [...RBAC.DEFAULT_OPS_PERMISSIONS],
        status: 'ACTIVE',
        passwordHash: S.hashPassword('Ops@2026'),
        mustChangePassword: false,
        idStatus: 'APPROVED',
        idImage: '',
        idRejectReason: '',
        savedHomeId: 'loc_anchor',
        savedFacultyId: 'loc_senate',
        paymentPref: 'Cash',
        pinEnabled: true,
        boardingPin: '4825',
        emergencyName: 'Bingham Security Unit',
        emergencyPhone: '08030009911',
        inviteCode: 'CR-OPSA-200',
        createdAt: now - 21 * day
      }
    ];

    return {
      version: 4,
      freshResetV4: true,
      theme: 'dark',
      lowBandwidth: false,
      currentUserId: null,
      users,
      locations: createDefaultLocations(),
      fares: createDefaultFares(),
      platformSettings: createDefaultPlatformSettings(),
      trips: [],
      transactions: [],
      commissions: [],
      withdrawals: [],
      refundRequests: [],
      complaints: [],
      emergencyIncidents: [],
      rideShareLinks: [],
      driverRatings: [],
      messages: [],
      notifications: [],
      announcements: [],
      auditLogs: []
    };
  }

  function normalizeComplaintStatus(raw) {
    if (COMPLAINT_STATUSES.includes(raw)) return raw;
    const map = {
      OPEN: 'New',
      NEW: 'New',
      REVIEWING: 'Under Review',
      UNDER_REVIEW: 'Under Review',
      AWAITING: 'Awaiting Response',
      ESCALATED: 'Escalated',
      RESOLVED: 'Resolved',
      CLOSED: 'Closed'
    };
    return map[String(raw || '').toUpperCase()] || 'New';
  }

  // Safely upgrades existing saved state.
  // One-time v4 fresh start: wipes all non-admin users and activity to 0 while keeping admins, map pins, fares & settings.
  function migrateState(target) {
    if (!target || typeof target !== 'object') return createInitialState();
    const defaults = createInitialState();

    const needsFreshReset = Number(target.version || 0) < 4 || !target.freshResetV4;
    if (needsFreshReset) {
      const existingAdmins = Array.isArray(target.users)
        ? target.users.filter((u) => u && RBAC.isAdmin(u))
        : [];
      target.users = existingAdmins;
      target.trips = [];
      target.transactions = [];
      target.commissions = [];
      target.withdrawals = [];
      target.refundRequests = [];
      target.complaints = [];
      target.emergencyIncidents = [];
      target.rideShareLinks = [];
      target.driverRatings = [];
      target.messages = [];
      target.notifications = [];
      target.announcements = [];
      target.auditLogs = [];
      if (target.currentUserId && !target.users.some((u) => u.id === target.currentUserId)) {
        target.currentUserId = null;
      }
    }

    target.version = 4;
    target.freshResetV4 = true;
    if (!Array.isArray(target.users)) target.users = [...defaults.users];
    if (!Array.isArray(target.locations)) target.locations = createDefaultLocations();
    if (!Array.isArray(target.trips)) target.trips = [];
    if (!Array.isArray(target.transactions)) target.transactions = [];
    if (!Array.isArray(target.commissions)) target.commissions = [];
    if (!Array.isArray(target.withdrawals)) target.withdrawals = [];
    if (!Array.isArray(target.refundRequests)) target.refundRequests = [];
    if (!Array.isArray(target.complaints)) target.complaints = [];
    if (!Array.isArray(target.emergencyIncidents)) target.emergencyIncidents = [];
    if (!Array.isArray(target.rideShareLinks)) target.rideShareLinks = [];
    if (!Array.isArray(target.driverRatings)) target.driverRatings = [];
    if (!Array.isArray(target.messages)) target.messages = [];
    if (!Array.isArray(target.notifications)) target.notifications = [];
    if (!Array.isArray(target.announcements)) target.announcements = [];
    if (!Array.isArray(target.auditLogs)) target.auditLogs = [];

    if (!target.platformSettings) target.platformSettings = createDefaultPlatformSettings();
    else target.platformSettings = { ...createDefaultPlatformSettings(), ...target.platformSettings };

    // Ensure fares exist including CAR, default 15% commission if unset
    const defaultFares = createDefaultFares();
    if (!target.fares) target.fares = defaultFares;
    Object.keys(defaultFares).forEach((k) => {
      if (!target.fares[k]) target.fares[k] = defaultFares[k];
      else if (target.fares[k].commissionPct == null) target.fares[k].commissionPct = 15;
    });

    // Preserve user-edited pins, only add missing default IDs
    const defLocs = createDefaultLocations();
    defLocs.forEach((loc) => {
      if (!target.locations.some((x) => x.id === loc.id)) target.locations.push(loc);
    });

    // Ensure Main Admin & Customer Care (Operations) Admin exist without overwriting user changes
    const hasSuper = target.users.some((u) => RBAC.isSuperAdmin(u));
    if (!hasSuper) {
      const sup = defaults.users.find((u) => u.id === 'usr_admin');
      if (sup) target.users.unshift(sup);
    }
    const hasOps = target.users.some((u) => RBAC.isOpsAdmin(u));
    if (!hasOps) {
      const ops = defaults.users.find((u) => u.id === 'usr_ops_admin');
      if (ops && !target.users.some((u) => S.normalizePhone(u.phone) === S.normalizePhone(ops.phone))) {
        target.users.push(ops);
      }
    }

    // Backfill adminRole & strictly clamp Sub-Admin permissions (no users/approvals/rides/finance)
    target.users.forEach((u) => {
      if (!u) return;
      if (u.role === 'ADMIN' || u.role === 'SUPER_ADMIN' || u.role === 'OPS_ADMIN') {
        u.role = 'ADMIN';
        if (!u.adminRole) u.adminRole = RBAC.ADMIN_ROLES.SUPER_ADMIN;
        if (u.adminRole === RBAC.ADMIN_ROLES.SUPER_ADMIN) {
          u.permissions = [...RBAC.ALL_PERMISSIONS];
        } else if (!Array.isArray(u.permissions)) {
          u.permissions = [...RBAC.DEFAULT_OPS_PERMISSIONS];
        } else {
          u.permissions = u.permissions.filter((p) => RBAC.ALL_PERMISSIONS.includes(p) && !RBAC.LOCKED_SUPER_PERMS.includes(p));
        }
      }
      if (u.role === 'DRIVER') {
        if (!u.driverId) u.driverId = u.matric || `DRV-${String(u.id).slice(-4).toUpperCase()}`;
        if (!u.docStatus) u.docStatus = u.driverVerified ? 'VERIFIED' : (u.licenseDoc ? 'PENDING' : 'UNSUBMITTED');
        if (!u.vehicleModel) u.vehicleModel = u.vehicleType === 'BIKE' ? 'Bajaj Boxer' : u.vehicleType === 'CAR' ? 'Toyota Corolla' : 'Bajaj RE';
        if (!u.vehicleColor) u.vehicleColor = 'Black';
        if (!u.rating) u.rating = 5.0;
      }
    });

    // Normalize complaint schema for Customer Care
    target.complaints.forEach((c, idx) => {
      if (!c.refNumber) c.refNumber = `CMP-${1001 + idx}`;
      if (!c.category) c.category = 'Trip Issue';
      c.status = normalizeComplaintStatus(c.status);
      if (!Array.isArray(c.attachments)) c.attachments = [];
      if (!Array.isArray(c.replies)) c.replies = [];
      if (!Array.isArray(c.internalNotes)) c.internalNotes = [];
      if (!Array.isArray(c.history)) {
        c.history = [{ action: `Complaint recorded (${c.status})`, actor: c.userName || 'User', createdAt: c.createdAt || Date.now() }];
      }
      if (!c.updatedAt) c.updatedAt = c.createdAt || Date.now();
    });

    // Expire share links for finished trips
    target.rideShareLinks.forEach((link) => {
      const trip = target.trips.find((t) => t.id === link.tripId);
      if (!trip || ['COMPLETED', 'CANCELLED'].includes(trip.status)) link.active = false;
    });

    return target;
  }

  const FAQS = [
    { q: 'Why must I upload my Student ID card?', a: 'Campus Rider protects Bingham students and drivers. Once verified by an Admin, you unlock Keke, Bike, Car, and Parcel bookings.' },
    { q: 'How does the 4-digit boarding PIN work?', a: 'Share your 4-digit Ride PIN with the driver only when you step into the vehicle. Drivers cannot start the trip without verifying it.' },
    { q: 'How does Share My Ride work?', a: 'Tap Safety → Share My Ride on any active trip to send your route and driver details via WhatsApp, SMS, or copied link. Links expire automatically when the trip ends.' },
    { q: 'How are driver commissions calculated?', a: 'Campus Rider charges a configurable platform commission (15% default) on completed rides. Cash commissions owed are tracked separately inside Driver Earnings.' },
    { q: 'How do I report a problem or lost item?', a: 'Open Safety Centre or Trip History to submit a complaint or lost property report with a reference number. Customer Care tracks it until closed.' }
  ];

  return {
    CAMPUS_CENTER,
    CAMPUS_BOUNDS,
    COMPLAINT_STATUSES,
    COMPLAINT_CATEGORIES,
    NIGERIAN_PRIVATE_UNIVERSITIES,
    FAQS,
    createDefaultLocations,
    createDefaultFares,
    createDefaultPlatformSettings,
    createSampleDocSvgDataUrl,
    computeCommission,
    getBusyDriverIds,
    isDriverAvailable,
    roundCoordForDiscovery,
    normalizeComplaintStatus,
    createInitialState,
    migrateState
  };
})();
