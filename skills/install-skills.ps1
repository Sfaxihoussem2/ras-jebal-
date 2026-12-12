[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)]
  [string[]]$Include,
  [switch]$Update
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$manifestPath = Join-Path $root 'manifest.json'
$vendor = Join-Path $root 'vendor'
$manifest = Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json
$items = @($manifest.items)

New-Item -ItemType Directory -Force -Path $vendor | Out-Null
foreach ($id in $Include) {
  $item = $items | Where-Object { $_.id -eq $id }
  if (-not $item) { throw "Unknown skill id: $id. See manifest.json." }
  $target = Join-Path $vendor $item.id
  if (Test-Path (Join-Path $target '.git')) {
    if ($Update) {
      git -C $target pull --ff-only
    } else {
      Write-Host "Already present: $($item.id) (use -Update to pull)"
    }
  } else {
    git clone $item.url $target
  }
}
Write-Host "Selected skills are in $vendor"
