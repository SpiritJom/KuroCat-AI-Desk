"""Local-only macOS keyboard & mouse bridge for KuroCat UI.
Uses built-in CoreGraphics via ctypes (no third-party packages required).
Emits only Web KeyboardEvent.code transitions and normalized cursor coords to stdout.
Never stores, logs, or transmits typed text.
"""
import ctypes
import ctypes.util
import json
import sys
import time


class CGPoint(ctypes.Structure):
    _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double)]


class CGSize(ctypes.Structure):
    _fields_ = [("width", ctypes.c_double), ("height", ctypes.c_double)]


class CGRect(ctypes.Structure):
    _fields_ = [("origin", CGPoint), ("size", CGSize)]


# macOS Carbon virtual keycodes -> Web KeyboardEvent.code
MAC_VK_MAP = {
    0x00: "KeyA", 0x0B: "KeyB", 0x08: "KeyC", 0x02: "KeyD", 0x0E: "KeyE",
    0x03: "KeyF", 0x05: "KeyG", 0x04: "KeyH", 0x22: "KeyI", 0x26: "KeyJ",
    0x28: "KeyK", 0x25: "KeyL", 0x2E: "KeyM", 0x2D: "KeyN", 0x1F: "KeyO",
    0x23: "KeyP", 0x0C: "KeyQ", 0x0F: "KeyR", 0x01: "KeyS", 0x11: "KeyT",
    0x20: "KeyU", 0x09: "KeyV", 0x0D: "KeyW", 0x07: "KeyX", 0x10: "KeyY",
    0x06: "KeyZ",
    0x1D: "Digit0", 0x12: "Digit1", 0x13: "Digit2", 0x14: "Digit3", 0x15: "Digit4",
    0x17: "Digit5", 0x16: "Digit6", 0x1A: "Digit7", 0x1C: "Digit8", 0x19: "Digit9",
    0x24: "Enter", 0x30: "Tab", 0x31: "Space", 0x33: "Backspace", 0x35: "Escape",
    0x39: "CapsLock", 0x38: "ShiftLeft", 0x3C: "ShiftRight",
    0x3B: "ControlLeft", 0x3E: "ControlRight",
    0x3A: "AltLeft", 0x3D: "AltRight",
    0x37: "MetaLeft", 0x36: "MetaRight",
    0x1B: "Minus", 0x18: "Equal", 0x21: "BracketLeft", 0x1E: "BracketRight",
    0x2A: "Backslash", 0x29: "Semicolon", 0x27: "Quote",
    0x2B: "Comma", 0x2F: "Period", 0x2C: "Slash", 0x32: "Backquote",
    0x7B: "ArrowLeft", 0x7E: "ArrowUp", 0x7C: "ArrowRight", 0x7D: "ArrowDown",
}

COMBINED_SESSION_STATE = 1


def emit(obj):
    sys.stdout.write(json.dumps(obj, separators=(",", ":")) + "\n")


def load_coregraphics():
    cg_path = ctypes.util.find_library("CoreGraphics") or (
        "/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics"
    )
    cf_path = ctypes.util.find_library("CoreFoundation") or (
        "/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation"
    )
    cg = ctypes.CDLL(cg_path)
    cf = ctypes.CDLL(cf_path)

    cg.CGEventSourceKeyState.argtypes = [ctypes.c_uint32, ctypes.c_uint16]
    cg.CGEventSourceKeyState.restype = ctypes.c_bool

    cg.CGEventSourceButtonState.argtypes = [ctypes.c_uint32, ctypes.c_uint32]
    cg.CGEventSourceButtonState.restype = ctypes.c_bool

    cg.CGEventCreate.argtypes = [ctypes.c_void_p]
    cg.CGEventCreate.restype = ctypes.c_void_p

    cg.CGEventGetLocation.argtypes = [ctypes.c_void_p]
    cg.CGEventGetLocation.restype = CGPoint

    cg.CGMainDisplayID.argtypes = []
    cg.CGMainDisplayID.restype = ctypes.c_uint32

    cg.CGDisplayBounds.argtypes = [ctypes.c_uint32]
    cg.CGDisplayBounds.restype = CGRect

    cf.CFRelease.argtypes = [ctypes.c_void_p]
    cf.CFRelease.restype = None

    return cg, cf


def get_cursor_pos(cg, cf):
    ev = cg.CGEventCreate(None)
    if not ev:
        return None
    try:
        pt = cg.CGEventGetLocation(ev)
        return pt.x, pt.y
    finally:
        cf.CFRelease(ev)


def main():
    if sys.platform != "darwin":
        return

    try:
        cg, cf = load_coregraphics()
    except Exception:
        return

    bounds = cg.CGDisplayBounds(cg.CGMainDisplayID())
    vx = bounds.origin.x
    vy = bounds.origin.y
    vw = max(1.0, bounds.size.width)
    vh = max(1.0, bounds.size.height)

    vks = list(MAC_VK_MAP.keys())
    down = {vk: False for vk in vks}
    m_left = False
    m_right = False

    pos = get_cursor_pos(cg, cf)
    last_x, last_y = pos if pos else (0.0, 0.0)
    tick = 0

    while True:
        wrote = False
        for vk in vks:
            is_down = bool(cg.CGEventSourceKeyState(COMBINED_SESSION_STATE, vk))
            if is_down != down[vk]:
                down[vk] = is_down
                emit({"t": "d" if is_down else "u", "c": MAC_VK_MAP[vk]})
                wrote = True

        ml = bool(cg.CGEventSourceButtonState(COMBINED_SESSION_STATE, 0))
        if ml and not m_left:
            emit({"t": "m", "b": 0})
            wrote = True
        m_left = ml

        mr = bool(cg.CGEventSourceButtonState(COMBINED_SESSION_STATE, 2))
        if mr and not m_right:
            emit({"t": "m", "b": 2})
            wrote = True
        m_right = mr

        tick += 1
        if tick % 2 == 0:
            cur = get_cursor_pos(cg, cf)
            if cur:
                dx = cur[0] - last_x
                dy = cur[1] - last_y
                if abs(dx) >= 1.0 or abs(dy) >= 1.0:
                    last_x, last_y = cur
                    nx = round(((cur[0] - vx) / vw) * 2.0 - 1.0, 3)
                    ny = round(((cur[1] - vy) / vh) * 2.0 - 1.0, 3)
                    emit({"t": "p", "nx": nx, "ny": ny, "dx": round(dx, 1), "dy": round(dy, 1)})
                    wrote = True
            if tick >= 600:
                tick = 0
                bounds = cg.CGDisplayBounds(cg.CGMainDisplayID())
                vx = bounds.origin.x
                vy = bounds.origin.y
                vw = max(1.0, bounds.size.width)
                vh = max(1.0, bounds.size.height)

        if wrote:
            sys.stdout.flush()
        time.sleep(0.014)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
