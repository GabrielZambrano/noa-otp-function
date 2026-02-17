const admin = require('firebase-admin');
const { sendError } = require('../errors');

async function verifyIdToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return sendError(res, 'UNAUTHORIZED', 'Token no proporcionado');
  }
  const token = header.slice(7);
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.uid = decoded.uid;
    next();
  } catch (_) {
    sendError(res, 'UNAUTHORIZED', 'Token inválido o expirado');
  }
}

module.exports = { verifyIdToken };
