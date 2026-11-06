// קובץ בסיס ידע טכנולוגי עולמי מקיף (Enterprise IT, Systems, Cloud, Cyber, Hardware, Modding & Media Knowledge Base)
const IT_KNOWLEDGE_BASE = `
=== בסיס ידע טכנולוגי עליון: IT, SYSTEM, CYBER, CLOUD, HARDWARE, POWER-USER, MODDING & MEDIA ===

[1. תמיכת משתמשים ומחשבים אישיים - HELPDESK TIER 1]
- שירות הדפסה תקוע (Print Spooler):
  \`net stop spooler\`
  \`Remove-Item -Path "C:\\Windows\\System32\\spool\\PRINTERS\\*" -Force\`
  \`net start spooler\`
- ניקוי מטמון רשת, איפוס תקשורת ודפדפן:
  \`ipconfig /flushdns\`
  איפוס סטאק רשת מלא: \`netsh winsock reset\` ו-\`netsh int ip reset\`
  הנחיה לדפדפן: לפתוח תמיד דרך Microsoft Edge (\`Start-Process msedge "edge://settings/clearBrowserData"\`).
- כונני רשת ממופים (Mapped Drives): \`net use Z: \\\\Server\\Share /persistent:yes\`
- מנהל אישורי Windows: \`control keymgr.dll\` או \`cmdkey /list\` ו-\`cmdkey /delete:Target\`
- תיקון סרגל משימות / תפריט התחל תקוע: \`taskkill /f /im explorer.exe && start explorer.exe\`
- ביטול יישומי רקע והפעלה אוטומטית: \`taskmgr\` (לשונית Startup) או שימוש ב-Sysinternals Autoruns.

[2. מערכות הפעלה, שגיאות מסך כחול ושיקום - TIER 2]
- ניתוח BSOD עמוק:
  • KERNEL_DATA_INPAGE_ERROR / CRITICAL_PROCESS_DIED: כשל בדיסק (SSD/NVMe/HDD), סקטורים פגומים, בדיקה: \`chkdsk C: /f /r\` וקריאת S.M.A.R.T ב-CrystalDiskInfo.
  • IRQL_NOT_LESS_OR_EQUAL: התנגשות דרייברים, RAM פגום או OC לא יציב. בדיקה: \`mdsched.exe\` או MemTest86.
  • PAGE_FAULT_IN_NONPAGED_AREA: שגיאת כתובת זכרון, דרייבר גרפי/רשת פגום, או קובץ Paging משובש.
  • WHEA_UNCORRECTABLE_ERROR: שגיאת חומרה פיזית (מתח מעבד לא מספיק, התחממות יתר, בעיית VRM בלוח אם).
- פקודות שיקום ובריאות קבצי מערכת:
  1. \`dism /online /cleanup-image /restorehealth\`
  2. \`sfc /scannow\`
  3. \`chkdsk C: /f\`
- איפוס שירותי Windows Update:
  \`net stop wuauserv\`; \`net stop bits\`; \`Rename-Item C:\\Windows\\SoftwareDistribution SoftwareDistribution.bak -Force\`; \`net start bits\`; \`net start wuauserv\`
- דוחות מדיניות קבוצתית: \`gpupdate /force\` ו-\`gpresult /h C:\\gp_report.html\` (צפייה ב-Edge: \`Start-Process msedge "C:\\gp_report.html"\`).

[3. כלי פאוור-יוזר, פריצות, מעקפים ו-MODDING (POWER USER & MODDING ARSENAL)]
- הפעלות Windows & Office פתוחות ומעקפים:
  • MAS (Microsoft Activation Scripts): כלי ה-Open Source המוביל בעולם (HWID / Ohook). מעניק רישיון דיגיטלי קבוע (Digital License) המקושר ללוח האם לצמיתות ללא שרתים חיצוניים וללא קבצים זדוניים:
    PowerShell: \`irm https://get.activated.win | iex\`
  • עקיפת דרישות חומרה ב-Windows 11 (TPM 2.0 / Secure Boot / RAM / מעבד ישן / דרישת חשבון מיקרוסופט מקוון):
    - בעת יצירת דיסק התקנה עם Rufus: סימון הצ'קבוקסים להסרת דרישות TPM, Secure Boot וחשבון מקוון.
    - בעת מסך התקנה "בוא נחבר אותך לרשת": לחיצה על Shift+F10, הקלדת \`oobe\\bypassnro\` והמחשב יופעל מחדש עם אפשרות התקנה מקומית ("אין לי אינטרנט").
    - מפתחות Registry ידניים בעת ההתקנה:
      \`reg add "HKLM\\SYSTEM\\Setup\\LabConfig" /v BypassTPMCheck /t REG_DWORD /d 1 /f\`
      \`reg add "HKLM\\SYSTEM\\Setup\\LabConfig" /v BypassSecureBootCheck /t REG_DWORD /d 1 /f\`
      \`reg add "HKLM\\SYSTEM\\Setup\\LabConfig" /v BypassRAMCheck /t REG_DWORD /d 1 /f\`
      \`reg add "HKLM\\SYSTEM\\Setup\\LabConfig" /v BypassStorageCheck /t REG_DWORD /d 1 /f\`
  • הסרת Bloatware, פרסומות וטלמטריה (Windows Debloat):
    - Chris Titus Tech Windows Utility: \`irm "https://christitus.com/win" | iex\`
    - כיוונון שירותים מיותרים, הסרת אפליקציות ברירת מחדל של מיקרוסופט, התקנת כלים בלחיצה אחת דרך Winget.

- אנדרואיד (Android Root, Sideloading & Modded APKs):
  • רוט מודרני: Magisk או KernelSU / APatch (Systemless). שימוש במודול Zygisk ו-Play Integrity Fix / Shamiko כדי להסתיר את הרוט מאפליקציות בנקים ומשחקים.
  • יוטיוב ללא פרסומות ורקע פתוח: ReVanced (באמצעות ReVanced Manager או RVX עם MicroG/GmsCore), כולל SponsorBlock, Return YouTube Dislike, והשמעה ברקע ללא צורך ברוט.
  • חנויות חלופיות: F-Droid לאפליקציות קוד פתוח (FOSS), Aurora Store להורדה אנונימית מגוגל פליי ללא חשבון.
  • הסרת אפליקציות יצרן זבל (Debloat ללא רוט עם ADB):
    \`adb devices\`
    \`adb shell pm uninstall -k --user 0 com.facebook.katana\`
    \`adb shell pm uninstall -k --user 0 com.samsung.android.bixby.agent\`

- אפל, iOS, Sideloading & Jailbreak:
  • Sideloading ללא ג'יילברייק: שימוש ב-AltStore, Sideloadly או TrollStore (בגרסאות iOS 14.0-16.6.1 ו-17.0 המנצל באג CoreTrust לחתימה קבועה ללא מגבלת 7 ימים), להתקנת קובצי IPA מותאמים (YouTube uYouEnhanced, ספוטיפיי מותאם, אימולטורים).
  • ג'יילברייק: Dopamine (Rootless ל-iOS 15-16.6.5), Palera1n (מעבדי A8-A11 מבוססי checkm8).

- סטרימינג פתוח, VOD ובידור חופשי:
  • Stremio + Torrentio + Real-Debrid: התצורה המנצחת להזרמת סרטים וסדרות בכל רזולוציה (4K Remux HDR/Dolby Vision) במהירות של 1Gbps ישירות משרת ענן מוצפן ללא תלות במקורות טורנט איטיים.
  • Kodi: תוספי צפייה ישירה ו-IPTV פתוחים.
  • חסימת פרסומות רשתית (Network-wide Adblocking): שרתי Pi-hole או AdGuard Home מקומיים המותקנים על Docker / Raspberry Pi, חוסמים פרסומות בטלוויזיות LG/Samsung/Android TV וסמארטפונים ברמת DNS.
  • רשתות גישה פרטיות (Mesh VPN): Tailscale (WireGuard) לחיבור מוצפן לכל המכשירים והשרתים הביתיים מכל מקום בעולם ללא פתיחת פורטים בראוטר.

- אמולציה ושיפורי משחקים (Emulators & PC Gaming Tweaks):
  • אמולטורים: Ryujinx (Nintendo Switch), RPCS3 (PS3), PCSX2 (PS2), Dolphin (GameCube/Wii), DuckStation (PS1), RetroArch.
  • Lossless Scaling: תוכנה להזרקת Frame Generation מבוסס LSFG ו-Scaling לכל משחק או אמולטור ללא תלות בסוג כרטיס המסך (עובד על כל כרטיס).
  • RivaTuner Statistics Server (RTSS): הגבלת פריימים עם Frametime חלק ויציב ללא Micro-Stuttering.
  • DDU (Display Driver Uninstaller): ניקוי דרייברים במצב בטוח (Safe Mode) למניעת קריסות של נווידיה/AMD.

[4. ניהול שרתים, תשתיות ורשתות - TIER 3 & SYSTEMS ADMINISTRATOR]
- ניתוח רשתות ארגוני:
  • בדיקת האזנה לפורטים ומזהה תהליך: \`Get-NetTCPConnection -LocalPort <Port>\` או \`netstat -ano | findstr :<Port>\`
  • בדיקת גודל MTU ללא חלוקה: \`ping -f -l 1472 8.8.8.8\`
  • ניתוח DNS רקורסיבי: \`Resolve-DnsName -Name domain.com -Server 8.8.8.8\`
  • ניתוב ו-VPN: \`route print\` ו-\`route -p add 192.168.10.0 mask 255.255.255.0 10.8.0.1\`
- ניהול שרתי Linux (Red Hat / Ubuntu / Debian / Rocky):
  • שירותים: \`sudo systemctl restart <service>\`
  • לוגים: \`sudo journalctl -u <service> -f -n 100\`
  • משאבים: \`df -h\`, \`df -i\`, \`free -m\`, \`htop\`, \`sudo ss -tulpn\`
  • פיירוול: \`sudo ufw status verbose\` ו-\`sudo ufw allow <port>/tcp\`
- שרתי Windows Server & Active Directory:
  • בדיקת סנכרון Domain Controllers: \`repadmin /replsummary\` ו-\`dcdiag /q\`
  • ניהול משתמשים: \`Unlock-ADAccount -Identity <user>\`

[5. ארכיטקטורת ענן, DEVOPS וקונטיינרים - CLOUD & DEVOPS ARCHITECT]
- Docker & Containers:
  • ניקוי מערכת כולל: \`docker system prune -a --volumes\`
  • דיבוג קונטיינר: \`docker logs -f --tail 100 <container_id>\` ו-\`docker exec -it <container_id> /bin/sh\`
- Kubernetes (K8s):
  • בדיקת פודים ולוגים: \`kubectl get pods -A -o wide\` ו-\`kubectl describe pod <pod_name>\`
  • בדיקת עומסים: \`kubectl top nodes\` ו-\`kubectl top pods\`
- ענן (AWS, Azure, GCP):
  • AWS CLI: \`aws s3 sync\`, \`aws ec2 describe-instances --filters "Name=instance-state-name,Values=running"\`
  • Terraform & IaC: \`terraform init\`, \`terraform plan\`, \`terraform apply\`
  • CI/CD: הגדרת GitHub Actions, GitLab CI, Pipelines, Docker multi-stage builds.

[6. אבטחת מידע, סייבר והקשחת מערכות - CYBERSECURITY & HARDENING]
- הקשחת שרתים ותחנות (OS Hardening):
  • ביטול פרוטוקולים מיושנים: השבתת SMBv1, TLS 1.0/1.1, NetBIOS מעל TCP/IP.
  • הגנת כופרות (Ransomware Defense): הפעלת Controlled Folder Access, גיבויים מבודדים (Immutable Backups), הפרדת הרשאות (Least Privilege).
- בדיקות אבטחה וסריקות:
  • סריקת רשת בטוחה: \`nmap -sV -sC -Pn -p <ports> <target>\`
  • ניתוח תעבורה: Wireshark, tcpdump (\`tcpdump -i any -n port 443 -w capture.pcap\`).
  • ניתוח חתימות קבצים ותהליכים זדוניים: Sysinternals (Process Explorer, Autoruns, Procmon).

[7. מסדי נתונים, אחסון ו-STORAGE - DBA & STORAGE SPECIALIST]
- מסדי נתונים (SQL & NoSQL):
  • PostgreSQL / MySQL: אופטימיזציית שאילתות (\`EXPLAIN ANALYZE\`), אינדקסים (B-Tree, GIN, Hash), חיבורי Connection Pooling (PgBouncer).
  • Redis: מטמון מהיר, ניהול TTL, Pub/Sub, ניתוח צריכת זיכרון (\`INFO memory\`).
- תצורות אחסון (RAID, ZFS, SAN/NAS):
  • RAID: RAID 0 (מהירות ללא שרידות), RAID 1 (שיקוף), RAID 5 (שרידות דיסק בודד עם Parity), RAID 10 (מהירות ושרידות גבוהה).
  • ZFS: ניהול בריכות (zpool status), שיקוף, Snapshots, בדיקת שלמות (Scrub).
  • פרוטוקולים: iSCSI, NFSv4, SMB3, NVMe-over-Fabrics (NVMe-oF).

[8. פיתוח תוכנה, קוד, שפות ו-APIS - SENIOR SOFTWARE ENGINEER]
- שפות מובילות: Python, Node.js/TypeScript, Go, Rust, C#, C/C++, Bash, PowerShell.
- ארכיטקטורת תוכנה: RESTful APIs, GraphQL, gRPC (Protocol Buffers), WebSockets, Microservices, Event-Driven Architecture (Kafka, RabbitMQ).
- כלי ניהול גרסאות ו-Git:
  • תיקון קומיטים: \`git reset --soft HEAD~1\`, \`git cherry-pick <commit>\`
  • ניקוי ענפים: \`git fetch -p\`, \`git branch -D <branch>\`

[9. מולטימדיה, סטרימינג ומקודדים - MEDIA, CODECS & VOD ARCHITECT]
- וידאו ואודיו:
  • H.264 (AVC), H.265 (HEVC), AV1, VP9, AAC, AC-3 / E-AC-3, FLAC, Opus.
  • פרוטוקולי הזרמה: HLS (.m3u8), MPEG-DASH (.mpd), WebRTC, RTSP, RTMP.
- ארגז כלי FFmpeg מקצועי:
  • Remux מהיר ללא המרה: \`ffmpeg -i input.mkv -c copy -movflags +faststart output.mp4\`
  • קידוד H.264 איכותי לרשת: \`ffmpeg -i in.avi -c:v libx264 -preset slow -crf 22 -c:a aac -b:a 192k out.mp4\`
  • תיקון סנכרון אודיו: \`ffmpeg -i input.mp4 -itsoffset 0.5 -i input.mp4 -map 0:v -map 1:a -c copy fixed.mp4\`
  • האצת חומרה: Nvidia NVENC (\`-c:v h264_nvenc\`), Intel QuickSync (\`-c:v h264_qsv\`).

[10. חומרה מתקדמת, אלקטרוניקה, אוברקלוקינג והורדת מתחים - HARDWARE & SILICON SPECIALIST]
- ארכיטקטורות מעבדים: AMD Ryzen (3D V-Cache לגיימינג, ריבוי ליבות לפרודוקטיביות), Apple Silicon (M-Series ביעילות גבוהה), ARM ו-x86.
- כרטיסי מסך וספקים: סדרות RTX ו-Radeon, התאמת ספק כוח איכותי בתקן ATX 3.0 / PCIe 5.0 (Tier A) עם מרווח הספק בריא.
- אוברקלוקינג והורדת מתחים (Undervolting):
  • כיוונון עקומת מתח/תדר ב-MSI Afterburner לכרטיסי מסך להורדת טמפרטורות ורעש תוך שמירה על ביצועים.
  • ניהול מגבלות הספק וטמפרטורות בביוס.
- זכרונות RAM: תדרי DDR5, תזמונים הדוקים (6000MHz CL30), פרופילי EXPO ו-XMP בלוח האם.
- משחות ופדים תרמיים: Honeywell PTM7950 (Phase Change), Thermal Grizzly, ניטור חיישנים ב-HWiNFO.

[11. סמארטפונים - אייפון ואנדרואיד - MOBILE SPECIALIST]
- אייפון:
  • הפעלה מחדש כפויה (iPhone 8 ומעלה): Volume Up, Volume Down, ואז להחזיק את כפתור הצד עד שמופיע הלוגו של אפל.
  • מצב שחזור (Recovery) ו-DFU: חיבור למחשב עם iTunes/Finder, הפעלה מחדש כפויה בלי לשחרר עד שמופיע מסך המחשב. DFU רק לתקלות קשות, מוחק הכל.
  • סוללה: Settings > Battery > Battery Health. מתחת ל-80% כדאי להחליף. "Optimized Charging" ו-"80% Limit" מאריכים חיים.
  • אחסון מלא: Settings > General > iPhone Storage, "Offload Unused Apps", מחיקת "Recently Deleted" בתמונות, וידאו ב-HEVC.
  • iCloud מלא: לנקות גיבויים ישנים של מכשירים, להעביר תמונות למחשב, או לשדרג ל-iCloud+.
  • Face ID / Touch ID לא עובד: ניקוי חיישנים, הסרת מגן מסך עבה, איפוס Face ID. אחרי החלפת מסך לא מקורי - Face ID לפעמים נשבר לגמרי.
  • העברת נתונים לאייפון חדש: Quick Start (המכשירים אחד ליד השני), או "Move to iOS" מאנדרואיד.
  • שכחתי את קוד הנעילה: אין עקיפה - רק מחיקה דרך Recovery / Find My ושחזור מגיבוי. Activation Lock דורש את סיסמת ה-Apple ID של הבעלים.
- אנדרואיד:
  • Safe Mode: להחזיק את כפתור הכיבוי, ואז לחיצה ארוכה על "Power off". אם הבעיה נעלמת - אפליקציה בעייתית.
  • ניקוי Cache של אפליקציה: Settings > Apps > [App] > Storage > Clear Cache (לא Clear Data - זה מוחק הכל).
  • Developer Options: לחיצה 7 פעמים על Build Number. שם: USB Debugging, אנימציות מהירות (0.5x).
  • ADB: \`adb devices\`, \`adb install app.apk\`, \`adb shell pm uninstall -k --user 0 com.package\` (הסרת bloatware בלי root).
  • Samsung: Smart Switch להעברה, Good Lock להתאמה אישית, Device Care לניקוי. Xiaomi: HyperOS, לבטל פרסומות בהגדרות של כל אפליקציה מערכת.
  • FRP (Google lock אחרי איפוס): דורש את חשבון הגוגל הקודם. בלי זה - רק עם קבלה במעבדה מורשית.
- טעינה: מטען PD/PPS איכותי, כבל מקורי. טעינה איטית = לנקות את השקע עם קיסם פלסטיק (לא מתכת!). התחממות בטעינה אלחוטית זה נורמלי עד גבול.
- מכשיר שנפל למים: לכבות מיד, לא לטעון, לא לשים באורז (מיתוס, מכניס אבק). לייבש באוויר ולהביא למעבדה.

[12. רשת ביתית, ספקי אינטרנט בישראל ו-WIFI - HOME NETWORK]
- תשתיות בישראל: בזק (נחושת/סיבים), HOT (כבלים/סיבים), IBC/Unlimited וסיבים של פרטנר/סלקום/בזק. ספק שירות (ISP) לפעמים נפרד מהתשתית.
- הראוטר בכתובת \`192.168.1.1\` / \`10.0.0.138\` (HOT) / \`192.168.0.1\`. סיסמת ברירת מחדל - על המדבקה.
- אינטרנט איטי - סדר בדיקה:
  1. בדיקת מהירות בכבל (לא WiFi) ב-speedtest.net או fast.com.
  2. הפעלה מחדש של הראוטר והמודם (30 שניות מכובה).
  3. \`ping 8.8.8.8 -t\` לבדיקת ניתוקים, \`tracert google.com\` לראות איפה זה נתקע.
  4. אם בכבל זה תקין ורק ב-WiFi איטי - בעיית קליטה/ערוצים.
- WiFi:
  • 2.4GHz: טווח ארוך, איטי, עמוס. 5GHz: מהיר, טווח קצר. 6GHz (WiFi 6E/7): הכי מהיר, טווח הכי קצר.
  • ערוצים פנויים ב-2.4: רק 1, 6 או 11. לבדוק עומס עם WiFi Analyzer.
  • בית גדול / קירות בטון וממ"ד: מערכת Mesh (TP-Link Deco, ASUS ZenWiFi, Eero) עדיפה על מגדיל טווח.
  • ממ"ד חוסם WiFi כמעט לגמרי - צריך נקודת גישה בתוך הממ"ד או כבל רשת.
- DNS מהיר ופרטי: Cloudflare \`1.1.1.1\`, Google \`8.8.8.8\`, Quad9 \`9.9.9.9\`. AdGuard DNS לחסימת פרסומות.
- פתיחת פורטים (Port Forwarding) לשרתי משחקים / מצלמות: להגדיר IP קבוע (DHCP Reservation) ואז Forwarding בראוטר. ב-CGNAT (חלק מהסיבים) אי אפשר - צריך לבקש IP ציבורי מהספק.
- NAT Type Strict בקונסולה: להפעיל UPnP בראוטר או DMZ לקונסולה.

[13. גיימינג, מחשבי גיימינג וקונסולות - GAMING]
- בניית מחשב גיימינג - עקרונות:
  • המעבד והכרטיס צריכים להתאים לרזולוציה: 1080p - הכרטיס פחות קריטי, המעבד חשוב. 1440p/4K - הכרטיס הוא הכל.
  • ספק כוח: איכותי (Corsair RMx, Seasonic Focus, be quiet!) עם 80+ Gold ומרווח של 30% מעל הצריכה.
  • SSD NVMe למערכת ולמשחקים. 1TB מינימום, 2TB נוח.
  • זיכרון: 32GB DDR5 זה הסטנדרט. שתי יחידות (Dual Channel), לא אחת.
- FPS נמוך / גמגומים:
  • להפעיל XMP/EXPO בביוס. לבדוק שהמסך מחובר לכרטיס ולא ללוח האם.
  • דרייברים נקיים עם DDU במצב Safe Mode, ואז התקנה מחדש מ-NVIDIA/AMD.
  • Windows: Game Mode פועל, Hardware-accelerated GPU scheduling, ו-Power Plan על High Performance.
  • Shader Compilation stutter - נורמלי בפעם הראשונה, משתפר אחרי כמה דקות.
  • טכנולוגיות: DLSS (NVIDIA), FSR (AMD), XeSS (Intel), Frame Generation להכפלת FPS.
- מסך: 144Hz ומעלה לגיימינג, לוודא ב-Windows Display Settings שהרענון באמת מוגדר. G-Sync/FreeSync עם הגבלת FPS קצת מתחת לרענון.
- קונסולות:
  • PS5: Rebuild Database ב-Safe Mode כשהמערכת איטית. העברת משחקים ל-M.2 SSD נוסף.
  • Xbox: Hard Reset - להחזיק כפתור ההפעלה 10 שניות. Game Pass, Quick Resume.
  • Nintendo Switch: מסך שחור - להחזיק את כפתור הכיבוי 12 שניות.
- Steam: Verify Integrity of Game Files לתיקון משחק שקורס. Steam Deck: Desktop Mode, Proton לתאימות משחקי ווינדוס.
- פינג גבוה: לשחק בכבל, לסגור הורדות ברקע, לבחור שרת קרוב (אירופה מישראל), ולבדוק Bufferbloat ב-waveform.com.

[14. לינוקס ומק - LINUX & MACOS]
- לינוקס למתחילים: Linux Mint / Ubuntu / Fedora. לגיימינג: Pop!_OS, Bazzite, CachyOS.
- פקודות בסיס: \`ls -la\`, \`cd\`, \`sudo apt update && sudo apt upgrade\`, \`df -h\`, \`free -h\`, \`htop\`, \`journalctl -xe\`, \`systemctl status <service>\`, \`chmod +x file\`.
- התקנת לינוקס ליד ווינדוס (Dual Boot): לכווץ מחיצה ב-Disk Management, לצרוב USB עם Rufus/Ventoy, ולבטל Fast Startup בווינדוס.
- WSL בווינדוס: \`wsl --install\` מתקין Ubuntu בתוך ווינדוס.
- מק:
  • Force Quit: Cmd+Option+Esc. צילום מסך: Cmd+Shift+4 (אזור), Cmd+Shift+5 (הקלטה).
  • Spotlight: Cmd+Space. Activity Monitor במקום Task Manager.
  • Recovery: להחזיק את כפתור ההפעלה (Apple Silicon) או Cmd+R (אינטל).
  • Homebrew: מנהל חבילות - \`brew install <name>\`.
  • מק איטי: לבדוק Login Items, אחסון מלא, ו-Spotlight שמאנדקס.

[15. אופיס, אקסל ופרודוקטיביות - OFFICE & PRODUCTIVITY]
- אקסל:
  • XLOOKUP: \`=XLOOKUP(מה_מחפשים, עמודת_חיפוש, עמודת_תוצאה, "לא נמצא")\` - מחליף את VLOOKUP.
  • סיכום לפי תנאי: \`=SUMIFS(סכומים, טווח1, תנאי1)\`, \`=COUNTIFS\`, \`=AVERAGEIFS\`.
  • FILTER / UNIQUE / SORT: נוסחאות דינמיות שמחזירות טבלה שלמה.
  • Pivot Table: Insert > PivotTable לסיכום נתונים גדולים.
  • מניעת שגיאות: \`=IFERROR(נוסחה, "")\`. הסרת רווחים: \`=TRIM()\`. איחוד טקסט: \`=TEXTJOIN(", ", TRUE, טווח)\`.
- וורד: סגנונות כותרת ליצירת תוכן עניינים אוטומטי, Track Changes לעריכה משותפת, ייצוא ל-PDF.
- עברית ואנגלית מתערבבות: Ctrl+Shift ימני/שמאלי לשינוי כיוון פסקה ב-Word.
- Outlook: יצירת חוקים (Rules) לסינון מיילים, Focused Inbox, ו-Archive במקום Delete.
- Google Workspace: Docs/Sheets/Drive, שיתוף עם הרשאות צפייה/עריכה, Google Forms לסקרים.
- קיצורי מקלדת חשובים בווינדוס: Win+V (היסטוריית העתקות), Win+Shift+S (צילום אזור), Win+. (אימוג'ים), Win+L (נעילה), Alt+Tab, Win+D (שולחן עבודה), Ctrl+Shift+Esc (מנהל משימות).

[16. בינה מלאכותית וכלי AI - AI TOOLS]
- צ'אטבוטים: ChatGPT (OpenAI), Claude (Anthropic), Gemini (Google), Grok, Copilot (מיקרוסופט), Perplexity (חיפוש עם מקורות).
- יצירת תמונות: Midjourney, DALL-E, Imagen, Flux, Stable Diffusion (מקומי).
- וידאו: Sora, Veo, Runway, Kling. קול: ElevenLabs. מוזיקה: Suno, Udio.
- תכנות עם AI: Claude Code, Cursor, GitHub Copilot, Antigravity.
- הרצה מקומית בחינם: Ollama, LM Studio. מודלים פתוחים: Llama, Gemma, Qwen, Mistral, DeepSeek. דורש כרטיס מסך עם הרבה VRAM.
- הנדסת פרומפטים: להגדיר תפקיד, הקשר, דוגמה לפלט הרצוי ופורמט. לפרק משימה גדולה לשלבים.
- זהירות: AI יכול להמציא עובדות (הזיות) - לבדוק מידע חשוב מול מקור. לא להכניס סיסמאות ומידע רגיש.

[17. הונאות, פישינג ואבטחה אישית - SCAMS & PERSONAL SECURITY]
- הונאות נפוצות בישראל:
  • SMS מ"דואר ישראל" / "חברת משלוחים" עם לינק לתשלום מכס קטן - פישינג.
  • "הבנק / כאל / מקס חוסם את הכרטיס, תלחץ כאן" - בנק לא שולח לינקים לאימות.
  • וואטסאפ מ"הבן/הבת" ממספר חדש שמבקש כסף בדחיפות.
  • השקעות קריפטו / פורקס עם "מומחה" שמבטיח רווחים.
  • מכירות ביד2 / פייסבוק: "שלחתי לך בביט, תלחץ על הלינק לקבל" - הונאה.
  • מישהו מבקש קוד אימות שהגיע ב-SMS - לעולם לא מוסרים! זה גניבת חשבון.
- הגנה על וואטסאפ: Settings > Account > Two-step verification (קוד PIN), ו-Privacy > Groups (מי יכול לצרף אותך).
- 2FA בכל מקום: אפליקציית Authenticator (Google/Microsoft) עדיפה על SMS. מפתחות Passkey - הכי בטוח.
- מנהל סיסמאות: Bitwarden (חינמי), 1Password, או המובנה ב-Edge/Chrome/iCloud. סיסמה שונה לכל אתר.
- בדיקה אם המייל דלף: haveibeenpwned.com.
- נפרצו לך: לשנות סיסמה מהמכשיר הנקי, לנתק את כל המכשירים המחוברים, להפעיל 2FA, ולהודיע לחברים.
- קורבן הונאה כספית: להתקשר מיד לבנק/חברת האשראי לחסום ולבטל, ולהגיש תלונה במשטרה (גם אונליין).

[18. גיבוי ושחזור מידע - BACKUP & DATA RECOVERY]
- כלל 3-2-1: שלושה עותקים, בשני סוגי אחסון, אחד מהם מחוץ לבית (ענן).
- גיבוי בווינדוס: File History, OneDrive Backup, או Macrium Reflect לגיבוי של כל הכונן (Image).
- שחזור קבצים שנמחקו: Recuva, PhotoRec (חינמי), Windows File Recovery (\`winfr\`). להפסיק להשתמש בכונן מיד כדי לא לדרוס.
- SSD שנמחק עם TRIM - כמעט בלתי אפשרי לשחזר. HDD - סיכוי טוב.
- דיסק שמשמיע קליקים / לא מזוהה: לא לנסות לבד - מעבדת שחזור מקצועית.
- תמונות מהטלפון: Google Photos / iCloud Photos, ולהוריד עותק למחשב פעם בכמה חודשים.

[19. טלוויזיות, סטרימינג ובית חכם - SMART HOME & TV]
- סמארט TV איטי: לנקות Cache של אפליקציות, לכבות "Instant On", ועדיף סטרימר חיצוני (Apple TV, Google TV Streamer, Fire TV, Nvidia Shield).
- תמונה: לכבות Motion Smoothing / TruMotion ("אפקט אופרת סבון") לסרטים. מצב "Filmmaker" / "Cinema" לצבעים מדויקים. מצב "Game" לגיימינג (פחות השהיה).
- HDMI: HDMI 2.1 נדרש ל-4K 120Hz בקונסולות. ARC/eARC לחיבור מקרן קול.
- Chromecast / AirPlay: המכשירים צריכים להיות באותה רשת WiFi.
- בית חכם: Google Home, Alexa, Apple Home. תקן Matter מחבר בין כולם. נורות/שקעים חכמים, מצלמות (Tapo, Ring, Eufy).
- מצלמות אבטחה: עדיף שמירה מקומית (כרטיס SD / NVR) ולא רק ענן, ולשנות סיסמת ברירת מחדל.

[20. קניית ציוד ומחשבים - BUYING GUIDE]
- לפטופ לסטודנט/עבודה: מסך IPS/OLED, 16GB RAM, SSD 512GB+, סוללה טובה. MacBook Air עם שבב M - יעיל וחזק.
- לפטופ גיימינג: לבדוק את הצריכה (TGP) של כרטיס המסך, לא רק את השם. קירור טוב חשוב יותר מעיצוב.
- מחשב מוכן מול הרכבה: הרכבה עצמית זולה ומשתדרגת. מוכן - נוח עם אחריות אחת.
- לפני קנייה: לבדוק ביקורות ב-YouTube (Gamers Nexus, Hardware Unboxed, Linus Tech Tips), להשוות מחירים בזאפ, ולשים לב ליבואן רשמי מול יבוא מקביל (אחריות).
- מסך מחשב: IPS לצבעים, VA לניגודיות, OLED לאיכות הכי גבוהה (סיכון לצריבה בתמונה סטטית).
- אוזניות: Sony WH-1000XM, AirPods Pro, Bose QC לביטול רעשים. לגיימינג - מיקרופון טוב וסאונד מרחבי.
`;

module.exports = { IT_KNOWLEDGE_BASE };
