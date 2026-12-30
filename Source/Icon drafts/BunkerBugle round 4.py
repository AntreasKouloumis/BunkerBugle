# Draws round 4 of the BunkerBugle icon drafts: blender -b --factory-startup -P "BunkerBugle round 4.py" -- C:\full\path\out.png 1024 96 E   (gives version F)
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

import bmesh
PAPER, PAPER2, INK, RED, GREY, LINE = mat('paper', 'eee4cd', .6), mat('paper2', 'cdbf9f', .6), mat('ink', '14151c', .55), mat('red', 'd3141c', .5), mat('grey', 'a9b4c0', .6), mat('line', '8b867c', .6)
FONT = lambda f: bpy.data.fonts.load('C:/Windows/Fonts/' + f)
def text(s, font, height, m, width=None, thick=.03):     # raised letters, centred on 0, 0 in the picture plane
    c = bpy.data.curves.new('text', 'FONT'); c.body = s; c.font = FONT(font); c.align_x = 'CENTER'; c.extrude = thick; c.bevel_depth = .008; c.materials.append(m)
    o = bpy.data.objects.new('text', c); sc.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; k = height/(max(ys) - min(ys)); kx = width/(max(xs) - min(xs)) if width else k
    for v in me.vertices: v.co = ((v.co.x - (max(xs) + min(xs))/2)*kx, -v.co.z, (v.co.y - (max(ys) + min(ys))/2)*k)
    o = bpy.data.objects.new('text', me); sc.collection.objects.link(o); return o
def bend(o, f, turn=0, at=(0, 0), lift=0):               # turn and move a flat part on the page, then curve it with the page
    dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m = o.data.materials[0]
    bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me); c, s = cos(radians(turn)), sin(radians(turn))
    for v in bm.verts: x, z = v.co.x, v.co.z; v.co = (x*c - z*s + at[0], v.co.y - lift, x*s + z*c + at[1])
    for i in range(-24, 25): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(i*.1 + .003, 0, 0), plane_no=(1, 0, 0))
    for i in range(-10, 11): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, i*.22 + .004), plane_no=(0, 0, 1))
    for v in bm.verts: v.co = f(*v.co)
    bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(m); o = bpy.data.objects.new('part', me); sc.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); return o
def stamp(f, turn, at, w, h, lift):
    fr = slab('frame', rrect(w, h, .16), -.02, .02, RED, .008, 2); hole = slab('hole', rrect(w - .26, h - .26, .09), -.3, .3, RED, .001, 1)
    b = fr.modifiers.new('x', 'BOOLEAN'); b.object = hole; b.solver = 'EXACT'; bend(fr, f, turn, at, lift); bpy.data.objects.remove(hole)
    bend(text('CLASSIFIED', 'ariblk.ttf', h - .52, RED, w - .5, .012), f, turn, at, lift)
if VAR == 'D':       # open newspaper, as held in two hands
    def f(x, y, z):  # the fold is far, the outer edges come forward and flop a little
        a = abs(x); d = -.95*(a/2.1)**1.0 + .32*sin(pi*min(1, a/2.1)); return (x*.93, y + d - .10*(z/1.5)*(a/2.1)**2, z + .13*sin(pi*min(1, a/2.1)) - .10*(a/2.1)**2)
    for i, (w, h, m) in enumerate(((4.3, 3.16, PAPER2), (4.22, 3.08, PAPER), (4.12, 3.0, PAPER2), (4.04, 2.94, PAPER))): bend(slab('page', rrect(w, h, .07), -.035, .035, m, .02, 2), f, lift=i*.075 - .15)
    L = .12
    bend(slab('fold', rrect(.05, 2.9, .02), -.012, .02, PAPER2, .008, 2), f, 0, (0, 0), L)
    for s in (-1, 1):
        x = s*1.02
        if s < 0: bend(text('DAILY', 'georgiab.ttf', .42, INK, 1.6), f, 0, (x, 1.12), L)
        else: bend(slab('pic', rrect(1.6, .95, .05), -.03, .03, GREY, .02, 2), f, 0, (x, .86), L)
        for dx in (-.42, .42):
            for k in range(5 if s < 0 else 4): bend(slab('line', rrect(.74, .15, .04), -.015, .015, LINE, .008, 2), f, 0, (x + dx, (.56 if s < 0 else .10) - .40*k), L)
    stamp(f, 13, (0, -.12), 3.7, 1.12, L + .045)
    ROT, CAM, FRONT = (0, -5, 14), 3.2, 500
else:                # folded newspaper, as held in one hand
    def f(x, y, z):  # half angle of the roll: small at the top, large at the bottom
        s = max(0, min(1.08, (1.85 - z)/3.6)); L, Q = (1.95, 1.95) if VAR == 'E' else (1.5, 2.3)
        R = 1.55/(.30 + (Q if x > 0 else L)*s**1.3); p = x/R
        return ((R - y)*sin(p) + .12*s, R - (R - y)*cos(p) - .45*(1 - s)**2, z + .06*p*p*(1 - s) - .04*x*s)
    for i, (w, h, m, dz) in enumerate(((3.1, 3.5, PAPER2, .1), (3.1, 3.5, PAPER, .06), (3.1, 3.5, PAPER2, .02), (3.1, 3.5, PAPER, -.04))): bend(slab('page', rrect(w, h, .1), -.07, .07, m, .06, 4), f, 0, (0, dz), i*.14 - .2)
    L = .3
    bend(text('DAILY', 'georgiab.ttf', .66, INK, 2.6), f, 0, (0, 1.2), L)
    bend(slab('rule', rrect(2.7, .09, .02), -.02, .02, INK, .01, 2), f, 0, (0, .68), L)
    bend(slab('pic', rrect(1.25, .95, .05), -.03, .03, GREY, .02, 2), f, 0, (-.72, .08), L)
    for k in range(5): bend(slab('line', rrect(1.2, .18, .04), -.015, .015, LINE, .008, 2), f, 0, (.74, .44 - .45*k), L)
    for k in range(2): bend(slab('line', rrect(1.25, .18, .04), -.015, .015, LINE, .008, 2), f, 0, (-.72, -.91 - .45*k), L)
    stamp(f, 15, (-.06, -.14), 2.6, .92, L + .045)
    ROT, FRONT = (0, -8, 18), 400
KEY = 820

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
