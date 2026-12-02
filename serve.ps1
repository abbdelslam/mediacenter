# Static preview server for the Media Center UI (no dependencies).
# NOTE: this only serves the interface shell; the real app needs the Express API.
# For the full system run: npm run dev  (requires Node.js + .env + MongoDB Atlas)
# Usage: powershell -ExecutionPolicy Bypass -File .\serve.ps1 [-Port 8080]
param([int]$Port = 8080)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'public'))

function Get-MimeType([string]$path) {
  switch ([System.IO.Path]::GetExtension($path).ToLowerInvariant()) {
    '.html' { return 'text/html; charset=utf-8' }
    '.css'  { return 'text/css; charset=utf-8' }
    '.js'   { return 'application/javascript; charset=utf-8' }
    '.json' { return 'application/json; charset=utf-8' }
    '.webmanifest' { return 'application/manifest+json; charset=utf-8' }
    '.svg'  { return 'image/svg+xml; charset=utf-8' }
    '.png'  { return 'image/png' }
    '.jpg'  { return 'image/jpeg' }
    '.jpeg' { return 'image/jpeg' }
    '.webp' { return 'image/webp' }
    '.gif'  { return 'image/gif' }
    '.ico'  { return 'image/x-icon' }
    '.woff2' { return 'font/woff2' }
    '.woff' { return 'font/woff' }
    '.txt'  { return 'text/plain; charset=utf-8' }
    default { return 'application/octet-stream' }
  }
}

function Send-Response($stream, [int]$status, [string]$contentType, [byte[]]$body) {
  $reasons = @{ 200 = 'OK'; 403 = 'Forbidden'; 404 = 'Not Found'; 405 = 'Method Not Allowed' }
  $header = "HTTP/1.1 $status $($reasons[$status])`r`n" +
            "Content-Type: $contentType`r`n" +
            "Content-Length: $($body.Length)`r`n" +
            "Cache-Control: no-cache, no-store, must-revalidate`r`n" +
            "Service-Worker-Allowed: /`r`n" +
            "X-Content-Type-Options: nosniff`r`n" +
            "Connection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($body.Length -gt 0) { $stream.Write($body, 0, $body.Length) }
  $stream.Flush()
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try {
  $listener.Start()
} catch {
  Write-Host ""
  Write-Host "Could not start the local server on port $Port." -ForegroundColor Red
  Write-Host "The port may be in use. Try another port:" -ForegroundColor Yellow
  Write-Host "  powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8081" -ForegroundColor Gray
  Write-Host ""
  exit 1
}

$url = "http://127.0.0.1:$Port/"
Write-Host ""
Write-Host "  ============================================================" -ForegroundColor DarkGreen
Write-Host "   Al-Azhar Media Center - static UI preview" -ForegroundColor White
Write-Host "  ============================================================" -ForegroundColor DarkGreen
Write-Host "   URL:    $url" -ForegroundColor Cyan
Write-Host "   Note:   API is not available in this preview." -ForegroundColor Yellow
Write-Host "   Full:   npm run dev  (http://localhost:5000)" -ForegroundColor Yellow
Write-Host "   Stop:   press Ctrl + C" -ForegroundColor Gray
Write-Host ""

Start-Process $url

$notFoundHtml = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>404</title><style>body{font-family:Tahoma,sans-serif;background:#f7f4ec;color:#1d2925;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}div{text-align:center;background:#fff;padding:40px;border-radius:18px;border:1px solid #e6e2d6}strong{color:#0b4a37;font-size:42px}a{color:#a8843c}</style></head><body><div><strong>404</strong><p>Page not found</p><a href="/">Home</a></div></body></html>'

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    $reader = $null
    try {
      $client.ReceiveTimeout = 5000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }

      while ($true) {
        $line = $reader.ReadLine()
        if ($null -eq $line -or $line -eq '') { break }
      }

      $tokens = $requestLine.Split(' ')
      if ($tokens.Length -lt 2) { continue }
      $method = $tokens[0].ToUpperInvariant()
      $target = $tokens[1]
      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        $body = [System.Text.Encoding]::UTF8.GetBytes('Method Not Allowed')
        Send-Response $stream 405 'text/plain; charset=utf-8' $body
        continue
      }

      $pathOnly = ($target -split '\?')[0]
      $decoded = [System.Uri]::UnescapeDataString($pathOnly)
      if ([string]::IsNullOrWhiteSpace($decoded) -or $decoded -eq '/') { $decoded = '/index.html' }

      $relative = $decoded.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
      $full = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
      $rootWithSep = $root.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar

      if (-not $full.StartsWith($rootWithSep, [System.StringComparison]::OrdinalIgnoreCase)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes('Forbidden')
        Send-Response $stream 403 'text/plain; charset=utf-8' $body
        continue
      }

      if (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes($notFoundHtml)
        Send-Response $stream 404 'text/html; charset=utf-8' $body
        continue
      }

      $bytes = [System.IO.File]::ReadAllBytes($full)
      $mime = Get-MimeType $full
      if ($method -eq 'HEAD') { $bytes = [byte[]]@() }
      Send-Response $stream 200 $mime $bytes
    } catch {
      # Broken pipe or an incomplete request: ignore and keep serving.
    } finally {
      if ($reader) { try { $reader.Close() } catch { } }
      try { $client.Close() } catch { }
    }
  }
} finally {
  try { $listener.Stop() } catch { }
  Write-Host ""
  Write-Host "Local server stopped." -ForegroundColor Yellow
}
