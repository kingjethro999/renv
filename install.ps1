<#
.SYNOPSIS
  Renv CLI installer for Windows.

.DESCRIPTION
  Downloads the latest renv binary from GitHub Releases, verifies the
  published checksum when present, installs it under %LOCALAPPDATA%\Programs\Renv,
  and adds that directory to your user PATH.

.EXAMPLE
  irm https://raw.githubusercontent.com/kingjethro999/renv/main/install.ps1 | iex
#>
$ErrorActionPreference = "Stop"

$Repo = "kingjethro999/renv"
$InstallDir = if ($env:RENV_INSTALL_DIR) { $env:RENV_INSTALL_DIR } else { Join-Path $env:LOCALAPPDATA "Programs\Renv" }

$archRaw = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant()
$arch = switch ($archRaw) {
  "x64" { "amd64" }
  "arm64" { "arm64" }
  default { throw "Unsupported architecture: $archRaw" }
}

$asset = "renv-windows-$arch.exe"
$url = "https://github.com/$Repo/releases/latest/download/$asset"
$tmp = Join-Path $env:TEMP ("renv-install-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmp | Out-Null

try {
  Write-Host "Downloading $asset from github.com/$Repo ..."
  try {
    Invoke-WebRequest -Uri $url -OutFile (Join-Path $tmp $asset) -UseBasicParsing
  } catch {
    throw "Could not download $asset. No release binary may be published yet - see https://github.com/$Repo/releases or build from source."
  }

  $checksumPath = Join-Path $tmp "$asset.sha256"
  try {
    Invoke-WebRequest -Uri "$url.sha256" -OutFile $checksumPath -UseBasicParsing
    $expected = ((Get-Content $checksumPath -Raw) -split "\s+")[0].ToLowerInvariant()
    $actual = (Get-FileHash (Join-Path $tmp $asset) -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($expected -ne $actual) { throw "Checksum mismatch (expected $expected, got $actual). Aborting." }
    Write-Host "Checksum verified."
  } catch {
    if ($_.Exception.Message -like "Checksum mismatch*") { throw }
    Write-Host "No published checksum found; skipping verification."
  }

  New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
  $dest = Join-Path $InstallDir "renv.exe"
  Move-Item -Force (Join-Path $tmp $asset) $dest

  $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
  if (($userPath -split ";") -notcontains $InstallDir) {
    [Environment]::SetEnvironmentVariable("Path", "$userPath;$InstallDir", "User")
    Write-Host "$InstallDir added to your user PATH. Restart your terminal to use it."
  }

  & $dest --version | Out-Null
  Write-Host ""
  Write-Host "renv installed to $dest"
  Write-Host "Run 'renv login' to authenticate this device."
} finally {
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
