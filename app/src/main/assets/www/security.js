/* =====================================================================
   Campus Rider — Security, Formatting & Helper Utilities
   Salted & stretched SHA-256 hashing (works offline across file://, WebView & https://)
   CSPRNG tokens, URL safety checks & user sanitization
   ===================================================================== */

window.CRSecurity = (() => {
  'use strict';

  const HASH_PREFIX = 's2';
  const DEFAULT_ROUNDS = 1200;
  const LEGACY_SALT = 'bhu-cr-v1';

  // Pure JS SHA-256 (synchronous, deterministic across WebView & Node)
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

  function randomHex(byteLen = 16) {
    const bytes = new Uint8Array(byteLen);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < byteLen; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function constantTimeEquals(a, b) {
    const s1 = String(a || '');
    const s2 = String(b || '');
    if (s1.length !== s2.length) return false;
    let diff = 0;
    for (let i = 0; i < s1.length; i++) diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
    return diff === 0;
  }

  function stretchDigest(salt, password, rounds) {
    let acc = sha256(`${salt}::${String(password || '')}`);
    for (let i = 1; i < rounds; i++) {
      acc = sha256(`${salt}:${i}:${acc}`);
    }
    return acc;
  }

  // Salted & stretched hash: s2$<salt>$<rounds>$<hex>
  function hashPassword(password, salt = null, rounds = DEFAULT_ROUNDS) {
    const useSalt = salt || randomHex(12);
    const safeRounds = Math.max(100, Math.min(5000, Number(rounds) || DEFAULT_ROUNDS));
    const digest = stretchDigest(useSalt, password, safeRounds);
    return `${HASH_PREFIX}$${useSalt}$${safeRounds}$${digest}`;
  }

  // Supports both new s2$ salted hashes and legacy bhu-cr-v1 hashes (for zero-break migration)
  function verifyPassword(password, storedHash) {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const raw = String(password || '');
    if (storedHash.startsWith(`${HASH_PREFIX}$`)) {
      const parts = storedHash.split('$');
      if (parts.length !== 4) return false;
      const salt = parts[1];
      const rounds = parseInt(parts[2], 10);
      const expected = parts[3];
      if (!salt || !rounds || !expected) return false;
      const actual = stretchDigest(salt, raw, rounds);
      return constantTimeEquals(actual, expected);
    }
    // Legacy compatibility fallback
    const legacy = sha256(`${LEGACY_SALT}::${raw}`);
    return constantTimeEquals(legacy, storedHash);
  }

  function needsRehash(storedHash) {
    return typeof storedHash !== 'string' || !storedHash.startsWith(`${HASH_PREFIX}$`);
  }

  // Strips credentials & secret fields before displaying or logging user objects
  function sanitizeUser(user) {
    if (!user || typeof user !== 'object') return null;
    const clone = { ...user };
    delete clone.passwordHash;
    delete clone.tempPassword;
    delete clone.password;
    delete clone.resetToken;
    return clone;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw, allowedSchemes = ['https:', 'http:', 'tel:', 'mailto:', 'sms:']) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (s.startsWith('#') || s.startsWith('/')) return s;
    const colon = s.indexOf(':');
    if (colon === -1) return s;
    const scheme = s.slice(0, colon + 1).toLowerCase();
    return allowedSchemes.includes(scheme) ? s : '';
  }

  function safeImageSrc(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(s)) return s;
    if (/^https?:\/\//i.test(s)) return s;
    return '';
  }

  function normalizePhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('234') && digits.length >= 13) digits = digits.slice(3);
    while (digits.startsWith('00')) digits = digits.slice(1);
    if (digits.length === 10) digits = '0' + digits;
    return digits;
  }

  function formatPhone(phone) {
    const p = normalizePhone(phone);
    if (p.length === 11) return `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}`;
    return p || String(phone || '');
  }

  function secureRandIndex(max) {
    const bytes = new Uint32Array(1);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
      return bytes[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function generateTempPassword() {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const nums = '23456789';
    const syms = '@#$%*';
    const pick = (pool) => pool[secureRandIndex(pool.length)];
    const arr = [
      pick(upper), pick(upper),
      pick(lower), pick(lower), pick(lower),
      pick(nums), pick(nums),
      pick(syms),
      pick(lower), pick(nums),
      pick(upper), pick(nums)
    ];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = secureRandIndex(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.join('');
  }

  function generatePin() {
    return String(1000 + secureRandIndex(9000));
  }

  function generateToken(prefix = 'tok') {
    return `${prefix}_${randomHex(10)}`;
  }

  function generateInviteCode(name) {
    const prefix = String(name || 'BHU').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase().padEnd(3, 'X');
    const num = 100 + secureRandIndex(900);
    return `CR-${prefix}-${num}`;
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${randomHex(4)}`;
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
    verifyPassword,
    needsRehash,
    sanitizeUser,
    escapeHtml,
    safeUrl,
    safeImageSrc,
    normalizePhone,
    formatPhone,
    generateTempPassword,
    generatePin,
    generateToken,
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
