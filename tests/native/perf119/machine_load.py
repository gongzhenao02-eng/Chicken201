"""Optional host-load sampling for one isolated browser test. No app names or external PIDs."""
from collections import defaultdict
import ctypes as ct
from ctypes import wintypes as win
from datetime import datetime, timezone
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic, time

import psutil


class Engines:
    """One Windows PDH query. Attribute the trial's own descendant processes."""

    class Value(ct.Structure):
        _fields_ = [('status', win.DWORD), ('number', ct.c_double)]

    def __init__(self):
        self.api = self.query = self.handle = None
        if sys.platform != 'win32':
            return
        self.api = ct.WinDLL('pdh.dll')
        self.query = win.HANDLE()
        self.handle = win.HANDLE()
        if self.api.PdhOpenQueryW(None, 0, ct.byref(self.query)):
            self.query = None
            return
        definition = r'\GPU Engine(*)\Utilization Percentage'
        if self.api.PdhAddEnglishCounterW(self.query, ct.c_wchar_p(definition), 0, ct.byref(self.handle)):
            self.close()
            return
        self.api.PdhCollectQueryData(self.query)

    def close(self):
        if self.query is not None:
            self.api.PdhCloseQuery(self.query)
            self.query = None

    def read(self, descendants):
        if self.query is None or self.api.PdhCollectQueryData(self.query):
            return None
        size, count = win.DWORD(), win.DWORD()
        self.api.PdhGetFormattedCounterArrayW(self.handle, 0x200, ct.byref(size), ct.byref(count), None)
        if not size.value:
            return None
        data = ct.create_string_buffer(size.value)
        if self.api.PdhGetFormattedCounterArrayW(self.handle, 0x200, ct.byref(size), ct.byref(count), data):
            return None
        table = defaultdict(lambda:[0.,0.])
        entries = ct.cast(data, ct.POINTER(Row))
        for k in range(count.value):
            row = entries[k]
            if row.v.status>1 or not row.v.number>0:
                continue
            m = re.fullmatch(r'pid_(\d+)_luid_([\da-fA-Fx]+_[\da-fA-Fx]+)_phys_(\d+)_eng_(\d+)_engtype_([\w-]+)',row.name)
            if m:
                key = f'{m[2]}/{m[3]}/{m[4]}/{m[5]}'
                table[key][0 if int(m[1]) in descendants else 1] += row.v.number
        return {k:[round(x,3) for x in v] for k,v in table.items()}


class Row(ct.Structure):
    _fields_ = [('name', ct.c_wchar_p), ('v', Engines.Value)]


def measure(root, counters, browser_ids=None):
    start = monotonic()
    if browser_ids is None:
        pids = set()
        try:
            pids = {x.pid for x in psutil.Process(root).children(recursive=True)}
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
        pids.add(root)
    else:
        pids = browser_ids
    mem = psutil.virtual_memory()
    engines = counters.read(pids) if counters is not None else None
    return dict(time=time(), cpu=psutil.cpu_percent(), availableMiB=round(mem.available/1048576),
                engines=engines, elapsedMs=round(1000*(monotonic()-start),2))


def record(command, env, log, dest, stderr=subprocess.STDOUT):
    psutil.cpu_percent()
    try:
        counters = Engines()
    except OSError:
        counters = None
    observations = {'start':datetime.now(timezone.utc).isoformat(), 'columns':['test','restOfMachine'],
                    'note':'PDH engine counters. Compare within each engine. Never sum percentages across engines.',
                    'samples':[]}
    try:
        # CDP already lists our GPU/browser processes before navigation.
        # Avoid a full machine process-tree snapshot during every timed sample.
        with TemporaryDirectory(prefix='dku-load-') as td, subprocess.Popen(
                command, env=dict(env, DKU_PERF_GROUPS=td),
                stdout=log, stderr=stderr) as proc:
            browser_ids = set()
            ready = set()
            while True:
                try:
                    rc = proc.wait(timeout=5)
                    break
                except subprocess.TimeoutExpired:
                    try:
                        for f in set(Path(td).glob('*.json')) - ready:
                            group = json.loads(f.read_bytes())
                            if any(x['type'] == 'GPU' for x in group):
                                browser_ids.update(x['id'] for x in group)
                            ready.add(f)
                        s = measure(proc.pid, counters, browser_ids or None)
                        s['initialBrowserGroup'] = bool(browser_ids)
                        s['registeredGroups'] = len(ready)
                        observations['samples'].append(s)
                    except (OSError, ValueError, psutil.Error) as e:
                        observations['sampleError']=type(e).__name__
            observations['returncode']=rc
            if rc:
                raise subprocess.CalledProcessError(rc,command)
    finally:
        if counters is not None:
            counters.close()
        dest.write_text(json.dumps(observations,indent=2),encoding='utf8')


if __name__=='__main__':
    from time import sleep
    counters=Engines()
    try:
        psutil.cpu_percent()
        for _ in range(3):
            sleep(1)
            print(json.dumps(measure(os.getpid(),counters)))
    finally:
        counters.close()
