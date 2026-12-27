"""Optional one-off Windows foreground sample during a local headed test.

Checks whether the active window belongs to this test's process tree. The
optional window counts include only visible members of that tree.
Never enumerates window titles or captures content, and never activates a
window. Browser visibility and OS foreground status are separate signals.
"""
import argparse
import ctypes
from ctypes import wintypes
import json
import os
from pathlib import Path
import time
import psutil


def active():
    user = ctypes.windll.user32
    user.GetForegroundWindow.restype = wintypes.HWND
    user.GetWindowThreadProcessId.argtypes = (wintypes.HWND, ctypes.POINTER(wintypes.DWORD))
    hwnd = user.GetForegroundWindow()
    owner = wintypes.DWORD()
    if not hwnd or not user.GetWindowThreadProcessId(hwnd, ctypes.byref(owner)):
        return None
    return owner.value


def window_counts(tree):
    """Check a minimized test separately from a covered, open window.

    Sample a 3 by 3 grid on expanded windows as a coverage hint. A hit only
    means that the point routes to a test window. It's not scanout telemetry.
    Never read any other program's title, pixels or command line.
    """
    user = ctypes.windll.user32
    user.WindowFromPoint.restype = wintypes.HWND
    user.WindowFromPoint.argtypes = (wintypes.POINT,)
    user.GetWindowThreadProcessId.argtypes = (wintypes.HWND, ctypes.POINTER(wintypes.DWORD))
    counts = dict(minimized=0, expanded=0, hits=0)

    def belongs(handle):
        pid = wintypes.DWORD()
        return bool(handle and user.GetWindowThreadProcessId(handle, ctypes.byref(pid))
                    and pid.value in tree)

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def check(handle, unused):
        hwnd = wintypes.HWND(handle)
        if not belongs(hwnd) or not user.IsWindowVisible(hwnd):
            return 1
        if user.IsIconic(hwnd):
            counts["minimized"] += 1
            return 1
        bounds = wintypes.RECT()
        if user.GetWindowRect(hwnd, ctypes.byref(bounds)):
            width = bounds.right - bounds.left
            height = bounds.bottom - bounds.top
            if width >= 320 and height >= 160:
                counts["expanded"] += 1
                for x in (1, 2, 3):
                    for y in (1, 2, 3):
                        p = wintypes.POINT(bounds.left + x * width // 4,
                                           bounds.top + y * height // 4)
                        counts["hits"] += int(belongs(user.WindowFromPoint(p)))
        return 1

    return counts if user.EnumWindows(check, 0) else None


def run(pid, path, seconds, interval, windows=False):
    root = psutil.Process(pid)
    if os.name != 'nt':
        raise OSError('The Windows foreground counter is not available on this host')
    if not .5 <= interval <= 60 or not 1 <= seconds <= 86400:
        raise ValueError('Use a sampling interval of 0.5–60 seconds and at most 24 hours')
    if windows:
        ctypes.windll.user32.SetProcessDPIAware()
    end = time.monotonic()+seconds
    path.parent.mkdir(exist_ok=True, parents=True)
    with path.open('x', encoding='utf-8') as out:
        while time.monotonic() < end and root.is_running():
            tic = time.monotonic()
            epoch = time.time()
            extra = {'windows': None} if windows else {}
            try:
                tree = {child.pid for child in root.children(recursive=True)}
                tree.add(root.pid)
                owner = active()
                matched = owner in tree if owner else None
                if windows:
                    extra['windows'] = window_counts(tree)
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                matched = None
            after = time.monotonic()
            out.write(json.dumps(dict(time=epoch, inTest=matched,
                                      collectionMs=round(1000*(after-tic), 3), **extra))+'\n')
            out.flush()
            try:
                root.wait(timeout=max(0, interval-(after-tic)))
            except psutil.TimeoutExpired:
                pass
            else:
                break


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pid', type=int, help='PID of the test runner')
    parser.add_argument('path', type=Path)
    parser.add_argument('--seconds', type=float, default=1200)
    parser.add_argument('--interval', type=float, default=2)
    parser.add_argument('--windows', action='store_true', help='Observe minimized or expanded test windows')
    args = parser.parse_args()
    run(args.pid, args.path, args.seconds, args.interval, args.windows)
