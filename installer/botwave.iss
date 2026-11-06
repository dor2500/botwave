; BotWave - מתקין ל-Windows (Inno Setup 6)
; נבנה ע"י tools\build_installer.py שמעביר את SrcDir, OutDir, IconFile ו-AppVer

#ifndef AppVer
  #define AppVer "1.0.0"
#endif

[Setup]
AppId={{DF63C103-F1E5-4D57-AE37-F0090E590E4C}
AppName=BotWave
AppVerName=BotWave {#AppVer}
AppVersion={#AppVer}
AppPublisher=BotWave
AppComments=בוט וואטסאפ בעברית עם תוכנת ניהול
DefaultDirName={localappdata}\Programs\BotWave
DefaultGroupName=BotWave
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#OutDir}
OutputBaseFilename=BotWave-Setup-{#AppVer}
SetupIconFile={#IconFile}
UninstallDisplayIcon={app}\BotWave Manager.exe
UninstallDisplayName=BotWave - בוט וואטסאפ
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no
ShowLanguageDialog=no

[Languages]
Name: "hebrew"; MessagesFile: "compiler:Languages\Hebrew.isl"

[Messages]
hebrew.WelcomeLabel2=האשף יתקין את BotWave במחשב שלך:%n%n• הבוט לוואטסאפ (כולל Node.js מובנה - לא צריך להתקין שום דבר נוסף)%n• BotWave Manager - תוכנת הניהול%n%nאחרי ההתקנה פותחים את BotWave Manager, לוחצים "הפעל בוט" וסורקים את קוד ה-QR בוואטסאפ.

[Tasks]
Name: "desktopicon"; Description: "יצירת קיצור דרך בשולחן העבודה"; GroupDescription: "קיצורי דרך:"

[Dirs]
Name: "{app}\gifs"
Name: "{app}\random_images"
Name: "{app}\personas"

[Files]
Source: "{#SrcDir}\*"; DestDir: "{app}"; Excludes: "personas\*"; Flags: recursesubdirs createallsubdirs ignoreversion
; דמויות: לא דורסים דמויות שהמשתמש ערך (בעדכון גרסה)
Source: "{#SrcDir}\personas\*"; DestDir: "{app}\personas"; Flags: onlyifdoesntexist recursesubdirs

[Icons]
Name: "{autoprograms}\BotWave Manager"; Filename: "{app}\BotWave Manager.exe"; WorkingDir: "{app}"
Name: "{autoprograms}\הסרת BotWave"; Filename: "{uninstallexe}"
Name: "{autodesktop}\BotWave Manager"; Filename: "{app}\BotWave Manager.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\BotWave Manager.exe"; Description: "הפעלת BotWave Manager"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent

[Code]
procedure StopBotWave();
var
  ResultCode: Integer;
begin
  { סוגרים רק את תוכנת הניהול והבוטים שרצים מתוך תיקיית ההתקנה הזו - לא עותקים אחרים במחשב }
  Exec('powershell.exe', '-NoProfile -Command "Get-Process -Name ''BotWave Manager'',''node'' -ErrorAction SilentlyContinue | Where-Object { $_.Path -like ''' +
    ExpandConstant('{app}') + '\*'' } | Stop-Process -Force"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  if DirExists(ExpandConstant('{app}')) then
    StopBotWave();
  Result := '';
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then
    StopBotWave();
  if CurUninstallStep = usPostUninstall then
  begin
    if DirExists(ExpandConstant('{app}')) then
      if MsgBox('למחוק גם את הנתונים של הבוט?' + #13#10 + #13#10 +
                'זה כולל את החיבור לוואטסאפ, היסטוריית השיחות, ההגדרות, הדמויות ומפתחות ה-API.' + #13#10 +
                'אם תבחר "לא" - הם יישארו בתיקייה ויחזרו אם תתקין שוב.',
                mbConfirmation, MB_YESNO) = IDYES then
        DelTree(ExpandConstant('{app}'), True, True, True);
  end;
end;
