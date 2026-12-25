"""Bakes the Ljaf spade into one compact binary mesh + the matching SVG paths.

Regions (all in one coordinate system, y up, spade height = 2):
  body  : lacquer front  (logo's black, incl. beard and brows)
  face  : porcelain front (everything white inside the full silhouette)
  back  : lacquer back    (full silhouette, no face)
  scar  : line under the eye (its own part so it can light up when live)
  word  : LJAF brush lettering, wrapped on the back
"""
import json, struct, sys
import numpy as np
from scipy import ndimage as ndi, sparse
from scipy.sparse.linalg import spsolve
from skimage import measure
from shapely.geometry import Polygon, MultiPolygon, Point
from shapely.ops import unary_union
import triangle as tr
from svgpathtools import parse_path
import re

OUT = sys.argv[1]
S = 4.0                      # the trace was done at 4x
H = 720                      # working raster, px (spade ~ 690 px tall)

def rings(svg, step):
    d = re.search(r' d="([^"]+)"', open(svg, encoding='utf8').read()).group(1)
    out = []
    for sub in parse_path(d).continuous_subpaths():
        n = max(12, int(sub.length(error=1e-2) / step))
        pts = []
        for seg in sub:
            k = max(1, int(round(seg.length(error=1e-2) / step)))
            for t in np.linspace(0, 1, k, endpoint=False):
                p = seg.point(t); pts.append((p.real / S, p.imag / S))
        out.append(np.array(pts))
    return out

def evenodd(rs):
    g = Polygon()
    for r in sorted((Polygon(r).buffer(0) for r in rs), key=lambda p: -p.area):
        g = g.symmetric_difference(r)
    return g

def polys(g):
    if g.is_empty: return []
    return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon']

def smooth_ring(pts, sigma, keep_deg=50, step=1.0):
    """Gaussian smoothing along the arc, pinned at real corners."""
    p = np.asarray(pts, float)
    if np.allclose(p[0], p[-1]): p = p[:-1]
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[p, p[:1]], axis=0).T))]
    n = int(d[-1] / step); s = np.linspace(0, d[-1], n, endpoint=False)
    q = np.c_[np.interp(s, d, np.r_[p[:, 0], p[0, 0]]), np.interp(s, d, np.r_[p[:, 1], p[0, 1]])]
    w = max(3, int(7 / step))
    a = q - np.roll(q, w, 0); b = np.roll(q, -w, 0) - q
    ang = np.degrees(np.abs(np.arctan2(a[:, 0]*b[:, 1]-a[:, 1]*b[:, 0], (a*b).sum(1))))
    corners = [i for i in range(n) if ang[i] > keep_deg and ang[i] == max(ang[(i+k) % n] for k in range(-3*w, 3*w+1))]
    if not corners:
        return ndi.gaussian_filter1d(q, sigma/step, axis=0, mode='wrap'), []
    out = []
    for i, c in enumerate(corners):
        e = corners[(i+1) % len(corners)]
        idx = np.arange(c, e if e > c else e+n) % n
        seg = np.r_[q[idx], q[e:e+1]]
        # odd reflection keeps the corner points fixed
        m = min(len(seg)-1, int(4*sigma/step)+1)
        pad = np.r_[2*seg[0]-seg[m:0:-1], seg, 2*seg[-1]-seg[-2:-m-2:-1]]
        out.append(ndi.gaussian_filter1d(pad, sigma/step, axis=0)[m:m+len(seg)-1])
    return np.vstack(out), corners

# ---------------------------------------------------------------- regions
black = evenodd(rings('spade.svg', 5))
parts = sorted(polys(black), key=lambda p: -p.area)
print('black parts', [(round(p.area), [round(v) for v in p.bounds]) for p in parts])
body0 = parts[0]
foot0 = [p for p in parts if p.bounds[1] > 480 and p.area > 5000][0]
details = [p for p in parts if p is not body0 and p is not foot0]
scar0 = min((p for p in details), key=lambda p: (p.bounds[2]-p.bounds[0])/(p.bounds[3]-p.bounds[1]))
brows0 = [p for p in details if p is not scar0]

