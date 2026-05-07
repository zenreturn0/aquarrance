@echo off
REM Aquarrance MySQL Database Export Script
REM This script exports your MySQL database for migration to PostgreSQL

setlocal enabledelayedexpansion

REM MySQL paths
set MYSQLDUMP="C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe"
set MYSQL="C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

REM Database settings
set DB_USER=root
set DB_NAME=aquarrance_db
set BACKUP_FILE=aquarrance_mysql_backup.sql
set TIMESTAMP=%date:~10,4%%date:~4,2%%date:~7,2%_%time:~0,2%%time:~5,2%%time:~10,2%
set BACKUP_TIMESTAMPED=aquarrance_backup_%TIMESTAMP%.sql

echo ============================================
echo Aquarrance MySQL Database Export
echo ============================================
echo.
echo Database: %DB_NAME%
echo User: %DB_USER%
echo Output: %BACKUP_FILE%
echo Timestamped: %BACKUP_TIMESTAMPED%
echo.

REM Check if mysqldump exists
if not exist %MYSQLDUMP% (
  echo ERROR: mysqldump not found at %MYSQLDUMP%
  echo Please verify MySQL is installed.
  pause
  exit /b 1
)

echo Exporting database (you'll be prompted for password)...
echo.

REM Run mysqldump - prompts for password
%MYSQLDUMP% -u %DB_USER% -p %DB_NAME% > %BACKUP_FILE%

if errorlevel 1 (
  echo.
  echo ERROR: Database export failed!
  echo Make sure your MySQL password is correct.
  pause
  exit /b 1
)

REM Create timestamped backup too
copy %BACKUP_FILE% %BACKUP_TIMESTAMPED% >nul

echo.
echo ============================================
echo SUCCESS! Database exported.
echo ============================================
echo Files created:
echo   1. %BACKUP_FILE% (main backup)
echo   2. %BACKUP_TIMESTAMPED% (timestamped copy)
echo.
echo File size: %BACKUP_FILE%
for %%A in (%BACKUP_FILE%) do echo   %%~zA bytes
echo.
echo Next steps:
echo   1. Convert to PostgreSQL: node aqua/convert_mysql_to_postgres.js %BACKUP_FILE% > aquarrance_postgres.sql
echo   2. Create PostgreSQL database on Render
echo   3. Import the converted file
echo.
pause
