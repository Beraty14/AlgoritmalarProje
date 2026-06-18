@echo off
echo ===========================================
echo GenomLab - Biyoinformatik Ar-Ge Platformu
echo ===========================================
echo.

echo [1/2] Backend (FastAPI) baslatiliyor...
start "GenomLab Backend" cmd /k "cd backend && python main.py"

echo [2/2] Frontend (React/Vite) baslatiliyor...
start "GenomLab Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ===========================================
echo TUM SISTEMLER AKTIF!
echo ===========================================
echo Tarayiciniz otomatik olarak aciliyor...
timeout /t 3 >nul
start http://localhost:5173/

echo.
echo NOT: Sistemi tamamen kapatmak icin acilan diger 2 siyah ekrani (cmd) kapatmaniz yeterlidir.
pause
