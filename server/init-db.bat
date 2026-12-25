@echo off
echo ============================================
echo  BrainStreak - Khoi tao Bang PostgreSQL
echo ============================================
echo.

REM Doc DATABASE_URL tu .env
IF NOT EXIST ".env" (
    echo LOI: Chua co file .env. Chay setup.bat truoc.
    pause
    exit /b 1
)

REM Doc DATABASE_URL tu .env (giu nguyen toan bo chuoi sau dau '=' dau tien)
for /f "usebackq tokens=1,* delims==" %%a in (".env") do (
    if /I "%%a"=="DATABASE_URL" set "DB_URL=%%b"
)

echo Dang khoi tao bang tu schema.sql...
echo (Se hoi mat khau PostgreSQL neu can)
echo.

psql "%DB_URL%" -f schema.sql

if %errorlevel% neq 0 (
    echo.
    echo LOI: Khong the chay schema.sql
    echo - Kiem tra PostgreSQL da chay chua
    echo - Kiem tra DATABASE_URL trong file .env
    echo - Kiem tra password trong DATABASE_URL co dung khong
) else (
    echo.
    echo ✓ Khoi tao database thanh cong!
    echo   Co the chay server bang: setup.bat
)

echo.
pause
