$ErrorActionPreference = "Stop"

$fixtures = Join-Path $PSScriptRoot "fixtures"
$source = Join-Path $fixtures "avatar-blue.png"
$target = Join-Path $fixtures "oversized.png"

Copy-Item -LiteralPath $source -Destination $target -Force

$stream = [System.IO.File]::Open(
    $target,
    [System.IO.FileMode]::Open,
    [System.IO.FileAccess]::Write
)

try {
    $stream.SetLength(5243891)
}
finally {
    $stream.Dispose()
}

Get-Item $target | Select-Object Name, Length

Write-Host "QA oversized fixture generated successfully."