@echo off
pushd "%~dp0"
call npm.cmd start
set "trustExitCode=%errorlevel%"
popd
if not "%trustExitCode%"=="0" pause
exit /b %trustExitCode%
