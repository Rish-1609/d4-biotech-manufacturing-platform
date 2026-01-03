@echo off
setlocal enabledelayedexpansion

echo 🔧 Starting D4 Supplier Management Server...
echo ======================================================

REM Function to kill processes on ports 5000-5010
echo 🧹 Cleaning up any existing server processes...
for /L %%i in (5000,1,5010) do (
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%%i') do (
        taskkill /PID %%a /F >nul 2>&1
    )
)

REM Check if we're in the right directory
if not exist "package.json" (
    echo ❌ Error: package.json not found. Please run this script from the server directory.
    echo 📁 Expected path: .../aagyabiotechs-main/server/
    pause
    exit /b 1
)

if not exist "src\server.js" (
    echo ❌ Error: src\server.js not found. Please check your directory structure.
    pause
    exit /b 1
)

REM Check dependencies
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    npm install
)

REM Start the server
echo.
echo 🚀 Starting development server with auto-restart...
echo 🌐 Server will be available at: http://localhost:5000/api
echo 🔄 Press Ctrl+C to stop the server
echo ======================================================

npm run dev

pause