# symmetry axis from the foot and the tip
tip = min(body0.exterior.coords, key=lambda c: c[1])
ax = (foot0.bounds[0] + foot0.bounds[2]) / 2 * .5 + (body0.bounds[0] + body0.bounds[2]) / 2 * .5
print('axis', ax, 'tip', tip)

def sym(poly, sigma, tipfix=False):
    """mirror-average the exterior through signed distance, then smooth"""
    R = 3
    x0, y0, x1, y1 = poly.bounds; hw = max(ax-x0, x1-ax) + 12
    W = int(2*hw*R) | 1; HH = int((y1-y0+24)*R)
    from skimage.draw import polygon2mask
    e = np.array(poly.exterior.coords)
    m = polygon2mask((HH, W), np.c_[(e[:, 1]-y0+12)*R, (e[:, 0]-ax+hw)*R])
    sd = ndi.distance_transform_edt(m) - ndi.distance_transform_edt(~m)
    sd = (sd + sd[:, ::-1]) / 2
    c = max(measure.find_contours(sd, 0), key=len)
    pts = np.c_[c[:, 1]/R - hw + ax, c[:, 0]/R + y0 - 12]
    if tipfix:
        t0 = pts[:, 1].min(); keep = pts[:, 1] > t0 + 22; j = int(np.argmin(np.where(keep, 0, 1)*0 + pts[:, 1]))
        pts = np.roll(pts[:-1] if np.allclose(pts[0], pts[-1]) else pts, -j, 0); pts = pts[pts[:, 1] > t0 + 22]
        w = pts[(pts[:, 1] < t0 + 95) & (pts[:, 0] > ax)]; b, a = np.polyfit(w[:, 0], w[:, 1], 1)
        apex = [ax, a + b*ax]; near = np.linspace(0, 1, 26)[1:-1, None]
        pts = np.vstack([[apex], apex + (pts[0]-apex)*near, pts, pts[-1] + (np.array(apex)-pts[-1])*near])
    q, k = smooth_ring(pts, sigma, 40)
    print('sym corners', len(k), 'pts', len(q))
    return Polygon(q).buffer(0)

# Outer spade without its face opening: close the neck so only the silhouette is left.
closed = Polygon(body0.exterior).union(evenodd(rings('spade.svg', 5)).convex_hull.intersection(
    Polygon([(ax-75, 300), (ax+75, 300), (ax+62, 560), (ax-62, 560)])))
hull_spade = sym(Polygon(polys(closed)[0].exterior), 9, True)
foot = sym(foot0, 7)
u0 = unary_union([hull_spade, foot]); fil = u0.buffer(36, 64).buffer(-36, 64).intersection(Polygon([(ax-105, 520), (ax+105, 520), (ax+105, 690), (ax-105, 690)]))
sil = unary_union([u0, fil]).buffer(3).buffer(-3)     # concave fillets: the neck flows into the foot
sil = max(polys(sil), key=lambda p: p.area); sil = Polygon(sil.exterior)

# white = silhouette minus the traced black (face edges keep the hand-drawn asymmetry)
face_hole = [Polygon(r) for r in body0.interiors]
neck = sil.difference(Polygon(body0.exterior).buffer(0)).difference(foot)
neck = [p for p in polys(neck.buffer(-.8).buffer(.8)) if Point(ax, 540).distance(p) < 40]
white = unary_union(face_hole + neck).buffer(0)
smoothed = []
for p in polys(white):
    if p.area < 60: continue
    q, _ = smooth_ring(p.exterior.coords, 1.6, 48, .5)
    smoothed.append(Polygon(q).buffer(0))
