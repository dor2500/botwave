# -*- coding: utf-8 -*-
"""יוצר גרסה ציבורית ונקייה של הבוט (בלי מספרי טלפון, מזהים, שמות אמיתיים, מפתחות ונתונים).

שימוש:
    python tools/publish_to_github.py <תיקיית-יעד>

המיפוי של שמות אמיתיים -> שמות בדויים נמצא בקובץ פרטי private_sanitize_map.json
(בתיקיית הבוט, לא עולה לגיטהאב). בסוף רצה בדיקה שמוודאת ששום דבר פרטי לא נשאר;
אם נמצא משהו - הסקריפט נכשל (exit code 1) ולא כדאי להעלות.
"""
import json
import os
import re
import shutil
import sys

BOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# רק הקבצים האלה עולים. כל השאר (נתונים, auth_info, מפתחות, סרטונים, גיבויים) נשאר מקומי.
INCLUDE_FILES = [
    "index.js", "knowledge_base.js", "politics_knowledge.js", "bot_dashboard.js", "announce_changes_once.js",
    "package.json", "package-lock.json", "start_bot.bat", "mistral_api_key.txt.example", "xai_api_key.txt.example",
    "manager/botwave_manager.py", "manager/ui.html", "manager/make_icon.py", "manager/build.bat",
    "tools/publish_to_github.py", "tools/build_installer.py", "installer/botwave.iss",
    "personas/_איך כותבים דמות.txt", "personas/פיראט.txt", "personas/ביבי.txt",
]
TEXT_EXT = {".js", ".py", ".html", ".md", ".bat", ".txt", ".json", ".example", ".iss"}
HEB = "֐-׿"


def load_map():
    p = os.path.join(BOT, "private_sanitize_map.json")
    if not os.path.isfile(p):
        sys.exit("חסר private_sanitize_map.json - בלי מיפוי אי אפשר לנקות שמות")
    with open(p, encoding="utf-8") as f:
        return json.load(f)


class Sanitizer:
    def __init__(self, m):
        self.m = m
        self.num_map = {}
        self.counters = {"phone": 0, "lid": 0, "group": 0}

    def _fake(self, kind, real):
        key = (kind, real)
        if key not in self.num_map:
            self.counters[kind] += 1
            n = self.counters[kind]
            self.num_map[key] = {
                "phone": f"97250000{n:04d}",
                "lid": f"10000000000{n:04d}",
                "group": f"120363000000{n:06d}",
            }[kind]
        return self.num_map[key]

    def numbers(self, s):
        # מזהי קבוצות: 120363...@g.us או 972...-1622...@g.us
        s = re.sub(r"(?<![\d-])(\d[\d-]{8,})(?=@g\.us)", lambda mo: self._fake("group", mo.group(1)), s)
        # טלפון בפורמט +972 50-000-0000
        s = re.sub(r"\+972[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{4}", "+972 50-000-0000", s)
        # טלפונים ישראליים 972XXXXXXXXX
        s = re.sub(r"(?<!\d)972\d{8,9}(?!\d)", lambda mo: self._fake("phone", mo.group(0)), s)
        # מזהי LID של וואטסאפ (13-15 ספרות)
        s = re.sub(r"(?<!\d)\d{13,15}(?!\d)", lambda mo: self._fake("lid", mo.group(0)), s)
        return s

    def hebrew(self, s):
        for item in sorted(self.m["hebrew"], key=lambda x: -len(x[0])):
            real, fake = item[0], item[1]
            opt = item[2] if len(item) > 2 else {}
            prefix = "" if opt.get("noPrefix") else "[והשבלמכ]?"
            after = r"(?!\s*\\?\d)(?!\\s)" if opt.get("notBeforeDigit") else ""
            before = f"(?<!{re.escape(opt['notAfter'])})" if opt.get("notAfter") else ""
            pat = re.compile(f"{before}(?<![{HEB}])({prefix}){re.escape(real)}(?![{HEB}]){after}")
            s = pat.sub(lambda mo: mo.group(1) + fake, s)
        return s

    def latin(self, s):
        for real, fake in self.m["latin_phrases"]:
            s = s.replace(real, fake)
        parts = self.m["latin_parts"]

        def case_like(src, rep):
            if src.isupper():
                return rep.upper()
            if src[0].isupper():
                return rep[0].upper() + rep[1:]
            return rep

        def fix_token(mo):
            tok = mo.group(0)
            # מפרקים מזהה ל"חלקים" לפי camelCase וקו תחתון, ומחליפים רק חלק שהוא בדיוק שם
            pieces = re.findall(r"[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+|_", tok)
            if "".join(pieces) != tok:
                return tok
            return "".join(case_like(p, parts[p.lower()]) if p.lower() in parts else p for p in pieces)

        return re.sub(r"[A-Za-z_][A-Za-z_0-9]*", fix_token, s)

    def literal(self, s):
        for real, fake in self.m["literal"]:
            s = s.replace(real, fake)
        return s

    def run(self, s):
        return self.literal(self.latin(self.hebrew(self.numbers(s))))


