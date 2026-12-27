"""Isolated browser process counters. Read one list of CDP PIDs per stdin line."""
import sys, json, re, time
from contextlib import suppress
import psutil


def gpu():
    if sys.platform != 'win32':
        return lambda _: {}
    import ctypes as ct
    from ctypes import wintypes as w
    api = ct.WinDLL("pdh.dll")
    handle = w.HANDLE()
    if api.PdhOpenQueryW(None, 0, ct.byref(handle)):
        raise OSError("PdhOpenQueryW")
    counters = {}
    for key, name in (('dedicated','Dedicated Usage'), ('shared','Shared Usage'), ('committed','Total Committed')):
        counter = w.HANDLE()
        path = '\\GPU Process Memory(*)\\'+name
        if not api.PdhAddEnglishCounterW(handle, ct.c_wchar_p(path), 0, ct.byref(counter)):
            counters[key] = counter

    class Value(ct.Structure):
        _fields_ = [('status', w.DWORD), ('n', ct.c_longlong)]

    class Row(ct.Structure):
        _fields_ = [('name', ct.c_wchar_p), ('v', Value)]

    def read(ids):
        output = {}
        if api.PdhCollectQueryData(handle):
            return {}
        for key, h in counters.items():
            size, count = w.DWORD(), w.DWORD()
            api.PdhGetFormattedCounterArrayW(h, 0x400, ct.byref(size), ct.byref(count), None)
            if not size.value:
                continue
            data = ct.create_string_buffer(size.value)
            if api.PdhGetFormattedCounterArrayW(h, 0x400, ct.byref(size), ct.byref(count), data):
                continue
            rows = ct.cast(data,ct.POINTER(Row))
            for i in range(count.value):
                row = rows[i]
                m = re.match(r'pid_(\d+)_',row.name)
                if not m or int(m[1]) not in ids or row.v.status > 1:
                    continue
                output.setdefault(row.name, {})[key] = row.v.n
        return output
    return read


def main():
    try:
        video = gpu()
    except Exception as e:
        print("GPU memory unavailable", e, file=sys.stderr)
        video = lambda _: {}
    for line in sys.stdin:
        ids = json.loads(line.lstrip('\ufeff'))
        entries = []
        for i in ids:
            with suppress(psutil.NoSuchProcess, psutil.AccessDenied):
                p = psutil.Process(i)
                m = p.memory_info()
                cpu = p.cpu_times()
                entries.append({'pid': i,'rss':m.rss,'private':getattr(m,'private',None),
                                'cpuUser':cpu.user,'cpuSystem':cpu.system})
        print(json.dumps({'time':time.time(),'processes':entries,'gpu':video(ids)}),flush=True)


if __name__=='__main__':
    main()
