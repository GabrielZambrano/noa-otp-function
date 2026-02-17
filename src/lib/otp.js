const crypto = require('crypto');

const SALT_LENGTH = 32;

function generateOtp() {
  const n = crypto.randomInt(0, 1_000_000);
  return n.toString().padStart(6, '0');
}

function generateSalt() {
  return crypto.randomBytes(SALT_LENGTH).toString('hex');
}

function hashOtp(otp, salt) {
  return crypto.createHash('sha256').update(otp + salt).digest('hex');
}

function verifyOtp(otp, salt, storedHash) {
  const h = hashOtp(otp, salt);
  return crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(storedHash, 'hex'));
}

module.exports = { generateOtp, generateSalt, hashOtp, verifyOtp };
