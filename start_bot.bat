@echo off
chcp 65001 >nul
title WhatsApp Bot - פיקסי / נוגה הערסית
cd /d "%~dp0"

echo ===================================================
echo   מפעיל את בוט הוואטסאפ (כולל הפעלה מחדש אוטומטית)
echo ===================================================

:: סגירת תהליך ישן שתופס את פורט 3000 אם קיים
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo סוגר תהליך קודם על פורט 3000 (PID: %%a)...
    taskkill /F /PID %%a >nul 2>&1
)

:loop
echo.
echo [%date% %time%] מפעיל את index.js...
node index.js
echo.
echo [%date% %time%] הבוט נעצר או קרס. מפעיל מחדש בעוד 3 שניות... (לחץ Ctrl+C ליציאה)
timeout /t 3 >nul
goto loop

