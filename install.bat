@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>nul
cd /d "%~dp0"

set "NO_PAUSE=0"
for %%A in (%*) do (
  if /I "%%~A"=="--no-pause" set "NO_PAUSE=1"
  if /I "%%~A"=="--quiet" set "NO_PAUSE=1"
)

set "NODE_EXE="
where node >nul 2>nul
if not errorlevel 1 (
  set "NODE_EXE=node"
  goto :run_install
)

for %%P in (
  "%ProgramFiles%\nodejs\node.exe"
  "%LOCALAPPDATA%\Programs\nodejs\node.exe"
  "%NVM_SYMLINK%\node.exe"
  "%VOLTA_HOME%\bin\node.exe"
  "%USERPROFILE%\.volta\bin\node.exe"
  "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
) do (
  if exist "%%~P" (
    set "NODE_EXE=%%~P"
    goto :run_install
  )
)

echo [错误] 未检测到 Node.js 运行时（需要 Node.js ^>= 22.5.0，内置 node:sqlite）。
echo 请先前往 https://nodejs.org/ 下载安装 Node.js 22 LTS 或 24+ 后重试。
if "%NO_PAUSE%"=="0" pause
exit /b 1

:run_install
"%NODE_EXE%" "%~dp0scripts\install.mjs" install %*
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if "%NO_PAUSE%"=="0" pause
exit /b %EXIT_CODE%
