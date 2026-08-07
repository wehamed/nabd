param(
    [string]$OutputPath = "$env:USERPROFILE\Desktop\SecurityReport",
    [switch]$IncludeBrowserExtensions,
    [switch]$Quiet
)

$ReportTime = Get-Date -Format "yyyy-MM-dd_HH-mm"
$OutputDir = "$OutputPath-$ReportTime"
$null = New-Item -ItemType Directory -Path $OutputDir -Force

$HTMLRows = @()
$CSVData = @()
$AlertCount = @{ High = 0; Medium = 0; Low = 0 }

function Write-Log {
    param([string]$Message)
    if (-not $Quiet) { Write-Host $Message }
}

function Add-Alert {
    param([string]$Level, [string]$Category, [string]$Detail, [string]$Recommendation, [PSObject]$RawObject)
    $script:AlertCount[$Level]++
    $Color = @{ High = "danger"; Medium = "warning"; Low = "info" }[$Level]
    $IconText = @{ High = "[!]"; Medium = "[?]"; Low = "[i]" }[$Level]
    $script:HTMLRows += @"
<tr class="$Color">
    <td><span class="badge $Color">$IconText $Level</span></td>
    <td>$Category</td>
    <td>$Detail</td>
    <td>$Recommendation</td>
</tr>
"@
    if ($RawObject) {
        $script:CSVData += $RawObject | Select-Object @{N='Level';E={$Level}}, @{N='Category';E={$Category}}, @{N='Detail';E={$Detail}}, *
    }
}

function Test-SuspiciousPath {
    param([string]$Path)
    $SuspiciousDirs = @('TEMP', 'TMP', 'AppData', 'Temp', 'Downloads', 'Desktop', 'Local\Temp', 'Roaming')
    $result = $false
    foreach ($dir in $SuspiciousDirs) {
        if ($Path -and $Path.ToUpper() -like "*$dir*") { $result = $true; break }
    }
    return $result
}

# ──────────────────────────────────────────────
# 1. PROCESSES
# ──────────────────────────────────────────────
Write-Log "[*] Scanning processes..."
$Procs = Get-Process -IncludeUserName | Where-Object { $_.UserName }
$SuspiciousProcessNames = @('powershell', 'pwsh', 'cmd', 'wscript', 'cscript', 'mshta', 'rundll32', 'regsvr32', 'certutil', 'bitsadmin', 'csc', 'msbuild', 'installutil')
$SuspiciousParents = Get-Process | Where-Object { $_.Name -in $SuspiciousProcessNames -and $_.Parent -ne $null }

$Procs | ForEach-Object {
    $p = $_
    $path = $p.Path
    $isSuspiciousPath = Test-SuspiciousPath -Path $path
    $isSuspiciousName = $_.Name -in $SuspiciousProcessNames
    $unsigned = $false
    try {
        $unsigned = -not (Get-AuthenticodeSignature -FilePath $path -ErrorAction Stop).Status -eq "Valid"
    } catch { $unsigned = $true }

    if ($isSuspiciousName) {
        Add-Alert -Level "High" -Category "Process" -Detail "$($_.Name).exe (PID: $($_.Id)) run by $($_.UserName)`nPath: $path" -Recommendation "Investigate this process immediately. Suspicious system utility running." -RawObject $p
    }
    if ($isSuspiciousPath -and $isSuspiciousName) {
        Add-Alert -Level "High" -Category "Process" -Detail "$($_.Name).exe running from non-standard path: $path" -Recommendation "This is a common malware technique. Investigate and terminate if malicious." -RawObject $p
    }
}

$NetConnections = @()
try { $NetConnections = Get-NetTCPConnection -State Established -ErrorAction Stop } catch { }

$NetConnections | ForEach-Object {
    $conn = $_
    $proc = $Procs | Where-Object { $_.Id -eq $conn.OwningProcess } | Select-Object -First 1
    if ($proc) {
        $path = $proc.Path
        $isSuspiciousPath = Test-SuspiciousPath -Path $path
        if ($isSuspiciousPath) {
            Add-Alert -Level "High" -Category "Network" -Detail "Process $($proc.Name) (PID: $($proc.Id)) established connection to $($conn.RemoteAddress):$($conn.RemotePort)`nPath: $path" -Recommendation "Suspicious network connection from non-standard path. Check with EDR." -RawObject $conn
        }
    }
}

