@echo off
cd /d "%~dp0"
echo === Building Pixie Manager.exe ===
python -m pip install --quiet pywebview pyinstaller pillow
python make_icon.py
python -m PyInstaller --noconfirm --onefile --windowed --name "Pixie Manager" --icon icon.ico --add-data "ui.html;." pixie_manager.py
if errorlevel 1 (
  echo BUILD FAILED
  pause
  exit /b 1
)
copy /Y "dist\Pixie Manager.exe" "..\Pixie Manager.exe" >nul
echo.
echo DONE: "%~dp0..\Pixie Manager.exe"
pause
