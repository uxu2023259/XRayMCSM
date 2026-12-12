param(
  [switch]$ValidateOnly,
  [string]$SelectedRoot = "",
  [string]$SelectedPackage = ""
)

$updater = Join-Path $PSScriptRoot "xraymc-incremental-updater.ps1"
if (!(Test-Path -LiteralPath $updater -PathType Leaf)) {
  throw "XRayMCSM 增量更新器文件不存在。"
}
& $updater @PSBoundParameters
