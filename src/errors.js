const CODES = {
  INVALID_PHONE: { status: 400, message: 'Formato de teléfono inválido. Use E.164 (ej: +593XXXXXXXXX)' },
  OTP_INVALID: { status: 401, message: 'Código incorrecto' },
  OTP_EXPIRED: { status: 410, message: 'El código ha expirado. Solicita uno nuevo.' },
  OTP_LOCKED: { status: 423, message: 'Demasiados intentos. Solicita un nuevo código.' },
  TOO_MANY_REQUESTS: { status: 429, message: 'Demasiadas solicitudes. Intenta más tarde.' },
  SERVER_ERROR: { status: 500, message: 'Error interno del servidor' },
  UNAUTHORIZED: { status: 401, message: 'No autorizado' },
  REQUEST_NOT_FOUND: { status: 404, message: 'Solicitud no encontrada o expirada' },
};

function sendError(res, codeKey, customMessage) {
  const c = CODES[codeKey] || CODES.SERVER_ERROR;
  res.status(c.status).json({
    errorCode: codeKey,
    message: customMessage || c.message,
  });
}

module.exports = { CODES, sendError };
