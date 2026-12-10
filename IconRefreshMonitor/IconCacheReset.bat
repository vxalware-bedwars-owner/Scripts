@echo off
setlocal EnableExtensions

rem ============================================================
rem  Icon Cache Reset
rem
rem  1. Stops explorer.exe
rem  2. Deletes the icon cache files (retries if Explorer respawns
rem     and locks them)
rem  3. Starts Explorer again (only if Windows has not already
rem     restarted it on its own)
rem  4. Waits 3 seconds
rem  5. Triggers a system-wide icon refresh with SHChangeNotify
rem     (SHCNE_ASSOCCHANGED), the same trigger as IconRefreshMonitor v12
rem ============================================================

set "ICONDB=%LocalAppData%\IconCache.db"
set "EXPLORERCACHE=%LocalAppData%\Microsoft\Windows\Explorer"
set "PSFILE=%TEMP%\IconRefreshTrigger_%RANDOM%.ps1"
set /a ATTEMPT=0
set /a WAITED=0

echo.
echo ==============================================
echo  Icon Cache Reset
echo ==============================================
echo.

rem ---------- Step 1 and 2: stop Explorer, delete cache ----------
echo Stopping Explorer and deleting icon cache files...

:retry
set /a ATTEMPT+=1
taskkill /f /im explorer.exe >nul 2>&1
rem Give the process a moment to fully exit and release its file locks.
ping -n 2 127.0.0.1 >nul

del /f /q /a "%ICONDB%" >nul 2>&1
del /f /q /a "%EXPLORERCACHE%\iconcache_*.db" >nul 2>&1

set "LEFTOVER="
if exist "%ICONDB%" set "LEFTOVER=1"
dir /b /a "%EXPLORERCACHE%\iconcache_*.db" >nul 2>&1 && set "LEFTOVER=1"

if not defined LEFTOVER goto cachegone
if %ATTEMPT% LSS 5 goto retry
echo   WARNING: some icon cache files could not be deleted after %ATTEMPT% attempts.
goto startshell

:cachegone
echo   Icon cache files deleted.

rem ---------- Step 3: make sure Explorer is running ----------
:startshell
rem Windows normally respawns explorer.exe by itself within a second or two.
rem Wait for that first so we never launch a SECOND instance, which would
rem just open a File Explorer window instead of becoming the shell.
echo Starting Explorer...

:waitshell
tasklist /fi "imagename eq explorer.exe" /nh 2>nul | find /i "explorer.exe" >nul && goto shellup
set /a WAITED+=1
if %WAITED% GEQ 5 goto launch
ping -n 2 127.0.0.1 >nul
goto waitshell

:launch
echo   Shell did not come back on its own, launching it.
start "" explorer.exe
ping -n 3 127.0.0.1 >nul

:shellup
echo   Explorer is running.

rem ---------- Step 4: wait 3 seconds ----------
echo Waiting 3 seconds...
ping -n 4 127.0.0.1 >nul

rem ---------- Step 5: trigger the icon refresh ----------
echo Triggering system icon refresh...

>"%PSFILE%" echo $ErrorActionPreference = 'Stop'
>>"%PSFILE%" echo try {
>>"%PSFILE%" echo     $sig = '[DllImport("shell32.dll")] public static extern void SHChangeNotify(int wEventId, int uFlags, IntPtr dwItem1, IntPtr dwItem2);'
>>"%PSFILE%" echo     $shell32 = Add-Type -MemberDefinition $sig -Name 'Shell32Refresh' -Namespace 'Win32' -PassThru
>>"%PSFILE%" echo     $shell32::SHChangeNotify(0x08000000, 0x0000, [IntPtr]::Zero, [IntPtr]::Zero)
>>"%PSFILE%" echo     Write-Host '  icon refresh triggered.'
>>"%PSFILE%" echo     exit 0
>>"%PSFILE%" echo } catch {
>>"%PSFILE%" echo     Write-Host ('  icon refresh failed: ' + $_.Exception.Message)
>>"%PSFILE%" echo     exit 1
>>"%PSFILE%" echo }

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PSFILE%"
set "ERR=%ERRORLEVEL%"
del /f /q "%PSFILE%" >nul 2>&1

echo.
if "%ERR%"=="0" (
    echo Done.
) else (
    echo Finished, but the icon refresh step reported an error.
)
echo Closing in 2 seconds...
ping -n 3 127.0.0.1 >nul
exit /b %ERR%