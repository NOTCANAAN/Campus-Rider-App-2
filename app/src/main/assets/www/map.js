/* =====================================================================
   Campus Rider — Leaflet + OpenStreetMap + OSRM Real Routing Controller
   Layers: Street (OSM), Satellite (Esri World Imagery), Dark (Carto)
   ===================================================================== */

window.CRMap = (() => {
  'use strict';
  const S = window.CRSecurity;
  const D = window.CRData;

  const TILE_LAYERS = {
    street: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      options: { maxZoom: 19, attribution: '&copy; OpenStreetMap' }
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      options: { maxZoom: 19, attribution: '&copy; Esri Imagery' }
    },
    dark: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      options: { maxZoom: 19, attribution: '&copy; OpenStreetMap &copy; CARTO' }
    }
  };

  const instances = {};

  function hasLeaflet() {
    return typeof window.L !== 'undefined';
  }

  function create(key, containerId, initialLayer = 'street') {
    if (!hasLeaflet()) {
      const el = document.getElementById(containerId);
      if (el) {
        el.innerHTML = `<div style="height:100%;display:grid;place-items:center;padding:24px;text-align:center;color:#DDD6FE;background:#111118;">
          <div><strong>Map library loading…</strong><p style="font-size:0.84rem;color:#9A9AB0;margin-top:6px;">Check internet connection to load OpenStreetMap tiles for Bingham University, Karu.</p></div>
        </div>`;
      }
      return null;
    }

    if (instances[key]) {
      setTimeout(() => instances[key].map.invalidateSize(), 120);
      return instances[key];
    }

    const el = document.getElementById(containerId);
    if (!el) return null;

    const map = L.map(el, {
      center: D.CAMPUS_CENTER,
      zoom: 16,
      zoomControl: false,
      attributionControl: true
    });

    const layerDef = TILE_LAYERS[initialLayer] || TILE_LAYERS.street;
    const tileLayer = L.tileLayer(layerDef.url, layerDef.options).addTo(map);

    const inst = {
      key,
      map,
      tileLayer,
      currentLayer: initialLayer,
      markersLayer: L.layerGroup().addTo(map),
      driversLayer: L.layerGroup().addTo(map),
      routeLayer: L.layerGroup().addTo(map),
      userMarker: null,
      routeAbort: null
    };
    instances[key] = inst;
    setTimeout(() => map.invalidateSize(), 160);
    return inst;
  }

  function destroy(key) {
    if (instances[key]) {
      instances[key].map.remove();
      delete instances[key];
    }
  }

  function setLayer(key, layerName) {
    const inst = instances[key];
    if (!inst || !TILE_LAYERS[layerName]) return;
    if (inst.currentLayer === layerName) return;
    inst.map.removeLayer(inst.tileLayer);
    const def = TILE_LAYERS[layerName];
    inst.tileLayer = L.tileLayer(def.url, def.options).addTo(inst.map);
    inst.currentLayer = layerName;
  }

  function fitCampus(key) {
    const inst = instances[key];
    if (!inst) return;
    inst.map.fitBounds(D.CAMPUS_BOUNDS, { padding: [26, 26], maxZoom: 16 });
  }

  function flyTo(key, lat, lng, zoom = 17) {
    const inst = instances[key];
    if (!inst) return;
    inst.map.flyTo([lat, lng], zoom, { duration: 0.65 });
  }

  function invalidate(key) {
    const inst = instances[key];
    if (!inst) return;
    setTimeout(() => inst.map.invalidateSize(), 80);
  }

  function shortBadge(category) {
    const map = {
      Hostel: 'H', Worship: 'C', ICT: 'I', Cafeteria: 'E',
      Faculty: 'F', Library: 'L', Admin: 'A', Gate: 'G',
      Plaza: 'P', Facility: 'M', Landmark: 'B'
    };
    return map[category] || '•';
  }

  function makeIcon(html, className, size = 28) {
    return L.divIcon({
      className: '',
      html: `<div class="cr-marker ${className}" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;">${html}</div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2]
    });
  }

  function renderLocations(key, locations, options = {}) {
    const inst = instances[key];
    if (!inst) return;
    inst.markersLayer.clearLayers();

    const { pickupId, dropoffId, onSetPickup, onSetDropoff, onSelectAdmin } = options;

    locations.forEach((loc) => {
      const isVerified = loc.status === 'VERIFIED';
      const isPickup = loc.id === pickupId;
      const isDropoff = loc.id === dropoffId;

      let icon;
      if (isPickup) icon = makeIcon('A', 'pickup-pin', 34);
      else if (isDropoff) icon = makeIcon('B', 'dropoff-pin', 34);
      else icon = makeIcon(shortBadge(loc.category), isVerified ? 'verified' : 'approx', isVerified ? 28 : 24);

      const statusLabel = isVerified ? 'Verified Plus Code' : 'Approximate until verified';
      const popupEl = document.createElement('div');
      popupEl.innerHTML = `
        <strong>${S.escapeHtml(loc.name)}</strong>
        <div style="color:${isVerified ? '#A855F7' : '#DDD6FE'};font-size:0.72rem;font-weight:700;margin-top:2px;">
          ${S.escapeHtml(loc.category)} • ${S.escapeHtml(statusLabel)}
        </div>
        ${loc.plusCode ? `<div style="font-size:0.7rem;color:#B6B3C7;margin-top:2px;">Plus Code: ${S.escapeHtml(loc.plusCode)}</div>` : ''}
        <div style="font-size:0.7rem;color:#9A9AB0;margin-top:2px;">${Number(loc.lat).toFixed(6)}, ${Number(loc.lng).toFixed(6)}</div>
        <div class="popup-actions"></div>
      `;
      const actions = popupEl.querySelector('.popup-actions');

      if (onSetPickup) {
        const b = document.createElement('button');
        b.className = 'popup-btn';
        b.textContent = 'Set Pickup';
        b.onclick = () => { onSetPickup(loc.id); inst.map.closePopup(); };
        actions.appendChild(b);
      }
      if (onSetDropoff) {
        const b = document.createElement('button');
        b.className = 'popup-btn alt';
        b.textContent = 'Set Dropoff';
        b.onclick = () => { onSetDropoff(loc.id); inst.map.closePopup(); };
        actions.appendChild(b);
      }
      if (onSelectAdmin) {
        const b = document.createElement('button');
        b.className = 'popup-btn';
        b.textContent = 'Edit Pin';
        b.onclick = () => { onSelectAdmin(loc.id); inst.map.closePopup(); };
        actions.appendChild(b);
      }

      const gLink = document.createElement('a');
      gLink.href = S.googleMapsUrl(loc.lat, loc.lng);
      gLink.target = '_blank';
      gLink.rel = 'noopener noreferrer';
      gLink.className = 'popup-btn alt';
      gLink.textContent = 'Google Maps ↗';
      actions.appendChild(gLink);

      L.marker([loc.lat, loc.lng], { icon })
        .bindPopup(popupEl)
        .addTo(inst.markersLayer);
    });
  }

  function renderDrivers(key, drivers) {
    const inst = instances[key];
    if (!inst) return;
    inst.driversLayer.clearLayers();
    drivers.filter((d) => d.isOnline && d.lat && d.lng).forEach((d) => {
      const symbol = d.vehicleType === 'BIKE' ? 'BK' : 'KK';
      const icon = makeIcon(symbol, 'driver-pin', 30);
      L.marker([d.lat, d.lng], { icon })
        .bindPopup(`<strong>${S.escapeHtml(d.name)}</strong><div style="font-size:0.74rem;color:#DDD6FE;">${S.escapeHtml(d.vehicleType || 'KEKE')} • ${S.escapeHtml(d.plateNumber || 'Online')}</div>`)
        .addTo(inst.driversLayer);
    });
  }

  function setUserLocation(key, lat, lng) {
    const inst = instances[key];
    if (!inst) return;
    if (inst.userMarker) inst.map.removeLayer(inst.userMarker);
    inst.userMarker = L.circleMarker([lat, lng], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#A855F7',
      fillOpacity: 1
    }).addTo(inst.map).bindPopup('<strong>Your Location</strong>');
    inst.map.flyTo([lat, lng], 17, { duration: 0.6 });
  }

  function clearRoute(key) {
    const inst = instances[key];
    if (!inst) return;
    if (inst.routeAbort) {
      inst.routeAbort.abort();
      inst.routeAbort = null;
    }
    inst.routeLayer.clearLayers();
  }

  /**
   * Draws real OSRM driving route with graceful fallback to straight-line campus path.
   * Returns { distanceKm, durationMin, source: 'OSRM' | 'APPROX' }
   */
  async function drawRoute(key, startLoc, endLoc, vehicleType = 'KEKE') {
    const inst = instances[key];
    if (!inst || !startLoc || !endLoc) return null;

    clearRoute(key);
    const controller = new AbortController();
    inst.routeAbort = controller;
    const timeout = setTimeout(() => controller.abort(), 5500);

    let coords = [[startLoc.lat, startLoc.lng], [endLoc.lat, endLoc.lng]];
    let distanceKm = S.haversineKm(startLoc.lat, startLoc.lng, endLoc.lat, endLoc.lng) * 1.18;
    let source = 'APPROX';

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${startLoc.lng},${startLoc.lat};${endLoc.lng},${endLoc.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) {
        const data = await res.json();
        const route = data && data.routes && data.routes[0];
        if (route && route.geometry && Array.isArray(route.geometry.coordinates) && route.geometry.coordinates.length > 1) {
          coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
          distanceKm = Math.max(0.2, route.distance / 1000);
          source = 'OSRM';
        }
      }
    } catch (_) {
      // Fallback gracefully when offline or rate-limited
    } finally {
      clearTimeout(timeout);
      if (inst.routeAbort === controller) inst.routeAbort = null;
    }

    // Glowing halo + crisp purple route line
    L.polyline(coords, {
      color: '#A855F7',
      weight: 10,
      opacity: 0.28,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(inst.routeLayer);

    const line = L.polyline(coords, {
      color: '#7C3AED',
      weight: 4.5,
      opacity: 0.96,
      dashArray: source === 'OSRM' ? null : '8, 8',
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(inst.routeLayer);

    inst.map.fitBounds(line.getBounds(), { padding: [52, 52], maxZoom: 17 });

    const speedKmPerHr = vehicleType === 'BIKE' ? 24 : vehicleType === 'PARCEL' ? 20 : 18;
    const durationMin = Math.max(2, Math.round((distanceKm / speedKmPerHr) * 60) + 1);
    return {
      distanceKm: Math.max(0.2, Number(distanceKm.toFixed(2))),
      durationMin,
      source
    };
  }

  return {
    create,
    destroy,
    setLayer,
    fitCampus,
    flyTo,
    invalidate,
    renderLocations,
    renderDrivers,
    setUserLocation,
    clearRoute,
    drawRoute
  };
})();
