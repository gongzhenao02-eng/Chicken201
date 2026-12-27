"""Audit the eight directional inputs in each normal route with two clocks.

Keep this separate from the existing profiler and its positive-only columns.
The W press at the start of each of three walks uses browser automation. The
board trial dispatches events at simulation boundaries and replays directions
inside multi-tick frames. Never infer real keyboard latency from those events.
"""
import argparse
import json
from pathlib import Path

import numpy as np

from analyze import frames, read, spans, submit_clock


ROUTE = {"play/walk": "W", "play/run-jump": "W", "play/mirror": "W",
         "play/skate": "WADSW"}


def audit(document):
    raw, col, flags = frames(document)
    ranges, origin = spans(document)
    stop = submit_clock(raw, col, flags)
    keys = [e for e in document["log"]["ui"] if e["key"] in
            ("KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight")]
    if not keys:
        raise ValueError("Missing captured input")
    used = set()
    events = []
    seen = set()
    interrupted = flags["paused"] | flags["loading"] | flags["background"]
    for name, first, last, _ in ranges:
        if name not in ROUTE:
            continue
        if name in seen:
            raise ValueError("Repeated segment " + name)
        seen.add(name)
        board = name == "play/skate"
        previous = first
        draws = np.flatnonzero(col["keyToDrawMs"][first:last] > 0) + first
        if len(draws) != len(ROUTE[name]):
            raise ValueError("Check key count in " + name)
        for index, letter in zip(draws, ROUTE[name]):
            delay = float(col["keyToDrawMs"][index])
            if not np.isfinite(stop[index]) or interrupted[index]:
                raise ValueError("Draw without an active submission")
            # submit_clock reconstructs the actual submit, not the end of rAF.
            # The window capture listener runs before the game's input handler.
            start = float(stop[index] - delay)
            event = min(range(len(keys)), key=lambda i: abs(keys[i]["start"] - start - origin))
            row = keys[event]
            offset = start + origin - row["start"]
            if event in used or row["key"] != "Key" + letter or not -.15 <= offset <= 3:
                raise ValueError(f"Review input for {name} {letter} ({offset:.3f} ms)")
            used.add(event)
            ids = np.flatnonzero(col["keyToMoveMs"][previous:index + 1] > 0) + previous
            if len(ids) > 1 or (not board and len(ids) != 1):
                raise ValueError("Unpaired movement in " + name)
            moved = None
            if len(ids):
                k = ids[0]
                moved = float(col["keyToMoveMs"][k])
                at = start + moved
                if (interrupted[k:index + 1].any() or moved > delay + .01 or
                        not col["atMs"][k] - .15 <= at <= col["atMs"][k] + col["frameCpuMs"][k] + .15):
                    raise ValueError("Movement outside active callback in " + name)
            # A zero field can mean movement and input in the same timer bin.
            # Keep it unobserved, never impute a zero-millisecond response.
            events.append(dict(scene=name[5:], key=row["key"], frame=int(index),
                               source="board" if board else "browser",
                               captureMs=row["start"], offsetMs=offset,
                               moveMs=moved, drawMs=delay,
                               captureToDrawMs=delay + offset))
            previous = index + 1
        if np.any(col["keyToMoveMs"][previous:last] > 0):
            raise ValueError("Movement after the final input")
    if seen != set(ROUTE):
        raise ValueError("Requires the complete normal route")
    return events


def series(directory):
    settings = read(directory / "run.json")["options"]
    if settings["mode"] != "normal":
        raise ValueError("Expected a normal route")
    results = []
    for version in ("before", "after"):
        for trial in range(1, settings["rounds"] + 1):
            path = directory / version / f"normal-{trial}.json.gz"
            events = audit(read(path))
            results.append(dict(file=path.relative_to(directory).as_posix(), version=version,
                                trial=trial, events=events))
    return dict(name=directory.name, trials=results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("suite", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    result = json.dumps(series(args.suite), ensure_ascii=False, indent=2, allow_nan=False)
    if args.out:
        with args.out.open("x", encoding="utf-8") as target:
            target.write(result + "\n")
    else:
        print(result)
