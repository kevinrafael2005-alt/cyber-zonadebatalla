@echo off
cd /d "%~dp0"
start "" "%~dp0dist\win-unpacked.tmp\electron.exe" "%~dp0public\electron.js"
