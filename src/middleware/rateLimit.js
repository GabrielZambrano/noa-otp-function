const config = require('../config');

const phoneCount = new Map();
const phoneLastRequest = new Map();
const ipCount = new Map();

function getPhoneE164(phone) {
  const cleaned = (phone || '').replace(/\D/g, '');
  if (cleaned.length < 10) return null;
  const withPlus = cleaned.startsWith('593') || cleaned.length === 10
    ? `+593${cleaned.slice(-9)}`
    : cleaned.startsWith('+') ? `+${cleaned}` : `+${cleaned}`;
  return /^\+[1-9]\d{6,14}$/.test(withPlus) ? withPlus : null;
}

function checkPhoneRateLimit(phoneE164) {
  if (process.env.NODE_ENV !== 'production') return { allowed: true };
  const now = Date.now();
  const cooldownMs = config.otp.cooldownSeconds * 1000;
  const last = phoneLastRequest.get(phoneE164) || 0;
  if (now - last < cooldownMs) {
    return { allowed: false, retryAfterSeconds: Math.ceil((cooldownMs - (now - last)) / 1000) };
  }
  const count = phoneCount.get(phoneE164) || 0;
  if (count >= config.otp.rateLimitPhone) {
    return { allowed: false, retryAfterSeconds: 60 };
  }
  return { allowed: true };
}

function recordPhoneRequest(phoneE164) {
  const count = (phoneCount.get(phoneE164) || 0) + 1;
  phoneCount.set(phoneE164, count);
  phoneLastRequest.set(phoneE164, Date.now());
  setTimeout(() => {
    const c = phoneCount.get(phoneE164);
    if (c !== undefined) phoneCount.set(phoneE164, Math.max(0, c - 1));
  }, 60 * 60 * 1000);
}

function checkIpRateLimit(ip) {
  if (process.env.NODE_ENV !== 'production') return { allowed: true };
  const count = (ipCount.get(ip) || 0) + 1;
  ipCount.set(ip, count);
  if (count > config.otp.rateLimitIp) {
    return { allowed: false };
  }
  setTimeout(() => {
    const c = ipCount.get(ip);
    if (c !== undefined) ipCount.set(ip, Math.max(0, c - 1));
  }, 60 * 60 * 1000);
  return { allowed: true };
}

module.exports = {
  getPhoneE164,
  checkPhoneRateLimit,
  recordPhoneRequest,
  checkIpRateLimit,
};
