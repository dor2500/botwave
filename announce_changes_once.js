const path = require('path');
const fs = require('fs');
const pino = require('pino');
const {
    default: makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const mutedPath = path.join(__dirname, 'muted_groups.json');
const authPath = path.join(__dirname, 'auth_info');
const mutedGroups = fs.existsSync(mutedPath)
    ? JSON.parse(fs.readFileSync(mutedPath, 'utf8'))
    : {};
const announcement = [
    '📢 פיקסי קיבל שדרוג לקבוצות:',
    '• יותר סלנג, הומור שחור וקללות חדות בחזרה — רק בקבוצות. בפרטי נשאר רגיל.',
    '• פקודות חדשות: !סיכום [מספר], !סקר שאלה | אפשרות 1 | אפשרות 2, !חידה או !טריוויה, !תשובה ..., !פתרון, !ניקוד.',
    '• נוספה תמיכה ב־Grok וב־Mistral כגיבוי; חיבורי ה־API יפעלו אחרי הגדרת המפתחות והפעלה מחדש של הבוט.',
    'הקבוצות שהיו על מיוט נשארות שקטות.'
].join('\n');
let finished = false;

async function main() {
    const { state, saveCreds } = await useMultiFileAuthState(authPath);
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({ version, logger: pino({ level: 'silent' }), auth: state, printQRInTerminal: false });
    let started = false;
    const timeout = setTimeout(() => finish(sock, 2, 'Connection timed out; no group messages were sent.'), 90000);
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', update => {
        if (finished) return;
        if (update.qr) {
            finish(sock, 2, 'WhatsApp requires a QR scan; no group messages were sent.');
            return;
        }
        if (update.connection === 'close' && !started) {
            finish(sock, 2, 'WhatsApp session did not connect; no group messages were sent.');
            return;
        }
        if (update.connection === 'open' && !started) {
            started = true;
            void sendToUnmutedGroups(sock, timeout);
        }
    });
}

async function sendToUnmutedGroups(sock, timeout) {
    let sent = 0;
    let failed = 0;
    const failureReasons = {};
    try {
        const groups = await sock.groupFetchAllParticipating();
        const groupJids = Object.keys(groups || {}).filter(jid => jid.endsWith('@g.us'));
        const unmutedRecipients = groupJids.filter(jid => !mutedGroups[jid]);
        // The first pass confirmed successful delivery to its first three eligible groups.
        const recipients = unmutedRecipients.slice(3);
        const skipped = groupJids.length - recipients.length;
        console.log(`Retry pass: ${recipients.length} remaining unmuted groups; the first 3 previously confirmed groups are skipped.`);

        for (const jid of recipients) {
            try {
                await sock.sendMessage(jid, { text: announcement });
                sent++;
            } catch (error) {
                failed++;
                const reason = String(error?.output?.statusCode || error?.statusCode || error?.code || error?.message || 'send error').slice(0, 80);
                failureReasons[reason] = (failureReasons[reason] || 0) + 1;
            }
            await new Promise(resolve => setTimeout(resolve, 5500));
        }
        console.log(`Retry finished. Sent: ${sent}; failed: ${failed}; muted groups were not changed.`);
        if (failed) console.log(`Failure categories: ${JSON.stringify(failureReasons)}`);
        finish(sock, failed ? 1 : 0, '');
    } catch (error) {
        console.error('Could not enumerate groups; no mute settings were changed.');
        finish(sock, 1, 'Group announcement failed.');
    }
}

function finish(sock, code, message) {
    if (finished) return;
    finished = true;
    if (message) console.error(message);
    sock.end();
    process.exitCode = code;
    setTimeout(() => process.exit(code), 500);
}

main().catch(error => {
    console.error(`Announcement setup failed: ${error.message}`);
    process.exit(1);
});
