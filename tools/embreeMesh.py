"""Hand triangles to Embree without copying them.

embreex copies a mesh one triangle at a time, which takes two and a half minutes
for the whole site. Embree itself can read our file in place, at once. embreex
does not offer that, so this calls the library it already loaded. Anything
unexpected falls back to the slow copy, which gives the same rays.
"""
import ctypes as C
import tempfile
import numpy as np
import embreex
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh

TRIANGLES, INDICES, VERTICES, FLOAT3, UINT3 = 0, 0, 1, 0x9003, 0x5003


def open_scene(tris, compact=130e6):
    try:
        return shared(tris, compact)
    except Exception as e:
        print('Copying the mesh, about three minutes:', e, flush=True)
        scene = rtcs.EmbreeScene()
        TriangleMesh(scene, tris)
        return scene


def shared(tris, compact):
    # Embree reads four bytes past the last corner. A mapped file has them unless
    # it ends exactly on a page.
    if tris.nbytes % 4096 == 0 or tris.nbytes % 4096 > 4080:
        tris = np.concatenate([np.asarray(tris), np.zeros((1, 3, 3), 'f4')])
    # Where embreex keeps its handle, known for this layout of the object.
    if rtcs.EmbreeScene.__basicsize__ != 40:
        raise RuntimeError('unknown embreex ' + getattr(embreex, '__version__', ''))
    paths = {line.split()[-1] for line in open('/proc/self/maps') if 'libembree4' in line}
    lib = C.CDLL(paths.pop())

    def call(name, result, *kinds):
        f = getattr(lib, name)
        f.restype, f.argtypes = result, kinds
        return f

    P, N = C.c_void_p, C.c_size_t
    scene = rtcs.EmbreeScene()
    handle = C.c_uint64.from_address(id(scene) + 16).value
    device = call('rtcGetSceneDevice', P, P)(handle)
    geometry = call('rtcNewGeometry', P, P, C.c_int)(device, TRIANGLES)
    share = call('rtcSetSharedGeometryBuffer', None, P, C.c_int, C.c_uint, C.c_int, P, N, N, N)
    # Only the build reads the order of the corners. In a file the machine can drop it
    # again when memory runs short: 2.4 GB for 200 million triangles.
    held = tempfile.TemporaryFile(dir='.')
    order = np.memmap(held, 'u4', 'w+', shape=(len(tris) * 3,))
    for at in range(0, len(order), 1 << 24):
        order[at:at + (1 << 24)] = np.arange(at, min(len(order), at + (1 << 24)), dtype='u4')
    order.flush()
    share(geometry, VERTICES, 0, FLOAT3, tris.ctypes.data, 0, 12, len(tris) * 3)
    share(geometry, INDICES, 0, UINT3, order.ctypes.data, 0, 12, len(tris))
    call('rtcCommitGeometry', None, P)(geometry)
    call('rtcAttachGeometry', C.c_uint, P, P)(handle, geometry)
    # The usual tree takes 69 bytes a triangle and the compact one 43, for rays about
    # 1.6 times slower. With 150 million triangles the usual one no longer fits in the
    # 16 GB of a free machine: release 33's first trace was killed while building it.
    if len(tris) > compact:
        call('rtcSetSceneFlags', None, P, C.c_int)(handle, 2)
    error = call('rtcGetDeviceError', C.c_int, P)(device)
    if error:
        raise RuntimeError('Embree error %d' % error)
    # The buffers must live as long as the scene.
    kept.append((tris, order))
    return scene


kept = []
