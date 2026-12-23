@echo off
cd /d "%~dp0"
start "Vertige - laisser ouvert pendant le jeu" /min node serveur.js
ping -n 3 127.0.0.1 >nul
start "" msedge http://localhost:8775