white = unary_union(smoothed)
brows = unary_union([Polygon(smooth_ring(p.exterior.coords, 1.2, 60, .4)[0]).buffer(0) for p in brows0])
scar = Polygon(smooth_ring(scar0.exterior.coords, 1.2, 70, .4)[0]).buffer(.5)
lac = unary_union([sil.difference(white), brows])
lac = unary_union([p for p in polys(lac) if p.area > 20])
face = white.buffer(2.2).intersection(sil)

from shapely import distance, points
# ---------------------------------------------------------------- inflate
R = 2.0
X0, Y0, X1, Y1 = sil.bounds
nx, ny = int((X1-X0+16)*R), int((Y1-Y0+16)*R)
from PIL import Image, ImageDraw
def mask(g, ss=3):
    im = Image.new('L', (nx*ss, ny*ss), 0); dr = ImageDraw.Draw(im)
    tp = lambda c: [((x-X0+8)*R*ss, (y-Y0+8)*R*ss) for x, y in c]
    for p in polys(g):
        dr.polygon(tp(p.exterior.coords), fill=255)
        for i in p.interiors: dr.polygon(tp(i.coords), fill=0)
    return np.asarray(im.resize((nx, ny), Image.BOX)) > 127

def poisson(g):
    m = mask(g); idx = -np.ones(m.shape, int); idx[m] = np.arange(m.sum()); n = m.sum()
    yy, xx = np.nonzero(m); rows, cols = [], []
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        j = idx[np.clip(yy+dy, 0, ny-1), np.clip(xx+dx, 0, nx-1)]; ok = j >= 0
        rows.append(idx[yy, xx][ok]); cols.append(j[ok])
    r = np.concatenate(rows); c = np.concatenate(cols)
    A = sparse.csc_matrix((-np.ones(len(r)), (r, c)), (n, n)) + sparse.diags(np.full(n, 4.0), format='csc')
    u = np.zeros(m.shape); u[m] = spsolve(A, np.full(n, 1/R**2)); return u, m

def surface(g, k, cap=None):
    """returns z(x,y), n(x,y) samplers in trace units"""
    u, m = poisson(g)
    if cap: u = cap * (1 - np.exp(-u / cap))                # flatten the top of large areas
    u = ndi.gaussian_filter(u, .8)
    gy, gx = np.gradient(u, 1/R)
    def samp(a, p): return ndi.map_coordinates(a, [(p[:, 1]-Y0+8)*R-.5, (p[:, 0]-X0+8)*R-.5], order=1, mode='nearest')
    def f(p, edge):
        uu = np.maximum(samp(u, p), 0); uu[edge] = 0
        n = np.c_[-k*samp(gx, p), -k*samp(gy, p), 2*np.sqrt(uu) + 1e-4]
        return k*np.sqrt(uu), n / np.linalg.norm(n, axis=1, keepdims=True)
    return f

def mesh(g, area, seg, inset=()):
    """CDT of a region; inset rings keep the rolled edge round"""
    P, E, HO = [], [], []
    def ring(c, closed=True):
        c = np.asarray(c)[:-1]; b = sum(map(len, P)); P.append(c)
        i = np.arange(len(c)); E.append(np.c_[i, np.roll(i, -1)] + b)
    def resample(r, seg):
        r = r.simplify(.05); L = r.length; ex = np.array(r.coords)
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(ex, axis=0).T))]
        a = ex[:-1]-np.roll(ex[:-1], 1, 0); b = ex[1:]-ex[:-1]
        an = np.degrees(np.abs(np.arctan2(a[:, 0]*b[:, 1]-a[:, 1]*b[:, 0], (a*b).sum(1))))
        s = np.unique(np.round(np.r_[np.linspace(0, d[-1], max(8, int(L/seg)), endpoint=False), d[:-1][an > 28]], 3))
        s = s[np.r_[True, np.diff(s) > seg*.2]]
        q = np.c_[np.interp(s, d, ex[:, 0]), np.interp(s, d, ex[:, 1])]; return np.r_[q, q[:1]]
    nb = 0
    for p in polys(g):
        for r in [p.exterior, *p.interiors]: ring(resample(r, seg))
        for i in p.interiors: HO.append(Polygon(i).representative_point().coords[0])
    nb = sum(map(len, P))
    for o in inset:
        for p in polys(g.buffer(-o)):
            if p.area < 4: continue
            for r in [p.exterior, *p.interiors]: ring(resample(r, seg*(1.1 + o/26)))
    d = dict(vertices=np.vstack(P), segments=np.vstack(E))
    # inner rings of holes would also be read as holes only if listed, so list real ones
    if HO: d['holes'] = np.array(HO)
    t = tr.triangulate(d, f'pq25a{area}')
    v = t['vertices']; m = t['vertex_markers'].ravel()
    from shapely import distance, points
    edge = m == 1
    return v, t['triangles'], edge

