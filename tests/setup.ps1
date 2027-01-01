# Uses the window of the installer like a person: other folder, no desktop shortcut, English, Iranian sites through the VPN.
param([string]$Setup, [string]$Shots)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Drawing, System.Windows.Forms
$Setup = (Resolve-Path $Setup).Path; $bad = 0
function Check($name, $ok) { if ($ok) { "PASS  $name" } else { "FAIL  $name"; $script:bad++ } }
$at = Join-Path $env:LOCALAPPDATA 'Programs\AlirewaVPN'; $data = Join-Path $env:LOCALAPPDATA 'AlirewaVPN'; $first = Join-Path $data 'first.json'
& $Setup --pictures (Join-Path $Shots 'setup') | Out-Null
$p = Start-Process $Setup -PassThru
$ae = [Windows.Automation.AutomationElement]; $win = $null
foreach ($i in 1..60) { Start-Sleep -Milliseconds 500; $win = $ae::RootElement.FindFirst('Children', (New-Object Windows.Automation.PropertyCondition($ae::ProcessIdProperty, $p.Id))); if ($win) { break } }
Check 'the window opens' ($null -ne $win)
function Find($id) { $win.FindFirst('Descendants', (New-Object Windows.Automation.PropertyCondition($ae::AutomationIdProperty, $id))) }
function Flip($id) { (Find $id).GetCurrentPattern([Windows.Automation.TogglePattern]::Pattern).Toggle() }
function Push($id) { (Find $id).GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke() }
(Find 'En').GetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern).Select()
Flip 'Desktop'; Flip 'Iran'; Flip 'Boot'; Start-Sleep 1
$b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $m = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($m).CopyFromScreen(0, 0, 0, 0, $m.Size); $m.Save((Join-Path (Resolve-Path $Shots) 'setup-live.png'))
Push 'Go'; $done = $false
foreach ($i in 1..180) { Start-Sleep 1; $go = Find 'Go'; if ($go -and $go.Current.Name -eq 'Open the app') { $done = $true; break }; $w = Find 'Wrong'; if ($w -and -not $w.Current.IsOffscreen -and $w.Current.Name) { "it says: $($w.Current.Name)"; break } }
Check 'it installs' ($done -and (Test-Path "$at\AlirewaVPN.exe") -and (Test-Path "$at\core\xray.exe"))
Check 'the choices are kept for the app' ((Test-Path $first) -and (Get-Content $first -Raw) -eq '{"lang":"en","iran":false}')
Check 'no desktop shortcut' (-not (Test-Path (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Alirewa VPN.lnk')))
$run = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').AlirewaVPN
Check 'starts with Windows' ($run -like '*AlirewaVPN.exe" --boot')
Push 'Go'
foreach ($i in 1..30) { Start-Sleep 1; if (-not (Test-Path $first)) { break } }
Check 'the app opens and reads them once' ((Get-Process AlirewaVPN -ErrorAction SilentlyContinue) -and -not (Test-Path $first))
Get-Process AlirewaVPN -ErrorAction SilentlyContinue | Stop-Process -Force
$u = Start-Process "$at\unins000.exe" '/VERYSILENT /SUPPRESSMSGBOXES' -PassThru -Wait; Start-Sleep 4
Check 'it removes cleanly' (-not (Test-Path "$at\AlirewaVPN.exe") -and -not (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').AlirewaVPN)
if ($bad) { "$bad FAILED"; exit 1 }; 'ALL PASSED'
