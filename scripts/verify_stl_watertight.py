#!/usr/bin/env python3
"""Zero-dependency Binary STL watertight & Tinkercad limit checker (MIT License — fix3dstl.com)."""
import struct, sys, collections

def check_stl(path):
    with open(path, 'rb') as f:
        data = f.read()
    tris = struct.unpack('<I', data[80:84])[0]
    edges = collections.Counter()
    off = 84
    for _ in range(tris):
        vals = struct.unpack('<12fH', data[off:off+50])
        off += 50
        pts = [tuple(round(vals[i], 3) for i in (3,4,5)), tuple(round(vals[i], 3) for i in (6,7,8)), tuple(round(vals[i], 3) for i in (9,10,11))]
        for a, b in ((pts[0], pts[1]), (pts[1], pts[2]), (pts[2], pts[0])):
            edges[(a, b) if a < b else (b, a)] += 1
    open_edges = sum(1 for c in edges.values() if c == 1)
    non_manifold = sum(1 for c in edges.values() if c > 2)
    size_mb = round(len(data) / (1024*1024), 3)
    print({
        'file': path, 'triangles': tris, 'size_mb': size_mb,
        'open_boundary_edges': open_edges, 'non_manifold_edges': non_manifold,
        'watertight': open_edges == 0 and non_manifold == 0,
        'tinkercad_safe': size_mb <= 25.0 and tris <= 300000,
    })

if __name__ == '__main__':
    check_stl(sys.argv[1])
