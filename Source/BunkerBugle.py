# BunkerBugle icon: a bunker that blows a red bugle, someone looks out
import bpy, sys
from math import sin, cos, pi, sqrt, radians, exp
from mathutils import Vector
out, size, samples = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
sc = bpy.context.scene

def lin(h):
    return [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))] + [1]
def mat(name, col, rough=.45, coat=0, sss=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = .5 if coat else .28; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.3, .15, .05)
    return m
def mesh(name, v, f, m, solid=0, sub=2, offset=0, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o); me.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    if solid: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = solid; s.offset = offset
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = radians(50)
    if sub: s = o.modifiers.new('u', 'SUBSURF'); s.levels = s.render_levels = sub
    for p in me.polygons: p.use_smooth = True
    return o
def rings(name, rs, m, wrap=True, cap0=False, cap1=False, **k):
    n = len(rs[0]); v = [p for r in rs for p in r]; f = []
    for i in range(len(rs) - 1):
        for j in range(n if wrap else n - 1):
            a, b = i*n + j, i*n + (j+1) % n; f.append((a, b, b+n, a+n))
    if cap0: v.append(sum((Vector(p) for p in rs[0]), Vector()) / n); f += [(len(v)-1, (j+1) % n, j) for j in range(n)]
    if cap1: v.append(sum((Vector(p) for p in rs[-1]), Vector()) / n); q = (len(rs)-1)*n; f += [(len(v)-1, q+j, q+(j+1) % n) for j in range(n)]
    return mesh(name, v, f, m, **k)
def tube(name, pts, r, m, radii=None):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; c.resolution_u = 16
    s = c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u = True; s.order_u = 4
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    o = bpy.data.objects.new(name, c); sc.collection.objects.link(o); c.materials.append(m); return o
def ball(name, loc, scale, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, location=loc); o = bpy.context.object; o.name = name; o.scale = scale
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

N = 128
def lathe(name, prof, m, axis='z', warp=None, **k):
    R = []
    for r, h in prof:
        row = []
        for j in range(N):
            t = 2*pi*j/N; p = (r*cos(t), r*sin(t), h) if axis == 'z' else (r*cos(t), h, r*sin(t))
            row.append(warp(*p) if warp else p)
        R.append(row)
    return rings(name, R, m, sub=2, **k)
def group(name, objs, loc, rot, scale=1):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc; e.rotation_euler = [radians(a) for a in rot]; e.scale = (scale,)*3
    for o in objs: o.parent = e
    return e
import numpy as np
def slab(name, pts, y0, y1, m, bevel=.08, seg=6):      # polygon in the picture plane (x, z), thick along y, soft edges
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, (i+1) % n, (i+1) % n + n, i + n) for i in range(n)]
    o = mesh(name, v, f, m, sub=0); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = radians(40); b.harden_normals = True
    return o
# Soft distance fields for shapes that melt into each other
class Field:
    def __init__(s, lo=-2.4, hi=2.4, H=.02):
        s.lo, s.H = lo, H; a = lo + H*np.arange(int((hi - lo)/H)); s.X, s.Y, s.Z = np.meshgrid(a, a, a, indexing='ij'); s.d = None
    def ell(s, c, r, rot=(0, 0, 0)):
        from mathutils import Euler
        M = np.array(Euler([radians(a) for a in rot]).to_matrix()).T; q = [s.X - c[0], s.Y - c[1], s.Z - c[2]]
        x, y, z = [sum(M[i][j]*q[j] for j in range(3)) for i in range(3)]
        k0 = np.sqrt((x/r[0])**2 + (y/r[1])**2 + (z/r[2])**2); k1 = np.sqrt((x/r[0]**2)**2 + (y/r[1]**2)**2 + (z/r[2]**2)**2)
        return k0*(k0 - 1)/np.maximum(k1, 1e-6)
    def add(s, e, k=.2): s.d = e if s.d is None else s.join(s.d, e, k)
    def cut(s, e, k=.08): s.d = -s.join(-s.d, e, k)
    @staticmethod
    def join(a, b, k): h = np.clip(.5 + .5*(b - a)/k, 0, 1); return b*(1 - h) + a*h - k*h*(1 - h)
    def mesh(s, name, m):
        import openvdb
        g = openvdb.FloatGrid(1.0); g.copyFromArray(s.d.astype(np.float32)); v, q = g.convertToQuads(0.0)
        o = mesh(name, [tuple(p) for p in (v*s.H + s.lo).tolist()], [tuple(f) for f in q.tolist()], m, sub=0)
        k = o.modifiers.new('sm', 'SMOOTH'); k.factor = .5; k.iterations = int(.0072/s.H**2) + 2; return o