# ──────────────────────────────────────────────
# 2. SERVICES
# ──────────────────────────────────────────────
Write-Log "[*] Scanning services..."
$Services = Get-CimInstance -ClassName Win32_Service -Property Name, DisplayName, PathName, StartName, State, StartMode, Description
$Services | Where-Object { $_.PathName } | ForEach-Object {
    $svc = $_
    $path = ($svc.PathName -replace '"', '').Split(' ')[0]
    $isSuspiciousPath = Test-SuspiciousPath -Path $path
    if ($isSuspiciousPath) {
        Add-Alert -Level "High" -Category "Service" -Detail "Service '$($svc.Name)' running from suspicious path: $($svc.PathName)`nUser: $($svc.StartName)" -Recommendation "Check if this service is legitimate. Malware often installs as a service in Temp." -RawObject $svc
    }
    if ($svc.StartName -ne 'LocalSystem' -and $svc.StartName -ne 'NT AUTHORITY\SYSTEM' -and $svc.State -eq 'Running') {
        Add-Alert -Level "Medium" -Category "Service" -Detail "Service '$($svc.Name)' running as $($svc.StartName) (not SYSTEM)" -Recommendation "Verify this service account is intended." -RawObject $svc
    }
}

# ──────────────────────────────────────────────
# 3. SCHEDULED TASKS
# ──────────────────────────────────────────────
Write-Log "[*] Scanning scheduled tasks..."
$Tasks = Get-ScheduledTask -ErrorAction SilentlyContinue | Where-Object { $_.State -ne 'Disabled' }
$Tasks | ForEach-Object {
    $task = $_
    $actions = $task.Actions | Where-Object { $_.CimClass.CimClassName -eq 'MSFT_TaskExecAction' }
    $actions | ForEach-Object {
        $actionPath = $_.Execute
        $isSuspiciousPath = Test-SuspiciousPath -Path $actionPath
        if ($isSuspiciousPath) {
            Add-Alert -Level "High" -Category "Scheduled Task" -Detail "Task '$($task.TaskName)' runs: $actionPath $($_.Arguments)" -Recommendation "Scheduled task running from user directory. Check if legitimate." -RawObject $task
        }
    }
    $triggers = $task.Triggers | Where-Object { $_.Repetition.Interval -and $_.Repetition.Interval -like 'PT*M' }
    if ($triggers) {
        Add-Alert -Level "Medium" -Category "Scheduled Task" -Detail "Task '$($task.TaskName)' repeats every $($triggers[0].Repetition.Interval)" -Recommendation "Frequent repeating tasks could indicate persistence mechanism." -RawObject $task
    }
}

# ──────────────────────────────────────────────
# 4. STARTUP PROGRAMS
# ──────────────────────────────────────────────
Write-Log "[*] Scanning startup programs..."
$StartupPaths = @(
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\RunOnce',
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run',
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce',
    'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run',
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce\Setup'
)
$StartupPaths | ForEach-Object {
    $regPath = $_
    if (Test-Path $regPath) {
        Get-ItemProperty -Path $regPath -ErrorAction SilentlyContinue | Select-Object -Property * -ExcludeProperty PSPath, PSParentPath, PSChildName, PSDrive, PSProvider | Get-Member -MemberType NoteProperty | ForEach-Object {
            $name = $_.Name
            $value = (Get-ItemProperty -Path $regPath -Name $name -ErrorAction SilentlyContinue).$name
            $isSuspiciousPath = Test-SuspiciousPath -Path $value
            if ($isSuspiciousPath) {
                Add-Alert -Level "High" -Category "Startup" -Detail "$regPath\$name = $value" -Recommendation "Startup entry from suspicious path. Review immediately." -RawObject @{ Path = $regPath; Name = $name; Value = $value }
            }
        }
    }
}

$StartupFolder = "$env:AppData\Microsoft\Windows\Start Menu\Programs\Startup"
if (Test-Path $StartupFolder) {
    Get-ChildItem -Path $StartupFolder -File | ForEach-Object {
        Add-Alert -Level "Medium" -Category "Startup" -Detail "Startup folder item: $($_.Name) at $($_.FullName)" -Recommendation "Review startup folder items." -RawObject $_
    }
}

