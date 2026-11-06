# -*- coding: utf-8 -*-
"""BotWave Manager - ממשק ניהול לבוט הוואטסאפ.

מפעיל/עוצר את index.js (חשבון אחד או כמה חשבונות במקביל), מציג QR, יומן חי,
ניהול קבוצות, דמויות, רשימה שחורה, תזכורות ושליחת הודעות.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from collections import deque

import webview

APP_TITLE = "BotWave Manager - ניהול בוט הוואטסאפ"
MAIN_PORT = 3000
EXTRA_PORT_BASE = 3100
KEY_FILES = [
    ("xai_api_key.txt", "xAI (Grok)"),
    ("mistral_api_key.txt", "Mistral"),
    ("gemini_api_key.txt", "Gemini"),
    ("groq_api_key.txt", "Groq"),
    ("openrouter_api_key.txt", "OpenRouter"),
]
DATA_FILES = ["group_modes.json", "muted_groups.json", "persistent_memory.json",
              "members_directory.json", "chat_history.json", "blacklist.json", "reminders.json"]
ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
NO_WINDOW = 0x08000000 if os.name == "nt" else 0
BAD_NAME_RE = re.compile(r'[\\/:*?"<>|]')


def resource_path(name):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, name)


def app_dir():
    if getattr(sys, "frozen", False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.abspath(__file__))


def config_path():
    return os.path.join(app_dir(), "botwave_config.json")


LEGACY_CONFIG = "pixie_manager_config.json"


def load_config():
    for p in (config_path(), os.path.join(app_dir(), LEGACY_CONFIG)):  # תמיכה בקובץ ההגדרות מהגרסה הקודמת
        try:
            with open(p, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            continue
    return {}


def save_config(cfg):
    try:
        with open(config_path(), "w", encoding="utf-8") as f:
            json.dump(cfg, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def find_bot_dir(cfg):
    # ה-EXE יושב בתיקיית הבוט (או בתת-תיקייה manager), אז מחפשים index.js שם
    candidates = [cfg.get("bot_dir"), app_dir(), os.path.dirname(app_dir())]
    for c in candidates:
        if c and os.path.isfile(os.path.join(c, "index.js")):
            return os.path.abspath(c)
    return app_dir()


class BotProcess:
    """תהליך node אחד = חשבון וואטסאפ אחד."""

    def __init__(self, bot_dir, port, data_dir, log):
        self.bot_dir = bot_dir
        self.port = port
        self.data_dir = data_dir  # None = תיקיית הבוט עצמה (החשבון הראשי)
        self.log = log
        self.proc = None
        self.lock = threading.Lock()
        self.auto_restart = True
        self.stopping = False
        self.restarts = 0
        self.started_at = None
        self.retired = False
        threading.Thread(target=self._watchdog, daemon=True).start()

    def running(self):
        return self.proc is not None and self.proc.poll() is None

    def _free_port(self):
        """סוגר תהליך ישן שתופס את הפורט של החשבון (כמו start_bot.bat)."""
        try:
            out = subprocess.run(["netstat", "-ano"], capture_output=True, text=True,
                                 creationflags=NO_WINDOW).stdout
            pids = set()
            for line in out.splitlines():
                parts = line.split()
                if len(parts) >= 5 and parts[1].endswith(f":{self.port}") and parts[3] == "LISTENING":
                    pids.add(parts[4])
            my = str(self.proc.pid) if self.running() else None
            for pid in pids:
                if pid != my and pid != "0":
                    target = pid
                    # אם הבוט הישן רץ מתוך קובץ bat - סוגרים גם את החלון, אחרת הלולאה שלו תפעיל אותו מחדש
                    parent = self._bat_parent(pid)
                    if parent:
                        target = parent
                        self.log(f"🧹 סוגר חלון bat ישן שמריץ את הבוט (PID {parent})", "sys")
                    self.log(f"🧹 סוגר תהליך קודם על פורט {self.port} (PID {pid})", "sys")
                    subprocess.run(["taskkill", "/F", "/T", "/PID", target], capture_output=True,
                                   creationflags=NO_WINDOW)
            if pids - {"0", my}:
                time.sleep(1.5)
        except Exception as e:
            self.log(f"שגיאה בשחרור הפורט: {e}", "err")

    @staticmethod
    def _bat_parent(pid):
        try:
            ps = ("$p=Get-CimInstance Win32_Process -Filter \"ProcessId=%s\"; "
                  "$q=Get-CimInstance Win32_Process -Filter \"ProcessId=$($p.ParentProcessId)\"; "
                  "if($q.Name -eq 'cmd.exe' -and $q.CommandLine -match '[.]bat'){$q.ProcessId}") % pid
            out = subprocess.run(["powershell", "-NoProfile", "-Command", ps], capture_output=True,
                                 text=True, timeout=15, creationflags=NO_WINDOW).stdout.strip()
            return out if out.isdigit() else None
        except Exception:
            return None

    def _reader(self, proc):
        for raw in iter(proc.stdout.readline, b""):
            line = ANSI_RE.sub("", raw.decode("utf-8", errors="replace")).rstrip()
            if line:
                low = line.lower()
                kind = "err" if ("error" in low or "שגיאה" in line or "❌" in line) else "bot"
                self.log(line, kind)
        code = proc.wait()
        self.log(f"⏹️ תהליך הבוט הסתיים (קוד יציאה {code})", "sys")

    def _watchdog(self):
        while not self.retired:
            time.sleep(2)
            with self.lock:
                died = self.proc is not None and self.proc.poll() is not None and not self.stopping
                if died and self.auto_restart:
                    self.restarts += 1
                    self.log("🔁 הבוט נעצר או קרס - מפעיל מחדש...", "sys")
                    self._start_locked()

    def start(self):
        with self.lock:
            if self.running():
                return False
            self.stopping = False
            return self._start_locked()

    def _start_locked(self):
        if not os.path.isfile(os.path.join(self.bot_dir, "index.js")):
            self.log(f"❌ לא נמצא index.js בתיקייה {self.bot_dir}", "err")
            self.proc = None
            return False
        self._free_port()
        env = dict(os.environ)
        env["FORCE_COLOR"] = "0"
        env["BOT_PORT"] = str(self.port)
        if self.data_dir:
            os.makedirs(self.data_dir, exist_ok=True)
            env["BOT_DATA_DIR"] = self.data_dir
        else:
            env.pop("BOT_DATA_DIR", None)
        try:
            self.proc = subprocess.Popen(
                [self._node_exe(), "index.js"], cwd=self.bot_dir, env=env,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                creationflags=NO_WINDOW,
            )
        except FileNotFoundError:
            self.log("❌ Node.js לא נמצא. התקן Node.js וודא ש-node נמצא ב-PATH", "err")
            self.proc = None
            return False
        self.started_at = time.time()
        self.log(f"▶️ הבוט הופעל (PID {self.proc.pid}, פורט {self.port})", "sys")
        threading.Thread(target=self._reader, args=(self.proc,), daemon=True).start()
        return True

    def _node_exe(self):
        # בהתקנה מסודרת Node.js מגיע בתוך התיקייה runtime, אחרת משתמשים ב-node מה-PATH
        bundled = os.path.join(self.bot_dir, "runtime", "node.exe")
        return bundled if os.path.isfile(bundled) else "node"

    def stop(self):
        with self.lock:
            self.stopping = True
            proc = self.proc
        if proc is None or proc.poll() is not None:
            return False
        self.log("⏹️ עוצר את הבוט...", "sys")
        try:
            req = urllib.request.Request(f"http://127.0.0.1:{self.port}/api/shutdown", data=b"{}",
                                         headers={"Content-Type": "application/json"}, method="POST")
            urllib.request.urlopen(req, timeout=2).read()
            proc.wait(timeout=5)
        except Exception:
            pass
        if proc.poll() is None:
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], capture_output=True,
                           creationflags=NO_WINDOW)
        return True

    def restart(self):
        self.stop()
        time.sleep(1)
        return self.start()


class Api:
    def __init__(self):
        self._cfg = load_config()
        self._bot_dir = find_bot_dir(self._cfg)
        self._logs = deque(maxlen=8000)
        self._log_seq = 0
        self._log_lock = threading.Lock()
        accounts = self._cfg.get("accounts") or []
        if not any(a.get("id") == "main" for a in accounts):
            accounts.insert(0, {"id": "main", "name": "ראשי", "port": int(self._cfg.get("port", MAIN_PORT)), "data_dir": ""})
        self._cfg["accounts"] = accounts
        self._bots = {}
        for a in accounts:
            self._make_bot(a)
        self._cur = self._cfg.get("current_account") if self._cfg.get("current_account") in self._bots else "main"
        self._log(f"📁 תיקיית הבוט: {self._bot_dir}", "sys", "main")

    # ---------- accounts ----------
    def _account(self, acc_id=None):
        acc_id = acc_id or self._cur
        return next((a for a in self._cfg["accounts"] if a["id"] == acc_id), None)

    def _data_dir(self, acc_id=None):
        a = self._account(acc_id)
        if not a or not a.get("data_dir"):
            return self._bot_dir
        d = a["data_dir"]
        return d if os.path.isabs(d) else os.path.join(self._bot_dir, d)

    def _make_bot(self, a):
        acc_id = a["id"]
        data_dir = None if not a.get("data_dir") else (a["data_dir"] if os.path.isabs(a["data_dir"]) else os.path.join(self._bot_dir, a["data_dir"]))
        bot = BotProcess(self._bot_dir, int(a["port"]), data_dir, lambda text, kind="bot", _id=acc_id: self._log(text, kind, _id))
        bot.auto_restart = self._cfg.get("auto_restart", True)
        self._bots[acc_id] = bot
        return bot

    @property
    def _bot(self):
        return self._bots[self._cur]

    def get_accounts(self):
        return [{"id": a["id"], "name": a["name"], "port": a["port"], "running": self._bots[a["id"]].running(),
                 "current": a["id"] == self._cur} for a in self._cfg["accounts"]]

    def set_account(self, acc_id):
        if acc_id not in self._bots:
            return {"ok": False}
        self._cur = acc_id
        self._cfg["current_account"] = acc_id
        save_config(self._cfg)
        return {"ok": True}

    def add_account(self, name):
        name = (name or "").strip()[:40]
        if not name:
            return {"ok": False, "error": "צריך שם לחשבון"}
        n = 2
        while f"acc{n}" in self._bots:
            n += 1
        acc_id = f"acc{n}"
        used = {int(a["port"]) for a in self._cfg["accounts"]}
        port = EXTRA_PORT_BASE
        while port in used:
            port += 1
        a = {"id": acc_id, "name": name, "port": port, "data_dir": os.path.join("accounts", acc_id)}
        os.makedirs(os.path.join(self._bot_dir, a["data_dir"]), exist_ok=True)
        self._cfg["accounts"].append(a)
        self._make_bot(a)
        self._cur = acc_id
        self._cfg["current_account"] = acc_id
        save_config(self._cfg)
        self._log(f"➕ נוסף חשבון חדש: {name} (פורט {port}). הפעל אותו וסרוק את ה-QR עם הטלפון השני", "sys", acc_id)
        return {"ok": True, "id": acc_id}

    def rename_account(self, acc_id, name):
        a = self._account(acc_id)
        name = (name or "").strip()[:40]
        if not a or not name:
            return {"ok": False}
        a["name"] = name
        save_config(self._cfg)
        return {"ok": True}

    def remove_account(self, acc_id):
        if acc_id == "main" or acc_id not in self._bots:
            return {"ok": False, "error": "אי אפשר למחוק את החשבון הראשי"}
        bot = self._bots.pop(acc_id)
        bot.auto_restart = False
        bot.retired = True
        bot.stop()
        self._cfg["accounts"] = [a for a in self._cfg["accounts"] if a["id"] != acc_id]
        if self._cur == acc_id:
            self._cur = "main"
            self._cfg["current_account"] = "main"
        save_config(self._cfg)
        return {"ok": True}

    def start_all(self):
        for b in self._bots.values():
            threading.Thread(target=b.start, daemon=True).start()
        return {"ok": True}

    def stop_all(self):
        for b in list(self._bots.values()):
            b.stop()
        return {"ok": True}

    # ---------- logs ----------
    def _log(self, text, kind="bot", acc="main"):
        with self._log_lock:
            self._log_seq += 1
            self._logs.append({"id": self._log_seq, "t": time.strftime("%H:%M:%S"), "text": text, "kind": kind, "acc": acc})

    def get_logs(self, since=0):
        with self._log_lock:
            return [l for l in self._logs if l["id"] > since and l["acc"] == self._cur]

    def clear_logs(self):
        with self._log_lock:
            kept = [l for l in self._logs if l["acc"] != self._cur]
            self._logs.clear()
            self._logs.extend(kept)
        return {"ok": True}

    # ---------- bot process (current account) ----------
    def start_bot(self):
        return {"ok": self._bot.start()}

    def stop_bot(self):
        return {"ok": self._bot.stop()}

    def restart_bot(self):
        threading.Thread(target=self._bot.restart, daemon=True).start()
        return {"ok": True}

    def set_auto_restart(self, value):
        for b in self._bots.values():
            b.auto_restart = bool(value)
        self._cfg["auto_restart"] = bool(value)
        save_config(self._cfg)
        return {"ok": True}

    def get_state(self):
        a = self._account()
        return {
            "running": self._bot.running(),
            "pid": self._bot.proc.pid if self._bot.running() else None,
            "autoRestart": self._bot.auto_restart,
            "restarts": self._bot.restarts,
            "botDir": self._bot_dir,
            "dataDir": self._data_dir(),
            "account": a["name"] if a else "",
            "accountId": self._cur,
            "port": self._bot.port,
            "autoStart": self._cfg.get("auto_start", False),
            "multi": len(self._bots) > 1,
            "setupDismissed": bool(self._cfg.get("setup_dismissed")),
        }

    def dismiss_setup(self):
        self._cfg["setup_dismissed"] = True
        save_config(self._cfg)
        return {"ok": True}

    def set_auto_start(self, value):
        self._cfg["auto_start"] = bool(value)
        save_config(self._cfg)
        return {"ok": True}

    # ---------- bot HTTP API proxy (current account) ----------
    def call(self, method, path, body=None, timeout=15):
        url = f"http://127.0.0.1:{self._bot.port}{path}"
        data = json.dumps(body or {}).encode("utf-8") if method != "GET" else None
        req = urllib.request.Request(url, data=data, method=method,
                                     headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            try:
                return json.loads(e.read().decode("utf-8"))
            except Exception:
                return {"ok": False, "error": f"HTTP {e.code}"}
        except Exception as e:
            return {"ok": False, "offline": True, "error": str(e)}

    # ---------- API keys (shared by all accounts) ----------
    def get_keys(self):
        res = []
        for fname, label in KEY_FILES:
            p = os.path.join(self._bot_dir, fname)
            val = ""
            if os.path.isfile(p):
                try:
                    with open(p, "r", encoding="utf-8") as f:
                        val = f.read().strip()
                except Exception:
                    pass
            env_name = fname.replace("_api_key.txt", "").upper() + "_API_KEY"
            from_env = bool(os.environ.get(env_name)) and not val
            masked = (val[:4] + "…" + val[-4:]) if len(val) > 10 else ("•••" if val else "")
            if from_env:
                masked = f"ממשתנה סביבה {env_name}"
            res.append({"file": fname, "label": label, "set": bool(val) or from_env, "masked": masked})
        return res

    def set_key(self, fname, value):
        if fname not in [k for k, _ in KEY_FILES]:
            return {"ok": False, "error": "קובץ לא מוכר"}
        p = os.path.join(self._bot_dir, fname)
        value = (value or "").strip()
        try:
            if value:
                with open(p, "w", encoding="utf-8") as f:
                    f.write(value)
            elif os.path.isfile(p):
                os.remove(p)
            self._log(f"🔑 עודכן מפתח {fname} (נכנס לתוקף אחרי הפעלה מחדש)", "sys", self._cur)
            return {"ok": True}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    def open_path(self, name=""):
        if name == "personas":
            p = os.path.join(self._bot_dir, "personas")
            os.makedirs(p, exist_ok=True)
        elif name == "index.js":
            p = os.path.join(self._bot_dir, name)
        elif name in DATA_FILES:
            p = os.path.join(self._data_dir(), name)
        elif name == "data":
            p = self._data_dir()
        elif not name:
            p = self._bot_dir
        else:
            return {"ok": False}
        if os.path.exists(p):
            os.startfile(p)
            return {"ok": True}
        return {"ok": False, "error": "הקובץ לא קיים עדיין"}

    # ---------- bot behaviour settings (per account) ----------
    def get_bot_settings(self):
        schema_p = os.path.join(self._bot_dir, "bot_settings_schema.json")
        vals_p = os.path.join(self._data_dir(), "bot_settings.json")
        if not os.path.isfile(schema_p):
            return {"ok": False, "error": "קובץ ההגדרות עוד לא נוצר. הפעל את הבוט פעם אחת (עם הגרסה המעודכנת של index.js)"}
        try:
            with open(schema_p, "r", encoding="utf-8") as f:
                schema = json.load(f)
            values = {}
            if os.path.isfile(vals_p):
                with open(vals_p, "r", encoding="utf-8") as f:
                    values = json.load(f) or {}
            return {"ok": True, "schema": schema, "values": values}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    def save_bot_settings(self, values):
        res = self.get_bot_settings()
        if not res.get("ok"):
            return res
        schema = {x["key"]: x for x in res["schema"]}
        old = res["values"]
        new = {}
        for k, v in (values or {}).items():
            if k in schema and v is not None and v != schema[k]["default"]:
                new[k] = v
        changed = {k for k in set(old) | set(new) if old.get(k) != new.get(k)}
        needs_restart = any(not schema.get(k, {}).get("live") for k in changed)
        vals_p = os.path.join(self._data_dir(), "bot_settings.json")
        try:
            os.makedirs(self._data_dir(), exist_ok=True)
            if os.path.isfile(vals_p):
                shutil.copyfile(vals_p, vals_p + ".bak")
            with open(vals_p, "w", encoding="utf-8") as f:
                json.dump(new, f, ensure_ascii=False, indent=2)
        except Exception as e:
            return {"ok": False, "error": str(e)}
        if changed:
            self._log(f"⚙️ נשמרו הגדרות בוט: {', '.join(sorted(changed))}", "sys", self._cur)
        return {"ok": True, "changed": sorted(changed), "needsRestart": needs_restart and self._bot.running()}

    # ---------- personas (text files, shared by all accounts) ----------
    def _personas_dir(self):
        d = os.path.join(self._bot_dir, "personas")
        os.makedirs(d, exist_ok=True)
        return d

    def list_personas(self):
        out = []
        d = self._personas_dir()
        for f in sorted(os.listdir(d)):
            if not f.lower().endswith(".txt") or f.startswith("_"):
                continue
            try:
                with open(os.path.join(d, f), "r", encoding="utf-8-sig") as fh:
                    content = fh.read()
            except Exception:
                content = ""
            meta = {}
            for line in content.splitlines():
                m = re.match(r"^#\s*([^:]+):\s*(.*)$", line)
                if not m:
                    if line.strip():
                        break
                    continue
                meta[m.group(1).strip().replace("׳", "").replace("'", "").replace('"', "")] = m.group(2).strip()
            out.append({"file": f, "name": f[:-4], "emoji": meta.get("אימוגי") or meta.get("emoji") or "🎭",
                        "desc": meta.get("תיאור") or meta.get("description") or "",
                        "clean": meta.get("נקי", "").strip() in ("כן", "yes", "true", "1"), "content": content})
        return out

    def save_persona(self, old_file, name, content):
        name = (name or "").strip()
        if not name or BAD_NAME_RE.search(name) or name.startswith("_") or name.startswith("."):
            return {"ok": False, "error": "שם לא תקין (בלי / \\ : * ? \" < > | ובלי _ בהתחלה)"}
        if not (content or "").strip():
            return {"ok": False, "error": "הדמות ריקה"}
        d = self._personas_dir()
        new_path = os.path.join(d, name + ".txt")
        if old_file and old_file != name + ".txt" and os.path.isfile(new_path):
            return {"ok": False, "error": "כבר יש דמות בשם הזה"}
        try:
            with open(new_path, "w", encoding="utf-8") as f:
                f.write(content.replace("\r\n", "\n"))
            if old_file and old_file != name + ".txt":
                old_path = os.path.join(d, os.path.basename(old_file))
                if os.path.isfile(old_path):
                    os.remove(old_path)
        except Exception as e:
            return {"ok": False, "error": str(e)}
        self._log(f"🎭 הדמות \"{name}\" נשמרה", "sys", self._cur)
        return {"ok": True, "file": name + ".txt"}

    def delete_persona(self, file):
        p = os.path.join(self._personas_dir(), os.path.basename(file or ""))
        if not file or not os.path.isfile(p):
            return {"ok": False}
        os.remove(p)
        self._log(f"🗑️ הדמות {file} נמחקה", "sys", self._cur)
        return {"ok": True}

    def open_web(self):
        os.startfile(f"http://127.0.0.1:{self._bot.port}")
        return {"ok": True}

    def choose_bot_dir(self):
        win = webview.windows[0]
        res = win.create_file_dialog(webview.FOLDER_DIALOG, directory=self._bot_dir)
        if res:
            d = res[0] if isinstance(res, (list, tuple)) else res
            if os.path.isfile(os.path.join(d, "index.js")):
                if any(b.running() for b in self._bots.values()):
                    return {"ok": False, "error": "צריך לעצור את כל הבוטים לפני החלפת תיקייה"}
                self._bot_dir = d
                for b in self._bots.values():
                    b.bot_dir = d
                self._cfg["bot_dir"] = d
                save_config(self._cfg)
                self._log(f"📁 תיקיית הבוט שונתה ל: {d}", "sys", self._cur)
                return {"ok": True, "dir": d}
            return {"ok": False, "error": "לא נמצא index.js בתיקייה שנבחרה"}
        return {"ok": False}

    def shutdown(self):
        for b in self._bots.values():
            b.auto_restart = False
        self.stop_all()


def main():
    api = Api()
    with open(resource_path("ui.html"), "r", encoding="utf-8") as f:
        html = f.read()
    window = webview.create_window(APP_TITLE, html=html, js_api=api, width=1280, height=820,
                                   min_size=(980, 640), background_color="#0b1220")

    def on_closing():
        api.shutdown()

    window.events.closing += on_closing
    if api._cfg.get("auto_start") or "--start" in sys.argv:
        threading.Thread(target=api.start_all, daemon=True).start()
    webview.start(debug=("--debug" in sys.argv))


if __name__ == "__main__":
    main()
