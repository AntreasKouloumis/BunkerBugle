# Draws the BunkerBugle icon drafts: blender -b --factory-startup -P "BunkerBugle.py" -- C:\full\path\out.png 1024 128 A   (last word: version A, B or C)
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
import os
import numpy as np
VAR = sys.argv[-1]
def slab(name, pts, y0, y1, m, bevel=.08, seg=6):      # polygon in the picture plane (x, z), thick along y, soft edges
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, (i+1) % n, (i+1) % n + n, i + n) for i in range(n)]
    o = mesh(name, v, f, m, sub=0); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = radians(40); b.harden_normals = True
    return o
def rrect(w, h, r, cx=0, cz=0, k=10):                  # rounded rectangle
    P = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        P += [(cx + sx*(w/2 - r) + r*cos(radians(a0 + 90*i/k)), cz + sz*(h/2 - r) + r*sin(radians(a0 + 90*i/k))) for i in range(k + 1)]
    return P
# Soft distance fields for shapes that melt into each other
class Field:
    def __init__(s, lo=-2.4, hi=2.4, H=float(os.environ.get('GRID', '.03'))):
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

if VAR == 'A':       # manila folder, the page inside is blacked out
    TAN, TAN2, PAGE, INK = mat('tan', 'e0a64e', .5), mat('tan2', 'c98a34', .5), mat('page', 'f6ecd6', .5), mat('ink', '0d0e14', .5)
    back = [(-1.9, -1.35), (1.9, -1.35), (1.9, 1.15), (.15, 1.15), (-.1, 1.5), (-1.75, 1.5), (-1.9, 1.35)]
    slab('back', back, .12, .34, TAN2, .09)
    slab('page', rrect(3.2, 3.0, .12, .05, .42), -.06, .08, PAGE, .05)
    for x, z, l in ((-.42, 1.5, 1.7), (.05, 1.08, 2.6), (-.2, .66, 2.1)): slab('bar', rrect(l, .27, .06, x, z), -.13, -.02, INK, .04)
    f = slab('front', rrect(3.9, 2.0, .2, 0, 0), -.13, .13, TAN, .11); f.location = (0, -.42, -.52); f.rotation_euler = (radians(14), 0, 0)
    ROT = (0, -7, 20)
elif VAR == 'B':     # tear-off calendar with blacked-out lines, one of them opened
    PAGE, HEAD, INK, GOLD, STEEL = mat('page', 'f6ecd6', .5), mat('head', '4d6b2f', .45), mat('ink', '0d0e14', .5), mat('gold', 'f5b21a', .4), mat('steel', '9aa3b1', .3)
    slab('stack', rrect(3.3, 3.3, .3, 0, 0), -.1, .55, mat('stack', 'd8c7a2', .5), .12)
    slab('page', rrect(3.3, 3.3, .3, 0, 0), -.3, -.02, PAGE, .09)
    slab('head', rrect(3.46, 1.0, .28, 0, 1.24), -.44, .62, HEAD, .14)
    for x, z, l, m in ((0, .28, 2.5, INK), (-.35, -.27, 1.8, INK), (0, -.82, 2.5, GOLD), (-.55, -1.34, 1.4, INK)): slab('bar', rrect(l, .36, .09, x, z), -.4, -.25, m, .05)
    for x in (-.85, .85): tube('ring', [(x, -.62, 1.25), (x, -.72, 1.6), (x, -.5, 2.05), (x, .1, 2.15), (x, .45, 1.95), (x, .5, 1.6)], .13, STEEL)
    ROT = (0, -7, 20)
else:                # diary with an open padlock and a blacked-out title
    COVER, PAGE, INK, GOLD, STEEL = mat('cover', '4d6b2f', .5), mat('page', 'f3e6c8', .55), mat('ink', '0d0e14', .5), mat('gold', 'f5b21a', .35), mat('steel', '9aa3b1', .3)
    slab('back', rrect(2.9, 3.7, .25), .38, .62, COVER, .1); slab('front', rrect(2.9, 3.7, .25), -.62, -.38, COVER, .1)
    slab('pages', rrect(2.7, 3.45, .1, .04, 0), -.42, .42, PAGE, .04); slab('spine', rrect(.5, 3.7, .2, -1.32, 0), -.62, .62, COVER, .18)
    slab('label', rrect(1.9, .95, .14, .08, .95), -.7, -.55, PAGE, .05); slab('bar', rrect(1.45, .36, .07, .08, .95), -.78, -.65, INK, .05)
    slab('strap', rrect(1.0, .5, .12, 1.05, -.62), -.76, .7, mat('strap', '2c3f1b', .5), .1)
    lock = [slab('lock', rrect(1.25, 1.05, .24, 0, 0), -.24, .24, GOLD, .14), ball('hole', (0, -.24, .08), (.15, .07, .15), INK), slab('slot', rrect(.14, .34, .05, 0, -.12), -.3, -.2, INK, .03)]
    lock.append(tube('shackle', [(-.36, 0, .3), (-.36, 0, .85), (-.36, 0, 1.28), (0, 0, 1.36), (.36, 0, 1.28), (.36, 0, .95), (.36, 0, .82)], .12, STEEL))
    group('padlock', lock, (.95, -1.02, -.78), (0, 10, 0), 1.12)
    ROT = (0, -7, 24)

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
