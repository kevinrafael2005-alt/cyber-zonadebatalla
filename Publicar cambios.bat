@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==============================================
echo   Cyber ZonaDeBatalla - Publicar cambios
echo ==============================================
echo.
echo [1/2] Compilando la pagina (npm run build)...
call npm run build
if errorlevel 1 (
  echo.
  echo  X Fallo la compilacion. Copia el error de arriba y mandaselo a Claude.
  pause
  exit /b 1
)
echo.
echo [2/2] Subiendo a Firebase (cyber-zonadebatalla.web.app)...
call firebase deploy --only hosting
if errorlevel 1 (
  echo.
  echo  X Fallo la subida. Si dice que no has iniciado sesion, corre: firebase login
  pause
  exit /b 1
)
echo.
echo  Listo! Los cambios ya estan en https://cyber-zonadebatalla.web.app
pause
