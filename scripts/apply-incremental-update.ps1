param(
  [Parameter(Mandatory = $true)]
  [string]$PackagePath,

  [string]$TargetProductionCode = ".",

  [string]$BackupDir = ""
)

$ErrorActionPreference = "Stop"

function Write-Step([string]$Message) {
  Write-Host "[应用更新] $Message"
}

function Assert-SafeRelativePath([string]$RelativePath) {
  if ([string]::IsNullOrWhiteSpace($RelativePath)) {
    throw "发现空路径，已停止更新。"
  }
  if ([System.IO.Path]::IsPathRooted($RelativePath) -or $RelativePath.Contains("..")) {
    throw "发现不安全路径：$RelativePath"
  }
}

function Backup-IfExists([string]$TargetRoot, [string]$RelativePath, [string]$BackupRoot) {
  Assert-SafeRelativePath $RelativePath
  $target = Join-Path $TargetRoot $RelativePath
  if (!(Test-Path -LiteralPath $target)) {
    return
  }
  $backupTarget = Join-Path $BackupRoot $RelativePath
  $backupParent = Split-Path -Parent $backupTarget
  if (!(Test-Path -LiteralPath $backupParent)) {
    New-Item -ItemType Directory -Path $backupParent | Out-Null
  }
  Copy-Item -LiteralPath $target -Destination $backupTarget -Recurse -Force
}

function Copy-UpdateItem([string]$StageRoot, [string]$RelativePath, [string]$TargetRoot) {
  Assert-SafeRelativePath $RelativePath
  $source = Join-Path $StageRoot $RelativePath
  if (!(Test-Path -LiteralPath $source)) {
    return
  }
  $target = Join-Path $TargetRoot $RelativePath
  $targetParent = Split-Path -Parent $target
  if (!(Test-Path -LiteralPath $targetParent)) {
    New-Item -ItemType Directory -Path $targetParent | Out-Null
  }
  if ((Get-Item -LiteralPath $source).PSIsContainer) {
    if (Test-Path -LiteralPath $target) {
      Remove-Item -LiteralPath $target -Recurse -Force
    }
    Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
  } else {
    Copy-Item -LiteralPath $source -Destination $target -Force
  }
}

if (!(Test-Path -LiteralPath $PackagePath)) {
  throw "更新包不存在：$PackagePath"
}

$targetRoot = (Resolve-Path -LiteralPath $TargetProductionCode).Path
if (!(Test-Path -LiteralPath (Join-Path $targetRoot "web"))) {
  throw "目标目录不像 production-code：缺少 web 目录。当前目标：$targetRoot"
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
if ([string]::IsNullOrWhiteSpace($BackupDir)) {
  $BackupDir = Join-Path $targetRoot "backup-before-update-$timestamp"
}

$stageRoot = Join-Path ([System.IO.Path]::GetTempPath()) "xraymc-update-$timestamp"
if (Test-Path -LiteralPath $stageRoot) {
  Remove-Item -LiteralPath $stageRoot -Recurse -Force
}
New-Item -ItemType Directory -Path $stageRoot | Out-Null

try {
  Write-Step "解压更新包：$PackagePath"
  Expand-Archive -LiteralPath $PackagePath -DestinationPath $stageRoot -Force

  $manifestPath = Join-Path $stageRoot "update-manifest.json"
  if (!(Test-Path -LiteralPath $manifestPath)) {
    throw "更新包缺少 update-manifest.json，已停止。"
  }
  $manifest = Get-Content -LiteralPath $manifestPath -Encoding UTF8 | ConvertFrom-Json
  $files = @($manifest.files)
  if ($files.Count -eq 0) {
    throw "更新包没有声明任何更新文件，已停止。"
  }

  Write-Step "备份旧程序文件：$BackupDir"
  if (!(Test-Path -LiteralPath $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir | Out-Null
  }
  foreach ($relativePath in $files) {
    Backup-IfExists $targetRoot ([string]$relativePath) $BackupDir
  }

  Write-Step "覆盖程序文件"
  foreach ($relativePath in $files) {
    Copy-UpdateItem $stageRoot ([string]$relativePath) $targetRoot
  }

  Write-Step "更新完成。请重启面板/节点进程，并强制刷新浏览器缓存。"
  Write-Step "数据目录 data 和日志目录 logs 未被修改。"
} finally {
  if (Test-Path -LiteralPath $stageRoot) {
    Remove-Item -LiteralPath $stageRoot -Recurse -Force
  }
}
