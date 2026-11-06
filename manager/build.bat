@echo off
cd /d "%~dp0"
echo === Building BotWave Manager.exe ===
python -m pip install --quiet pywebview pyinstaller pillow
python make_icon.py
python -m PyInstaller --noconfirm --onefile --windowed --name "BotWave Manager" --icon icon.ico --add-data "ui.html;." botwave_manager.py
if errorlevel 1 (
  echo BUILD FAILED
  pause
  exit /b 1
)
copy /Y "dist\BotWave Manager.exe" "..\BotWave Manager.exe" >nul
echo.
echo DONE: "%~dp0..\BotWave Manager.exe"
pause