KEY, FILL, FRONT, WORLD, ROT, CAM = 950, 280, 0, .45, (0, 0, 0), 2.5       # light strengths, turn and camera height, set per icon below
BRASS, HORN, HORN2, STEEL = mat('brass', 'e39a12', .33, .25), mat('horn', 'dd1a28', .38, .2), mat('horn2', '5c0610', .5), mat('steel', '66746c', .6)
SWAP = lambda x, y, z: (z, y, x)
def bell(L, r0, R, m, inner, rim=None, x0=0, power=3.4, roll=.085, deep=.42):      # a horn along x, open at the far end
    q = lambda s: r0 + (R - r0)*(.12*s + .88*s**power); K = 26
    P = [(q(i/K), x0 + L*i/K) for i in range(K + 1)]
    I = [(q(i/K) - .055, x0 + L*i/K) for i in range(K, int(K*deep), -1)]
    o = [lathe('bell', P, m, warp=SWAP), lathe('inside', I, inner, warp=SWAP, cap1=True)]
    c = [(q(1) - .028 + roll*cos(a), x0 + L + roll*sin(a)) for a in [2*pi*i/16 for i in range(17)]]
    o.append(lathe('rim', c, rim or m, warp=SWAP)); return o
def bunker():
    F = Field(-2.4, 2.4); F.add(F.ell((-.55, 0, -.62), (1.62, 1.45, 1.85))); F.cut(F.Z + .95, .12); F.cut(F.ell((-.72, -1.42, .12), (1.22, .75, .31)), .07); F.mesh('dome', STEEL)
    lathe('foot', [(0, -1.42), (1.62, -1.42), (1.76, -1.35), (1.8, -1.15), (1.76, -.95), (1.62, -.88), (0, -.88)], mat('steel2', '3f4a45', .6), warp=lambda x, y, z: (x - .55, y*.9, z))
    ball('dark', (-.70, -.5, .12), (1.05, .55, .45), mat('dark', '08090c', .8))
    for x in (-1.25, -.60): ball('eye', (x, -1.0, .12), (.235, .14, .235), mat('eye', 'fff6dc', .4)); ball('pupil', (x + .06, -1.125, .12), (.11, .05, .12), mat('pupil', '08090c', .3))

# The picture
bunker(); h = bell(1.95, .22, 1.08, HORN, HORN2, BRASS, x0=.30, roll=.10) + [tube('pipe', [(-.6, 0, 0), (-.2, 0, 0), (.2, 0, 0), (.5, 0, 0)], .22, HORN)]
h += [lathe('ring', [(.0, .28), (.31, .28), (.35, .33), (.35, .47), (.31, .52), (0, .52)], BRASS, warp=SWAP)]
group('horn', h, (-.10, -1.0, .06), (0, -43, -26)); ROT, CAM, FRONT, KEY = (0, 0, 8), 3.6, 600, 900
# Camera and light
root = group('icon', [o for o in sc.objects if o.parent is None], (0, 0, 0), ROT)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
tgt = Vector((0, 0, 0)); cam.location = tgt + Vector((0, -20, CAM)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_width = 36; cam.data.lens = 36 * 20.1 / 4.95
def light(loc, e, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, -.2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light((-5, -7, 7), KEY, 5, (1, .97, .92)); light((5, -5, .5), FILL, 6); light((3, 5, 5), 300, 3); light((-5, 3, 1), 120, 3)
if FRONT: light((-1.5, -11, 2.2), FRONT, 3.5)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = WORLD
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(samples); sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('CPU render:', e)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x = sc.render.resolution_y = int(size); sc.render.image_settings.color_mode = 'RGBA'
# Fit the object to the frame
from bpy_extras.object_utils import world_to_camera_view as view
sc.render.resolution_percentage = 100; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
for o in sc.objects:
    if o.type not in ('MESH', 'CURVE'): continue
    ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [view(sc, cam, ev.matrix_world @ v.co) for v in me.vertices]; ev.to_mesh_clear()
x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); z = .96 / max(x1 - x0, y1 - y0)
cam.data.lens *= z; cam.data.shift_x = ((x0 + x1)/2 - .5) * z; cam.data.shift_y = ((y0 + y1)/2 - .5) * z
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
