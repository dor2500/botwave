const http = require('http');
const fs = require('fs');
const path = require('path');

// ==========================================
// 1. הגדרות שרת וניתוב פקודות
// ==========================================
const PORT = 3001;

// פונקציית עזר לקריאת/כתיבת JSON בצורה בטוחה
const readJson = (filename) => {
    try {
        if (fs.existsSync(filename)) {
            const data = fs.readFileSync(filename, 'utf8');
            return JSON.parse(data);
        }
        return {};
    } catch (e) {
        return { error: 'שגיאה בקריאת הקובץ' };
    }
};

const writeJson = (filename, data) => {
    try {
        fs.writeFileSync(filename, JSON.stringify(data, null, 4), 'utf8');
        return true;
    } catch (e) {
        return false;
    }
};

// ==========================================
// 1.5 מנוע חיפוש קבוצות וואטסאפ אמיתיות מתוך קבצי הבוט
// ==========================================
const discoverWhatsAppGroups = () => {
    const groups = {}; // { "1203630...@g.us": "שם הקבוצה" }
    
    // 1. סריקת group_modes.json
    const modesData = readJson(path.join(__dirname, 'group_modes.json'));
    if (modesData && !modesData.error) {
        for (const [key, val] of Object.entries(modesData)) {
            if (key.includes('@g.us')) {
                groups[key] = (typeof val === 'object' && val.name) ? val.name : key;
            } else {
                groups[key] = key;
            }
        }
    }

    // 2. סריקת chat_history.json (חיפוש מזהי קבוצות ושמות)
    const historyPath = path.join(__dirname, 'chat_history.json');
    if (fs.existsSync(historyPath)) {
        try {
            const history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
            for (const [key, val] of Object.entries(history)) {
                if (key.includes('@g.us')) {
                    let groupName = key;
                    if (val && typeof val === 'object') {
                        if (val.groupName || val.name || val.subject) {
                            groupName = val.groupName || val.name || val.subject;
                        } else if (Array.isArray(val)) {
                            const msgWithGroup = val.find(m => m && (m.groupName || m.chatName || m.subject));
                            if (msgWithGroup) groupName = msgWithGroup.groupName || msgWithGroup.chatName || msgWithGroup.subject;
                        }
                    }
                    if (!groups[key] || groups[key] === key) {
                        groups[key] = groupName;
                    }
                }
            }
        } catch (e) {}
    }

    // 3. סריקת persistent_memory.json ו-members_directory.json
    ['persistent_memory.json', 'members_directory.json'].forEach(file => {
        const filePath = path.join(__dirname, file);
        if (fs.existsSync(filePath)) {
            try {
                const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
                for (const [key, val] of Object.entries(content)) {
                    if (key.includes('@g.us') && (!groups[key] || groups[key] === key)) {
                        groups[key] = (val && (val.name || val.subject || val.groupName)) || key;
                    }
                }
            } catch (e) {}
        }
    });

    return groups;
};

// פונקציה שמוצאת את המזהה האמיתי של הקבוצה לפי השם שכתבת בצ'אט
const resolveGroupTarget = (searchName) => {
    const groups = discoverWhatsAppGroups();
    const cleanSearch = searchName.trim().toLowerCase();

    // בדיקה אם המשתמש כבר הקליד מזהה @g.us
    if (cleanSearch.includes('@g.us')) {
        return { id: searchName.trim(), name: groups[searchName.trim()] || searchName.trim(), matched: true };
    }

    // חיפוש התאמה בשמות הקבוצות או במזהים
    for (const [id, name] of Object.entries(groups)) {
        if (String(name).toLowerCase().includes(cleanSearch) || id.toLowerCase().includes(cleanSearch)) {
            return { id, name, matched: true };
        }
    }

    // אם לא נמצא מזהה @g.us תואם, נחזיר את השם עצמו אבל נתריע
    return { id: searchName.trim(), name: searchName.trim(), matched: false };
};

