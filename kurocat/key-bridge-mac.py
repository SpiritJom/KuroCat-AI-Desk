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
    0x75: "Delete", 0x73: "Home", 0x77: "End", 0x74: "PageUp", 0x79: "PageDown",
}

MODIFIER_FLAG_MASK = {
    0x39: 0x00010000,  # CapsLock
    0x38: 0x00020000,  # ShiftLeft
    0x3C: 0x00020000,  # ShiftRight
    0x3B: 0x00040000,  # ControlLeft
    0x3E: 0x00040000,  # ControlRight
    0x3A: 0x00080000,  # AltLeft
    0x3D: 0x00080000,  # AltRight
    0x37: 0x00100000,  # MetaLeft
    0x36: 0x00100000,  # MetaRight
}

COMBINED_SESSION_STATE = 1

K_CG_HID_EVENT_TAP = 0
K_CG_SESSION_EVENT_TAP = 1
K_CG_HEAD_INSERT_EVENT_TAP = 0
K_CG_EVENT_TAP_OPTION_LISTEN_ONLY = 1

K_CG_EVENT_LEFT_MOUSE_DOWN = 1
K_CG_EVENT_RIGHT_MOUSE_DOWN = 3
K_CG_EVENT_MOUSE_MOVED = 5
K_CG_EVENT_LEFT_MOUSE_DRAGGED = 6
K_CG_EVENT_RIGHT_MOUSE_DRAGGED = 7
K_CG_EVENT_KEY_DOWN = 10
K_CG_EVENT_KEY_UP = 11
K_CG_EVENT_FLAGS_CHANGED = 12
K_CG_EVENT_TAP_DISABLED_BY_TIMEOUT = 0xFFFFFFFE
K_CG_EVENT_TAP_DISABLED_BY_USER_INPUT = 0xFFFFFFFF

K_CG_KEYBOARD_EVENT_AUTOREPEAT = 8
K_CG_KEYBOARD_EVENT_KEYCODE = 9

CGEventTapCallBack = ctypes.CFUNCTYPE(
    ctypes.c_void_p,
    ctypes.c_void_p,
    ctypes.c_uint32,
    ctypes.c_void_p,
    ctypes.c_void_p,
)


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

    cg.CGEventTapCreate.argtypes = [
        ctypes.c_uint32,
        ctypes.c_uint32,
        ctypes.c_uint32,
        ctypes.c_uint64,
        CGEventTapCallBack,
        ctypes.c_void_p,
    ]
    cg.CGEventTapCreate.restype = ctypes.c_void_p

    cg.CGEventTapEnable.argtypes = [ctypes.c_void_p, ctypes.c_bool]
    cg.CGEventTapEnable.restype = None

    cg.CGEventGetIntegerValueField.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
    cg.CGEventGetIntegerValueField.restype = ctypes.c_int64

    cg.CGEventGetFlags.argtypes = [ctypes.c_void_p]
    cg.CGEventGetFlags.restype = ctypes.c_uint64

    cf.CFMachPortCreateRunLoopSource.argtypes = [
        ctypes.c_void_p,
        ctypes.c_void_p,
        ctypes.c_long,
    ]
    cf.CFMachPortCreateRunLoopSource.restype = ctypes.c_void_p

    cf.CFRunLoopGetCurrent.argtypes = []
    cf.CFRunLoopGetCurrent.restype = ctypes.c_void_p

    cf.CFRunLoopAddSource.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p]
    cf.CFRunLoopAddSource.restype = None

    cf.CFRunLoopRun.argtypes = []
    cf.CFRunLoopRun.restype = None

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