def fem(v, t, edge, cap):
    """Poisson on the mesh itself: smooth height and gradient, no pixel stairs"""
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    A2 = (b[:, 0]-a[:, 0])*(c[:, 1]-a[:, 1]) - (b[:, 1]-a[:, 1])*(c[:, 0]-a[:, 0])
    gx = np.c_[b[:, 1]-c[:, 1], c[:, 1]-a[:, 1], a[:, 1]-b[:, 1]] / A2[:, None]
    gy = np.c_[c[:, 0]-b[:, 0], a[:, 0]-c[:, 0], b[:, 0]-a[:, 0]] / A2[:, None]
    ar = np.abs(A2)/2; n = len(v)
    I = np.repeat(t, 3, 1).ravel(); J = np.tile(t, 3).ravel()
    K = ((gx[:, :, None]*gx[:, None, :] + gy[:, :, None]*gy[:, None, :]) * ar[:, None, None]).ravel()
    K = sparse.csr_matrix((K, (I, J)), (n, n)); f = np.bincount(t.ravel(), np.repeat(ar/3, 3), n)
    fr = ~edge; u = np.zeros(n); u[fr] = spsolve(K[fr][:, fr].tocsc(), f[fr])
    if cap: u = cap*(1-np.exp(-u/cap))
    w = np.bincount(t.ravel(), np.repeat(ar, 3), n)
    G = np.c_[[np.bincount(t.ravel(), np.repeat((u[t]*g).sum(1)*ar, 3), n)/w for g in (gx, gy)]].T
    M = sparse.csr_matrix((np.ones(len(I)), (I, J)), (n, n)); M.data[:] = 1; M = sparse.diags(1/np.asarray(M.sum(1)).ravel()) @ M
    for _ in range(16): G = np.where(edge[:, None], G, .5*G + .5*(M @ G))
    E = np.nonzero(edge)[0]; H = G.copy()
    for _ in range(3): H[E] = (M[E][:, E] @ H[E]) / np.asarray(M[E][:, E].sum(1))
    G = H
    return u, G

def puff(v, t, edge, k, cap, base=None, g=None):
    if g is None: u, G = fem(v, t, edge, cap)
    else:       # solve on a much finer mesh, carry only the values over
        from scipy.interpolate import LinearNDInterpolator
        fv, ft, fe = mesh(g, 5, 2, (.35, .8, 1.5, 2.6, 4.2, 6.4)); fu, fG = fem(fv, ft, fe, cap)
        q = LinearNDInterpolator(fv, np.c_[fu, fG])(v); lost = np.isnan(q[:, 0])
        from scipy.spatial import cKDTree
        q[lost] = np.c_[fu, fG][cKDTree(fv).query(v[lost])[1]]
        u, G = np.where(edge, 0, q[:, 0]), q[:, 1:]; print('  fine', len(fv))
    q = np.sqrt(np.maximum(u, 0)); z = k*q; n = np.c_[-k*G, 2*q + 1e-4]
    if base is not None:
        bz, bn = base(v, np.zeros(len(v), bool)); z = z + bz; n[:, :2] += 2*q[:, None]*bn[:, :2]/bn[:, 2:]
    return z, n/np.linalg.norm(n, axis=1, keepdims=True)

