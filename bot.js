const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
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
        // Modo rápido: solo pide mensaje, hora y fecha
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

    // Usar LocalAuth para persistir la sesión (no pide QR cada vez)
    const client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        }
    });

    client.on('qr', qr => {
        console.log('📸 Escanea el código QR con tu WhatsApp:');
        qrcode.generate(qr, { small: true });
    });

    client.on('authenticated', () => {
        console.log('🔐 Autenticado correctamente');
    });

    client.on('auth_failure', (msg) => {
        console.error('❌ Error de autenticación:', msg);
    });

    client.on('disconnected', (reason) => {
        console.log('🔌 Desconectado:', reason);
        console.log('Intentando reconectar en 10 segundos...');
        setTimeout(() => client.initialize(), 10000);
    });

    client.on('ready', () => {
        console.log('✅ Bot conectado y listo\n');

        // Construir lista de destinatarios
        const destinatarios = [`${config.numero}@c.us`];
        if (config.numerosExtra && config.numerosExtra.length > 0) {
            config.numerosExtra.forEach(n => destinatarios.push(`${n}@c.us`));
        }

        // Programar envío
        const task = cron.schedule(config.cronExpression, async () => {
            console.log(`\n📤 [${new Date().toLocaleString()}] Enviando mensajes...`);

            for (const numero of destinatarios) {
                try {
                    await client.sendMessage(numero, config.mensaje);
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
    });

    client.initialize();
}

main().catch(console.error);
