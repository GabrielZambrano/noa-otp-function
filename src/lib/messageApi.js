const axios = require('axios');
const config = require('../config');

async function sendWhatsAppMessage(to, message) {
  const url = config.messageApiUrl;
  const body = { to, message };
  const { data, status } = await axios.post(url, body, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 8000,
    validateStatus: () => true,
  });
  return { ok: status >= 200 && status < 300, data, status };
}

module.exports = { sendWhatsAppMessage };