PUBLIC_MEMBERS_PROFILE = r"""// היכרות אישית עם חברי קבוצה (אופציונלי).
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
"""

MEMBERS_EXAMPLE = {
    "972500000008": {
        "name": "ישראל ישראלי",
        "role": "המנהל של הקבוצה",
        "personality": "אוהב טכנולוגיה והומור",
        "howToReply": "דבר איתו בסחבקיות וקצר"
    }
}

GITIGNORE = """node_modules/
auth_info/
accounts/
*_api_key.txt
.env
.env.*
!.env.example
# נתונים מקומיים של הבוט
processed_messages.json
persistent_memory.json
chat_history.json
members_directory.json
members_gender.json
members_profiles.local.json
group_modes.json
muted_groups.json
blacklist.json
reminders.json
bot_settings.json
bot_settings.json.bak
bot_settings_schema.json
private_sanitize_map.json
pixie_manager_config.json
botwave_config.json
# קבצים זמניים ומדיה
*.mp4
*.mp3
*.ogg
*.bak*
yt-dlp.exe
gifs/
random_images/
# דמויות פרטיות (רק הדוגמאות עולות)
personas/*.txt
!personas/_איך כותבים דמות.txt
!personas/פיראט.txt
!personas/ביבי.txt
# בנייה של התוכנה
manager/build/
manager/dist/
manager/*.spec
manager/icon.ico
installer/output/
*.exe
__pycache__/
"""


