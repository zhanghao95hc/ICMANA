@echo off
chcp 65001 >nul
setlocal
if not exist "%~dp0心动阈值.html" (
  echo 没找到「心动阈值.html」。请先完整解压游戏。
  pause
  exit /b 1
)
start "" "%~dp0心动阈值.html"
