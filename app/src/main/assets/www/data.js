/* =====================================================================
   Campus Rider — Bingham University Seed Data & 55 Private Universities
   Verified Plus Code coordinates + clearly labeled Approximate landmarks
   ===================================================================== */

window.CRData = (() => {
  'use strict';
  const S = window.CRSecurity;

  const CAMPUS_CENTER = [8.955938, 7.699438];
  const CAMPUS_BOUNDS = [[8.9522, 7.6932], [8.9630, 7.7068]];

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

      // === APPROXIMATE CAMPUS MARKERS (Clearly labeled Approximate until verified) ===
      { id: 'loc_green_plaza', name: 'Green Plaza', category: 'Plaza', lat: 8.95545, lng: 7.69970, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Student hangout & shopping plaza — Approximate until verified.' },
      { id: 'loc_old_boys', name: 'Old Boys Hostel', category: 'Hostel', lat: 8.95505, lng: 7.70260, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Approximate until verified via Admin Map Manager.' },
      { id: 'loc_newest_boys', name: 'Newest Boys Hostel', category: 'Hostel', lat: 8.95615, lng: 7.70420, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Approximate until verified.' },
      { id: 'loc_old_girls', name: 'Old Girls Hostel', category: 'Hostel', lat: 8.95470, lng: 7.70090, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Approximate until verified.' },
      { id: 'loc_girls_1', name: 'Girls Hostel 1', category: 'Hostel', lat: 8.95495, lng: 7.70140, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Female hostel lane — Approximate until verified.' },
      { id: 'loc_girls_2', name: 'Girls Hostel 2', category: 'Hostel', lat: 8.95515, lng: 7.70185, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Female hostel lane — Approximate until verified.' },
      { id: 'loc_girls_3', name: 'Girls Hostel 3', category: 'Hostel', lat: 8.95540, lng: 7.70225, plusCode: '', status: 'APPROXIMATE', popular: false, description: 'Female hostel lane — Approximate until verified.' },
      { id: 'loc_newest_girls', name: 'Newest Girls Hostel', category: 'Hostel', lat: 8.95665, lng: 7.70345, plusCode: '', status: 'APPROXIMATE', popular: true, description: 'Approximate until verified.' },

      // === CAFETERIAS ===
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

      // === ACADEMIC, ADMIN, LIBRARY & GATE ===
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
      KEKE: { label: 'Keke Napep', minFare: 150, baseFare: 100, perKm: 120, perMin: 15, commissionPct: 12, cancelFee: 50, promoPct: 0, promoLabel: '' },
      BIKE: { label: 'Bike (Okada)', minFare: 100, baseFare: 70, perKm: 90, perMin: 10, commissionPct: 10, cancelFee: 50, promoPct: 0, promoLabel: '' },
      PARCEL: { label: 'Send Parcel', minFare: 150, baseFare: 120, perKm: 100, perMin: 12, commissionPct: 12, cancelFee: 50, promoPct: 0, promoLabel: '' }
    };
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

  function createInitialState() {
    const now = Date.now();
    const hour = 3600 * 1000;
    const day = 24 * hour;

    const users = [
      {
        id: 'usr_admin',
        name: 'Campus Admin',
        phone: '08000000001',
        email: 'admin@binghamuni.edu.ng',
        university: 'Bingham University, Karu',
        matric: 'ADM-001',
        role: 'ADMIN',
        status: 'ACTIVE',
        passwordHash: S.hashPassword('Admin@2026'),
        idStatus: 'APPROVED',
        idImage: '',
        idRejectReason: '',
        savedHomeId: 'loc_anchor',
        savedFacultyId: 'loc_senate',
        paymentPref: 'Campus Wallet',
        pinEnabled: true,
        boardingPin: '4820',
        emergencyName: 'Bingham Security Unit',
        emergencyPhone: '08030009911',
        inviteCode: 'CR-ADMN-100',
        createdAt: now - 30 * day
      },
      {
        id: 'usr_rider_1',
        name: 'Chidinma Okafor',
        phone: '08031234567',
        email: 'chidinma@binghamuni.edu.ng',
        university: 'Bingham University, Karu',
        matric: 'BHU/22/04/05/0042',
        role: 'RIDER',
        status: 'ACTIVE',
        passwordHash: S.hashPassword('Rider@123'),
        idStatus: 'APPROVED',
        idImage: createSampleIdSvgDataUrl('Chidinma Okafor', 'BHU/22/04/05/0042'),
        idRejectReason: '',
        savedHomeId: 'loc_portfolio',
        savedFacultyId: 'loc_fac_comp',
        paymentPref: 'Campus Wallet',
        pinEnabled: true,
        boardingPin: '5924',
        emergencyName: 'Mrs. Okafor',
        emergencyPhone: '08035551122',
        inviteCode: 'CR-CHID-402',
        createdAt: now - 14 * day
      },
      {
        id: 'usr_rider_pending',
        name: 'Samuel Danjuma',
        phone: '08098765432',
        email: '',
        university: 'Bingham University, Karu',
        matric: 'BHU/24/02/01/0118',
        role: 'RIDER',
        status: 'ACTIVE',
        passwordHash: S.hashPassword('Rider@123'),
        idStatus: 'PENDING',
        idImage: createSampleIdSvgDataUrl('Samuel Danjuma', 'BHU/24/02/01/0118'),
        idRejectReason: '',
        savedHomeId: 'loc_new_boys',
        savedFacultyId: 'loc_ict',
        paymentPref: 'Cash',
        pinEnabled: true,
        boardingPin: '3107',
        emergencyName: 'Mr. Danjuma',
        emergencyPhone: '08024448877',
        inviteCode: 'CR-SAMU-881',
        createdAt: now - 2 * day
      },
      {
        id: 'usr_driver_1',
        name: 'Ibrahim Musa',
        phone: '08051112233',
        email: 'ibrahim.driver@campus.ng',
        university: 'Bingham University, Karu',
        matric: 'DRV-K-014',
        role: 'DRIVER',
        status: 'ACTIVE',
        passwordHash: S.hashPassword('Driver@123'),
        idStatus: 'APPROVED',
        idImage: '',
        idRejectReason: '',
        savedHomeId: 'loc_gate',
        savedFacultyId: 'loc_chapel',
        paymentPref: 'Bank Transfer',
        pinEnabled: false,
        boardingPin: '7741',
        emergencyName: 'Keke Union Office',
        emergencyPhone: '08031110099',
        inviteCode: 'CR-IBRA-219',
        vehicleType: 'KEKE',
        plateNumber: 'BHU-K-104',
        driverVerified: true,
        driverFlagged: false,
        isOnline: true,
        lat: 8.9549,
        lng: 7.6989,
        rating: 4.9,
        createdAt: now - 20 * day
      },
      {
        id: 'usr_driver_2',
        name: 'Tunde Adeyemi',
        phone: '08062223344',
        email: '',
        university: 'Bingham University, Karu',
        matric: 'DRV-B-028',
        role: 'DRIVER',
        status: 'ACTIVE',
        passwordHash: S.hashPassword('Driver@123'),
        idStatus: 'APPROVED',
        idImage: '',
        idRejectReason: '',
        savedHomeId: 'loc_gate',
        savedFacultyId: 'loc_anchor',
        paymentPref: 'Cash',
        pinEnabled: false,
        boardingPin: '6420',
        emergencyName: 'Dispatch Desk',
        emergencyPhone: '08031110099',
        inviteCode: 'CR-TUND-511',
        vehicleType: 'BIKE',
        plateNumber: 'BHU-B-209',
        driverVerified: false,
        driverFlagged: false,
        isOnline: false,
        lat: 8.9557,
        lng: 7.7024,
        rating: 4.7,
        createdAt: now - 5 * day
      }
    ];

    const trips = [
      {
        id: 'trp_1001',
        riderId: 'usr_rider_1',
        riderName: 'Chidinma Okafor',
        driverId: 'usr_driver_1',
        driverName: 'Ibrahim Musa',
        vehicleType: 'KEKE',
        pickupId: 'loc_portfolio',
        pickupName: 'Portfolio Hostel',
        dropoffId: 'loc_ict',
        dropoffName: 'ICT Centre',
        distanceKm: 1.18,
        durationMin: 4,
        fareNgn: 300,
        commissionNgn: 36,
        driverEarnNgn: 264,
        paymentMethod: 'Campus Wallet',
        status: 'COMPLETED',
        boardingPin: '5924',
        rating: 5,
        parcelRecipientName: '',
        parcelRecipientPhone: '',
        parcelNote: '',
        createdAt: now - 1 * day - 2 * hour
      },
      {
        id: 'trp_1002',
        riderId: 'usr_rider_1',
        riderName: 'Chidinma Okafor',
        driverId: 'usr_driver_1',
        driverName: 'Ibrahim Musa',
        vehicleType: 'PARCEL',
        pickupId: 'loc_chapel',
        pickupName: 'Chapel',
        dropoffId: 'loc_new_boys',
        dropoffName: 'New Boys Hostel',
        distanceKm: 0.62,
        durationMin: 3,
        fareNgn: 220,
        commissionNgn: 26,
        driverEarnNgn: 194,
        paymentMethod: 'Cash',
        status: 'COMPLETED',
        boardingPin: '5924',
        rating: 5,
        parcelRecipientName: 'David Eze',
        parcelRecipientPhone: '08142229900',
        parcelNote: 'Leave lab textbook with porter at entrance',
        createdAt: now - 5 * hour
      },
      {
        id: 'trp_1003',
        riderId: 'usr_rider_1',
        riderName: 'Chidinma Okafor',
        driverId: null,
        driverName: '',
        vehicleType: 'BIKE',
        pickupId: 'loc_green_plaza',
        pickupName: 'Green Plaza',
        dropoffId: 'loc_boys_area',
        dropoffName: 'Boys Hostel Area',
        distanceKm: 0.85,
        durationMin: 3,
        fareNgn: 180,
        commissionNgn: 18,
        driverEarnNgn: 162,
        paymentMethod: 'Campus Wallet',
        status: 'SEARCHING',
        boardingPin: '5924',
        rating: 0,
        parcelRecipientName: '',
        parcelRecipientPhone: '',
        parcelNote: '',
        createdAt: now - 4 * 60 * 1000
      }
    ];

    const transactions = [
      { id: 'tx_1', tripId: 'trp_1001', userId: 'usr_rider_1', userName: 'Chidinma Okafor', type: 'FARE', amountNgn: 300, status: 'PAID', note: 'Keke: Portfolio Hostel → ICT Centre', createdAt: now - 1 * day - 2 * hour },
      { id: 'tx_2', tripId: 'trp_1001', userId: 'usr_driver_1', userName: 'Ibrahim Musa', type: 'COMMISSION', amountNgn: 36, status: 'SETTLED', note: '12% platform fee', createdAt: now - 1 * day - 2 * hour },
      { id: 'tx_3', tripId: 'trp_1002', userId: 'usr_rider_1', userName: 'Chidinma Okafor', type: 'FARE', amountNgn: 220, status: 'PAID', note: 'Parcel: Chapel → New Boys Hostel', createdAt: now - 5 * hour }
    ];

    const complaints = [
      {
        id: 'cmp_1',
        userId: 'usr_rider_1',
        userName: 'Chidinma Okafor',
        tripId: 'trp_1001',
        subject: 'Slightly delayed pickup near Chapel',
        details: 'Driver took an extra 3 minutes turning around at Chapel roundabout.',
        status: 'OPEN',
        adminNote: '',
        createdAt: now - 18 * hour
      }
    ];

    const announcements = [
      {
        id: 'ann_1',
        title: 'Welcome to Campus Rider',
        body: 'Chapel, ICT Centre, New Boys Hostel, Portfolio, Newest Hostel & Animal House now use verified Plus Codes.',
        audience: 'ALL',
        author: 'Campus Admin',
        createdAt: now - 12 * hour
      }
    ];

    const auditLogs = [
      { id: 'aud_1', actor: 'Campus Admin', action: 'SYSTEM_INIT', detail: 'Initialized Bingham University campus map with 8 verified Plus Code anchors.', createdAt: now - 2 * day },
      { id: 'aud_2', actor: 'Campus Admin', action: 'ID_APPROVED', detail: 'Approved Student ID for Chidinma Okafor (BHU/22/04/05/0042).', createdAt: now - 1 * day }
    ];

    return {
      version: 1,
      theme: 'dark',
      lowBandwidth: false,
      currentUserId: null,
      users,
      locations: createDefaultLocations(),
      fares: createDefaultFares(),
      trips,
      transactions,
      complaints,
      announcements,
      auditLogs
    };
  }

  const FAQS = [
    { q: 'Why must I upload my Student ID card?', a: 'Campus Rider protects Bingham students and drivers. Once an Admin approves your ID card, you unlock unlimited Keke, Bike, and Parcel bookings.' },
    { q: 'How does the 4-digit boarding PIN work?', a: 'Enable your PIN inside Safety Center. Share it with your driver only when you step into the Keke or Bike so you board the right ride.' },
    { q: 'Why are some campus landmarks marked Approximate?', a: 'Verified pins use exact Bingham University Plus Codes. Approximate pins are awaiting field GPS verification by an Admin via the Map Manager.' },
    { q: 'How do Parcel deliveries work?', a: 'Choose Send Parcel, add the recipient name, phone number, and an optional drop-off note. Drivers receive the full handoff details immediately upon accepting.' },
    { q: 'What payment methods are accepted?', a: 'You can pay by Cash, Campus Wallet, or Bank Transfer. Update your default method anytime in Account Preferences.' }
  ];

  return {
    CAMPUS_CENTER,
    CAMPUS_BOUNDS,
    NIGERIAN_PRIVATE_UNIVERSITIES,
    FAQS,
    createDefaultLocations,
    createDefaultFares,
    createInitialState
  };
})();
