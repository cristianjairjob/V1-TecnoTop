# Seguimiento Dropi Colombia

Variables privadas: `DROPI_EMAIL`, `DROPI_PASSWORD`, `DROPI_2FA_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CRON_SECRET` y la conexión MySQL existente. El bot de estados usa primero `TG_STATUS_BOT_TOKEN`/`TG_CHAT_ID`; solo si falta ese par completo usa `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID`, sin mezclar tokens y destinatarios. `DROPI_LOGIN_IP` es opcional; no se copia una IP del equipo local al servidor.

Cron Hostinger: `*/15 * * * *`, petición POST a `/api/cron/dropi-tracking` con `Authorization: Bearer <CRON_SECRET>`. Conservar el secreto únicamente en la configuración privada del Cron. Tiempo máximo recomendado: 290 segundos. No usar secretos en parámetros de URL.

Los archivos entregados se adaptaron en `src/services/dropi-tracking/extractor/`: auth usa el caché cifrado existente; dropi normaliza los pedidos; storage delega la detección al historial/outbox transaccional. El comando `node --env-file-if-exists=.env src/services/dropi-tracking/extractor/test-extract.js` prueba el endpoint desplegado y solo imprime contadores. Usa las versiones de axios/otplib ya fijadas en el package-lock principal, sin instalar otra versión de otplib. `.env`, `token_cache.json` y `orders_state.json` están excluidos de Git y no se usan como almacenamiento en producción.

La migración añade seguimiento, historial y control de ejecución, sin modificar pedidos comerciales. `/admin/pedidos` muestra un bloque de seguimiento con búsqueda, paginación, historial y resultado de Telegram. La sincronización manual respeta la misma exclusión y espera del Cron.

Se consultan los últimos 15 días; las páginas pendientes continúan en la próxima ejecución. Máximo 10 peticiones por ejecución, incluyendo autenticación. El token se cifra con AES-GCM usando una clave derivada de CRON_SECRET. Rotar ese secreto invalida el caché y obliga a iniciar sesión de nuevo.

Cada cambio genera historial y notificación en una transacción. Un hash idéntico no genera otra alerta. Las entradas en bodega se cuentan por transiciones observadas, no por movimientos repetidos. No es posible reconstruir transiciones ocurridas entre consultas si Dropi no las devuelve.

Telegram reintenta rechazos explícitos más adelante. Si se pierde la respuesta de un envío, se marca UNKNOWN para revisión y se evita reenviar a ciegas. Los enlaces wa.me solo preparan texto; no se envían mensajes de WhatsApp. Ningún método crea pedidos en Dropi.
