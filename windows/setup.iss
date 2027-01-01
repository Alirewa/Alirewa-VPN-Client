; Copies the files and can remove them again, for the current person only, so it needs no administrator.
; People see the window in setup/ instead, which runs this one silently.
#define Version GetEnv("APP_VERSION")
[Setup]
AppId={{6E0B7C0E-5B2E-4C43-9D0B-A1E2E7A0B6C1}
AppName=Alirewa VPN
AppVersion={#Version}
AppPublisher=Alirewa
AppPublisherURL=https://github.com/Alirewa/Alirewa-VPN-Client
VersionInfoVersion={#Version}
DefaultDirName={autopf}\AlirewaVPN
DisableProgramGroupPage=yes
DisableDirPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=..\dist\inner
OutputBaseFilename=inner
SetupIconFile=app.ico
UninstallDisplayIcon={app}\AlirewaVPN.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=force
[Tasks]
Name: desktop; Description: "Desktop"
[Files]
Source: "..\dist\AlirewaVPN\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion
Source: "..\dist\webview2.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall; Check: NoWebView
[InstallDelete]
Type: filesandordirs; Name: "{app}\ui"
[Icons]
Name: "{autoprograms}\Alirewa VPN"; Filename: "{app}\AlirewaVPN.exe"
Name: "{autodesktop}\Alirewa VPN"; Filename: "{app}\AlirewaVPN.exe"; Tasks: desktop
[Registry]
Root: HKCU; Subkey: "Software\Classes\alirewa"; ValueType: string; ValueData: "URL:Alirewa VPN"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\alirewa"; ValueType: string; ValueName: "URL Protocol"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\alirewa\shell\open\command"; ValueType: string; ValueData: """{app}\AlirewaVPN.exe"" ""%1"""
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueName: "AlirewaVPN"; ValueType: none; Flags: uninsdeletevalue
[Run]
Filename: "{tmp}\webview2.exe"; Parameters: "/silent /install"; Check: NoWebView; StatusMsg: "Microsoft Edge WebView2..."
[Code]
function NoWebView: Boolean;
var v: String;
begin
  Result := not ((RegQueryStringValue(HKLM32, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v) or RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v)) and (v <> '') and (v <> '0.0.0.0'));
end;
