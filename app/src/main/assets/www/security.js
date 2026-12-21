/* =====================================================================
   Campus Rider — Security, Formatting & Helper Utilities
   Deterministic SHA-256 hashing works across file://, appassets, & https://
   ===================================================================== */

window.CRSecurity = (() => {
  'use strict';

  // Pure JS SHA-256 (compact, synchronous, works everywhere without subtleCrypto HTTPS limit)
  function sha256(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';
    const words = [];
    const asciiBitLength = ascii.length * 8;
    let hash = sha256.h = sha256.h || [];
    const k = sha256.k = sha256.k || [];
    let primeCounter = k.length;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while ((ascii.length % 64) - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash;
      hash = hash.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 = hash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ (~e & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function hashPassword(password, salt = 'bhu-cr-v1') {
    return sha256(`${salt}::${String(password || '')}`);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizePhone(raw) {
    let digits = String(raw || '').replace(/[^\d+]/g, '');
    if (digits.startsWith('+234')) digits = '0' + digits.slice(4);
    else if (digits.startsWith('234') && digits.length >= 13) digits = '0' + digits.slice(3);
    digits = digits.replace(/\D/g, '');
    if (digits.length === 10 && /^[789]/.test(digits)) digits = '0' + digits;
    return digits;
  }

  function formatPhone(phone) {
    const p = normalizePhone(phone);
    if (p.length === 11) return `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}`;
    return p || String(phone || '');
  }

  function generateTempPassword() {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const nums = '23456789';
    const syms = '@#$%*';
    const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
    const arr = [
      pick(upper), pick(upper),
      pick(lower), pick(lower), pick(lower),
      pick(nums), pick(nums),
      pick(syms),
      pick(lower), pick(nums)
    ];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.join('');
  }

  function generatePin() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function generateInviteCode(name) {
    const prefix = String(name || 'BHU').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase().padEnd(3, 'X');
    const num = Math.floor(100 + Math.random() * 899);
    return `CR-${prefix}-${num}`;
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function formatNgn(amount) {
    const n = Math.round(Number(amount || 0));
    return `₦${n.toLocaleString('en-NG')}`;
  }

  function formatDateTime(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleString('en-NG', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (v) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function initials(name) {
    return String(name || 'CR')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] || '')
      .join('')
      .toUpperCase() || 'CR';
  }

  function googleMapsUrl(lat, lng) {
    return `https://www.google.com/maps?q=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
  }

  function shareContent(title, text) {
    if (window.CampusRiderBridge && typeof window.CampusRiderBridge.shareText === 'function') {
      window.CampusRiderBridge.shareText(title, text);
      return Promise.resolve(true);
    }
    if (navigator.share) {
      return navigator.share({ title, text }).then(() => true).catch(() => false);
    }
    return copyText(text);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  return {
    hashPassword,
    escapeHtml,
    normalizePhone,
    formatPhone,
    generateTempPassword,
    generatePin,
    generateInviteCode,
    uid,
    formatNgn,
    formatDateTime,
    haversineKm,
    initials,
    googleMapsUrl,
    shareContent,
    copyText
  };
})();
