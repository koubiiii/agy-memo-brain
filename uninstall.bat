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
  goto :run_uninstall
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
    goto :run_uninstall
  )
)

set "TARGET_DIR=%USERPROFILE%\.gemini\config\plugins\agy-palace"
if exist "%TARGET_DIR%" (
  rmdir /s /q "%TARGET_DIR%"
  echo 已直接移除插件目录: "%TARGET_DIR%"
  echo 本地记忆数据库已安全保留在: "%USERPROFILE%\.gemini\config\agy-palace-data"
) else (
  echo 插件目录不存在，无需卸载。
)
if "%NO_PAUSE%"=="0" pause
exit /b 0

:run_uninstall
"%NODE_EXE%" "%~dp0scripts\install.mjs" uninstall %*
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if "%NO_PAUSE%"=="0" pause
exit /b %EXIT_CODE%
