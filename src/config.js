// En Cloud Functions las variables se configuran en Google Cloud Console
// o con: firebase functions:config:set (v1) / --set-env-vars al desplegar (v2)
// Para emulador local: archivo .env (dotenv en index.js solo en desarrollo)
function getPrivateKey() {
  const key = process.env.FIREBASE_PRIVATE_KEY;
  if (!key) return undefined;
  return key.replace(/\\n/g, '\n');
}

module.exports = {
  otp: {
    ttlSeconds: parseInt(process.env.OTP_TTL_SECONDS || '60', 10),
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10),
    rateLimitPhone: parseInt(process.env.OTP_RATE_LIMIT_PHONE || '3', 10),
    rateLimitIp: parseInt(process.env.OTP_RATE_LIMIT_IP || '10', 10),
    cooldownSeconds: parseInt(process.env.OTP_COOLDOWN_SECONDS || '60', 10),
  },
  messageApiUrl: process.env.MESSAGE_API_URL || 'http://84.46.245.131:3001/send/message',
};
