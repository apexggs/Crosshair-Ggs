@echo off
rem Builds bin\CrosshairAudio.exe. Needs Visual Studio Build Tools with "Desktop development with C++".
setlocal
cd /d "%~dp0"
for /f "usebackq delims=" %%i in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VS=%%i"
if not defined VS (echo Visual C++ build tools not found & exit /b 1)
call "%VS%\VC\Auxiliary\Build\vcvars64.bat" >nul || exit /b 1
if not exist ..\bin mkdir ..\bin
cl /nologo /O2 /EHsc /MT /W3 /DUNICODE /D_UNICODE capture.cpp /Fe:..\bin\CrosshairAudio.exe mmdevapi.lib ole32.lib || exit /b 1
del capture.obj
