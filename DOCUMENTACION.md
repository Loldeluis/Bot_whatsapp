# 🤖 Bot de Mensajería WhatsApp — Documentación

## Descripción General

Bot automatizado para enviar mensajes de WhatsApp a uno o varios destinatarios en una hora y fecha programada. Funciona desde la terminal y usa WhatsApp Web internamente (a través de Puppeteer).

---

## ✅ Funcionalidades

### 1. Envío automático de mensajes
- Envía un mensaje de texto a un número de WhatsApp de forma automática.
- Se puede programar la **hora exacta** de envío (formato 24h, ej: `14:30`).

### 2. Programación por fecha específica
- Se puede definir una **fecha exacta** (`YYYY-MM-DD`) para el envío.
- Si se programa una fecha, el bot envía el mensaje **solo ese día** y se detiene automáticamente.
- Si no se indica fecha, el mensaje se envía **todos los días** a la hora configurada.

### 3. Múltiples destinatarios
- Además del número principal, se pueden agregar **números extra** separados por coma.
- Todos reciben el mismo mensaje a la misma hora.

### 4. Persistencia de configuración
- La configuración se guarda en `config.json`.
- Al volver a ejecutar el bot, **recuerda** la configuración anterior (no hay que escribir todo de nuevo).

### 5. Sesión persistente de WhatsApp
- Usa `LocalAuth` para guardar la sesión de WhatsApp.
- Solo se necesita escanear el **código QR la primera vez**. Después se conecta automáticamente.

### 6. Reconexión automática
- Si se desconecta de WhatsApp, intenta reconectarse automáticamente cada 10 segundos.

### 7. Tres modos de ejecución

| Comando | Descripción |
|---|---|
| `node bot.js` | Usa la configuración guardada sin preguntar nada |
| `node bot.js --nuevo` | **Modo rápido**: solo pide mensaje, hora y fecha (mantiene número y destinatarios) |
| `node bot.js --reconfig` | Reconfigura **todo** desde cero (número, mensaje, hora, fecha, destinatarios) |

También disponibles como scripts de npm:
- `npm start` → equivale a `node bot.js`
- `npm run nuevo` → equivale a `node bot.js --nuevo`
- `npm run reconfig` → equivale a `node bot.js --reconfig`

---

## ⚠️ Limitaciones

### 1. Solo mensajes de texto
- No soporta envío de **imágenes, archivos, videos, audios, stickers ni ubicaciones**.
- Solo puede enviar texto plano.

### 2. Un solo mensaje programado a la vez
- Solo se puede tener **un mensaje activo** por ejecución.
- Si quieres programar otro mensaje diferente a otra hora/fecha, debes detener el bot y volver a ejecutarlo con `--nuevo`.

### 3. No tiene interfaz gráfica
- Todo se configura y opera desde la **terminal/consola**.
- No tiene panel web, app móvil ni dashboard.

### 4. Requiere que la computadora esté encendida
- El bot corre como un proceso de Node.js en tu máquina.
- Si **apagas la computadora** o cierras la terminal, el bot se detiene y no enviará el mensaje.
- No funciona en la nube a menos que lo despliegues en un servidor.

### 5. Depende de WhatsApp Web
- Funciona a través de **whatsapp-web.js** (Puppeteer + Chrome).
- Si WhatsApp cambia su interfaz web o bloquea la automatización, el bot puede dejar de funcionar.
- Riesgo de **ban**: WhatsApp puede bloquear cuentas que usen automatización. Usar con precaución y moderación.

### 6. No valida el formato de los datos
- No verifica que el número de teléfono sea válido o exista en WhatsApp.
- No valida que la fecha ingresada sea futura (puedes poner una fecha pasada y no enviará nada).
- No valida el formato de la hora (si escribes mal, el cron puede fallar).

### 7. Sin historial de envíos
- No guarda un registro/log de los mensajes enviados.
- No confirma si el mensaje fue **recibido o leído** por el destinatario.

### 8. Cron no distingue año
- La expresión cron generada incluye día y mes pero **no el año**.
- Si programas para el `2026-03-15`, el cron se ejecutará **todos los años** el 15 de marzo (aunque el bot se detiene después del primer envío si tiene fecha).

### 9. No soporta mensajes a grupos
- Solo envía a **números individuales** (chats personales).
- No puede enviar a grupos de WhatsApp.

### 10. Un solo idioma
- La interfaz está completamente en **español**.

---

## 📁 Estructura de Archivos

| Archivo | Descripción |
|---|---|
| `bot.js` | Lógica principal: conexión a WhatsApp, programación cron, envío de mensajes |
| `config.js` | Manejo de configuración: preguntas al usuario, lectura/escritura de config.json |
| `config.json` | Archivo donde se guarda la configuración actual (auto-generado) |
| `package.json` | Dependencias y scripts de npm |

---

## 📦 Dependencias

| Paquete | Uso |
|---|---|
| `whatsapp-web.js` | Conexión con WhatsApp Web |
| `qrcode-terminal` | Mostrar código QR en la terminal |
| `node-cron` | Programar tareas por hora/fecha |
| `puppeteer` | Navegador headless para WhatsApp Web |

---

## 🚀 Uso Rápido

```bash
# Primera vez (configura todo + escanea QR)
node bot.js

# Programar un nuevo mensaje rápido (solo mensaje + hora + fecha)
node bot.js --nuevo

# Reconfigurar todo desde cero
node bot.js --reconfig
```