# ──────────────────────────────────────────────
# 5. SUSPICIOUS FILES
# ──────────────────────────────────────────────
Write-Log "[*] Scanning for suspicious files..."
$SuspiciousExtensions = @('*.exe', '*.ps1', '*.vbs', '*.js', '*.jse', '*.vbe', '*.wsf', '*.wsh', '*.scr', '*.pif', '*.bat', '*.cmd', '*.com', '*.cpl', '*.msi', '*.msp', '*.hta')
$ScanDirs = @(
    "$env:TEMP",
    "$env:LOCALAPPDATA\Temp",
    "$env:APPDATA",
    "$env:LOCALAPPDATA",
    "$env:USERPROFILE\Downloads"
)
$ScanDirs | Where-Object { Test-Path $_ } | ForEach-Object {
    $dir = $_
    foreach ($ext in $SuspiciousExtensions) {
        $files = Get-ChildItem -Path $dir -Filter $ext -Depth 1 -File -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt (Get-Date).AddDays(-7) }
        $files | ForEach-Object {
            Add-Alert -Level "Medium" -Category "Suspicious File" -Detail "$($_.FullName) (modified: $($_.LastWriteTime))" -Recommendation "Recent suspicious file in user directory. Scan with antivirus." -RawObject $_
        }
    }
}

# ──────────────────────────────────────────────
# 6. WINDOWS DEFENDER STATUS
# ──────────────────────────────────────────────
Write-Log "[*] Checking Windows Defender status..."
try {
    $Defender = Get-MpComputerStatus -ErrorAction Stop
    if (-not $Defender.RealTimeProtectionEnabled) {
        Add-Alert -Level "High" -Category "Defender" -Detail "Real-time protection is DISABLED" -Recommendation "Enable real-time protection immediately." -RawObject $Defender
    }
    if (-not $Defender.AntispywareEnabled) {
        Add-Alert -Level "High" -Category "Defender" -Detail "Antispyware is DISABLED" -Recommendation "Enable antispyware." -RawObject $Defender
    }
    $LastScan = if ($Defender.LastQuickScanDateTime) { $Defender.LastQuickScanDateTime } else { $Defender.LastFullScanDateTime }
    if ($LastScan -and $LastScan -lt (Get-Date).AddDays(-7)) {
        Add-Alert -Level "Medium" -Category "Defender" -Detail "Last scan was $($LastScan)" -Recommendation "Run a quick scan. Device hasn't been scanned in over a week." -RawObject $Defender
    }
    if ($Defender.AMProductVersion -lt "4.18") {
        Add-Alert -Level "Low" -Category "Defender" -Detail "Defender version: $($Defender.AMProductVersion)" -Recommendation "Update Windows Defender definitions." -RawObject $Defender
    }
} catch {
    Add-Alert -Level "High" -Category "Defender" -Detail "Cannot read Defender status" -Recommendation "Windows Defender may be disabled or unavailable." -RawObject $_
}

# ──────────────────────────────────────────────
# 7. BROWSER EXTENSIONS (Optional)
# ──────────────────────────────────────────────
if ($IncludeBrowserExtensions) {
    Write-Log "[*] Checking browser extensions..."
    $EdgeExtPath = "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\Extensions"
    $ChromeExtPath = "$env:LOCALAPPDATA\Google\Chrome\User Data\Default\Extensions"
    @($EdgeExtPath, $ChromeExtPath) | Where-Object { Test-Path $_ } | ForEach-Object {
        $browser = if ($_ -like '*Edge*') { 'Edge' } else { 'Chrome' }
        $extFolders = Get-ChildItem -Path $_ -Directory -ErrorAction SilentlyContinue
        $extFolders | ForEach-Object {
            $manifest = Get-ChildItem -Path $_.FullName -Recurse -Filter 'manifest.json' -File -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($manifest) {
                $content = Get-Content -Path $manifest.FullName -Raw | ConvertFrom-Json -ErrorAction SilentlyContinue
                if ($content) {
                    Add-Alert -Level "Low" -Category "Browser Extension" -Detail "$browser extension installed: $($content.name) v$($content.version)" -Recommendation "Review if this extension is needed." -RawObject $content
                }
            }
        }
    }
}

