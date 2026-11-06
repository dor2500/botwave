# -*- coding: utf-8 -*-
"""בונה מתקין מסודר ל-BotWave: BotWave-Setup-<גרסה>.exe

מה נכנס למתקין:
  • קוד הבוט בגרסה הנקייה (בלי נתונים אישיים, נוצר ע"י publish_to_github.py)
  • BotWave Manager.exe (נבנה כאן עם PyInstaller)
  • Node.js מובנה (runtime\\node.exe) + node_modules - לא צריך להתקין כלום במחשב היעד
  • yt-dlp.exe אם קיים בתיקיית הבוט

שימוש:  python tools/build_installer.py [גרסה]
דרוש: Python 3.10+ (pywebview, pyinstaller, pillow), Node.js, Inno Setup 6
"""
import os
import shutil
import subprocess
import sys

BOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION = sys.argv[1] if len(sys.argv) > 1 else "1.0.0"
STAGE = os.path.join(os.environ.get("TEMP", os.path.expanduser("~")), "botwave_installer_stage")
APP = os.path.join(STAGE, "app")
OUT = os.path.join(BOT, "installer", "output")


def run(cmd, **kw):
    print(">", " ".join(cmd) if isinstance(cmd, list) else cmd)
    subprocess.run(cmd, check=True, **kw)


def find_iscc():
    for p in [os.path.expandvars(r"%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"),
              os.path.expandvars(r"%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"),
              os.path.expandvars(r"%ProgramFiles%\Inno Setup 6\ISCC.exe")]:
        if os.path.isfile(p):
            return p
    sys.exit("Inno Setup 6 לא נמצא (winget install JRSoftware.InnoSetup)")


def main():
    iscc = find_iscc()
    shutil.rmtree(STAGE, ignore_errors=True)
    os.makedirs(STAGE)

    # 1. קוד נקי (עם בדיקת פרטיות - נכשל אם נשאר משהו אישי)
    run([sys.executable, os.path.join(BOT, "tools", "publish_to_github.py"), APP])

    # 2. BotWave Manager.exe
    mgr = os.path.join(APP, "manager")
    run([sys.executable, "-m", "pip", "install", "--quiet", "pywebview", "pyinstaller", "pillow"])
    run([sys.executable, "make_icon.py"], cwd=mgr)
    build = os.path.join(STAGE, "pyi")
    run([sys.executable, "-m", "PyInstaller", "--noconfirm", "--onefile", "--windowed", "--name", "BotWave Manager",
         "--icon", os.path.join(mgr, "icon.ico"), "--add-data", os.path.join(mgr, "ui.html") + ";.", "--distpath", os.path.join(build, "dist"),
         "--workpath", os.path.join(build, "work"), "--specpath", build, "botwave_manager.py"], cwd=mgr)
    shutil.copyfile(os.path.join(build, "dist", "BotWave Manager.exe"), os.path.join(APP, "BotWave Manager.exe"))
    icon = os.path.join(STAGE, "icon.ico")
    shutil.copyfile(os.path.join(mgr, "icon.ico"), icon)
    # קוד המקור של התוכנה והכלים לא צריכים להיות בהתקנה
    shutil.rmtree(mgr)
    shutil.rmtree(os.path.join(APP, "tools"), ignore_errors=True)
    shutil.rmtree(os.path.join(APP, "installer"), ignore_errors=True)
    for junk in [".gitignore", ".gitattributes", "bot_settings_schema.json"]:
        p = os.path.join(APP, junk)
        if os.path.exists(p):
            os.remove(p)

    # 3. Node.js מובנה + תלויות
    node = shutil.which("node")
    if not node:
        sys.exit("Node.js לא נמצא")
    os.makedirs(os.path.join(APP, "runtime"))
    shutil.copyfile(node, os.path.join(APP, "runtime", "node.exe"))
    nm = os.path.join(BOT, "node_modules")
    if os.path.isdir(nm):
        shutil.copytree(nm, os.path.join(APP, "node_modules"))
    else:
        run(["npm", "ci", "--omit=dev"], cwd=APP, shell=True)
    ytdlp = os.path.join(BOT, "yt-dlp.exe")
    if os.path.isfile(ytdlp):
        shutil.copyfile(ytdlp, os.path.join(APP, "yt-dlp.exe"))

    # 4. המתקין
    os.makedirs(OUT, exist_ok=True)
    run([iscc, "/Qp", f"/DSrcDir={APP}", f"/DOutDir={OUT}", f"/DIconFile={icon}", f"/DAppVer={VERSION}",
         os.path.join(BOT, "installer", "botwave.iss")])
    setup = os.path.join(OUT, f"BotWave-Setup-{VERSION}.exe")
    print(f"\n✔ המתקין מוכן: {setup} ({os.path.getsize(setup) / 1024 / 1024:.0f} MB)")


if __name__ == "__main__":
    main()
