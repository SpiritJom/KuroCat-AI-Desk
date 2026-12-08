# Local-only Windows multi-monitor keyboard & mouse bridge for KuroCat UI.
# Emits only Web KeyboardEvent.code transitions and normalized cursor coords; never logs text.
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
[StructLayout(LayoutKind.Sequential)]
public struct KURO_POINT { public int X; public int Y; }
public static class KuroInputPoll {
    [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);
    [DllImport("user32.dll")] public static extern bool GetCursorPos(out KURO_POINT lpPoint);
    [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
}
"@

$vkMap = @{
    0x08 = 'Backspace'; 0x09 = 'Tab'; 0x0D = 'Enter'; 0x1B = 'Escape'; 0x20 = 'Space'
    0xA0 = 'ShiftLeft'; 0xA1 = 'ShiftRight'; 0xA2 = 'ControlLeft'; 0xA3 = 'ControlRight'
    0xA4 = 'AltLeft'; 0xA5 = 'AltRight'; 0x5B = 'MetaLeft'; 0x14 = 'CapsLock'
    0x25 = 'ArrowLeft'; 0x26 = 'ArrowUp'; 0x27 = 'ArrowRight'; 0x28 = 'ArrowDown'
    0xBA = 'Semicolon'; 0xBB = 'Equal'; 0xBC = 'Comma'; 0xBD = 'Minus'
    0xBE = 'Period'; 0xBF = 'Slash'; 0xC0 = 'Backquote'
    0xDB = 'BracketLeft'; 0xDC = 'Backslash'; 0xDD = 'BracketRight'; 0xDE = 'Quote'
}
for ($c = 0x30; $c -le 0x39; $c++) { $vkMap[$c] = 'Digit' + [char]$c }
for ($c = 0x41; $c -le 0x5A; $c++) { $vkMap[$c] = 'Key' + [char]$c }

$vks = [int[]]$vkMap.Keys
$down = @{}
foreach ($vk in $vks) {
    [void][KuroInputPoll]::GetAsyncKeyState($vk)  # clear stale latch bits on boot
    $down[$vk] = $false
}
$mLeft = $false
$mRight = $false

$pt = New-Object KURO_POINT
[void][KuroInputPoll]::GetCursorPos([ref]$pt)
$lastX = $pt.X
$lastY = $pt.Y
$tick = 0

# Virtual desktop spans ALL connected monitors (including negative coords on left/top monitors)
$vx = [KuroInputPoll]::GetSystemMetrics(76)  # SM_XVIRTUALSCREEN
$vy = [KuroInputPoll]::GetSystemMetrics(77)  # SM_YVIRTUALSCREEN
$vw = [Math]::Max(1, [KuroInputPoll]::GetSystemMetrics(78))  # SM_CXVIRTUALSCREEN
$vh = [Math]::Max(1, [KuroInputPoll]::GetSystemMetrics(79))  # SM_CYVIRTUALSCREEN

while ($true) {
    $wrote = $false
    foreach ($vk in $vks) {
        $st = [KuroInputPoll]::GetAsyncKeyState($vk)
        $isDown = ($st -band 0x8000) -ne 0
        $wasPressed = ($st -band 0x0001) -ne 0
        if ($isDown -ne $down[$vk]) {
            $down[$vk] = $isDown
            $t = if ($isDown) { 'd' } else { 'u' }
            [Console]::Out.WriteLine("{`"t`":`"$t`",`"c`":`"$($vkMap[$vk])`"}")
            $wrote = $true
        } elseif (-not $isDown -and $wasPressed) {
            # Fast tap that went down & up between polls
            [Console]::Out.WriteLine("{`"t`":`"k`",`"c`":`"$($vkMap[$vk])`"}")
            $wrote = $true
        }
    }

    $mlSt = [KuroInputPoll]::GetAsyncKeyState(0x01)
    $ml = ($mlSt -band 0x8000) -ne 0
    if (($ml -and -not $mLeft) -or (-not $ml -and ($mlSt -band 0x0001) -ne 0)) {
        [Console]::Out.WriteLine('{"t":"m","b":0}')
        $wrote = $true
    }
    $mLeft = $ml

    $mrSt = [KuroInputPoll]::GetAsyncKeyState(0x02)
    $mr = ($mrSt -band 0x8000) -ne 0
    if (($mr -and -not $mRight) -or (-not $mr -and ($mrSt -band 0x0001) -ne 0)) {
        [Console]::Out.WriteLine('{"t":"m","b":2}')
        $wrote = $true
    }
    $mRight = $mr

    # Track global cursor across ALL monitors every ~32ms (every 2nd tick)
    $tick++
    if (($tick % 2) -eq 0) {
        if ([KuroInputPoll]::GetCursorPos([ref]$pt)) {
            $dx = $pt.X - $lastX
            $dy = $pt.Y - $lastY
            if ($dx -ne 0 -or $dy -ne 0) {
                $lastX = $pt.X
                $lastY = $pt.Y
                $nx = [Math]::Round((($pt.X - $vx) / $vw) * 2.0 - 1.0, 3)
                $ny = [Math]::Round((($pt.Y - $vy) / $vh) * 2.0 - 1.0, 3)
                [Console]::Out.WriteLine("{`"t`":`"p`",`"nx`":$nx,`"ny`":$ny,`"dx`":$dx,`"dy`":$dy}")
                $wrote = $true
            }
        }
        # Refresh virtual screen bounds occasionally in case monitor layout changes
        if ($tick -ge 600) {
            $tick = 0
            $vx = [KuroInputPoll]::GetSystemMetrics(76)
            $vy = [KuroInputPoll]::GetSystemMetrics(77)
            $vw = [Math]::Max(1, [KuroInputPoll]::GetSystemMetrics(78))
            $vh = [Math]::Max(1, [KuroInputPoll]::GetSystemMetrics(79))
        }
    }

    if ($wrote) { [Console]::Out.Flush() }
    [System.Threading.Thread]::Sleep(16)
}
