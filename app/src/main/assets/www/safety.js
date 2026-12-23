/* =====================================================================
   Campus Rider — Rider & Driver Safety Centre, Share My Ride (WhatsApp/SMS),
   Emergency SOS, In-App Chat & Customer Care Complaints/Support
   ===================================================================== */

window.CRSafety = (() => {
  'use strict';
  const S = window.CRSecurity;
  const D = window.CRData;

  function avatarHtml(user, size = 40) {
    const src = user && S.safeImageSrc(user.avatarImage);
    if (src) {
      return `<img src="${S.escapeHtml(src)}" alt="${S.escapeHtml(user.name || 'User')}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;" />`;
    }
    return `<svg viewBox="0 0 24 24" width="${Math.round(size * 0.6)}" height="${Math.round(size * 0.6)}" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`;
  }

  function vehicleLabel(type) {
    if (type === 'BIKE') return 'Motorcycle (Bike)';
    if (type === 'CAR') return 'Car';
    if (type === 'PARCEL') return 'Parcel Delivery';
    return 'Tricycle (Keke)';
  }

  function getSettings(state) {
    return { ...D.createDefaultPlatformSettings(), ...(state?.platformSettings || {}) };
  }

  function getActiveShareLink(state, tripId) {
    return (state.rideShareLinks || []).find((l) => l.tripId === tripId && l.active) || null;
  }

  function expireShareLinksForTrip(state, tripId) {
    let changed = false;
    (state.rideShareLinks || []).forEach((l) => {
      if (l.tripId === tripId && l.active) {
        l.active = false;
        l.expiredAt = Date.now();
        changed = true;
      }
    });
    return changed;
  }

  function createOrRefreshShareLink(state, user, trip) {
    if (!state || !user || !trip) return null;
    if (!Array.isArray(state.rideShareLinks)) state.rideShareLinks = [];
    const existing = getActiveShareLink(state, trip.id);
    if (existing) return existing;

    const driver = trip.driverId ? (state.users || []).find((u) => u.id === trip.driverId) : null;
    const pickup = (state.locations || []).find((l) => l.id === trip.pickupId);
    const link = {
      id: S.uid('shl'),
      token: S.generateToken('ride'),
      tripId: trip.id,
      userId: user.id,
      riderName: user.name || 'Campus Rider',
      driverName: driver?.name || trip.driverName || 'Assigned Driver',
      plateNumber: driver?.plateNumber || '',
      vehicleType: trip.vehicleType || 'KEKE',
      pickupName: trip.pickupName || '',
      dropoffName: trip.dropoffName || '',
      lat: driver?.lat || pickup?.lat || D.CAMPUS_CENTER[0],
      lng: driver?.lng || pickup?.lng || D.CAMPUS_CENTER[1],
      active: true,
      createdAt: Date.now(),
      expiredAt: null
    };
    state.rideShareLinks.unshift(link);
    return link;
  }

  function buildShareMessage(link, trip) {
    const mapUrl = S.googleMapsUrl(link.lat || D.CAMPUS_CENTER[0], link.lng || D.CAMPUS_CENTER[1]);
    return [
      `Campus Rider Live Trip Share`,
      `Rider: ${link.riderName}`,
      `Route: ${link.pickupName} → ${link.dropoffName}`,
      `Driver: ${link.driverName} (${vehicleLabel(link.vehicleType)}${link.plateNumber ? `, Plate ${link.plateNumber}` : ''})`,
      `Status: ${(trip?.status || 'ACTIVE').replace('_', ' ')}`,
      `Location: ${mapUrl}`,
      `Share Code: ${link.token} (expires automatically when the trip ends)`
    ].join('\n');
  }

  function verifiedDriverCardHtml(driver, trip) {
    if (!driver) return '';
    const phone = S.normalizePhone(driver.phone);
    return `
      <div class="verified-driver-card">
        <div class="drv-card-top">
          <div class="drv-avatar">${avatarHtml(driver, 48)}</div>
          <div class="drv-meta">
            <strong>${S.escapeHtml(driver.name)} ${driver.driverVerified ? `<span class="badge badge-purple" style="margin-left:4px;">Verified</span>` : ''}</strong>
            <div class="drv-sub">${Number(driver.rating || 5.0).toFixed(1)}★ • ${S.escapeHtml(driver.driverId || 'Campus Driver')}</div>
          </div>
          ${phone ? `<a class="icon-btn drv-call-btn" href="tel:${S.escapeHtml(phone)}" aria-label="Call driver" title="Call driver">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>
          </a>` : ''}
        </div>
        <div class="drv-vehicle-grid">
          <div><small>Vehicle</small><strong>${S.escapeHtml(vehicleLabel(driver.vehicleType || trip?.vehicleType))}</strong></div>
          <div><small>Plate No.</small><strong>${S.escapeHtml(driver.plateNumber || 'Pending')}</strong></div>
          <div><small>Model</small><strong>${S.escapeHtml(driver.vehicleModel || 'Standard')}</strong></div>
          <div><small>Colour</small><strong>${S.escapeHtml(driver.vehicleColor || '—')}</strong></div>
        </div>
      </div>
    `;
  }

  function compressImageFile(file, maxW, callback) {
    if (!file || !file.type || !file.type.startsWith('image/')) return callback('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(1, (maxW || 720) / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => callback('');
      img.src = reader.result;
    };
    reader.onerror = () => callback('');
    reader.readAsDataURL(file);
  }

  function captureGpsOrFallback(state, activeTrip, user, cb) {
    const fallback = () => {
      if (activeTrip) {
        const loc = (state.locations || []).find((l) => l.id === activeTrip.pickupId);
        if (loc) return cb({ lat: loc.lat, lng: loc.lng, source: 'Trip Pickup' });
      }
      if (user && typeof user.lat === 'number' && typeof user.lng === 'number') {
        return cb({ lat: user.lat, lng: user.lng, source: 'Last Known' });
      }
      return cb({ lat: D.CAMPUS_CENTER[0], lng: D.CAMPUS_CENTER[1], source: 'Campus Anchor' });
    };
    if (!navigator.geolocation) return fallback();
    let settled = false;
    const timer = setTimeout(() => { if (!settled) { settled = true; fallback(); } }, 3500);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cb({ lat: pos.coords.latitude, lng: pos.coords.longitude, source: 'Live GPS' });
      },
      () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fallback();
      },
      { enableHighAccuracy: true, timeout: 3000 }
    );
  }

  function openSafetyCenter(ctx, options = {}) {
    const user = ctx.currentUser();
    if (!user) return;
    const activeTrip = options.activeTrip || null;
    const settings = getSettings(ctx.state);
    const isDriver = user.role === 'DRIVER';

    ctx.openModal(`
      <div class="safety-modal">
        <div class="row-between">
          <div>
            <h3>${isDriver ? 'Driver Safety Centre' : 'Rider Safety Centre'}</h3>
            <p style="font-size:0.8rem;color:var(--text-muted);margin:0;">Bingham University • Emergency tools &amp; support</p>
          </div>
          <button class="btn btn-ghost btn-xs" data-close-modal>Close</button>
        </div>

        <button type="button" class="sos-hero-btn" id="safety-trigger-sos">
          <span class="sos-pulse-ring"></span>
          <strong>EMERGENCY SOS</strong>
          <small>Alert Support &amp; Admin with your location</small>
        </button>

        <div class="safety-call-row">
          <a class="btn btn-secondary btn-sm" href="tel:${S.escapeHtml(S.normalizePhone(settings.campusSecurityPhone))}">Call Campus Security</a>
          <a class="btn btn-outline-purple btn-sm" href="tel:${S.escapeHtml(settings.emergencyPhone)}">Call ${S.escapeHtml(settings.emergencyPhone)}</a>
        </div>

        ${activeTrip && activeTrip.boardingPin ? `
          <div class="safety-pin-strip">
            <span style="font-size:0.82rem;font-weight:700;">4-Digit Ride PIN</span>
            <strong style="font-family:var(--font-display);font-size:1.25rem;letter-spacing:0.16em;">${S.escapeHtml(activeTrip.boardingPin)}</strong>
          </div>
        ` : ''}

        <div class="safety-actions-grid">
          <button type="button" class="safety-tile" id="safety-share-ride" ${activeTrip ? '' : 'disabled'}>
            <strong>Share My Ride</strong>
            <small>${activeTrip ? 'WhatsApp, SMS &amp; link' : 'Book a ride first'}</small>
          </button>
          <button type="button" class="safety-tile" id="safety-report-btn">
            <strong>Report a Problem</strong>
            <small>Complaint or lost item</small>
          </button>
          <button type="button" class="safety-tile" id="safety-support-btn">
            <strong>Support &amp; Tickets</strong>
            <small>View replies &amp; call</small>
          </button>
          <button type="button" class="safety-tile" id="safety-whatsapp-btn" ${activeTrip ? '' : 'disabled'}>
            <strong>WhatsApp Share</strong>
            <small>${activeTrip ? 'Send live trip info' : 'Active ride only'}</small>
          </button>
        </div>

        <p style="font-size:0.74rem;color:var(--text-faint);margin:0;">
          Note: Activating SOS logs your incident and alerts Campus Rider Support &amp; Admin inside the app. It does not automatically dial emergency services—use the direct Call buttons above for immediate dispatch.
        </p>
      </div>
    `);

    document.getElementById('safety-trigger-sos').onclick = () => openSosConfirmModal(ctx, activeTrip);
    document.getElementById('safety-share-ride').onclick = () => { if (activeTrip) openShareRideModal(ctx, activeTrip); };
    document.getElementById('safety-whatsapp-btn').onclick = () => {
      if (!activeTrip) return;
      const link = createOrRefreshShareLink(ctx.state, user, activeTrip);
      ctx.saveState();
      const msg = buildShareMessage(link, activeTrip);
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    };
    document.getElementById('safety-report-btn').onclick = () => openReportProblemModal(ctx, activeTrip);
    document.getElementById('safety-support-btn').onclick = () => openSupportCenterModal(ctx, activeTrip);
  }

  function openSosConfirmModal(ctx, activeTrip) {
    const user = ctx.currentUser();
    if (!user) return;
    const settings = getSettings(ctx.state);
    ctx.openModal(`
      <div class="safety-modal">
        <h3>Confirm Emergency SOS</h3>
        <p style="font-size:0.86rem;color:var(--text-muted);margin:0;">
          This will record an urgent SOS alert with your current location and notify Campus Rider Support &amp; Admin immediately.
        </p>
        <div class="field">
          <label for="sos-note-input">Short note (optional)</label>
          <input id="sos-note-input" placeholder="e.g. Driver went off campus route / need security" />
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-danger-inverted btn-sm" id="sos-confirm-btn">Activate SOS Alert</button>
        </div>
      </div>
    `);

    document.getElementById('sos-confirm-btn').onclick = () => {
      const note = (document.getElementById('sos-note-input')?.value || '').trim();
      captureGpsOrFallback(ctx.state, activeTrip, user, (loc) => {
        if (!Array.isArray(ctx.state.emergencyIncidents)) ctx.state.emergencyIncidents = [];
        const driver = activeTrip?.driverId ? ctx.state.users.find((u) => u.id === activeTrip.driverId) : null;
        const inc = {
          id: S.uid('sos'),
          refNumber: `SOS-${1001 + ctx.state.emergencyIncidents.length}`,
          userId: user.id,
          userName: user.name,
          userPhone: user.phone,
          userRole: user.role,
          tripId: activeTrip?.id || '',
          driverId: driver?.id || '',
          driverName: driver?.name || '',
          note: note || 'Emergency SOS activated from app.',
          lat: loc.lat,
          lng: loc.lng,
          locationSource: loc.source,
          status: 'ACTIVE', // ACTIVE | RESOLVED
          adminResponse: '',
          createdAt: Date.now()
        };
        ctx.state.emergencyIncidents.unshift(inc);
        ctx.pushNotification(
          'ADMIN',
          'ADMIN',
          'SOS',
          `EMERGENCY SOS: ${user.name}`,
          `${user.role} triggered ${inc.refNumber} (${loc.source}). ${inc.note}`,
          inc.id
        );
        ctx.audit('SOS_TRIGGERED', `${user.name} (${user.role}) triggered ${inc.refNumber} via ${loc.source}.`);
        ctx.saveState();

        const mapsUrl = S.googleMapsUrl(loc.lat, loc.lng);
        const smsText = `EMERGENCY SOS (${inc.refNumber}) - ${user.name} (${S.formatPhone(user.phone)}). Location (${loc.source}): ${mapsUrl}. ${inc.note}`;
        ctx.openModal(`
          <div class="safety-modal">
            <span class="badge badge-invert" style="align-self:flex-start;">${S.escapeHtml(inc.refNumber)} • Alert Recorded</span>
            <h3>Support &amp; Admin Notified</h3>
            <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">
              Your emergency alert has been logged inside Campus Rider using <strong>${S.escapeHtml(loc.source)}</strong>. Emergency services are <strong>not</strong> called automatically—use the direct buttons below:
            </p>
            <a class="btn btn-danger-inverted btn-block" href="tel:${S.escapeHtml(S.normalizePhone(settings.campusSecurityPhone))}">Call Campus Security (${S.formatPhone(settings.campusSecurityPhone)})</a>
            <a class="btn btn-secondary btn-block" href="tel:${S.escapeHtml(settings.emergencyPhone)}">Call Emergency Line (${S.escapeHtml(settings.emergencyPhone)})</a>
            <a class="btn btn-outline-purple btn-block" href="sms:?body=${encodeURIComponent(smsText)}">Send Emergency SMS</a>
            <a class="btn btn-ghost btn-sm btn-block" href="${S.escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">Open Location on Google Maps ↗</a>
            <button type="button" class="btn btn-secondary btn-sm btn-block" data-close-modal>Done</button>
          </div>
        `);
      });
    };
  }

  function openShareRideModal(ctx, trip) {
    const user = ctx.currentUser();
    if (!user || !trip) return;
    const link = createOrRefreshShareLink(ctx.state, user, trip);
    ctx.saveState();
    const message = buildShareMessage(link, trip);

    ctx.openModal(`
      <div class="safety-modal">
        <div class="row-between">
          <h3>Share My Ride</h3>
          <span class="badge badge-purple">Active</span>
        </div>
        <p style="font-size:0.82rem;color:var(--text-muted);margin:0;">
          Share your live trip details, driver plate, and location. This share code expires automatically when the ride completes or cancels.
        </p>
        <div class="invite-code-box">
          <code>${S.escapeHtml(link.token)}</code>
          <button type="button" class="btn btn-primary btn-xs" id="share-copy-btn">Copy Details</button>
        </div>
        <div class="safety-actions-grid">
          <a class="btn btn-primary btn-sm" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer">WhatsApp Share</a>
          <a class="btn btn-secondary btn-sm" href="sms:?body=${encodeURIComponent(message)}">SMS Share</a>
        </div>
        <button type="button" class="btn btn-outline-purple btn-sm btn-block" id="share-native-btn">More Share Options</button>
        <button type="button" class="btn btn-danger-inverted btn-sm btn-block" id="share-stop-btn">Stop Sharing</button>
      </div>
    `);

    document.getElementById('share-copy-btn').onclick = () => {
      S.copyText(message).then(() => ctx.toast('Trip details copied!'));
    };
    document.getElementById('share-native-btn').onclick = () => {
      S.shareContent('Campus Rider Live Trip', message).then(() => ctx.toast('Ready to share'));
    };
    document.getElementById('share-stop-btn').onclick = () => {
      expireShareLinksForTrip(ctx.state, trip.id);
      ctx.saveState();
      ctx.closeModal();
      ctx.toast('Ride sharing stopped');
    };
  }

  function openReportProblemModal(ctx, activeTrip, preCategory = '') {
    const user = ctx.currentUser();
    if (!user) return;
    let attachmentData = '';

    ctx.openModal(`
      <div class="safety-modal">
        <h3>Report a Problem / Support</h3>
        <form id="cr-report-form" class="form-stack">
          <div class="field">
            <label for="rep-cat">Category</label>
            <select id="rep-cat">
              ${D.COMPLAINT_CATEGORIES.map((c) => `<option value="${S.escapeHtml(c)}" ${preCategory === c ? 'selected' : ''}>${S.escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="rep-subj">Subject</label>
            <input id="rep-subj" required placeholder="Brief summary of the issue" />
          </div>
          <div class="field">
            <label for="rep-desc">Description</label>
            <textarea id="rep-desc" required placeholder="Explain what happened, including any relevant details..."></textarea>
          </div>
          <div class="field">
            <label for="rep-file">Photo / Attachment (Optional)</label>
            <input id="rep-file" type="file" accept="image/*" />
          </div>
          <div class="row-gap" style="justify-content:flex-end;">
            <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Submit to Customer Care</button>
          </div>
        </form>
      </div>
    `);

    const fileInput = document.getElementById('rep-file');
    fileInput.onchange = (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      compressImageFile(f, 720, (dataUrl) => {
        attachmentData = dataUrl;
        if (dataUrl) ctx.toast('Attachment ready');
      });
    };

    document.getElementById('cr-report-form').onsubmit = (e) => {
      e.preventDefault();
      const cat = document.getElementById('rep-cat').value;
      const subject = document.getElementById('rep-subj').value.trim();
      const details = document.getElementById('rep-desc').value.trim();
      if (!subject || !details) return;

      const driver = activeTrip?.driverId ? ctx.state.users.find((u) => u.id === activeTrip.driverId) : null;
      const refNum = `CMP-${1001 + (ctx.state.complaints || []).length}`;
      const record = {
        id: S.uid('cmp'),
        refNumber: refNum,
        category: cat,
        userId: user.id,
        userName: user.name,
        userPhone: user.phone,
        userRole: user.role,
        driverId: user.role === 'DRIVER' ? user.id : (driver?.id || ''),
        driverName: user.role === 'DRIVER' ? user.name : (driver?.name || ''),
        driverPhone: user.role === 'DRIVER' ? user.phone : (driver?.phone || ''),
        tripId: activeTrip?.id || '',
        subject,
        details,
        attachments: attachmentData ? [attachmentData] : [],
        assignedAdminId: '',
        assignedAdminName: '',
        status: 'New',
        replies: [],
        internalNotes: [],
        history: [{ action: `Submitted via app (${cat}) — New`, actor: user.name, createdAt: Date.now() }],
        adminNote: '',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      ctx.state.complaints.unshift(record);
      ctx.pushNotification('ADMIN', 'ADMIN', 'COMPLAINT', `New ${cat}: ${refNum}`, `${user.name}: ${subject}`, record.id);
      ctx.saveState();
      ctx.closeModal();
      ctx.toast(`Submitted! Reference: ${refNum}`);
    };
  }

  function openSupportCenterModal(ctx, activeTrip) {
    const user = ctx.currentUser();
    if (!user) return;
    const settings = getSettings(ctx.state);
    const mine = (ctx.state.complaints || []).filter((c) => c.userId === user.id || c.driverId === user.id);

    ctx.openModal(`
      <div class="safety-modal">
        <div class="row-between">
          <h3>Support &amp; My Tickets</h3>
          <button class="btn btn-primary btn-xs" id="sup-new-ticket">+ New Ticket</button>
        </div>
        <div class="safety-call-row">
          <a class="btn btn-secondary btn-sm" href="tel:${S.escapeHtml(S.normalizePhone(settings.supportPhone))}">Call Support</a>
          <a class="btn btn-outline-purple btn-sm" href="mailto:${S.escapeHtml(settings.supportEmail)}">Email Support</a>
        </div>
        <div class="form-stack" style="gap:8px;">
          ${mine.map((c) => `
            <div class="surface-card" style="padding:12px;gap:6px;">
              <div class="row-between">
                <strong>${S.escapeHtml(c.refNumber || c.id)} • ${S.escapeHtml(c.subject)}</strong>
                <span class="badge ${c.status === 'Resolved' || c.status === 'Closed' ? 'badge-purple' : c.status === 'Escalated' ? 'badge-invert' : 'badge-soft'}">${S.escapeHtml(c.status)}</span>
              </div>
              <small style="color:var(--text-faint);">${S.escapeHtml(c.category || 'Support')} • ${S.formatDateTime(c.createdAt)}</small>
              <p style="margin:0;font-size:0.82rem;">${S.escapeHtml(c.details)}</p>
              ${(c.replies || []).map((r) => `
                <div style="padding:8px 10px;border-radius:10px;background:var(--accent-soft);font-size:0.8rem;">
                  <strong>${S.escapeHtml(r.author)}</strong> (${S.escapeHtml(r.role || 'Support')}): ${S.escapeHtml(r.message)}
                </div>
              `).join('')}
            </div>
          `).join('') || `<div class="empty-state"><strong>No support tickets yet</strong><p>Submit a complaint, support request, or lost item report anytime.</p></div>`}
        </div>
        <button type="button" class="btn btn-secondary btn-sm btn-block" data-close-modal>Close</button>
      </div>
    `);
    document.getElementById('sup-new-ticket').onclick = () => openReportProblemModal(ctx, activeTrip, 'Support Ticket');
  }

  function openChatModal(ctx, trip) {
    const user = ctx.currentUser();
    if (!user || !trip) return;
    if (!Array.isArray(ctx.state.messages)) ctx.state.messages = [];

    const render = () => {
      const msgs = (ctx.state.messages || []).filter((m) => m.tripId === trip.id);
      ctx.openModal(`
        <div class="safety-modal chat-modal">
          <div class="row-between">
            <div>
              <h3>Trip Chat</h3>
              <small style="color:var(--text-faint);">${S.escapeHtml(trip.pickupName)} → ${S.escapeHtml(trip.dropoffName)}</small>
            </div>
            <button class="btn btn-ghost btn-xs" data-close-modal>Close</button>
          </div>
          <div class="chat-thread" id="chat-thread">
            ${msgs.map((m) => {
              const mine = m.senderId === user.id;
              return `<div class="chat-bubble ${mine ? 'mine' : 'theirs'}">
                <div class="chat-text">${S.escapeHtml(m.text)}</div>
                <small>${S.escapeHtml(mine ? 'You' : m.senderName)} • ${S.formatDateTime(m.createdAt)}</small>
              </div>`;
            }).join('') || `<p style="text-align:center;color:var(--text-faint);font-size:0.82rem;margin:auto;">Send a message to coordinate pickup.</p>`}
          </div>
          <form id="chat-send-form" class="chat-input-row">
            <input id="chat-input" type="text" placeholder="Type a message…" autocomplete="off" required />
            <button type="submit" class="btn btn-primary btn-sm">Send</button>
          </form>
        </div>
      `);
      const thread = document.getElementById('chat-thread');
      if (thread) thread.scrollTop = thread.scrollHeight;
      document.getElementById('chat-send-form').onsubmit = (e) => {
        e.preventDefault();
        const text = document.getElementById('chat-input').value.trim();
        if (!text) return;
        ctx.state.messages.push({
          id: S.uid('msg'),
          tripId: trip.id,
          senderId: user.id,
          senderName: user.name,
          senderRole: user.role,
          text,
          createdAt: Date.now()
        });
        const recipientId = user.role === 'DRIVER' ? trip.riderId : trip.driverId;
        if (recipientId) {
          ctx.pushNotification(recipientId, user.role === 'DRIVER' ? 'RIDER' : 'DRIVER', 'CHAT', `Message from ${user.name}`, text, trip.id);
        }
        ctx.saveState();
        render();
      };
    };
    render();
  }

  return {
    avatarHtml,
    vehicleLabel,
    getSettings,
    getActiveShareLink,
    expireShareLinksForTrip,
    createOrRefreshShareLink,
    buildShareMessage,
    verifiedDriverCardHtml,
    compressImageFile,
    captureGpsOrFallback,
    openSafetyCenter,
    openSosConfirmModal,
    openShareRideModal,
    openReportProblemModal,
    openSupportCenterModal,
    openChatModal
  };
})();
