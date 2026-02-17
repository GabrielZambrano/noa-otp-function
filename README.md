# noa-opt-functions

**Auth OTP por WhatsApp** — Firebase Cloud Functions con el mismo flujo que noa-opt.

- Node.js >= 18
- Envío de códigos OTP por WhatsApp
- Rate limiting por teléfono e IP
- Verificación de tokens Firebase (opcional)

---

## Estructura del proyecto

```
noa-opt-functions/
├── package.json
├── src/
│   ├── config.js           # Configuración (OTP, API de mensajes)
│   ├── errors.js           # Códigos de error y helper sendError
│   ├── lib/
│   │   ├── otp.js          # Generación y verificación de OTP (hash + salt)
│   │   └── messageApi.js   # Envío de mensajes WhatsApp vía API externa
│   └── middleware/
│       ├── rateLimit.js    # Límites por teléfono (E.164) e IP
│       └── verifyToken.js  # Middleware Firebase Auth (Bearer token)
└── README.md
```

**Nota:** El punto de entrada declarado en `package.json` es `src/index.js`. Ese archivo debe definir las Cloud Functions (p. ej. `onRequest` para solicitar OTP y verificar OTP).

---

## Configuración (`config.js`)

Se usa **variables de entorno** (en Cloud: Google Cloud Console o `--set-env-vars` al desplegar; en local: `.env` con dotenv).

| Variable | Descripción | Por defecto |
|----------|-------------|-------------|
| `OTP_TTL_SECONDS` | Tiempo de vida del OTP (segundos) | `60` |
| `OTP_MAX_ATTEMPTS` | Intentos máximos de verificación | `5` |
| `OTP_RATE_LIMIT_PHONE` | Solicitudes OTP por teléfono (por ventana) | `3` |
| `OTP_RATE_LIMIT_IP` | Solicitudes por IP (por ventana) | `10` |
| `OTP_COOLDOWN_SECONDS` | Segundos entre solicitudes del mismo teléfono | `60` |
| `MESSAGE_API_URL` | URL del servicio que envía WhatsApp | `http://84.46.245.131:3002/send/message` |
| `FIREBASE_PRIVATE_KEY` | Clave privada para Firebase Admin (si aplica) | — |

`getPrivateKey()` en config (si se usa) convierte `\n` escapados en saltos de línea reales.

---

## Códigos de error (`errors.js`)

| Código | HTTP | Mensaje |
|--------|------|---------|
| `INVALID_PHONE` | 400 | Formato de teléfono inválido. Use E.164 (ej: +593XXXXXXXXX) |
| `OTP_INVALID` | 401 | Código incorrecto |
| `OTP_EXPIRED` | 410 | El código ha expirado. Solicita uno nuevo. |
| `OTP_LOCKED` | 423 | Demasiados intentos. Solicita un nuevo código. |
| `TOO_MANY_REQUESTS` | 429 | Demasiadas solicitudes. Intenta más tarde. |
| `SERVER_ERROR` | 500 | Error interno del servidor |
| `UNAUTHORIZED` | 401 | No autorizado |
| `REQUEST_NOT_FOUND` | 404 | Solicitud no encontrada o expirada |

Uso: `sendError(res, 'OTP_INVALID', mensajeOpcional)`.

---

## OTP (`lib/otp.js`)

- **generateOtp()** — Devuelve un código de 6 dígitos (numérico).
- **generateSalt()** — Salt hexadecimal (32 bytes).
- **hashOtp(otp, salt)** — Hash SHA-256 del OTP con salt (hex).
- **verifyOtp(otp, salt, storedHash)** — Comparación segura en tiempo para verificar el OTP.

Almacenar en base de datos: `salt` + hash (nunca el OTP en claro).

---

## API de mensajes (`lib/messageApi.js`)

- **sendWhatsAppMessage(to, message)**  
  POST a `config.messageApiUrl` con `{ to, message }`.  
  Devuelve `{ ok, data, status }`. Timeout 8 s.

El servicio externo debe aceptar `to` (teléfono E.164) y `message` (texto).

---

## Rate limit (`middleware/rateLimit.js`)

En **producción** (`NODE_ENV === 'production'`):

- **Por teléfono (E.164):**
  - Máximo `OTP_RATE_LIMIT_PHONE` solicitudes por ventana.
  - Cooldown `OTP_COOLDOWN_SECONDS` entre solicitudes del mismo número.
  - Respuesta: `{ allowed }` o `{ allowed: false, retryAfterSeconds }`.

- **Por IP:**
  - Máximo `OTP_RATE_LIMIT_IP` por ventana.
  - Respuesta: `{ allowed }`.

Utilidades:

- **getPhoneE164(phone)** — Normaliza a E.164 (p. ej. Ecuador +593). Devuelve `null` si no es válido.
- **checkPhoneRateLimit(phoneE164)** — Consultar si se permite solicitud para ese teléfono.
- **recordPhoneRequest(phoneE164)** — Registrar una solicitud (incrementar contador).
- **checkIpRateLimit(ip)** — Verificar/incrementar contador por IP.

Los contadores se reducen automáticamente tras 1 hora.

---

## Verificación de token (`middleware/verifyToken.js`)

- **verifyIdToken(req, res, next)**  
  Lee `Authorization: Bearer <token>`, verifica el token con Firebase Auth y asigna `req.uid`.  
  Si falla, responde con `UNAUTHORIZED` y no llama a `next()`.

---

## Instalación y despliegue

```bash
npm install
```

Para emulador local, crear `.env` con las variables anteriores y cargar dotenv en el punto de entrada (solo en desarrollo).

Despliegue con Firebase CLI (v2):

```bash
firebase deploy --only functions
```

Configurar variables en Google Cloud o con `--set-env-vars` según tu flujo de despliegue.

---

## Resumen de flujo típico

1. **Solicitar OTP:** validar teléfono con `getPhoneE164`, aplicar `checkPhoneRateLimit` y `checkIpRateLimit`, generar OTP + salt, guardar hash y metadata (TTL, intentos), enviar mensaje con `sendWhatsAppMessage`.
2. **Verificar OTP:** recibir teléfono + código, buscar registro por teléfono, comprobar no expirado y no bloqueado, usar `verifyOtp(otp, salt, storedHash)`, responder éxito o usar `sendError` con los códigos de `errors.js`.
3. **Rutas protegidas:** usar `verifyIdToken` como middleware para endpoints que requieran usuario autenticado.

Si quieres, el siguiente paso puede ser añadir un `src/index.js` de ejemplo con dos funciones HTTP (solicitar OTP y verificar OTP) usando estos módulos.