def run_event_tap(cg, cf):
    mask = (
        (1 << K_CG_EVENT_LEFT_MOUSE_DOWN)
        | (1 << K_CG_EVENT_RIGHT_MOUSE_DOWN)
        | (1 << K_CG_EVENT_MOUSE_MOVED)
        | (1 << K_CG_EVENT_LEFT_MOUSE_DRAGGED)
        | (1 << K_CG_EVENT_RIGHT_MOUSE_DRAGGED)
        | (1 << K_CG_EVENT_KEY_DOWN)
        | (1 << K_CG_EVENT_KEY_UP)
        | (1 << K_CG_EVENT_FLAGS_CHANGED)
    )

    bounds = cg.CGDisplayBounds(cg.CGMainDisplayID())
    state = {
        "vx": bounds.origin.x,
        "vy": bounds.origin.y,
        "vw": max(1.0, bounds.size.width),
        "vh": max(1.0, bounds.size.height),
        "last_x": 0.0,
        "last_y": 0.0,
        "last_ptr_at": 0.0,
        "last_bounds_at": time.monotonic(),
    }
    pos = get_cursor_pos(cg, cf)
    if pos:
        state["last_x"], state["last_y"] = pos

    mod_down = {vk: False for vk in MODIFIER_FLAG_MASK}
    tap_ref = [None]

    def on_event(proxy, etype, event, refcon):
        try:
            if etype in (
                K_CG_EVENT_TAP_DISABLED_BY_TIMEOUT,
                K_CG_EVENT_TAP_DISABLED_BY_USER_INPUT,
            ):
                if tap_ref[0]:
                    cg.CGEventTapEnable(tap_ref[0], True)
                return event

            if etype == K_CG_EVENT_KEY_DOWN:
                if cg.CGEventGetIntegerValueField(event, K_CG_KEYBOARD_EVENT_AUTOREPEAT) == 0:
                    vk = int(cg.CGEventGetIntegerValueField(event, K_CG_KEYBOARD_EVENT_KEYCODE))
                    code = MAC_VK_MAP.get(vk)
                    if code:
                        emit({"t": "d", "c": code})
                        sys.stdout.flush()
            elif etype == K_CG_EVENT_KEY_UP:
                vk = int(cg.CGEventGetIntegerValueField(event, K_CG_KEYBOARD_EVENT_KEYCODE))
                code = MAC_VK_MAP.get(vk)
                if code:
                    emit({"t": "u", "c": code})
                    sys.stdout.flush()
            elif etype == K_CG_EVENT_FLAGS_CHANGED:
                vk = int(cg.CGEventGetIntegerValueField(event, K_CG_KEYBOARD_EVENT_KEYCODE))
                flag_mask = MODIFIER_FLAG_MASK.get(vk)
                code = MAC_VK_MAP.get(vk)
                if flag_mask and code:
                    flags = int(cg.CGEventGetFlags(event))
                    is_down = (flags & flag_mask) != 0
                    if is_down != mod_down[vk]:
                        mod_down[vk] = is_down
                        emit({"t": "d" if is_down else "u", "c": code})
                        sys.stdout.flush()
            elif etype == K_CG_EVENT_LEFT_MOUSE_DOWN:
                emit({"t": "m", "b": 0})
                sys.stdout.flush()
            elif etype == K_CG_EVENT_RIGHT_MOUSE_DOWN:
                emit({"t": "m", "b": 2})
                sys.stdout.flush()
            elif etype in (
                K_CG_EVENT_MOUSE_MOVED,
                K_CG_EVENT_LEFT_MOUSE_DRAGGED,
                K_CG_EVENT_RIGHT_MOUSE_DRAGGED,
            ):
                now = time.monotonic()
                if now - state["last_ptr_at"] >= 0.025:
                    state["last_ptr_at"] = now
                    if now - state["last_bounds_at"] >= 8.0:
                        state["last_bounds_at"] = now
                        b = cg.CGDisplayBounds(cg.CGMainDisplayID())
                        state["vx"] = b.origin.x
                        state["vy"] = b.origin.y
                        state["vw"] = max(1.0, b.size.width)
                        state["vh"] = max(1.0, b.size.height)
                    pt = cg.CGEventGetLocation(event)
                    dx = pt.x - state["last_x"]
                    dy = pt.y - state["last_y"]
                    if abs(dx) >= 1.0 or abs(dy) >= 1.0:
                        state["last_x"] = pt.x
                        state["last_y"] = pt.y
                        nx = round(((pt.x - state["vx"]) / state["vw"]) * 2.0 - 1.0, 3)
                        ny = round(((pt.y - state["vy"]) / state["vh"]) * 2.0 - 1.0, 3)
                        emit({"t": "p", "nx": nx, "ny": ny, "dx": round(dx, 1), "dy": round(dy, 1)})
                        sys.stdout.flush()
        except Exception:
            pass
        return event

    cb_fn = CGEventTapCallBack(on_event)
    tap = cg.CGEventTapCreate(
        K_CG_SESSION_EVENT_TAP,
        K_CG_HEAD_INSERT_EVENT_TAP,
        K_CG_EVENT_TAP_OPTION_LISTEN_ONLY,
        mask,
        cb_fn,
        None,
    )
    if not tap:
        tap = cg.CGEventTapCreate(
            K_CG_HID_EVENT_TAP,
            K_CG_HEAD_INSERT_EVENT_TAP,
            K_CG_EVENT_TAP_OPTION_LISTEN_ONLY,
            mask,
            cb_fn,
            None,
        )
    if not tap:
        return False

    tap_ref[0] = tap
    src = cf.CFMachPortCreateRunLoopSource(None, tap, 0)
    if not src:
        cf.CFRelease(tap)
        return False

    common_modes = ctypes.c_void_p.in_dll(cf, "kCFRunLoopCommonModes")
    cf.CFRunLoopAddSource(cf.CFRunLoopGetCurrent(), src, common_modes)
    cg.CGEventTapEnable(tap, True)

    try:
        cf.CFRunLoopRun()
    finally:
        cf.CFRelease(src)
        cf.CFRelease(tap)
    return True


def run_polling(cg, cf):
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

        mr = bool(cg.CGEventSourceButtonState(COMBINED_SESSION_STATE, 1))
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


def main():
    if sys.platform != "darwin":
        return

    try:
        cg, cf = load_coregraphics()
    except Exception:
        return

    if not run_event_tap(cg, cf):
        run_polling(cg, cf)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
