# setup-maia.ps1
# Downloads Maia-3 5M (fp16 ONNX, ~10.8 MB) and installs ONNX Runtime Web WASM assets locally
# so Local Analyzer Pro runs 100% offline under Chrome Manifest V3 CSP.

$ErrorActionPreference = "Stop"

$RootDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$ModelsDir = Join-Path $RootDir "models"
$EngineDir = Join-Path $RootDir "engine"
$TempDir   = Join-Path $env:TEMP ("maia3-ort-setup-" + [guid]::NewGuid().ToString("N"))

if (-not (Test-Path $ModelsDir)) { New-Item -ItemType Directory -Path $ModelsDir | Out-Null }
if (-not (Test-Path $EngineDir)) { New-Item -ItemType Directory -Path $EngineDir | Out-Null }

Write-Host "=== Local Analyzer Pro: Maia-3 5M Setup ===" -ForegroundColor Cyan

# 1. Download Maia-3 5M FP16 ONNX model from Hugging Face
$ModelUrl  = "https://huggingface.co/bqrio/maia3-onnx/resolve/main/maia3-5m.fp16.onnx"
$ModelDest = Join-Path $ModelsDir "maia3-5m.fp16.onnx"

Write-Host "Downloading Maia-3 5M FP16 ONNX (~10.8 MB)..." -ForegroundColor Yellow
Invoke-WebRequest -Uri $ModelUrl -OutFile $ModelDest -UseBasicParsing
$sizeMB = [math]::Round((Get-Item $ModelDest).Length / 1MB, 2)
Write-Host "  Saved -> $ModelDest ($sizeMB MB)" -ForegroundColor Green

# 2. Fetch ONNX Runtime Web (v1.20.1) WASM bundle via npm pack (no node_modules left behind)
Write-Host "Fetching onnxruntime-web@1.20.1 WASM runtime via npm..." -ForegroundColor Yellow
New-Item -ItemType Directory -Path $TempDir | Out-Null
try {
  Push-Location $TempDir
  $tarball = (npm pack onnxruntime-web@1.20.1 --silent | Select-Object -Last 1).Trim()
  tar -xzf $tarball

  $DistDir = Join-Path $TempDir "package\dist"
  $Files = @(
    "ort.wasm.min.js",
    "ort-wasm-simd-threaded.wasm",
    "ort-wasm-simd-threaded.mjs"
  )

  foreach ($f in $Files) {
    $src = Join-Path $DistDir $f
    if (Test-Path $src) {
      Copy-Item $src -Destination (Join-Path $EngineDir $f) -Force
      $fMB = [math]::Round((Get-Item (Join-Path $EngineDir $f)).Length / 1MB, 2)
      Write-Host "  Copied -> engine\$f ($fMB MB)" -ForegroundColor Green
    } else {
      Write-Host "  Warning: $f not found in package dist" -ForegroundColor DarkYellow
    }
  }
} finally {
  Pop-Location
  if (Test-Path $TempDir) { Remove-Item -Recurse -Force $TempDir }
}

Write-Host ""
Write-Host "Maia-3 5M setup complete!" -ForegroundColor Green
Write-Host "Next step: Reload Local Analyzer Pro in chrome://extensions/ and enable Human Mode." -ForegroundColor Cyan