// ==========================================
// 2. ממשק המשתמש (HTML + CSS + JS) - Frontend
// ==========================================
const HTML_CONTENT = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ממשק ניהול - בוט וואטסאפ</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; }
        .chat-container { height: calc(100vh - 160px); }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        
        /* Message animations */
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .msg-animate { animation: fadeIn 0.3s ease-out forwards; }
    </style>
</head>
<body class="text-white flex flex-col h-screen overflow-hidden">
    
    <!-- Header -->
    <header class="bg-slate-800 border-b border-slate-700 p-4 shadow-lg flex justify-between items-center z-10">
        <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-xl shadow-lg shadow-green-500/30">
                <i class="fa-brands fa-whatsapp text-white"></i>
            </div>
            <div>
                <h1 class="font-bold text-lg tracking-wide">עוזר ניהול הבוט (מחובר לקבצי וואטסאפ)</h1>
                <p class="text-xs text-green-400 flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-green-400 inline-block animate-pulse"></span> מסונכרן עם קבצי הבוט בזמן אמת</p>
            </div>
        </div>
        <div class="flex gap-2">
            <button onclick="sendQuickCommand('הראה קבוצות')" class="bg-slate-700 hover:bg-slate-600 text-xs px-3 py-2 rounded-lg transition border border-slate-600">
                <i class="fa-solid fa-users text-green-400 ml-1"></i> זהה קבוצות
            </button>
            <button onclick="sendQuickCommand('הראה מצבי קבוצות')" class="bg-slate-700 hover:bg-slate-600 text-xs px-3 py-2 rounded-lg transition border border-slate-600">
                <i class="fa-solid fa-sliders text-blue-400 ml-1"></i> מצבים פעילים
            </button>
            <button onclick="sendQuickCommand('הראה קבוצות מושתקות')" class="bg-slate-700 hover:bg-slate-600 text-xs px-3 py-2 rounded-lg transition border border-slate-600">
                <i class="fa-solid fa-volume-xmark text-red-400 ml-1"></i> מושתקים
            </button>
        </div>
    </header>

    <!-- Chat Area -->
    <main class="flex-1 overflow-y-auto p-4 chat-container scrollbar-hide flex flex-col gap-4" id="chat-box">
        <!-- הודעת פתיחה -->
        <div class="flex gap-3 msg-animate w-full md:w-3/4 lg:w-1/2">
            <div class="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0 flex items-center justify-center text-sm shadow-md">
                <i class="fa-solid fa-robot"></i>
            </div>
            <div class="bg-slate-800 p-3 rounded-2xl rounded-tr-none shadow-md border border-slate-700 text-sm leading-relaxed">
                שלום! עכשיו אני מחובר ישירות למסד הנתונים של הבוט שלך. 
                <br>אני יודע לחפש את המזהים האמיתיים של וואטסאפ (<code>@g.us</code>) ולעדכן אותם בזמן אמת!
                <ul class="list-disc list-inside mt-2 text-slate-300 space-y-1">
                    <li><b>"הראה קבוצות"</b> - יסרוק את ההיסטוריה ויציג את כל הקבוצות והמזהים שלהן</li>
                    <li><b>"בקבוצה הקליקיה שיהיה על מצב אכזרי"</b> - יאתר את המזהה של הקבוצה ויעדכן את <code>group_modes.json</code></li>
                    <li><b>"השתק את קבוצה X"</b> / <b>"בטל השתקה לקבוצה X"</b></li>
                    <li><b>"תשלח בקבוצה הקליקיה: שלום לכולם"</b> - ישלח פקודת הודעה לבוט!</li>
                </ul>
            </div>
        </div>
    </main>

    <!-- Input Area -->
    <footer class="p-4 bg-slate-800 border-t border-slate-700 z-10">
        <form id="chat-form" class="max-w-4xl mx-auto relative flex items-center gap-2">
            <input type="text" id="user-input" autocomplete="off"
                class="w-full bg-slate-900 border border-slate-600 rounded-full py-3 px-5 pr-12 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition shadow-inner text-sm"
                placeholder="כתוב פקודה או בקשה לשינוי הגדרות..." required>
            <button type="submit" class="absolute right-2 w-10 h-10 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center text-white transition shadow-lg">
                <i class="fa-solid fa-paper-plane mr-1"></i>
            </button>
        </form>
    </footer>

    <script>
        const chatBox = document.getElementById('chat-box');
        const chatForm = document.getElementById('chat-form');
        const userInput = document.getElementById('user-input');

        function sendQuickCommand(cmd) {
            userInput.value = cmd;
            chatForm.dispatchEvent(new Event('submit'));
        }

        function appendMessage(text, isUser = false) {
            const wrapper = document.createElement('div');
            wrapper.className = \`flex gap-3 msg-animate w-full md:w-3/4 lg:w-1/2 \${isUser ? 'self-end flex-row-reverse' : ''}\`;
            
            const icon = isUser 
                ? \`<div class="w-8 h-8 rounded-full bg-blue-500 flex-shrink-0 flex items-center justify-center text-sm shadow-md"><i class="fa-solid fa-user"></i></div>\`
                : \`<div class="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0 flex items-center justify-center text-sm shadow-md"><i class="fa-solid fa-robot"></i></div>\`;
            
            const msgBubble = document.createElement('div');
            msgBubble.className = \`p-3 rounded-2xl shadow-md border text-sm leading-relaxed \${
                isUser 
                ? 'bg-blue-600 border-blue-500 rounded-tl-none text-white' 
                : 'bg-slate-800 border-slate-700 rounded-tr-none text-slate-200 whitespace-pre-wrap'
            }\`;
            msgBubble.innerHTML = text;

            wrapper.innerHTML = icon;
            wrapper.appendChild(msgBubble);
            chatBox.appendChild(wrapper);
            
            // Scroll to bottom
            chatBox.scrollTop = chatBox.scrollHeight;
        }

        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = userInput.value.trim();
            if (!text) return;

            // Add user message to UI
            appendMessage(text, true);
            userInput.value = '';

            // Show typing indicator
            const typingId = 'typing-' + Date.now();
            const typingWrapper = document.createElement('div');
            typingWrapper.id = typingId;
            typingWrapper.className = 'flex gap-3 msg-animate w-full md:w-3/4 lg:w-1/2';
            typingWrapper.innerHTML = \`
                <div class="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0 flex items-center justify-center text-sm shadow-md"><i class="fa-solid fa-robot"></i></div>
                <div class="bg-slate-800 p-3 rounded-2xl rounded-tr-none shadow-md border border-slate-700 text-sm flex items-center gap-1">
                    <span class="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                    <span class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></span>
                    <span class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay: 0.4s"></span>
                </div>
            \`;
            chatBox.appendChild(typingWrapper);
            chatBox.scrollTop = chatBox.scrollHeight;

            try {
                // Send to backend
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message: text })
                });
                const data = await response.json();
                
                // Remove typing indicator
                document.getElementById(typingId).remove();
                
                // Add bot response
                appendMessage(data.reply);
            } catch (err) {
                document.getElementById(typingId).remove();
                appendMessage('<span class="text-red-400"><i class="fa-solid fa-circle-exclamation"></i> שגיאה בתקשורת עם השרת המקומי.</span>');
            }
        });
    </script>
</body>
</html>
`;

// ==========================================
// 3. יצירת השרת הלוגי
// ==========================================
const server = http.createServer((req, res) => {
    // הגשת ממשק ה-HTML
    if (req.method === 'GET' && req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(HTML_CONTENT);
        return;
    }

    // נקודת הקצה שמקבלת את הפקודות מהצ'אט
    if (req.method === 'POST' && req.url === '/api/chat') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const rawMsg = data.message.trim();
                const userMsg = rawMsg.toLowerCase();
                let reply = "";

                // 1. הצגת כל הקבוצות שהתגלו בקבצי הבוט
                if (userMsg.includes('הראה קבוצות') || userMsg === 'קבוצות' || userMsg.includes('זהה קבוצות')) {
                    const groups = discoverWhatsAppGroups();
                    const entries = Object.entries(groups);
                    if (entries.length > 0) {
                        reply = `🔍 <b>מצאתי ${entries.length} קבוצות/מזהים בקבצי הבוט שלך:</b>\n<div class="mt-2 space-y-1 max-h-60 overflow-y-auto bg-slate-900 p-2 rounded border border-slate-700 text-xs">`;
                        entries.forEach(([id, name]) => {
                            reply += `<div class="flex justify-between items-center border-b border-slate-800 pb-1">
                                <span class="text-green-400 font-bold">${name}</span>
                                <code class="text-slate-400 select-all" dir="ltr">${id}</code>
                            </div>`;
                        });
                        reply += `</div>\n<small class="text-slate-400 block mt-1">טיפ: תוכל להשתמש בשם הקבוצה או להעתיק את המזהה שלה בפקודות שלך.</small>`;
                    } else {
                        reply = "עדיין לא מצאתי מזהי קבוצות בקבצים. ודא שהבוט קיבל לפחות הודעה אחת ושמר ב-<code>chat_history.json</code>.";
                    }
                }
                // 2. מה המצב / קבצים
                else if (userMsg.includes('מה המצב') || userMsg.includes('קבצים')) {
                    const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.json') || f.endsWith('.js'));
                    reply = "קבצי המערכת והנתונים הפעילים של הבוט:\n" + 
                            "<ul class='list-disc list-inside mt-2 text-slate-300'>" + 
                            files.map(f => `<li><code>${f}</code></li>`).join('') +
                            "</ul>";
                } 
                // 3. הצגת קבוצות מושתקות
                else if (userMsg.includes('קבוצות מושתקות') || userMsg.includes('הראה השתקות')) {
                    const mutedGroupsPath = path.join(__dirname, 'muted_groups.json');
                    if (fs.existsSync(mutedGroupsPath)) {
                        const content = fs.readFileSync(mutedGroupsPath, 'utf8');
                        reply = `התוכן הנוכחי של <code>muted_groups.json</code>:\n<pre class="bg-slate-900 p-2 mt-2 rounded text-xs overflow-x-auto text-green-400" dir="ltr">${content}</pre>`;
                    } else {
                        reply = "לא מצאתי את הקובץ <code>muted_groups.json</code>.";
                    }
                }
                // 4. הצגת מצבי קבוצות + המצבים שקיימים ב-index.js
                else if (userMsg.includes('מצבי קבוצות') || userMsg.includes('הראה מצבים') || userMsg.includes('group_modes')) {
                    const groupModesPath = path.join(__dirname, 'group_modes.json');
                    if (fs.existsSync(groupModesPath)) {
                        const content = fs.readFileSync(groupModesPath, 'utf8');
                        reply = `התוכן החי של <code>group_modes.json</code>:\n<pre class="bg-slate-900 p-2 mt-2 rounded text-xs overflow-x-auto text-green-400" dir="ltr">${content}</pre>`;
                    } else {
                        reply = "לא מצאתי את הקובץ <code>group_modes.json</code>.";
                    }
                }
                // 5. שליחת הודעה חיה לוואטסאפ דרך הבוט (דורש חיבור קטן ב-index.js)
                else if (rawMsg.match(/^(?:תשלח|שלח)\s+(?:בקבוצה|לקבוצה|ל)\s+(.+?)\s*:\s*(.+)/)) {
                    const match = rawMsg.match(/^(?:תשלח|שלח)\s+(?:בקבוצה|לקבוצה|ל)\s+(.+?)\s*:\s*(.+)/);
                    const targetGroup = resolveGroupTarget(match[1]);
                    const messageToSend = match[2].trim();

                    const cmdQueuePath = path.join(__dirname, 'bot_commands.json');
                    let queue = [];
                    if (fs.existsSync(cmdQueuePath)) {
                        try { queue = JSON.parse(fs.readFileSync(cmdQueuePath, 'utf8')); } catch (e) {}
                    }
                    queue.push({
                        action: 'send_message',
                        groupId: targetGroup.id,
                        groupName: targetGroup.name,
                        text: messageToSend,
                        timestamp: Date.now()
                    });
                    fs.writeFileSync(cmdQueuePath, JSON.stringify(queue, null, 4), 'utf8');

                    reply = `📤 פקודת שליחת הודעה נשמרה עבור <b>"${targetGroup.name}"</b> (<code>${targetGroup.id}</code>):\n<i>"${messageToSend}"</i>`;
                }
                // 6. ביטול השתקה (עם זיהוי JID אמיתי)
                else if (userMsg.includes('בטל השתקה') || userMsg.includes('תסיר השתקה') || userMsg.includes('הסר השתקה') || (userMsg.includes('בטל') && userMsg.includes('השתק'))) {
                    let groupInput = rawMsg.replace(/.*(בטל השתקה|תסיר השתקה|הסר השתקה|בטל).*?(ל|מ|את|של|קבוצה|קבוצת)?\s*/i, '').trim();
                    groupInput = groupInput.replace(/^(קבוצה|קבוצת|את|של|מ|ל)\s+/i, '').trim();
                    
                    if (groupInput) {
                        const target = resolveGroupTarget(groupInput);
                        const mutedGroupsPath = path.join(__dirname, 'muted_groups.json');
                        let mutedGroups = [];
                        if (fs.existsSync(mutedGroupsPath)) {
                            try { mutedGroups = JSON.parse(fs.readFileSync(mutedGroupsPath, 'utf8')); } catch (e) {}
                        }
                        
                        if (Array.isArray(mutedGroups)) {
                            const beforeLen = mutedGroups.length;
                            mutedGroups = mutedGroups.filter(g => g !== target.id && g !== target.name && g !== groupInput);
                            fs.writeFileSync(mutedGroupsPath, JSON.stringify(mutedGroups, null, 4), 'utf8');
                            
                            if (mutedGroups.length < beforeLen) {
                                reply = `🔊 ההשתקה בוטלה בהצלחה עבור <b>"${target.name}"</b> (<code>${target.id}</code>)!`;
                            } else {
                                reply = `הקבוצה <b>"${target.name}"</b> (<code>${target.id}</code>) לא הייתה ברשימת המושתקים.`;
                            }
                        }
                    } else {
                        reply = "לא זיהיתי את שם הקבוצה לביטול. נסה: <b>'בטל השתקה הקליקיה'</b>";
                    }
                }
                // 7. השתקת קבוצה (עם זיהוי JID אמיתי)
                else if (userMsg.includes('השתק') || userMsg.includes('מושתק')) {
                    let groupInput = rawMsg.replace(/.*(השתק|להשתיק|שים בהשתקה).*?(את|קבוצה|קבוצת)?\s*/i, '').trim();
                    groupInput = groupInput.replace(/^(קבוצה|קבוצת|את)\s+/i, '').trim();
                    
                    if (groupInput) {
                        const target = resolveGroupTarget(groupInput);
                        const mutedGroupsPath = path.join(__dirname, 'muted_groups.json');
                        let mutedGroups = [];
                        
                        if (fs.existsSync(mutedGroupsPath)) {
                            try {
                                mutedGroups = JSON.parse(fs.readFileSync(mutedGroupsPath, 'utf8'));
                                if (!Array.isArray(mutedGroups)) mutedGroups = [];
                            } catch (e) { mutedGroups = []; }
                        }

                        if (!mutedGroups.includes(target.id)) {
                            mutedGroups.push(target.id);
                            fs.writeFileSync(mutedGroupsPath, JSON.stringify(mutedGroups, null, 4), 'utf8');
                            reply = `🔇 הקבוצה <b>"${target.name}"</b> הושתקה!\nנשמר המזהה: <code dir="ltr">${target.id}</code> בקובץ <code>muted_groups.json</code>.`;
                        } else {
                            reply = `הקבוצה <b>"${target.name}"</b> (<code>${target.id}</code>) כבר מושתקת!`;
                        }
                    } else {
                        reply = "הבנתי שאתה רוצה להשתיק, אבל לא זיהיתי איזו קבוצה. נסה: <b>'השתק את הקליקיה'</b>";
                    }
                }
                // 8. שינוי מצב לקבוצה (עם זיהוי JID אמיתי ושימור מבנה הקובץ הקיים)
                else if (rawMsg.match(/(?:בקבוצה|לקבוצה|קבוצת|קבוצה)\s+(.+?)\s+(?:שיהיה על|שיהיה ב|שיהיה|שיעבור ל|תעביר ל|תעשה|תפעיל|תשנה ל|תשנה|תגדיר|שים על|שים ב|שים|הגדר|הפעל|למצב|במצב|מצב)\s*(.+)/i)) {
                    const match = rawMsg.match(/(?:בקבוצה|לקבוצה|קבוצת|קבוצה)\s+(.+?)\s+(?:שיהיה על|שיהיה ב|שיהיה|שיעבור ל|תעביר ל|תעשה|תפעיל|תשנה ל|תשנה|תגדיר|שים על|שים ב|שים|הגדר|הפעל|למצב|במצב|מצב)\s*(.+)/i);
                    const groupInput = match[1].trim();
                    let actionDetail = match[2].trim();
                    const cleanMode = actionDetail.replace(/^(מצב|על מצב|במצב)\s+/i, '').trim();
                    
                    const target = resolveGroupTarget(groupInput);
                    const groupModesPath = path.join(__dirname, 'group_modes.json');
                    let groupModes = {};
                    
                    if (fs.existsSync(groupModesPath)) {
                        try { groupModes = JSON.parse(fs.readFileSync(groupModesPath, 'utf8')); } catch (e) { groupModes = {}; }
                    }

                    // בדיקה אם הקובץ שומר אובייקטים מורכבים או מחרוזות פשוטות
                    if (groupModes[target.id] && typeof groupModes[target.id] === 'object') {
                        groupModes[target.id].mode = cleanMode || actionDetail;
                    } else {
                        groupModes[target.id] = cleanMode || actionDetail;
                    }

                    fs.writeFileSync(groupModesPath, JSON.stringify(groupModes, null, 4), 'utf8');
                    
                    const matchStatus = target.matched 
                        ? `<span class="text-green-400">✔ זוהה מזהה וואטסאפ אמיתי: <code dir="ltr">${target.id}</code></span>`
                        : `<span class="text-yellow-400">⚠️ לא נמצא מזהה @g.us בקבצים לשם "${groupInput}", לכן נשמר תחת השם הטקסטואלי. לחץ על "זהה קבוצות" למעלה כדי לראות אילו קבוצות קיימות.</span>`;

                    reply = `✅ <b>השינוי נשמר בבוט!</b>\nקבוצה: <b>${target.name}</b>\nמצב חדש: <b>"${cleanMode || actionDetail}"</b>\n${matchStatus}`;
                }
                else if (userMsg.includes('תודה')) {
                    reply = "בכיף! כל שינוי שאתה עושה כאן נכתב ישירות לקבצים שהבוט קורא.";
                }
                else {
                    reply = "לא הצלחתי לפענח את הפקודה. נסה ללחוץ על <b>'זהה קבוצות'</b> למעלה, או לכתוב:\n• <code>בקבוצה [שם] שיהיה על מצב [מצב]</code>\n• <code>השתק את [שם קבוצה]</code>";
                }

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ reply }));
            } catch (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ reply: "שגיאה פנימית בעיבוד הבקשה." }));
            }
        });
        return;
    }

    // אם הנתיב לא נמצא
    res.writeHead(404);
    res.end('Not Found');
});

// הפעלת השרת
server.listen(PORT, () => {
    console.log('\x1b[32m%s\x1b[0m', `[Bot Dashboard] Server is running!`);
    console.log(`Open your browser and navigate to: http://localhost:${PORT}`);
});