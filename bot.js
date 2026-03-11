const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const cron = require('node-cron');
const { requestConfig, requestQuickConfig, loadConfig } = require('./config');

// ──────────────────────────────────────────
//  Función principal
// ──────────────────────────────────────────
async function main() {
    // Flags de ejecución
    const forceReconfig = process.argv.includes('--reconfig');
    const quickMode = process.argv.includes('--nuevo');
    const existing = loadConfig();
    const needsConfig = forceReconfig || !existing.numero;

    let config;
    if (quickMode && existing.numero) {
        config = await requestQuickConfig();
    } else if (needsConfig) {
        config = await requestConfig();
    } else {
        config = existing;
    }

    if (!config.numero) {
        console.error('❌ No se configuró ningún número. Ejecuta: node bot.js --reconfig');
        process.exit(1);
    }

    console.log('\n🚀 Iniciando bot...');
    console.log(`📱 Número principal: ${config.numero}`);
    console.log(`💬 Mensaje: ${config.mensaje}`);
    if (config.fecha) {
        console.log(`📅 Fecha programada: ${config.fecha}`);
    } else {
        console.log(`📅 Modo: envío diario`);
    }
    console.log(`⏰ Hora: ${config.hora} (cron: ${config.cronExpression})`);
    if (config.numerosExtra && config.numerosExtra.length > 0) {
        console.log(`👥 Números extra: ${config.numerosExtra.join(', ')}`);
    }
    console.log('');

    // Conectar a WhatsApp usando Baileys (sin Chromium/Puppeteer)
    await connectWhatsApp(config);
}

/**
 * Conecta a WhatsApp con Baileys y programa el envío.
 * Persiste la sesión en ./auth_info para no pedir QR cada vez.
 */
async function connectWhatsApp(config) {
    const { state, saveCreds } = await useMultiFileAuthState('./auth_info');

    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),   // Silenciar logs internos de Baileys
        printQRInTerminal: true,              // Muestra QR en la terminal automáticamente
        browser: ['Bot WhatsApp', 'Chrome', '1.0.0']
    });

    // Guardar credenciales cuando se actualicen
    sock.ev.on('creds.update', saveCreds);

    // Manejar conexión
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            console.log('📸 Escanea el código QR con tu WhatsApp');
        }

        if (connection === 'open') {
            console.log('✅ Bot conectado y listo\n');
            programarEnvio(sock, config);
        }

        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

            if (shouldReconnect) {
                console.log('🔌 Desconectado. Reconectando en 5 segundos...');
                setTimeout(() => connectWhatsApp(config), 5000);
            } else {
                console.log('❌ Sesión cerrada. Elimina la carpeta auth_info y vuelve a escanear el QR.');
                process.exit(1);
            }
        }
    });
}

/**
 * Programa el envío de mensajes con cron.
 */
function programarEnvio(sock, config) {
    // Construir lista de destinatarios (formato Baileys: numero@s.whatsapp.net)
    const destinatarios = [`${config.numero}@s.whatsapp.net`];
    if (config.numerosExtra && config.numerosExtra.length > 0) {
        config.numerosExtra.forEach(n => destinatarios.push(`${n}@s.whatsapp.net`));
    }

    // Programar envío
    const task = cron.schedule(config.cronExpression, async () => {
        console.log(`\n📤 [${new Date().toLocaleString()}] Enviando mensajes...`);

        for (const numero of destinatarios) {
            try {
                await sock.sendMessage(numero, { text: config.mensaje });
                console.log(`  ✅ Enviado a ${numero}`);
            } catch (err) {
                console.error(`  ❌ Error enviando a ${numero}:`, err.message);
            }
        }

        // Si tenía fecha específica, detener después de enviar
        if (config.fecha) {
            console.log('\n✅ Mensaje con fecha específica enviado. Deteniendo bot...');
            task.stop();
            setTimeout(() => process.exit(0), 3000);
        }
    });

    if (config.fecha) {
        console.log(`⏳ Esperando el ${config.fecha} a las ${config.hora} para enviar el mensaje...`);
    } else {
        console.log('⏳ Esperando la hora programada para enviar mensajes (envío diario)...');
    }
}

main().catch(console.error);
