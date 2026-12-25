@echo off
title CN-Router — China Models Gateway (Port 8670)
cd /d "%~dp0"
if exist "D:\Anas-CCSA\AGY-ACP\.venv\Scripts\python.exe" (
    "D:\Anas-CCSA\AGY-ACP\.venv\Scripts\python.exe" main.py
) else if exist "D:\Anas-CCSA\AGY-ACP\venv\Scripts\python.exe" (
    "D:\Anas-CCSA\AGY-ACP\venv\Scripts\python.exe" main.py
) else (
    python main.py
)
pause
