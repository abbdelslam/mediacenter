@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Al-Azhar Media Center - Local Server

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js غير مثبت على هذا الجهاز.
  echo   نزّل Node.js 18 أو أحدث من: https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo.
  echo   تم إنشاء ملف .env — عدّله وأضف MONGODB_URI و JWT_SECRET قبل التشغيل.
  echo.
  notepad ".env"
)

if not exist "node_modules" (
  echo   جاري تثبيت الحزم...
  call npm install
  if errorlevel 1 goto :error
)

echo.
echo   إن كانت قاعدة البيانات فارغة، شغّل مرة واحدة في نافذة أخرى:
echo     npm run seed
echo.
echo   تشغيل الخادم على http://localhost:5000
echo   انتظر رسالة "Server running" ثم افتح الرابط في المتصفح.
echo.
call npm run dev
goto :eof

:error
echo.
echo   تعذّر تثبيت الحزم. راجع الرسائل أعلاه.
pause
