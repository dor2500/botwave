// היכרות אישית עם חברי קבוצה (אופציונלי).
// הפרופילים נשמרים בקובץ מקומי members_profiles.local.json (לא עולה לגיטהאב).
// מבנה: { "<מזהה או מספר>": { "name": "...", "role": "...", "personality": "...", "howToReply": "..." } }
// דוגמה: members_profiles.example.json
const fs = require('fs');
const path = require('path');

const LOCAL_FILE = path.join(__dirname, 'members_profiles.local.json');
let KNOWN_MEMBERS = {};
try {
    if (fs.existsSync(LOCAL_FILE)) KNOWN_MEMBERS = JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8')) || {};
} catch (e) {
    console.error('members_profiles.local.json error:', e.message);
}

function getMemberPersonalityGuidance(participantId, pushName) {
    const known = KNOWN_MEMBERS[participantId];
    const fmt = (p) => `\n[היכרות אישית עם המשתמש שפנה אליך - ${p.name}]:\n- תפקיד ואופי: ${p.personality}\n- הנחיה איך לענות לו: ${p.howToReply}`;
    if (known) return fmt(known);
    for (const prof of Object.values(KNOWN_MEMBERS)) {
        if (pushName && prof.name && prof.name.toLowerCase().includes(String(pushName).toLowerCase())) return fmt(prof);
    }
    return `\n[משתמש בקבוצה - ${pushName || participantId}]: דבר איתו בגובה העיניים כחבר קבוצה ישראלי אמיתי, חריף ושנון.`;
}

module.exports = { KNOWN_MEMBERS, getMemberPersonalityGuidance };
