#requires -Version 5.1

param(
  [switch]$ValidateOnly,
  [string]$SelectedRoot = "",
  [string]$SelectedPackage = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem

[System.Windows.Forms.Application]::EnableVisualStyles()
[System.Windows.Forms.Application]::SetCompatibleTextRenderingDefault($false)

$script:UpdaterRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$script:ChildProcess = $null
$script:TempRoot = $null
$script:StdoutPath = $null
$script:StderrPath = $null
$script:StdoutOffset = 0
$script:StderrOffset = 0
$script:PollTimer = $null
$script:LogBox = $null
$script:StatusLabel = $null
$script:UpdateButton = $null
$script:RootBox = $null
$script:PackageBox = $null

function Add-Log {
  param([AllowEmptyString()][string]$Message)

  if ($null -eq $script:LogBox) { return }
  $line = "[$(Get-Date -Format 'HH:mm:ss')] $Message"
  $script:LogBox.AppendText($line + [Environment]::NewLine)
  $script:LogBox.SelectionStart = $script:LogBox.TextLength
  $script:LogBox.ScrollToCaret()
}

function Show-ErrorMessage {
  param([string]$Message)

  [void][System.Windows.Forms.MessageBox]::Show(
    $script:Form,
    $Message,
    "更新失败",
    [System.Windows.Forms.MessageBoxButtons]::OK,
    [System.Windows.Forms.MessageBoxIcon]::Error
  )
}

function Normalize-ZipPath {
  param([Parameter(Mandatory = $true)][string]$Path)

  $value = $Path.Replace("\", "/")
  if ([System.IO.Path]::IsPathRooted($value) -or $value -match '(^|/)\.\.(?:/|$)') {
    throw "增量包包含不安全路径：$Path"
  }
  $value = $value.TrimStart("/")
  if ([string]::IsNullOrWhiteSpace($value)) {
    throw "增量包包含空路径。"
  }
  return $value
}

function Assert-SafeUpdatePath {
  param([Parameter(Mandatory = $true)][string]$Path)

  if ($Path -match '(^|/)(data|logs|node_modules)(/|$)' -or $Path -match '(^|/)node_app\.exe$') {
    throw "增量包禁止覆盖运行数据或依赖文件：$Path"
  }
}

function Resolve-ProductionCode {
  param([Parameter(Mandatory = $true)][string]$SelectedPath)

  if (!(Test-Path -LiteralPath $SelectedPath -PathType Container)) {
    throw "选择的 XRayMCSM 目录不存在。"
  }

  $resolved = (Resolve-Path -LiteralPath $SelectedPath).Path.TrimEnd("\")
  $nested = Join-Path $resolved "production-code"
  if (Test-Path -LiteralPath (Join-Path $nested "web") -PathType Container) {
    return $nested
  }
  if (Test-Path -LiteralPath (Join-Path $resolved "web") -PathType Container) {
    return $resolved
  }
  throw "未找到 production-code 目录，请选择 XRayMCSM 根目录或 production-code 目录。"
}

function Read-UpdatePackage {
  param([Parameter(Mandatory = $true)][string]$PackagePath)

  if (!(Test-Path -LiteralPath $PackagePath -PathType Leaf)) {
    throw "增量包不存在。"
  }
  if ([System.IO.Path]::GetExtension($PackagePath) -ine ".zip") {
    throw "请选择 ZIP 格式的增量包。"
  }

  $zip = [System.IO.Compression.ZipFile]::OpenRead($PackagePath)
  try {
    $entries = @($zip.Entries)
    $names = @($entries | ForEach-Object { Normalize-ZipPath $_.FullName })
    foreach ($name in $names) { Assert-SafeUpdatePath $name }

    $manifestEntry = $entries | Where-Object {
      (Normalize-ZipPath $_.FullName) -eq "update-manifest.json"
    } | Select-Object -First 1
    if ($null -eq $manifestEntry) {
      throw "增量包缺少 update-manifest.json。"
    }

    $manifestStream = $manifestEntry.Open()
    try {
      $reader = New-Object System.IO.StreamReader(
        $manifestStream,
        [System.Text.Encoding]::UTF8,
        $true
      )
      try {
        $manifest = $reader.ReadToEnd() | ConvertFrom-Json
      } finally {
        $reader.Dispose()
      }
    } finally {
      $manifestStream.Dispose()
    }

    $manifestFiles = @($manifest.files)
    if ($manifestFiles.Count -eq 0) {
      throw "增量包没有声明可更新文件。"
    }
    foreach ($declared in $manifestFiles) {
      $normalized = Normalize-ZipPath ([string]$declared)
      Assert-SafeUpdatePath $normalized
      $exists = @($names | Where-Object {
        $_ -eq $normalized -or $_.StartsWith($normalized.TrimEnd("/") + "/")
      })
      if ($exists.Count -eq 0) {
        throw "增量包缺少清单声明的文件：$declared"
      }
    }

    $applyEntry = @($names | Where-Object { $_ -eq "_update-tools/apply-incremental-update.ps1" })
    if ($applyEntry.Count -eq 0) {
      throw "增量包缺少内置更新程序。"
    }

    return [pscustomobject]@{
      IncludeDaemon = [bool]$manifest.includeDaemon
      Files = $manifestFiles
      EntryCount = $names.Count
    }
  } finally {
    $zip.Dispose()
  }
}

if ($ValidateOnly) {
  try {
    $target = Resolve-ProductionCode $SelectedRoot
    $info = Read-UpdatePackage $SelectedPackage
    [pscustomobject]@{
      TargetProductionCode = $target
      IncludeDaemon = $info.IncludeDaemon
      EntryCount = $info.EntryCount
      DeclaredFileCount = @($info.Files).Count
    } | ConvertTo-Json -Compress
    exit 0
  } catch {
    Write-Error $_.Exception.Message
    exit 1
  }
}

function Get-RunningXRayMCProcess {
  param([Parameter(Mandatory = $true)][string]$ProductionCode)

  $prefix = $ProductionCode.TrimEnd("\") + "\"
  try {
    $processes = @(Get-CimInstance Win32_Process -ErrorAction Stop)
  } catch {
    Add-Log "无法读取系统进程列表，将继续执行文件锁定检查。"
    return @()
  }

  return @($processes | Where-Object {
    $path = [string]$_.ExecutablePath
    if ([string]::IsNullOrWhiteSpace($path)) { return $false }
    $path.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase)
  } | Select-Object ProcessId, Name, ExecutablePath)
}

function Quote-ProcessArgument {
  param([Parameter(Mandatory = $true)][string]$Value)

  return '"' + $Value.Replace('"', '\"') + '"'
}

function Read-ChildOutput {
  param(
    [Parameter(Mandatory = $true)][string]$Path,
    [Parameter(Mandatory = $true)][string]$Prefix,
    [Parameter(Mandatory = $true)][bool]$ErrorStream
  )

  if (!(Test-Path -LiteralPath $Path -PathType Leaf)) { return }
  try {
    $text = [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::Default)
    $offset = if ($ErrorStream) { $script:StderrOffset } else { $script:StdoutOffset }
    if ($text.Length -le $offset) { return }
    $newText = $text.Substring($offset)
    if ($ErrorStream) { $script:StderrOffset = $text.Length } else { $script:StdoutOffset = $text.Length }
    foreach ($line in ($newText -split "`r?`n")) {
      if (![string]::IsNullOrWhiteSpace($line)) { Add-Log "$Prefix$line" }
    }
  } catch {
    # 子进程写入期间文件可能暂时被占用，下一次定时器触发时重试。
  }
}

function Finish-Update {
  if ($null -eq $script:ChildProcess) { return }
  $script:PollTimer.Stop()
  try { $script:ChildProcess.WaitForExit() } catch {}
  Read-ChildOutput -Path $script:StdoutPath -Prefix "" -ErrorStream $false
  Read-ChildOutput -Path $script:StderrPath -Prefix "错误：" -ErrorStream $true

  $exitCode = $script:ChildProcess.ExitCode
  $script:ChildProcess.Dispose()
  $script:ChildProcess = $null
  if ($null -ne $script:TempRoot -and (Test-Path -LiteralPath $script:TempRoot)) {
    Remove-Item -LiteralPath $script:TempRoot -Recurse -Force -ErrorAction SilentlyContinue
  }
  $script:TempRoot = $null
  $script:UpdateButton.Enabled = $true
  $script:StatusLabel.Text = if ($exitCode -eq 0) { "更新完成，请重启面板和节点。" } else { "更新失败，请查看日志。" }
  if ($exitCode -eq 0) {
    [void][System.Windows.Forms.MessageBox]::Show(
      $script:Form,
      "更新已完成。`r`n`r`n请重启面板和 daemon 节点，然后使用 Ctrl + F5 强制刷新浏览器。`r`n`r`n旧程序文件已备份到 production-code 下的 backup-before-update-* 目录。",
      "更新完成",
      [System.Windows.Forms.MessageBoxButtons]::OK,
      [System.Windows.Forms.MessageBoxIcon]::Information
    )
  } else {
    Show-ErrorMessage "更新程序返回失败，请检查日志中的具体原因。"
  }
}

function Start-Update {
  if ($null -ne $script:ChildProcess) { return }
  $root = $script:RootBox.Text.Trim()
  $package = $script:PackageBox.Text.Trim()

  try {
    $productionCode = Resolve-ProductionCode $root
    $packageInfo = Read-UpdatePackage $package
    $running = @(Get-RunningXRayMCProcess $productionCode)
    if ($running.Count -gt 0) {
      $details = ($running | ForEach-Object { "PID $($_.ProcessId) $($_.Name)" }) -join "、"
      [void][System.Windows.Forms.MessageBox]::Show(
        $script:Form,
        "检测到 XRayMCSM 进程仍在运行：$details`r`n`r`n请先正常停止面板和 daemon，再重新执行更新。为避免数据损坏，更新器不会强制终止进程。",
        "无法开始更新",
        [System.Windows.Forms.MessageBoxButtons]::OK,
        [System.Windows.Forms.MessageBoxIcon]::Warning
      )
      return
    }

    $daemonText = if ($packageInfo.IncludeDaemon) { "包含 daemon 节点程序" } else { "仅包含面板程序" }
    $confirmText = "即将更新：`r`n$productionCode`r`n`r`n增量包：$package`r`n内容：$daemonText`r`n`r`n只覆盖清单声明的程序文件，不会删除 data、logs、node_modules。`r`n更新前会自动备份被覆盖的程序文件。`r`n`r`n确定开始更新吗？"
    $confirm = [System.Windows.Forms.MessageBox]::Show(
      $script:Form,
      $confirmText,
      "确认增量更新",
      [System.Windows.Forms.MessageBoxButtons]::YesNo,
      [System.Windows.Forms.MessageBoxIcon]::Question
    )
    if ($confirm -ne [System.Windows.Forms.DialogResult]::Yes) { return }

    $script:UpdateButton.Enabled = $false
    $script:StatusLabel.Text = "正在更新，请勿关闭窗口……"
    Add-Log "已通过目录和增量包安全校验，共 $($packageInfo.EntryCount) 个压缩条目。"
    Add-Log "目标目录：$productionCode"
    Add-Log "正在准备内置更新程序……"

    $script:TempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("xraymc-updater-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $script:TempRoot -Force | Out-Null
    Expand-Archive -LiteralPath $package -DestinationPath $script:TempRoot -Force
    $applyScript = Join-Path $script:TempRoot "_update-tools\apply-incremental-update.ps1"
    if (!(Test-Path -LiteralPath $applyScript -PathType Leaf)) {
      throw "解压后找不到内置更新程序。"
    }

    $script:StdoutPath = Join-Path $script:TempRoot "update.stdout.log"
    $script:StderrPath = Join-Path $script:TempRoot "update.stderr.log"
    $script:StdoutOffset = 0
    $script:StderrOffset = 0
    $arguments = @(
      "-NoProfile",
      "-ExecutionPolicy", "Bypass",
      "-File", (Quote-ProcessArgument $applyScript),
      "-PackagePath", (Quote-ProcessArgument $package),
      "-TargetProductionCode", (Quote-ProcessArgument $productionCode)
    ) -join " "
    $script:ChildProcess = Start-Process -FilePath "powershell.exe" -ArgumentList $arguments -WorkingDirectory $productionCode -WindowStyle Hidden -RedirectStandardOutput $script:StdoutPath -RedirectStandardError $script:StderrPath -PassThru
    Add-Log "更新程序已启动。"
    $script:PollTimer.Start()
  } catch {
    if ($null -ne $script:TempRoot -and (Test-Path -LiteralPath $script:TempRoot)) {
      Remove-Item -LiteralPath $script:TempRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
    $script:TempRoot = $null
    $script:UpdateButton.Enabled = $true
    $script:StatusLabel.Text = "等待开始更新"
    Add-Log "校验或启动失败：$($_.Exception.Message)"
    Show-ErrorMessage $_.Exception.Message
  }
}

$script:Form = New-Object System.Windows.Forms.Form
$script:Form.Text = "XRayMCSM 增量更新器"
$script:Form.StartPosition = "CenterScreen"
$script:Form.ClientSize = New-Object System.Drawing.Size(780, 590)
$script:Form.MinimumSize = New-Object System.Drawing.Size(780, 590)
$script:Form.MaximizeBox = $false
$script:Form.Font = New-Object System.Drawing.Font("Microsoft YaHei UI", 9)

$title = New-Object System.Windows.Forms.Label
$title.Text = "XRayMCSM 增量更新器"
$title.Location = New-Object System.Drawing.Point(24, 20)
$title.AutoSize = $true
$title.Font = New-Object System.Drawing.Font("Microsoft YaHei UI", 16, [System.Drawing.FontStyle]::Bold)
$script:Form.Controls.Add($title)

$description = New-Object System.Windows.Forms.Label
$description.Text = "选择 XRayMCSM 目录和增量包，安全更新程序文件并保留运行数据。"
$description.Location = New-Object System.Drawing.Point(26, 55)
$description.AutoSize = $true
$description.ForeColor = [System.Drawing.Color]::DimGray
$script:Form.Controls.Add($description)

$rootLabel = New-Object System.Windows.Forms.Label
$rootLabel.Text = "XRayMCSM 目录："
$rootLabel.Location = New-Object System.Drawing.Point(28, 99)
$rootLabel.AutoSize = $true
$script:Form.Controls.Add($rootLabel)

$script:RootBox = New-Object System.Windows.Forms.TextBox
$script:RootBox.Location = New-Object System.Drawing.Point(116, 95)
$script:RootBox.Size = New-Object System.Drawing.Size(540, 27)
$script:RootBox.Anchor = "Top, Left, Right"
$script:Form.Controls.Add($script:RootBox)

$rootButton = New-Object System.Windows.Forms.Button
$rootButton.Text = "选择目录"
$rootButton.Location = New-Object System.Drawing.Point(665, 94)
$rootButton.Size = New-Object System.Drawing.Size(90, 29)
$rootButton.Anchor = "Top, Right"
$rootButton.Add_Click({
  $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
  $dialog.Description = "请选择 XRayMCSM 根目录或 production-code 目录"
  $dialog.ShowNewFolderButton = $false
  if ($dialog.ShowDialog($script:Form) -eq [System.Windows.Forms.DialogResult]::OK) {
    $script:RootBox.Text = $dialog.SelectedPath
  }
})
$script:Form.Controls.Add($rootButton)

$packageLabel = New-Object System.Windows.Forms.Label
$packageLabel.Text = "增量包："
$packageLabel.Location = New-Object System.Drawing.Point(28, 143)
$packageLabel.AutoSize = $true
$script:Form.Controls.Add($packageLabel)

$script:PackageBox = New-Object System.Windows.Forms.TextBox
$script:PackageBox.Location = New-Object System.Drawing.Point(116, 139)
$script:PackageBox.Size = New-Object System.Drawing.Size(540, 27)
$script:PackageBox.Anchor = "Top, Left, Right"
$script:Form.Controls.Add($script:PackageBox)

$packageButton = New-Object System.Windows.Forms.Button
$packageButton.Text = "选择文件"
$packageButton.Location = New-Object System.Drawing.Point(665, 138)
$packageButton.Size = New-Object System.Drawing.Size(90, 29)
$packageButton.Anchor = "Top, Right"
$packageButton.Add_Click({
  $dialog = New-Object System.Windows.Forms.OpenFileDialog
  $dialog.Title = "请选择 XRayMCSM 增量更新包"
  $dialog.Filter = "XRayMCSM 增量包 (*.zip)|*.zip|所有文件 (*.*)|*.*"
  $dialog.CheckFileExists = $true
  if ($dialog.ShowDialog($script:Form) -eq [System.Windows.Forms.DialogResult]::OK) {
    $script:PackageBox.Text = $dialog.FileName
  }
})
$script:Form.Controls.Add($packageButton)

$notice = New-Object System.Windows.Forms.Label
$notice.Text = "安全说明：不会删除或覆盖 data、logs、node_modules、node_app.exe；更新前自动备份被替换的程序文件。"
$notice.Location = New-Object System.Drawing.Point(28, 181)
$notice.Size = New-Object System.Drawing.Size(727, 40)
$notice.ForeColor = [System.Drawing.Color]::DarkGreen
$script:Form.Controls.Add($notice)

$script:StatusLabel = New-Object System.Windows.Forms.Label
$script:StatusLabel.Text = "等待开始更新"
$script:StatusLabel.Location = New-Object System.Drawing.Point(28, 230)
$script:StatusLabel.AutoSize = $true
$script:StatusLabel.Font = New-Object System.Drawing.Font("Microsoft YaHei UI", 9, [System.Drawing.FontStyle]::Bold)
$script:Form.Controls.Add($script:StatusLabel)

$script:LogBox = New-Object System.Windows.Forms.TextBox
$script:LogBox.Location = New-Object System.Drawing.Point(28, 258)
$script:LogBox.Size = New-Object System.Drawing.Size(727, 250)
$script:LogBox.Multiline = $true
$script:LogBox.ScrollBars = "Vertical"
$script:LogBox.ReadOnly = $true
$script:LogBox.BackColor = [System.Drawing.Color]::White
$script:LogBox.Font = New-Object System.Drawing.Font("Consolas", 9)
$script:LogBox.Anchor = "Top, Bottom, Left, Right"
$script:Form.Controls.Add($script:LogBox)

$script:UpdateButton = New-Object System.Windows.Forms.Button
$script:UpdateButton.Text = "开始更新"
$script:UpdateButton.Location = New-Object System.Drawing.Point(560, 525)
$script:UpdateButton.Size = New-Object System.Drawing.Size(95, 34)
$script:UpdateButton.Anchor = "Bottom, Right"
$script:UpdateButton.Add_Click({ Start-Update })
$script:Form.Controls.Add($script:UpdateButton)

$closeButton = New-Object System.Windows.Forms.Button
$closeButton.Text = "关闭"
$closeButton.Location = New-Object System.Drawing.Point(660, 525)
$closeButton.Size = New-Object System.Drawing.Size(95, 34)
$closeButton.Anchor = "Bottom, Right"
$closeButton.Add_Click({ $script:Form.Close() })
$script:Form.Controls.Add($closeButton)

$script:PollTimer = New-Object System.Windows.Forms.Timer
$script:PollTimer.Interval = 250
$script:PollTimer.Add_Tick({
  if ($null -eq $script:ChildProcess) { return }
  Read-ChildOutput -Path $script:StdoutPath -Prefix "" -ErrorStream $false
  Read-ChildOutput -Path $script:StderrPath -Prefix "错误：" -ErrorStream $true
  if ($script:ChildProcess.HasExited) { Finish-Update }
})

$script:Form.Add_FormClosing({
  if ($null -ne $script:ChildProcess -and !$script:ChildProcess.HasExited) {
    [void][System.Windows.Forms.MessageBox]::Show(
      $script:Form,
      "更新仍在进行，完成前不能关闭窗口。",
      "请稍候",
      [System.Windows.Forms.MessageBoxButtons]::OK,
      [System.Windows.Forms.MessageBoxIcon]::Information
    )
    $_.Cancel = $true
  }
})

Add-Log "请选择 XRayMCSM 目录和增量 ZIP 文件。"
[System.Windows.Forms.Application]::Run($script:Form)
