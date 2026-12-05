const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const { translate } = require('@vitalets/google-translate-api');
let lastQr = '';

const GROUP_NAME = 'החיות עם אצ\'לה';

const client = new Client({
    authStrategy: new LocalAuth({ dataPath: './.wwebjs_auth' }),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    }
});

client.on('qr', qr => {
    lastQr = qr;
    console.log('QR חדש התקבל - גשי לעמוד /qr לסריקה');
});

client.on('ready', () => console.log('הבוט מחובר!'));
client.on('auth_failure', () => console.log('בעיית התחברות - צריך לסרוק שוב'));

client.on('message', async msg => {
    try {
        const chat = await msg.getChat();
        if (!chat.isGroup) return;
        if (chat.name !== GROUP_NAME) return;
        if (msg.fromMe) return;
        const text = msg.body?.trim();
        if (!text || text.length < 2) return;
        if (text.startsWith('🇱🇰') || text.startsWith('🇮🇱')) return;
        const hasHebrew = /[\u0590-\u05FF]/.test(text);
        const hasSinhala = /[\u0D80-\u0DFF]/.test(text);
        let target = null;
        let flag = '';
        if (hasHebrew && !hasSinhala) { target = 'si'; flag = '🇱🇰'; }
        else if (hasSinhala && !hasHebrew) { target = 'he'; flag = '🇮🇱'; }
        else return;
        const result = await translate(text, { to: target });
        await chat.sendMessage(`${flag} ${result.text}`);
        console.log(`תורגם: ${text} -> ${result.text}`);
    } catch (e) { console.log('שגיאת תרגום:', e.message); }
});

client.initialize();

const http = require('http');
http.createServer(async (req, res) => {
    if (req.url === '/qr' && lastQr) {
        const img = await qrcode.toDataURL(lastQr);
        res.end(`<html><body style="text-align:center"><h1>סרקי עם וואטסאפ</h1><img src="${img}" style="width:300px"><script>setTimeout(()=>location.reload(),5000)</script></body></html>`);
    } else {
        res.end('Bot is alive - go to /qr');
    }
}).listen(process.env.PORT || 3000);
