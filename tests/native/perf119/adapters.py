"""List current DXGI adapter IDs for isolated Chromium hardware A/B runs.
The LUID can change on reboot. This query does not change driver settings.
"""
import ctypes as c
import json
import sys
import uuid


class AdapterDesc(c.Structure):
    _fields_=[('description',c.c_wchar*128),('vendor',c.c_uint32),('device',c.c_uint32),
              ('subsystem',c.c_uint32),('revision',c.c_uint32),('dedicatedVideo',c.c_size_t),
              ('dedicatedSystem',c.c_size_t),('sharedSystem',c.c_size_t),
              ('low',c.c_uint32),('high',c.c_int32)]


def adapters():
    if sys.platform!='win32':
        raise RuntimeError('DXGI enumeration requires Windows')
    api=c.WinDLL('dxgi')
    ptr=c.c_void_p
    u32=c.c_uint32
    def method(obj,index,*args):
        # IUnknown (3) + IDXGIObject (4) precede IDXGIFactory/IDXGIAdapter.
        addr=c.cast(obj,c.POINTER(c.POINTER(ptr))).contents[index]
        return c.WINFUNCTYPE(u32,ptr,*args)(addr)
    def ok(status):
        if status!=0:
            raise OSError('DXGI returned %#x' % status)
    iid=(c.c_ubyte*16).from_buffer_copy(uuid.UUID('7b7166ec-21c7-44ae-b21a-c9ae321ae369').bytes_le)
    factory=ptr()
    create=api.CreateDXGIFactory
    create.restype=u32
    create.argtypes=[ptr,c.POINTER(ptr)]
    ok(create(c.byref(iid),c.byref(factory)))
    result=[]
    try:
        enum=method(factory,7,u32,c.POINTER(ptr))
        for index in range(64):
            adapter=ptr()
            status=enum(factory,index,c.byref(adapter))
            if status==0x887A0002:  # DXGI_ERROR_NOT_FOUND
                break
            ok(status)
            try:
                d=AdapterDesc()
                ok(method(adapter,8,c.POINTER(AdapterDesc))(adapter,c.byref(d)))
                result.append(dict(name=d.description,vendor=hex(d.vendor),device=hex(d.device),
                                   dedicatedVideoMiB=d.dedicatedVideo/2**20,
                                   sharedSystemMiB=d.sharedSystem/2**20,luid=f'{d.high},{d.low}'))
            finally:
                method(adapter,2)(adapter)
    finally:
        method(factory,2)(factory)
    return result


if __name__=='__main__':
    print(json.dumps(adapters(),indent=2))
