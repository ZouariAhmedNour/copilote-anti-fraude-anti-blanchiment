param(
    [Parameter(Mandatory=$true)]
    [string]$Name
)

$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$path = "backend/src/main/resources/db/migration/V${timestamp}__${Name}.sql"

New-Item -ItemType File -Path $path -Force | Out-Null

Write-Host "Created migration: $path"