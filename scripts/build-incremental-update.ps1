param(
  [string]$SourceProductionCode = "",
  [string]$OutputDir = "",
  [string]$LatestPackageName = "XRayMCSM-latest-web-update.zip",
  [switch]$NoLatestCopy,
  [switch]$IncludeDaemon,
  [switch]$IncludeDaemonLib
)

$ErrorActionPreference = "Stop"

$repositoryRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($SourceProductionCode)) {
  $SourceProductionCode = Join-Path $repositoryRoot "production-code"
}
if ([string]::IsNullOrWhiteSpace($OutputDir)) {
  $OutputDir = Join-Path $repositoryRoot "update-packages"
}

function Write-Step([string]$Message) {
  Write-Host "[增量更新] $Message"
}

function Copy-RequiredFile([string]$SourceRoot, [string]$RelativePath, [string]$TargetRoot) {
  $source = Join-Path $SourceRoot $RelativePath
  if (!(Test-Path -LiteralPath $source)) {
    throw "缺少必要文件：$source"
  }
  $target = Join-Path $TargetRoot $RelativePath
  $targetDir = Split-Path -Parent $target
  if (!(Test-Path -LiteralPath $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir | Out-Null
  }
  Copy-Item -LiteralPath $source -Destination $target -Force
}

function Copy-RequiredDirectory([string]$SourceRoot, [string]$RelativePath, [string]$TargetRoot) {
  $source = Join-Path $SourceRoot $RelativePath
  if (!(Test-Path -LiteralPath $source)) {
    throw "缺少必要目录：$source"
  }
  $target = Join-Path $TargetRoot $RelativePath
  $targetParent = Split-Path -Parent $target
  if (!(Test-Path -LiteralPath $targetParent)) {
    New-Item -ItemType Directory -Path $targetParent | Out-Null
  }
  Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
}

if (!(Test-Path -LiteralPath $SourceProductionCode)) {
  throw "交付目录不存在：$SourceProductionCode"
}

if (!(Test-Path -LiteralPath $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$packageName = "XRayMCSM-update-web-$timestamp.zip"
if ($IncludeDaemon) {
  $packageName = "XRayMCSM-update-web-daemon-$timestamp.zip"
}
$packagePath = Join-Path $OutputDir $packageName
$OutputDir = (Resolve-Path -LiteralPath $OutputDir).Path
$stageRoot = Join-Path $OutputDir (".stage-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $stageRoot | Out-Null

try {
  Write-Step "准备面板端更新文件"
  Copy-RequiredFile $SourceProductionCode "web\app.js" $stageRoot
  Copy-RequiredFile $SourceProductionCode "web\app.js.map" $stageRoot
  Copy-RequiredDirectory $SourceProductionCode "web\public" $stageRoot

  if ($IncludeDaemon) {
    Write-Step "准备节点端更新文件"
    Copy-RequiredFile $SourceProductionCode "daemon\app.js" $stageRoot
    Copy-RequiredFile $SourceProductionCode "daemon\app.js.map" $stageRoot
    if ($IncludeDaemonLib) {
      Copy-RequiredDirectory $SourceProductionCode "daemon\lib" $stageRoot
    }
  }

  $manifest = [ordered]@{
    name = "XRayMCSM 增量更新包"
    createdAt = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    includeDaemon = [bool]$IncludeDaemon
    includeDaemonLib = [bool]$IncludeDaemonLib
    safeNotice = "此更新包只包含程序文件，不包含 data、logs、node_modules、node_app.exe。"
    applyScript = "scripts\apply-incremental-update.ps1"
    files = @(
      "web\app.js",
      "web\app.js.map",
      "web\public"
    )
  }
  if ($IncludeDaemon) {
    $manifest.files += @("daemon\app.js", "daemon\app.js.map")
  }
  if ($IncludeDaemonLib) {
    $manifest.files += @("daemon\lib")
  }
  $manifest | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $stageRoot "update-manifest.json") -Encoding UTF8

  $toolsDir = Join-Path $stageRoot "_update-tools"
  New-Item -ItemType Directory -Path $toolsDir | Out-Null
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot "apply-incremental-update.ps1") -Destination (Join-Path $toolsDir "apply-incremental-update.ps1") -Force
  $sourceRoot = Split-Path -Parent $PSScriptRoot
  $uiUpdater = Join-Path $sourceRoot "tools\xraymc-incremental-updater.ps1"
  $legacyUiUpdater = Join-Path $sourceRoot "tools\mcsm-incremental-updater.ps1"
  $uiLauncher = Join-Path $sourceRoot "启动XRayMCSM增量更新器.bat"
  if (!(Test-Path -LiteralPath $uiUpdater) -or !(Test-Path -LiteralPath $uiLauncher) -or !(Test-Path -LiteralPath $legacyUiUpdater)) {
    throw "缺少图形更新器文件，无法生成增量更新包。"
  }
  Copy-Item -LiteralPath $uiUpdater -Destination (Join-Path $toolsDir "xraymc-incremental-updater.ps1") -Force
  Copy-Item -LiteralPath $legacyUiUpdater -Destination (Join-Path $toolsDir "mcsm-incremental-updater.ps1") -Force
  Copy-Item -LiteralPath $uiLauncher -Destination (Join-Path $toolsDir "启动XRayMCSM增量更新器.bat") -Force
  @"
XRayMCSM 增量更新包使用说明

图形界面更新（推荐）：
1. 先停止正在运行的面板进程；如果更新包包含 daemon，也先停止节点进程。
2. 将本 zip 上传到服务器任意临时目录并解压。
3. 进入 _update-tools 目录，双击“启动XRayMCSM增量更新器.bat”。
4. 在图形界面中选择 XRayMCSM 根目录和本 zip 文件，然后点击“开始更新”。

命令行更新：
1. 先停止正在运行的面板进程；如果更新包包含 daemon，也先停止节点进程。
2. 将本 zip 上传到服务器任意临时目录。
3. 解压本 zip，进入 _update-tools 目录。
4. 执行：
   powershell -NoProfile -ExecutionPolicy Bypass -File .\apply-incremental-update.ps1 -PackagePath "更新包zip路径" -TargetProductionCode "实际production-code目录"
5. 更新完成后重启面板/节点进程，并强制刷新浏览器缓存。

安全说明：
- 此包只覆盖 update-manifest.json 中声明的程序文件。
- 不包含也不会主动覆盖 data、logs、node_modules、node_app.exe。
- 更新前会自动备份被替换的程序文件到 backup-before-update-* 目录。
"@ | Set-Content -LiteralPath (Join-Path $toolsDir "使用说明.txt") -Encoding UTF8

  if (Test-Path -LiteralPath $packagePath) {
    Remove-Item -LiteralPath $packagePath -Force
  }
  Write-Step "压缩增量更新包"
  Get-ChildItem -LiteralPath $stageRoot -Force | Compress-Archive -DestinationPath $packagePath -Force

  if (!(Test-Path -LiteralPath $packagePath)) {
    throw "增量更新包生成失败：$packagePath"
  }

  $sizeMb = [Math]::Round((Get-Item -LiteralPath $packagePath).Length / 1MB, 2)
  Write-Step "已生成：$packagePath"
  Write-Step "大小：$sizeMb MB"
  if (!$NoLatestCopy) {
    $latestPath = Join-Path $OutputDir $LatestPackageName
    Copy-Item -LiteralPath $packagePath -Destination $latestPath -Force
    Write-Step "已更新固定文件名：$latestPath"
  }
  Write-Step "上传这个 zip 到服务器即可，不需要上传整个面板目录。"
} finally {
  if (Test-Path -LiteralPath $stageRoot) {
    $resolvedStage = Get-Item -LiteralPath $stageRoot -Force
    if ($resolvedStage.Parent.FullName -ne $OutputDir -or
        $resolvedStage.Name -notmatch "^\.stage-[0-9a-f]{32}$" -or
        ($resolvedStage.Attributes -band [System.IO.FileAttributes]::ReparsePoint)) {
      throw "增量更新暂存目录异常，已跳过清理。"
    }
    Remove-Item -LiteralPath $resolvedStage.FullName -Recurse -Force
  }
}
