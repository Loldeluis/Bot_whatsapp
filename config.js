const fs = require('fs');
const path = require('path');
const readline = require('readline');

const CONFIG_PATH = path.join(__dirname, 'config.json');

/**
 * Carga la configuración guardada desde config.json.
 * Retorna un objeto vacío si no existe.
 */
function loadConfig() {
    try {
        if (fs.existsSync(CONFIG_PATH)) {
            const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
            return JSON.parse(raw);
        }
    } catch (err) {
        console.log('⚠️  No se pudo leer config.json, se usará configuración nueva.');
    }
    return {};
}

/**
 * Guarda la configuración en config.json.
 */
function saveConfig(config) {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    console.log('✅ Configuración guardada en config.json');
}

/**
 * Helper: pregunta al usuario por consola y retorna la respuesta.
 */
function ask(rl, question, defaultValue) {
    const suffix = defaultValue ? ` (actual: ${defaultValue})` : '';
    return new Promise((resolve) => {
        rl.question(`${question}${suffix}: `, (answer) => {
            resolve(answer.trim() || defaultValue || '');
        });
    });
}

/**
 * Genera la expresión cron según hora y fecha (opcional).
 * Si hay fecha, programa solo ese día. Si no, se repite todos los días.
 */
function buildCronExpression(hora, fecha) {
    const [h, m] = hora.split(':');
    if (fecha) {
        const [year, month, day] = fecha.split('-');
        // Cron: min hora día mes *
        return `${parseInt(m)} ${parseInt(h)} ${parseInt(day)} ${parseInt(month)} *`;
    }
    return `${parseInt(m)} ${parseInt(h)} * * *`;
}

/**
 * Solicita TODOS los parámetros al usuario por consola.
 * Si ya existe configuración previa, la muestra como valor por defecto.
 */
async function requestConfig() {
    const existing = loadConfig();

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    console.log('\n╔══════════════════════════════════════════╗');
    console.log('║   🤖 Configuración del Bot de WhatsApp   ║');
    console.log('╚══════════════════════════════════════════╝\n');

    if (Object.keys(existing).length > 0) {
        console.log('Se encontró configuración previa. Presiona ENTER para mantener los valores actuales.\n');
    }

    const numero = await ask(rl, '📱 Número destino (con código de país, ej: 573203991183)', existing.numero);
    const mensaje = await ask(rl, '💬 Mensaje a enviar', existing.mensaje);
    const hora = await ask(rl, '⏰ Hora de envío (formato 24h, ej: 14:30)', existing.hora);
    const fecha = await ask(rl, '📅 Fecha de envío (YYYY-MM-DD, ej: 2026-03-15, o ENTER para envío diario)', existing.fecha || '');

    // Preguntar si quiere agregar más destinatarios
    const multiStr = await ask(rl, '👥 ¿Agregar más números? (separados por coma, o ENTER para omitir)', 
        existing.numerosExtra ? existing.numerosExtra.join(',') : '');

    rl.close();

    const numerosExtra = multiStr
        ? multiStr.split(',').map(n => n.trim()).filter(n => n.length > 0)
        : [];

    const cronExpression = buildCronExpression(hora, fecha);

    const config = {
        numero,
        mensaje,
        hora,
        fecha: fecha || null,
        cronExpression,
        numerosExtra,
        updatedAt: new Date().toISOString()
    };

    saveConfig(config);
    return config;
}

/**
 * Modo rápido: solo pide mensaje y fecha.
 * Usa el número y números extra ya configurados.
 */
async function requestQuickConfig() {
    const existing = loadConfig();

    if (!existing.numero) {
        console.log('⚠️  No hay configuración previa. Se necesita configuración completa.');
        return requestConfig();
    }

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    console.log('\n╔══════════════════════════════════════════╗');
    console.log('║   📨 Programar nuevo mensaje (rápido)    ║');
    console.log('╚══════════════════════════════════════════╝\n');
    console.log(`📱 Número destino: ${existing.numero}`);
    if (existing.numerosExtra && existing.numerosExtra.length > 0) {
        console.log(`👥 Números extra: ${existing.numerosExtra.join(', ')}`);
    }
    console.log('');

    const mensaje = await ask(rl, '💬 Mensaje a enviar', existing.mensaje);
    const hora = await ask(rl, '⏰ Hora de envío (formato 24h, ej: 14:30)', existing.hora);
    const fecha = await ask(rl, '📅 Fecha de envío (YYYY-MM-DD, ej: 2026-03-15, o ENTER para envío diario)', existing.fecha || '');

    rl.close();

    const cronExpression = buildCronExpression(hora, fecha);

    const config = {
        ...existing,
        mensaje,
        hora,
        fecha: fecha || null,
        cronExpression,
        updatedAt: new Date().toISOString()
    };

    saveConfig(config);
    return config;
}

module.exports = { loadConfig, saveConfig, requestConfig, requestQuickConfig };
