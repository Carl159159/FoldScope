@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo FoldScope 3.0 生物信息学科普网站
echo 请打开 http://127.0.0.1:5180
echo 保持本窗口开启，按 Ctrl+C 停止服务。
npm start
pause