# ──────────────────────────────────────────────
# 8. SUSPICIOUS USER ACCOUNTS
# ──────────────────────────────────────────────
Write-Log "[*] Checking user accounts..."
try {
    $LocalUsers = Get-LocalUser -ErrorAction Stop
    $AdminUsers = $LocalUsers | Where-Object { $_.Enabled -and ($_.PrincipalSource -eq 'Local') }
    $AdminUsers | ForEach-Object {
        $isAdmin = $false
        try { $isAdmin = (net localgroup Administrators | Select-String -Pattern "^$($_.Name)$").Count -gt 0 } catch { }
        if ($isAdmin -and $_.LastLogon -eq $null) {
            Add-Alert -Level "Medium" -Category "User Account" -Detail "Local admin '$($_.Name)' has never logged in" -Recommendation "Remove unused admin accounts." -RawObject $_
        }
    }
} catch {
    Write-Log "[!] Cannot check local users (might not be admin)"
}

# ──────────────────────────────────────────────
# GENERATE HTML REPORT
# ──────────────────────────────────────────────
Write-Log "[*] Generating report..."
$TotalAlerts = $AlertCount.High + $AlertCount.Medium + $AlertCount.Low
$SeverityScore = ($AlertCount.High * 10) + ($AlertCount.Medium * 5) + ($AlertCount.Low * 1)
$ScoreColor = if ($SeverityScore -ge 30) { "danger" } elseif ($SeverityScore -ge 10) { "warning" } else { "success" }

