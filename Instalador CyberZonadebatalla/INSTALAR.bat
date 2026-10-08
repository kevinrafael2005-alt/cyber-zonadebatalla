@echo off
chcp 65001 > nul
title 🎮 Cyber ZonaDeBatlla - Instalador

echo.
echo ╔════════════════════════════════════════════════╗
echo ║   🎮 CYBER ZONADEBATALLA - INSTALADOR 🎮      ║
echo ╚════════════════════════════════════════════════╝
echo.
echo La app ya está lista para usar. Tienes dos opciones:
echo.
echo [1] OPCIÓN 1 - ABRIR EN NAVEGADOR (Recomendado)
echo     💻 Abre la app en navegador (web)
echo     ☁️  Sincronizada en la nube con Firebase
echo     🔄 Siempre con los últimos datos
echo.
echo [2] OPCIÓN 2 - VER GUÍA DE INSTALACIÓN
echo     📖 Lee las instrucciones detalladas
echo.
choice /C 12 /M "Elige una opción (1 o 2): "

if errorlevel 2 goto guia
if errorlevel 1 goto navegador

:navegador
echo.
echo ⏳ Abriendo la aplicación en tu navegador...
timeout /t 2 /nobreak
start https://cyber-zonadebatalla.web.app
exit /b

:guia
cls
echo.
echo ╔════════════════════════════════════════════════╗
echo ║        📖 GUÍA DE INSTALACIÓN 📖              ║
echo ╚════════════════════════════════════════════════╝
echo.
echo 🌐 OPCIÓN WEB (Recomendada):
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo 1. Abre tu navegador (Chrome, Edge, Firefox)
echo 2. Ve a: https://cyber-zonadebatalla.web.app
echo 3. ¡Listo! La app está lista para usar
echo.
echo 📱 VER EN CELULAR:
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo Ve a: https://cyber-zonadebatalla.web.app/public
echo (Te mostrará las máquinas activas en tiempo real)
echo.
echo 💾 DATOS:
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo ✅ Todos tus datos están guardados en Firebase
echo ✅ Se sincronizan automáticamente entre PC
echo ✅ Acceso desde cualquier lugar con internet
echo.
echo 🔐 LOGIN:
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo Usuario: Cliente o admin
echo Contraseña: Cliente123 o admin123
echo.
pause
exit /b
