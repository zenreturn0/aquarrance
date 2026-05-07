# Aquarrance MySQL Database Export Script (PowerShell)
# Exports your MySQL database for migration to PostgreSQL

$MYSQLDUMP = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe"
$MYSQL = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

$DB_USER = "root"
$DB_NAME = "aquarrance_db"
$BACKUP_FILE = "aquarrance_mysql_backup.sql"
$TIMESTAMP = Get-Date -Format "yyyyMMdd_HHmmss"
$BACKUP_TIMESTAMPED = "aquarrance_backup_$TIMESTAMP.sql"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Aquarrance MySQL Database Export" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Database: $DB_NAME" -ForegroundColor Yellow
Write-Host "User: $DB_USER" -ForegroundColor Yellow
Write-Host "Output: $BACKUP_FILE" -ForegroundColor Yellow
Write-Host "Timestamped: $BACKUP_TIMESTAMPED" -ForegroundColor Yellow
Write-Host ""

# Check if mysqldump exists
if (-not (Test-Path $MYSQLDUMP)) {
    Write-Host "ERROR: mysqldump not found at $MYSQLDUMP" -ForegroundColor Red
    Write-Host "Please verify MySQL is installed." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Exporting database (you'll be prompted for password)..." -ForegroundColor Green
Write-Host ""

# Run mysqldump
& $MYSQLDUMP -u $DB_USER -p $DB_NAME | Out-File -FilePath $BACKUP_FILE -Encoding ASCII

if ($LASTEXITCODE -eq 0) {
    # Create timestamped backup
    Copy-Item $BACKUP_FILE -Destination $BACKUP_TIMESTAMPED
    
    $fileSize = (Get-Item $BACKUP_FILE).Length
    $fileSizeMB = [math]::Round($fileSize / 1MB, 2)
    
    Write-Host ""
    Write-Host "============================================" -ForegroundColor Green
    Write-Host "SUCCESS! Database exported." -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Files created:" -ForegroundColor Cyan
    Write-Host "  1. $BACKUP_FILE (main backup)" -ForegroundColor Yellow
    Write-Host "  2. $BACKUP_TIMESTAMPED (timestamped copy)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "File size: $fileSize bytes ($fileSizeMB MB)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Convert to PostgreSQL:" -ForegroundColor Yellow
    Write-Host "     node aqua/convert_mysql_to_postgres.js $BACKUP_FILE > aquarrance_postgres.sql"
    Write-Host ""
    Write-Host "  2. Create PostgreSQL database on Render" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "  3. Import the converted file" -ForegroundColor Yellow
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "ERROR: Database export failed!" -ForegroundColor Red
    Write-Host "Make sure your MySQL password is correct." -ForegroundColor Red
}

Read-Host "Press Enter to exit"