$HTML = @"
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Security Collector Report - $ReportTime</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f7fa; color: #1a1a2e; padding: 30px; }
        .container { max-width: 1400px; margin: 0 auto; }
        h1 { font-size: 28px; margin-bottom: 5px; }
        .subtitle { color: #666; margin-bottom: 25px; font-size: 14px; }
        .score-card { background: #fff; border-radius: 12px; padding: 25px; margin-bottom: 25px; box-shadow: 0 2px 8px rgba(0,0,0,.08); display: flex; gap: 40px; align-items: center; }
        .score { font-size: 48px; font-weight: 700; }
        .score.success { color: #2ecc71; } .score.warning { color: #f39c12; } .score.danger { color: #e74c3c; }
        .stats { display: flex; gap: 20px; }
        .stat { text-align: center; padding: 0 15px; border-right: 1px solid #eee; }
        .stat:last-child { border-right: none; }
        .stat-value { font-size: 28px; font-weight: 700; }
        .stat-label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: .5px; }
        .stat.High .stat-value { color: #e74c3c; }
        .stat.Medium .stat-value { color: #f39c12; }
        .stat.Low .stat-value { color: #3498db; }
        table { width: 100%; border-collapse: separate; border-spacing: 0; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
        th { background: #1a1a2e; color: #fff; padding: 14px 16px; text-align: left; font-size: 13px; text-transform: uppercase; letter-spacing: .5px; }
        td { padding: 14px 16px; border-bottom: 1px solid #f0f0f0; font-size: 13px; vertical-align: top; }
        tr:last-child td { border-bottom: none; }
        .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; white-space: nowrap; }
        .badge.danger { background: #fde8e8; color: #e74c3c; }
        .badge.warning { background: #fef3e2; color: #f39c12; }
        .badge.info { background: #e8f4fd; color: #3498db; }
        tr.danger td:first-child { border-left: 4px solid #e74c3c; }
        tr.warning td:first-child { border-left: 4px solid #f39c12; }
        tr.info td:first-child { border-left: 4px solid #3498db; }
        .recommendation { font-size: 12px; color: #555; max-width: 300px; }
        .footer { margin-top: 20px; text-align: center; color: #999; font-size: 12px; }
        .empty { text-align: center; padding: 40px; color: #888; font-size: 16px; }
        .filter-bar { margin-bottom: 15px; }
        .filter-bar button { padding: 6px 16px; border: 2px solid #ddd; border-radius: 20px; background: #fff; cursor: pointer; font-size: 13px; margin-right: 6px; }
        .filter-bar button.active { border-color: #1a1a2e; background: #1a1a2e; color: #fff; }
        .toggle-csv { float: right; padding: 6px 16px; border: 2px solid #ddd; border-radius: 20px; background: #fff; cursor: pointer; font-size: 13px; text-decoration: none; color: #333; }
    </style>
</head>
<body>
<div class="container">
    <h1>[ SHIELD ] Security Collector Report</h1>
    <p class="subtitle">Generated: $ReportTime | Computer: $env:COMPUTERNAME | User: $env:USERNAME</p>

    <div class="score-card">
        <div>
            <div class="score $ScoreColor">$SeverityScore</div>
            <div style="font-size:13px;color:#888;">Severity Score</div>
        </div>
        <div class="stats">
            <div class="stat High"><div class="stat-value">$($AlertCount.High)</div><div class="stat-label">High</div></div>
            <div class="stat Medium"><div class="stat-value">$($AlertCount.Medium)</div><div class="stat-label">Medium</div></div>
            <div class="stat Low"><div class="stat-value">$($AlertCount.Low)</div><div class="stat-label">Low</div></div>
            <div class="stat"><div class="stat-value">$TotalAlerts</div><div class="stat-label">Total</div></div>
        </div>
        <a href="#" class="toggle-csv" onclick="downloadCSV()">⬇ Export CSV</a>
    </div>

    <div class="filter-bar">
        <button class="active" data-filter="all" onclick="filterTable('all',this)">All ($TotalAlerts)</button>
        <button data-filter="danger" onclick="filterTable('danger',this)">[!] High ($($AlertCount.High))</button>
        <button data-filter="warning" onclick="filterTable('warning',this)">[?] Medium ($($AlertCount.Medium))</button>
        <button data-filter="info" onclick="filterTable('info',this)">[i] Low ($($AlertCount.Low))</button>
    </div>

    <table id="alertTable">
        <thead><tr><th>Level</th><th>Category</th><th>Detail</th><th>Recommendation</th></tr></thead>
        <tbody>
            $(if ($HTMLRows.Count -eq 0) { '<tr><td colspan="4" class="empty">[OK] No suspicious items found</td></tr>' } else { $HTMLRows -join "`n" })
        </tbody>
    </table>

    <div class="footer">Security Collector v1.0 — Run with PowerShell as Administrator for full results</div>
</div>

<script>
function filterTable(level, btn) {
    document.querySelectorAll('.filter-bar button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('#alertTable tbody tr').forEach(r => {
        if (level === 'all') { r.style.display = ''; return; }
        r.style.display = r.classList.contains(level) ? '' : 'none';
    });
}
function downloadCSV() {
    let csv = "Level,Category,Detail,Recommendation\n";
    document.querySelectorAll('#alertTable tbody tr').forEach(r => {
        if (r.querySelector('td')) {
            let cells = r.querySelectorAll('td');
            csv += '"' + cells[0].innerText.replace(/"/g,'""') + '","' + cells[1].innerText.replace(/"/g,'""') + '","' + cells[2].innerText.replace(/"/g,'""') + '","' + cells[3].innerText.replace(/"/g,'""') + '"\n';
        }
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'SecurityReport_$ReportTime.csv'; a.click();
    URL.revokeObjectURL(url);
}
</script>
</body>
</html>
"@

$HTMLPath = "$OutputDir\report.html"
$HTML | Out-File -FilePath $HTMLPath -Encoding UTF8
Write-Log "[+] HTML report: $HTMLPath"

if ($CSVData.Count -gt 0) {
    $CSVPath = "$OutputDir\alerts.csv"
    $CSVData | Export-Csv -Path $CSVPath -NoTypeInformation -Encoding UTF8
    Write-Log "[+] CSV data: $CSVPath"
}

Write-Log ""
Write-Log "═══════════════════════════════════════"
Write-Log "  Scan Complete!"
Write-Log "  High:   $($AlertCount.High)"
Write-Log "  Medium: $($AlertCount.Medium)"
Write-Log "  Low:    $($AlertCount.Low)"
Write-Log "  Report: $HTMLPath"
Write-Log "═══════════════════════════════════════"