SC = 2 / (Y1-Y0); CX, CY = ax, (Y0+Y1)/2
def finish(v, z, n, tri, flip=False):
    p = np.c_[(v[:, 0]-CX)*SC, -(v[:, 1]-CY)*SC, z*SC]; n = n * [1, -1, 1]
    a, b, c = p[tri[:, 0]], p[tri[:, 1]], p[tri[:, 2]]
    if np.cross(b-a, c-a)[:, 2].sum() < 0: tri = tri[:, ::-1]
    if flip: p = p*[1, 1, -1]; n = n*[1, 1, -1]; tri = tri[:, ::-1]
    return p, n, tri

out = {}
f_b = surface(sil, .86, 3000)                      # only for wrapping the lettering
f_f = surface(sil, .16, 2600)
body = unary_union([p for p in polys(lac) if p.distance(brows) > 1 or p.area > 1000])
v, t, e = mesh(body, 190, 5.6, (.7, 2.2, 4.8, 8.5, 13.5, 20, 28, 37.5, 48.5, 61, 75)); z, n = puff(v, t, e, 1.02, 2600, f_f, body)
outer = e & (distance(points(v), sil.boundary) < .3); z[e] -= 1.0; z[outer] = -1.2; out['body'] = finish(v, z, n, t)
v, t, e = mesh(sil, 420, 7, (.7, 2.4, 5.6, 10.5, 17, 25.5, 36, 49, 65)); z, n = puff(v, t, e, .86, 3000, None, sil); z[e] = -1.2; out['back'] = finish(v, z, n, t, True)
v, t, e = mesh(brows, 6, 2.2, (.7, 1.8)); z, n = puff(v, t, e, 1.1, None, f_f); z[e] -= .4; out['brows'] = finish(v, z+.1, n, t)
v, t, e = mesh(scar, 2.2, 1.6); z, n = puff(v, t, e, 1.1, None, f_f); z[e] -= .4; out['scar'] = finish(v, z+.1, n, t)
v, t, e = mesh(face, 160, 5, (2.4, 4.5, 8, 14)); z, n = f_f(v, np.zeros(len(v), bool)); out['face'] = finish(v, z, n, t)
from shapely import distance, points
ao_d = distance(points(v), body.boundary); inside = np.array([body.contains(p) for p in points(v)])
AO = {'face': 1 - .5*np.exp(-np.where(inside, 0, ao_d)/5.5)}
f_s = surface(scar, 1.1); v, t, e = mesh(scar, 2.2, 1.6); z, n = f_s(v, e); base, _ = f_f(v, np.zeros(len(v), bool)); out['scar'] = finish(v, z+base+.15, n, t)

word = evenodd(rings('word.svg', 9)).simplify(.3)
word = unary_union([p for p in polys(word) if p.area > 25])
wx0, wy0, wx1, wy1 = word.bounds; ws = 395/(wx1-wx0)
from shapely import affinity
# mirrored because it is read from behind
word = affinity.translate(word, -(wx0+wx1)/2, -(wy0+wy1)/2); word = affinity.scale(word, -ws, ws, origin=(0, 0)); word = affinity.translate(word, ax, Y0+(Y1-Y0)*.535)
v, t, e = mesh(word, 40, 3.4); z, n = f_b(v, np.zeros(len(v), bool)); out['word'] = finish(v, z+.9, n, t, True)

