"""Local-only Windows multi-monitor keyboard & mouse bridge for KuroCat UI.
Emits only Web KeyboardEvent.code transitions and normalized cursor coords to stdout.
Never stores, logs, or transmits typed text.
"""
import ctypes
import json
import sys
import time

u32 = ctypes.windll.user32


class POINT(ctypes.Structure):
    _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]


VK_MAP = {
    0x08: "Backspace", 0x09: "Tab", 0x0D: "Enter", 0x1B: "Escape", 0x20: "Space",
    0xA0: "ShiftLeft", 0xA1: "ShiftRight", 0xA2: "ControlLeft", 0xA3: "ControlRight",
    0xA4: "AltLeft", 0xA5: "AltRight", 0x5B: "MetaLeft", 0x14: "CapsLock",
    0x25: "ArrowLeft", 0x26: "ArrowUp", 0x27: "ArrowRight", 0x28: "ArrowDown",
    0xBA: "Semicolon", 0xBB: "Equal", 0xBC: "Comma", 0xBD: "Minus",
    0xBE: "Period", 0xBF: "Slash", 0xC0: "Backquote",
    0xDB: "BracketLeft", 0xDC: "Backslash", 0xDD: "BracketRight", 0xDE: "Quote",
}
for _c in range(0x30, 0x3A):
    VK_MAP[_c] = f"Digit{chr(_c)}"
for _c in range(0x41, 0x5B):
    VK_MAP[_c] = f"Key{chr(_c)}"


def emit(obj):
    sys.stdout.write(json.dumps(obj, separators=(",", ":")) + "\n")


def main():
    vks = list(VK_MAP.keys())
    down = {}
    for vk in vks:
        u32.GetAsyncKeyState(vk)  # clear stale latch bits
        down[vk] = False

    m_left = False
    m_right = False
    pt = POINT()
    u32.GetCursorPos(ctypes.byref(pt))
    last_x, last_y = pt.x, pt.y

    vx = u32.GetSystemMetrics(76)
    vy = u32.GetSystemMetrics(77)
    vw = max(1, u32.GetSystemMetrics(78))
    vh = max(1, u32.GetSystemMetrics(79))
    tick = 0

    while True:
        wrote = False
        for vk in vks:
            st = u32.GetAsyncKeyState(vk)
            is_down = bool(st & 0x8000)
            was_pressed = bool(st & 0x0001)
            if is_down != down[vk]:
                down[vk] = is_down
                emit({"t": "d" if is_down else "u", "c": VK_MAP[vk]})
                wrote = True
            elif not is_down and was_pressed:
                emit({"t": "k", "c": VK_MAP[vk]})
                wrote = True

        ml_st = u32.GetAsyncKeyState(0x01)
        ml = bool(ml_st & 0x8000)
        if (ml and not m_left) or (not ml and bool(ml_st & 0x0001)):
            emit({"t": "m", "b": 0})
            wrote = True
        m_left = ml

        mr_st = u32.GetAsyncKeyState(0x02)
        mr = bool(mr_st & 0x8000)
        if (mr and not m_right) or (not mr and bool(mr_st & 0x0001)):
            emit({"t": "m", "b": 2})
            wrote = True
        m_right = mr

        tick += 1
        if tick % 2 == 0:
            if u32.GetCursorPos(ctypes.byref(pt)):
                dx = pt.x - last_x
                dy = pt.y - last_y
                if dx or dy:
                    last_x, last_y = pt.x, pt.y
                    nx = round(((pt.x - vx) / vw) * 2.0 - 1.0, 3)
                    ny = round(((pt.y - vy) / vh) * 2.0 - 1.0, 3)
                    emit({"t": "p", "nx": nx, "ny": ny, "dx": dx, "dy": dy})
                    wrote = True
            if tick >= 600:
                tick = 0
                vx = u32.GetSystemMetrics(76)
                vy = u32.GetSystemMetrics(77)
                vw = max(1, u32.GetSystemMetrics(78))
                vh = max(1, u32.GetSystemMetrics(79))

        if wrote:
            sys.stdout.flush()
        time.sleep(0.016)


if __name__ == "__main__":
    main()
