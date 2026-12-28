"""Publish a ZIP or executable JAR only after the whole archive is readable."""
from contextlib import contextmanager
import os
from stat import S_IMODE
from uuid import uuid4
from zipfile import BadZipFile, ZipFile, ZIP_DEFLATED


@contextmanager
def atomic_zip(target, *, compresslevel=None, validate=None):
    # Exclusive creation beside the destination keeps the normal umask and
    # guarantees that the final rename stays on the same filesystem.
    pending = target.with_name(f'.{target.name}.{uuid4().hex}.tmp')
    stream = pending.open('x+b')
    try:
        with stream:
            with ZipFile(stream, 'w', ZIP_DEFLATED, compresslevel=compresslevel) as archive:
                yield archive
            # The central directory is written on close. Surface delayed I/O
            # errors before touching the previous release.
            stream.flush()
            os.fsync(stream.fileno())
        with ZipFile(pending) as check:
            if not check.infolist() or check.namelist() != archive.namelist():
                raise BadZipFile(f'Incomplete archive: {target}')
            bad = check.testzip()
            if bad is not None:
                raise BadZipFile(f'Invalid entry in {target}: {bad}')
            if validate is not None:
                validate(check)
        try:
            mode = S_IMODE(target.stat().st_mode)
        except FileNotFoundError:
            pass
        else:
            pending.chmod(mode)
        os.replace(pending, target)
    finally:
        pending.unlink(missing_ok=True)