def audit(out_dir, m, real_numbers):
    words = set()
    for item in m["hebrew"]:
        words.add(item[0])  # שם מלא נבדק כביטוי שלם (לא "בן" / "שי" לבד)
    words.update(w for pair in m["latin_phrases"] for w in pair[0].split())
    words.update(k for k in m["latin_parts"])
    words.update(m.get("extra_audit_words", []))
    allow = {"יואב": re.compile(r"(?<![" + HEB + r"])יואב(?=\s*\\?\d|\\s)"), "ניר": re.compile(r"תל אביב")}
    problems = []
    for root, _, files in os.walk(out_dir):
        if ".git" in root.split(os.sep):
            continue
        for fn in files:
            p = os.path.join(root, fn)
            if os.path.splitext(fn)[1].lower() not in TEXT_EXT:
                continue
            text = open(p, encoding="utf-8", errors="replace").read()
            rel = os.path.relpath(p, out_dir)
            for num in real_numbers:
                if num in text:
                    problems.append(f"{rel}: מספר אמיתי {num}")
            for w in words:
                if re.search(r"[A-Za-z]", w):
                    hits = [mo for mo in re.finditer(r"[A-Za-z_][A-Za-z_0-9]*", text)
                            if w.lower() in [x.lower() for x in re.findall(r"[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+", mo.group(0))]]
                else:
                    no_prefix = any(it[0] == w and len(it) > 2 and it[2].get("noPrefix") for it in m["hebrew"])
                    pat = re.compile(f"(?<![{HEB}]){'' if no_prefix else '[והשבלמכ]?'}{re.escape(w)}(?![{HEB}])")
                    hits = [mo for mo in pat.finditer(text) if not (w in allow and allow[w].search(text, max(0, mo.start() - 4), mo.end() + 6))]
                for mo in hits[:3]:
                    problems.append(f"{rel}: '{w}' ...{text[max(0, mo.start() - 30):mo.end() + 30]!r}...")
    return problems


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    out = os.path.abspath(sys.argv[1])
    if os.path.commonpath([out, BOT]) == BOT:
        sys.exit("תיקיית היעד חייבת להיות מחוץ לתיקיית הבוט")
    m = load_map()
    os.makedirs(out, exist_ok=True)
    for item in os.listdir(out):
        if item == ".git":
            continue
        pth = os.path.join(out, item)
        shutil.rmtree(pth) if os.path.isdir(pth) else os.remove(pth)

    san = Sanitizer(m)
    real_numbers = set()
    for rel in INCLUDE_FILES:
        src = os.path.join(BOT, rel)
        if not os.path.isfile(src):
            print("דילוג (לא קיים):", rel)
            continue
        dst = os.path.join(out, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if os.path.splitext(rel)[1].lower() in TEXT_EXT or rel.endswith(".example"):
            text = open(src, encoding="utf-8").read()
            if rel != "tools/publish_to_github.py":
                real_numbers.update(re.findall(r"(?<!\d)972\d{8,9}(?!\d)|(?<!\d)\d{13,15}(?!\d)|(?<![\d-])\d[\d-]{8,}(?=@g\.us)", text))
            if rel == "start_bot.bat":
                text = re.sub(r'cd /d "[^"]+"', 'cd /d "%~dp0"', text)
            open(dst, "w", encoding="utf-8", newline="").write(san.run(text))
        else:
            shutil.copyfile(src, dst)

    open(os.path.join(out, "group_members_profile.js"), "w", encoding="utf-8").write(PUBLIC_MEMBERS_PROFILE)
    json.dump(MEMBERS_EXAMPLE, open(os.path.join(out, "members_profiles.example.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(os.path.join(out, ".gitignore"), "w", encoding="utf-8").write(GITIGNORE)
    open(os.path.join(out, ".gitattributes"), "w", encoding="utf-8").write("*.bat text eol=crlf\n* text=auto\n")
    readme = os.path.join(BOT, "tools", "README.public.md")
    if os.path.isfile(readme):
        shutil.copyfile(readme, os.path.join(out, "README.md"))

    # מספרים אמיתיים גם מקבצי הנתונים (כדי לוודא שלא דלפו)
    for fn in ["members_directory.json", "group_modes.json", "muted_groups.json", "members_gender.json"]:
        p = os.path.join(BOT, fn)
        if os.path.isfile(p):
            real_numbers.update(re.findall(r"(?<!\d)\d{11,15}(?!\d)", open(p, encoding="utf-8").read()))

    problems = audit(out, m, real_numbers)
    print(f"✔ נוצרה גרסה ציבורית ב-{out}")
    print(f"  הוחלפו {san.counters['phone']} מספרי טלפון, {san.counters['lid']} מזהי LID, {san.counters['group']} מזהי קבוצות")
    if problems:
        print(f"✖ נמצאו {len(problems)} דברים פרטיים שנשארו - לא להעלות!")
        for pr in problems[:80]:
            print("  ", pr)
        sys.exit(1)
    print("✔ בדיקת פרטיות עברה: לא נמצאו מספרים או שמות אמיתיים")


if __name__ == "__main__":
    main()