# ---------------------------------------------------------------- write
head, blob, off = [], b'', 0
ext = max(np.abs(p).max() for p, _, _ in out.values())
for k, (p, n, t) in out.items():
    used = np.unique(t); mp = -np.ones(len(p), int); mp[used] = np.arange(len(used)); p, n, t = p[used], n[used], mp[t]; ao = AO[k][used] if k in AO else np.ones(len(p))
    g = np.clip(((p[:, :2]/ext+1)*511), 0, 1023).astype(int)
    mo = sum(((g[:, 0]>>b&1)<<(2*b)) | ((g[:, 1]>>b&1)<<(2*b+1)) for b in range(10))
    o = np.argsort(mo, kind='stable'); inv = np.empty(len(o), int); inv[o] = np.arange(len(o)); p, n, t = p[o], n[o], inv[t]; ao = ao[o]
    t = np.array([np.roll(r, -int(np.argmin(r))) for r in t]); t = t[np.lexsort((t[:, 1], t[:, 0]))]
    assert len(p) < 65536
    zz = lambda a: ((a << 1) ^ (a >> 31)).astype(np.uint32)
    def plane(a, wide=True):
        d = zz(np.diff(a.astype(np.int32), prepend=0)); lo = (d & 255).astype('u1').tobytes()
        return lo + ((d >> 8) & 255).astype('u1').tobytes() if wide else lo
    q = np.round(p/ext*16383).astype(int); m = np.round(n[:, :2]*500).astype(int)
    b = b''.join(plane(q[:, c]) for c in range(3)) + b''.join(plane(m[:, c]) for c in range(2)) + plane(np.round(ao*255).astype(int))
    b += plane(t[:, 0]) + b''.join(((lambda d: (d & 255).astype('u1').tobytes() + (d >> 8 & 255).astype('u1').tobytes())(zz(t[:, c]-t[:, 0]))) for c in (1, 2))
    head.append(dict(n=k, v=len(p), t=len(t), s=int(np.sign(n[:, 2].mean())))); blob += b
    print(k, 'verts', len(p), 'tris', len(t), 'z', p[:, 2].min().round(3), p[:, 2].max().round(3))
h = json.dumps(dict(e=float(ext), p=head), separators=(',', ':')).encode(); h += b' ' * (-(len(h)+4) % 4)
open(f'{OUT}/pik.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob)

# ---------------------------------------------------------------- svg twins (viewBox -100 -100 200 200, same scale)
def path(g, tol=.05):
    d = ''
    for p in polys(g):
        for r in [p.exterior, *p.interiors]:
            c = np.array(r.simplify(tol).coords)[:-1]; c = np.c_[(c[:, 0]-CX)*SC*100, (c[:, 1]-CY)*SC*100].round(2)
            if len(c) < 3: continue
            i = int(np.argmin(c[:, 1])); c = np.roll(c, -i, 0)      # start at the top so the contour draws from the tip
            d += 'M' + 'L'.join(f'{x:g} {y:g}' for x, y in c) + 'Z'
    return d
json.dump(dict(sil=path(sil), lac=path(lac), scar=path(scar)), open(f'{OUT}/paths.json', 'w'))
import gzip
print('bin', len(open(f'{OUT}/pik.bin','rb').read()), 'gz', len(gzip.compress(open(f'{OUT}/pik.bin','rb').read())), 'svg', {k: len(v) for k, v in json.load(open(f'{OUT}/paths.json')).items()})
print('bounds', sil.bounds, 'aspect', (X1-X0)/(Y1-Y0))

# ---------------------------------------------------------------- lettering for the page
ps = [p for p in polys(evenodd(rings('word.svg', 7))) if p.area > 6]
x0, y0 = min(p.bounds[0] for p in ps), min(p.bounds[1] for p in ps); x1, y1 = max(p.bounds[2] for p in ps), max(p.bounds[3] for p in ps)
d = ''
for p in sorted(ps, key=lambda p: p.bounds[0]):
    for r in [p.exterior, *p.interiors]:
        c = np.array(r.simplify(.22).coords)[:-1] - [x0, y0]
        if len(c) >= 3: d += 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in c) + 'Z'
json.dump(dict(d=d, w=round(x1-x0, 1), h=round(y1-y0, 1)), open(f'{OUT}/word.json', 'w'))
