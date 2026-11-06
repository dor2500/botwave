; Pixie - מתקין ל-Windows (Inno Setup 6)
; נבנה ע"י tools\build_installer.py שמעביר את SrcDir, OutDir, IconFile ו-AppVer

#ifndef AppVer
  #define AppVer "1.0.0"
#endif

[Setup]
AppId={{DF63C103-F1E5-4D57-AE37-F0090E590E4C}
AppName=Pixie
AppVerName=Pixie {#AppVer}
AppVersion={#AppVer}
AppPublisher=Pixie
AppComments=בוט וואטסאפ בעברית עם תוכנת ניהול
DefaultDirName={localappdata}\Programs\Pixie
DefaultGroupName=Pixie
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#OutDir}
OutputBaseFilename=Pixie-Setup-{#AppVer}
SetupIconFile={#IconFile}
UninstallDisplayIcon={app}\Pixie Manager.exe
UninstallDisplayName=Pixie - בוט וואטסאפ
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
hebrew.WelcomeLabel2=האשף יתקין את Pixie במחשב שלך:%n%n• הבוט לוואטסאפ (כולל Node.js מובנה - לא צריך להתקין שום דבר נוסף)%n• Pixie Manager - תוכנת הניהול%n%nאחרי ההתקנה פותחים את Pixie Manager, לוחצים "הפעל בוט" וסורקים את קוד ה-QR בוואטסאפ.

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
Name: "{autoprograms}\Pixie Manager"; Filename: "{app}\Pixie Manager.exe"; WorkingDir: "{app}"
Name: "{autoprograms}\הסרת Pixie"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Pixie Manager"; Filename: "{app}\Pixie Manager.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\Pixie Manager.exe"; Description: "הפעלת Pixie Manager"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent

[Code]
procedure StopPixie();
var
  ResultCode: Integer;
begin
  { סוגרים את תוכנת הניהול ואת הבוטים שרצים מתוך תיקיית ההתקנה (בלי לגעת ב-node אחרים) }
  Exec(ExpandConstant('{sys}\taskkill.exe'), '/F /IM "Pixie Manager.exe"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('powershell.exe', '-NoProfile -Command "Get-Process node -ErrorAction SilentlyContinue | Where-Object { $_.Path -like ''' +
    ExpandConstant('{app}') + '\*'' } | Stop-Process -Force"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  if DirExists(ExpandConstant('{app}')) then
    StopPixie();
  Result := '';
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then
    StopPixie();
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
