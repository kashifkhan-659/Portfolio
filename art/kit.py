"""Shared tools for the 3D models. Run a model script with Blender 5.3, from the project folder:

    blender -b --factory-startup --python art/dragon.py -- [preview folder]

On Windows, `blender` is "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe". The result goes to src/world/models.

Models are built from code, so every change is a change to a script. x points right (the way the dragon flies),
y points away from the viewer and z points up. Colours are the ones in the design notes.
"""
import gzip
import json
import math
import os
import struct
import sys

import bpy
import numpy as np
import openvdb
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
MODELS = os.path.join(HERE, '..', 'src', 'world', 'models')


def rgb(code):
    """Six-digit colour to linear light, which is what Blender and glTF store."""
    s = [int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in s])


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = np.asarray(t)
    return a + (b - a) * (t[..., None] if t.ndim else t)


def spline(points, count):
    """A smooth curve through the points. Extra columns, such as the radius, are smoothed along with the position."""
    p = np.array(points, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for t in np.linspace(0, len(points) - 1, count):
        i = min(int(t), len(points) - 2)
        f, (a, b, c, d) = t - i, p[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)


class Clay:
    """Organic shapes: simple forms on a grid of distances, melted into each other. `k` is how softly they join.
    With `mirror`, everything built at y > 0 also appears at y < 0."""

    def __init__(self, low, high, step, mirror=True):
        self.low, self.step, self.mirror = np.array(low, float), step, mirror
        self.axes = [np.arange(a, b, step, dtype=np.float32) for a, b in zip(low, high)]
        self.d = np.full([len(a) for a in self.axes], 9.0, np.float32)

    def _near(self, low, high, pad):
        """The part of the grid around a form, so that each one only costs what it covers."""
        cut = []
        for i, axis in enumerate(self.axes):
            a, b = low[i] - pad, high[i] + pad
            if i == 1 and self.mirror:
                a = -b
            cut.append(slice(max(0, int((a - axis[0]) / self.step)), max(1, int((b - axis[0]) / self.step) + 2)))
        x, y, z = np.meshgrid(*[axis[c] for axis, c in zip(self.axes, cut)], indexing='ij')
        return tuple(cut), np.stack([x, np.abs(y) if self.mirror else y, z], -1)

    def _join(self, cut, d, k, carve):
        old = self.d[cut]
        if carve:
            h = np.clip(0.5 - 0.5 * (old + d) / k, 0, 1)
            self.d[cut] = old + (-d - old) * h + k * h * (1 - h)
        else:
            h = np.clip(0.5 + 0.5 * (old - d) / k, 0, 1)
            self.d[cut] = old + (d - old) * h - k * h * (1 - h)

    def limb(self, a, b, ra, rb, k=0.15, flat=(1, 1, 1), carve=False):
        """A rounded stick from a to b, with its own radius at each end. `flat` squeezes it along the axes."""
        a, b, f = np.array(a, float), np.array(b, float), np.array(flat, float)
        r = max(ra, rb) / f.min() + k
        cut, p = self._near(np.minimum(a, b), np.maximum(a, b), r)
        q, ab = (p - a) * f, (b - a) * f
        t = np.clip((q @ ab) / max(ab @ ab, 1e-9), 0, 1)
        self._join(cut, np.linalg.norm(q - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t), k, carve)

    def tube(self, points, k=0.15, count=24, **more):
        """Limbs along a curve; each point is x, y, z, radius."""
        s = spline(points, count)
        for a, b in zip(s, s[1:]):
            self.limb(a[:3], b[:3], a[3], b[3], k, **more)

    def ball(self, centre, radii, k=0.15, turn=(0, 0, 0), carve=False):
        """An egg shape. `turn` rotates it, in degrees."""
        c, r = np.array(centre, float), np.array(radii, float) * np.ones(3)
        cut, p = self._near(c, c, r.max() + k)
        q = p - c
        if any(turn):
            q = q @ np.array(Matrix.Rotation(math.radians(turn[2]), 3, 'Z') @ Matrix.Rotation(math.radians(turn[1]), 3, 'Y') @ Matrix.Rotation(math.radians(turn[0]), 3, 'X'))
        near, far = np.linalg.norm(q / r, axis=-1), np.linalg.norm(q / r ** 2, axis=-1)
        self._join(cut, near * (near - 1) / np.maximum(far, 1e-6), k, carve)

    def mesh(self, name, faces=None):
        grid = openvdb.FloatGrid(9.0)
        grid.copyFromArray(self.d)
        grid.transform = openvdb.createLinearTransform(self.step)
        points, quads = grid.convertToQuads(0.0)
        made = add(name, points + self.low, quads[:, ::-1])
        if faces:
            thin(made, faces)
        return made


def add(name, points, faces, colour=None):
    """A new object from numbers."""
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(map(float, p)) for p in points], [], [tuple(map(int, f)) for f in faces])
    data.validate()
    made = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(made)
    if colour is not None:
        paint(made, colour)
    return made


def select(*things):
    bpy.ops.object.select_all(action='DESELECT')
    for thing in things:
        thing.select_set(True)
    bpy.context.view_layer.objects.active = things[0]


def thin(thing, faces):
    """Fewer triangles, keeping the form."""
    triangles = sum(len(p.vertices) - 2 for p in thing.data.polygons)
    if triangles <= faces:
        return thing
    tool = thing.modifiers.new('thin', 'DECIMATE')
    tool.ratio = faces / triangles
    tool.use_symmetry, tool.symmetry_axis = True, 'Y'
    select(thing)
    bpy.ops.object.modifier_apply(modifier=tool.name)
    return thing


def corners(thing):
    """Positions and normals of all points, as arrays."""
    n = len(thing.data.vertices)
    p, q = np.empty(n * 3), np.empty(n * 3)
    thing.data.vertices.foreach_get('co', p)
    thing.data.vertices.foreach_get('normal', q)
    return p.reshape(-1, 3), q.reshape(-1, 3)


def paint(thing, colour):
    """Colours a thing: one colour, one per point, or a function of positions and normals."""
    if callable(colour):
        colour = colour(*corners(thing))
    n = len(thing.data.vertices)
    c = np.ones((n, 4))
    c[:, :3] = colour
    layer = thing.data.color_attributes.get('Col') or thing.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    layer.data.foreach_set('color', c.ravel())
    return thing


def round_off(thing, angle=None):
    """Smooth shading; with an angle in degrees, sharper edges stay sharp."""
    select(thing)
    if angle is None:
        bpy.ops.object.shade_smooth()
    else:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    return thing


def horn(name, points, colour, sides=10, count=14, rings=0):
    """A tapered tube along a curve; each point is x, y, z, radius."""
    s = spline(points, count)
    verts, faces = [], []
    side = Vector((0, 1, 0))
    for i, (x, y, z, r) in enumerate(s):
        ahead = Vector(s[min(i + 1, count - 1), :3] - s[max(i - 1, 0), :3]).normalized()
        side = (side - ahead * side.dot(ahead)).normalized()
        up = ahead.cross(side)
        r = max(r, 0.002) * (1 + rings * (0.5 + 0.5 * math.cos(i * math.pi)))
        for j in range(sides):
            a = 2 * math.pi * j / sides
            verts.append(Vector((x, y, z)) + (side * math.cos(a) + up * math.sin(a)) * r)
    for i in range(count - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces += [tuple(range(sides))[::-1], tuple((count - 1) * sides + j for j in range(sides))]
    return round_off(add(name, verts, faces, colour), 50)


def mirrored(thing):
    """A copy on the other side, y to -y."""
    p, _ = corners(thing)
    twin = thing.copy()
    twin.data = thing.data.copy()
    twin.name = thing.name + '.R'
    bpy.context.collection.objects.link(twin)
    twin.data.vertices.foreach_set('co', (p * [1, -1, 1]).ravel())
    twin.data.flip_normals()
    twin.data.update()
    return twin


def join(name, things):
    select(*things)
    bpy.ops.object.join()
    things[0].name = things[0].data.name = name
    return things[0]


# --- buildings ---

class Blocks:
    """Collects stones, tiles, windows and trees into one mesh. Every face has its own colour.
    `at` moves and turns everything added inside a `with`. `lines` are the edges a pen would draw, for the uncoloured kingdom."""

    def __init__(self, seed=1):
        self.verts, self.faces, self.colours, self.glows, self.spots, self.lines = [], [], [], [], [], []
        self.windows, self.loose, self.quiet = [], [], []
        self.rng, self.move = np.random.default_rng(seed), Matrix()

    def at(self, x=0, y=0, z=0, turn=0, size=1):
        blocks, step = self, Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Scale(size, 4)

        class Place:
            def __enter__(self):
                self.before, blocks.move = blocks.move, blocks.move @ step

            def __exit__(self, *_):
                blocks.move = self.before
        return Place()

    def add(self, verts, faces, colour, glow=0, vary=.05, soft=False, pen=()):
        """`colour` is one colour or one per face, or with `soft` one per point.
        `vary` makes each piece a little lighter or darker than the next. `pen` lists pairs of points to draw a line between."""
        n, c = len(self.verts), rgb(colour) if isinstance(colour, str) else np.array(colour)
        self.lines += [(self.move @ Vector(verts[i]), self.move @ Vector(verts[j])) for i, j in pen]
        self.verts += [tuple(self.move @ Vector(v)) for v in verts]
        self.faces += [tuple(n + i for i in f) for f in faces]
        c = [c[list(f)] for f in faces] if soft else np.broadcast_to(c, (len(faces), 3))
        tint = 1 + self.rng.uniform(-vary, vary)
        self.colours += [k * tint for k in c]
        self.glows += [glow] * len(faces)
        p = np.array([tuple(self.verts[i]) for i in range(n, len(self.verts))])
        self.quiet += [len(faces) and np.sort(np.ptp(p, axis=0))[1] < .42] * len(faces)  # too small to throw a shadow anyone would miss

    def spot(self, kind, x, y, z, **more):
        """A place the game needs to know, such as where a flag hangs."""
        self.spots.append({'kind': kind, 'at': [round(v, 3) for v in self.move @ Vector((x, y, z))], **more})

    def box(self, x, y, z, w, d, h, colour, taper=0, turn=0, lean=0, **more):
        """A block standing on z, centred on x and y. `taper` narrows the top."""
        more.setdefault('pen', [(0, 1), (1, 5), (5, 4), (4, 0), (1, 2), (2, 6), (6, 5), (0, 3), (3, 7), (7, 4), (6, 7)] if max(w, d, h) > .16 else [])
        a, b, t = w / 2, d / 2, 1 - taper
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        put = lambda px, py, pz: (x + px * c - py * s, y + px * s + py * c, z + pz)
        verts = [put(*p) for p in ((-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a * t + lean, -b * t, h), (a * t + lean, -b * t, h), (a * t + lean, b * t, h), (-a * t + lean, b * t, h))]
        self.add(verts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], colour, **more)

    def lathe(self, x, y, profile, sides=20, turn=0, cap=True, bend=0, **more):
        """A round thing from rings of (radius, height, colour); each colour is for the band above its ring."""
        verts, faces, colours, first = [], [], [], profile[0][1]
        for r, z, _ in profile:
            for i in range(sides):
                a = 2 * math.pi * (i + turn) / sides
                verts.append((x + r * math.cos(a) + bend * (z - first) ** 2, y + r * math.sin(a), z))
        for j in range(len(profile) - 1):
            for i in range(sides):
                a, b = j * sides + i, j * sides + (i + 1) % sides
                faces.append((a, b, b + sides, a + sides))
                colours.append(rgb(profile[j][2]) * (1 + self.rng.uniform(-.035, .035)))
        if cap:
            faces.append(tuple((len(profile) - 1) * sides + i for i in range(sides)))
            colours.append(rgb(profile[-1][2]))
        if 'pen' not in more:  # the rings, and the outline as seen from the front
            left = [min(range(sides), key=lambda i: way * math.cos(2 * math.pi * (i + turn) / sides)) for way in (1, -1)]
            more['pen'] = [(j * sides + i, j * sides + (i + 1) % sides) for j in range(len(profile)) for i in range(sides)] + [(j * sides + i, j * sides + sides + i) for j in range(len(profile) - 1) for i in left]
        self.add(verts, faces, colours, **{'vary': .02, **more})

    def _bond(self, long, low, high, count, row=.15, brick=.34):
        """Picks places in a brick pattern, in small groups, so that no two stones overlap."""
        rows, cols = max(1, int((high - low) / row)), max(1, int(long / brick))
        middle, picked = [], set()
        for _ in range(40 * count):
            if len(picked) >= min(count, rows * cols * .7):
                break
            if not middle or self.rng.random() < .22:
                middle = [self.rng.integers(rows), self.rng.integers(cols)]
            at = (middle[0] + self.rng.integers(-1, 2), middle[1] + self.rng.integers(-1, 2))
            if 0 <= at[0] < rows and 0 <= at[1] < cols:
                picked.add((int(at[0]), int(at[1])))
        for i, j in sorted(picked):
            yield (j + .5 * (i % 2) + .5) * brick, low + i * row, brick - .035 - self.rng.uniform(0, .07), row - .025

    def stones(self, x, y, r, low, high, colour, count, narrow=0, sides=(0, 360)):
        """Loose stones that stand out a little from a round wall."""
        start, turn = math.radians(sides[0]), math.radians(sides[1] - sides[0])
        for far, z, w, h in self._bond(turn * r, low, high, count):
            a, near = start + far / r, r * (1 - narrow * (z - low) / max(high - low, .01))
            self._stone(x + math.cos(a) * near, y + math.sin(a) * near, z, w, .07, h, colour, math.degrees(a) + 90)

    def _stone(self, x, y, z, w, d, h, colour, turn=0):
        """Kept for the end, when all windows are known."""
        self.loose.append((self.move.copy(), (x, y, z, w, d, h, colour), turn))

    def _lay_stones(self):
        for move, piece, turn in self.loose:
            self.move, at = move, move @ Vector((piece[0], piece[1], piece[2] + piece[5] / 2))
            size = move.to_scale().x
            if not any(abs((at - middle).dot(side)) < w + piece[3] * size / 2 and abs(at.z - middle.z) < h and (at - middle).length < h + w + .3 for middle, side, w, h in self.windows):
                self.box(*piece, turn=turn, vary=.11, pen=[(0, 1), (1, 5), (5, 4), (4, 0)])
        self.loose, self.move = [], Matrix()

    def wall_stones(self, x0, x1, y, low, high, colour, count, out=.03):
        for far, z, w, h in self._bond(x1 - x0 - .2, low, high, count):
            self._stone(x0 + far, y - out / 2, z, w, out + .02, h, colour)

    def cone_roof(self, x, y, z, r, h, colour, rows=9, bend=0, ridge='#E6A23C'):
        """A pointed roof laid with single tiles."""
        out = lambda t: r * ((1 - t) ** 1.12 + .10 * (1 - t) ** 6)  # a little hollow, with wide eaves
        self.lathe(x, y, [(r * .5, z, '#5A2A2E')] + [(out(t) * (.955 if t else 1.0), z + t * h, '#5E2322') for t in np.linspace(0, .97, 7)], 16, bend=bend, pen=[])
        edge = [(x + side * out(t) * 1.02 + bend * (t * h) ** 2, y, z + t * h) for side in (-1, 1) for t in np.linspace(0, .98, 9)]
        self.lines += [(self.move @ Vector(edge[i]), self.move @ Vector(edge[i + 1])) for i in range(17) if i != 8]
        for i in range(rows):
            t, t2 = i / rows * .97, min(.985, (i + 1.35) / rows * .97)
            r1, r2, z1, z2 = out(t) * 1.02, out(t2) * .985, z + t * h - .02, z + t2 * h
            count = max(5, round(2 * math.pi * r1 / .27))
            for j in range(count):
                a, w = 2 * math.pi * (j + .5 * (i % 2)) / count, math.pi / count * .94
                lift, drop, tint = self.rng.uniform(0, .025), self.rng.uniform(-.03, .03), rgb(colour) * (1 + self.rng.uniform(-.16, .14)) * (.86 + .3 * t)
                p = lambda q, rr, zz: (x + math.cos(a + q) * rr + bend * (zz - z) ** 2, y + math.sin(a + q) * rr, zz)
                s = r2 / max(r1, .01)
                verts = [p(-w, r1 + lift, z1 + drop), p(w, r1 + lift, z1 + drop), p(w * .98, r2, z2), p(-w * .98, r2, z2), p(-w, r1 * .9, z1 + drop + .03), p(w, r1 * .9, z1 + drop + .03)]
                self.add(verts, [(0, 1, 2, 3), (4, 5, 1, 0)], tint, vary=0, pen=[(0, 1), (1, 2)])
        tip = z + h
        self.lathe(x + bend * h * h, y, [(.05, tip - .12, ridge), (.075, tip - .02, ridge), (.03, tip + .05, ridge), (.055, tip + .12, ridge), (.008, tip + .24, ridge)], 8)

    def tile_roof(self, x, y, z, w, d, h, colour, over=.22, ends='#D9B79A', tile=.30):
        """A saddle roof: ridge along x, tiles front and back, and gable walls."""
        a, b = w / 2, d / 2
        self.add([(x - a, y - b, z), (x - a, y + b, z), (x - a, y, z + h), (x + a, y - b, z), (x + a, y + b, z), (x + a, y, z + h)], [(1, 0, 2), (3, 4, 5)], ends, vary=.03, pen=[(0, 2), (1, 2), (3, 5), (4, 5)])
        slope = math.hypot(b + over, h * (b + over) / b)
        rows, cols = max(3, round(slope / (tile * .95))), max(3, round((w + 2 * over) / tile))
        for side in (-1, 1):
            put = lambda u, v, lift=0: (x - a - over + u * (w + 2 * over), y + side * (b + over) * (1 - v), z - h * over / b + v * (h + h * over / b) + lift)
            for low, way in ((-.05, 1), (-.06, -1)):  # the boards under the tiles, seen from above and below
                self.add([put(0, 0, low), put(1, 0, low), put(1, 1, low + .02), put(0, 1, low + .02)], [(0, 1, 2, 3)[::-side * way]], '#5E2322')
            for i in range(rows):
                for j in range(cols + i % 2):
                    u0, u1 = max(0, (j - .5 * (i % 2)) / cols), min(1, (j + .95 - .5 * (i % 2)) / cols)
                    v0, v1 = i / rows, min(1, (i + 1.3) / rows)
                    lift, drop = self.rng.uniform(.03, .06), self.rng.uniform(-.018, .018)
                    tint = rgb(colour) * (1 + self.rng.uniform(-.16, .14)) * (.88 + .22 * v0)
                    verts = [put(u0, v0 + drop, lift), put(u1, v0 + drop, lift), put(u1, v1, .012), put(u0, v1, .012), put(u0, v0 + drop, -.02), put(u1, v0 + drop, -.02)]
                    faces = [(0, 1, 2, 3), (4, 5, 1, 0)]
                    self.add(verts, faces if side < 0 else [f[::-1] for f in faces], tint, vary=0, pen=[(0, 1), (1, 2)])
        self.box(x, y, z + h - .03, w + 2 * over + .06, .13, .11, colour, vary=.1)

    def window(self, x, y, z, w, h, turn=0, frame='#E8CDAF', glass='#FFD977', bars=1, deep=.07):
        """An arched window with light behind it, facing the viewer unless turned."""
        with self.at(x, y, 0, turn):
            size = self.move.to_scale().x
            self.windows.append((self.move @ Vector((0, 0, z + h / 2)), (self.move.to_3x3() @ Vector((1, 0, 0))).normalized(), (w / 2 + .1) * size, (h / 2 + .14) * size))
            n, r = 9, w / 2
            arc = lambda r, extra=0: [(-r, 0)] + [(-math.cos(math.pi * i / (n - 1)) * r, h - w / 2 + math.sin(math.pi * i / (n - 1)) * (r * 1.25)) for i in range(n)] + [(r, 0)]
            inner, outer = arc(r), arc(r + .075)
            m = len(inner)
            self.add([(a, -.012, z + b) for a, b in inner], [tuple(range(m))[::-1]], glass, glow=1, vary=.0, pen=[(i, i + 1) for i in range(m - 1)])
            verts = [(a, -deep, z + b) for a, b in inner] + [(a, -deep, z + b - (0 if i not in (0, m - 1) else .0)) for i, (a, b) in enumerate(outer)] + [(a, 0, z + b) for a, b in inner] + [(a, 0, z + b) for a, b in outer]
            faces = []
            for i in range(m - 1):
                faces += [(i, m + i, m + i + 1, i + 1), (i + 1, 2 * m + i + 1, 2 * m + i, i), (m + i, 3 * m + i, 3 * m + i + 1, m + i + 1)]
            self.add(verts, faces, frame, vary=.05, pen=[(m + i, m + i + 1) for i in range(m - 1)])
            self.box(0, -deep / 2 - .02, z - .08, w + .26, deep + .06, .08, frame)
            for i in range(bars):
                self.box((i + 1) / (bars + 1) * w - r, -.03, z, .035, .03, h - .02, '#4A2A2E')
            if h > .5:
                self.box(0, -.03, z + h * .42, w, .03, .035, '#4A2A2E')

    def merlons(self, x0, y0, x1, y1, z, colour, size=.24, deep=.16):
        """The teeth along the top of a wall."""
        long = math.hypot(x1 - x0, y1 - y0)
        count, turn = max(2, round(long / (size * 1.9))), math.degrees(math.atan2(y1 - y0, x1 - x0))
        for i in range(count):
            t = (i + .5) / count
            self.box(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z, size, deep, size * 1.15 + self.rng.uniform(-.02, .02), colour, taper=.06, turn=turn)

    def ring_merlons(self, x, y, r, z, colour, count=10, size=.24):
        for i in range(count):
            a = 2 * math.pi * (i + .5) / count
            self.box(x + math.cos(a) * r, y + math.sin(a) * r, z, size, .15, size * 1.1, colour, taper=.05, turn=math.degrees(a) + 90)

    def pine(self, x, y, z, k=1, colour='#4F3B5E', trunk='#5B3A35'):
        lean = self.rng.uniform(-.02, .02)
        self.lathe(x, y, [(.10 * k, z - .15, trunk), (.07 * k, z + .5 * k, trunk)], 6)
        for i, (r, low, tall) in enumerate(((.62, .28, .95), (.50, .78, .85), (.37, 1.24, .75), (.23, 1.66, .68))):
            n, turn = 14, self.rng.uniform(0, 6)
            verts = [(x + math.cos(turn + 2 * math.pi * j / n) * r * k * (1 if j % 2 else .74), y + math.sin(turn + 2 * math.pi * j / n) * r * k * (1 if j % 2 else .74), z + (low - (.09 if j % 2 else 0)) * k) for j in range(n)]
            verts += [(x + lean * (low + tall) * k, y, z + (low + tall) * k), (x, y, z + (low + .14) * k)]
            tint = rgb(colour) * (.80 + .13 * i)
            left = [min(range(n), key=lambda j: way * verts[j][0]) for way in (1, -1)]
            self.add(verts, [(j, (j + 1) % n, n) for j in range(n)] + [((j + 1) % n, j, n + 1) for j in range(n)], tint, vary=.07, pen=[(j, (j + 1) % n) for j in range(n)] + [(j, n) for j in left])

    def blob(self, x, y, z, r, colour, flat=1, rough=.12, detail=2):
        """A lump, for bushes, tree tops and rocks."""
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1)
        ball = bpy.context.object
        p, _ = corners(ball)
        faces = [tuple(f.vertices) for f in ball.data.polygons]
        edges = [tuple(e.vertices) for e in ball.data.edges] if detail < 2 else []
        bpy.data.objects.remove(ball)
        grow = 1 + rough * noise3(p * 2.1 + self.rng.uniform(-9, 9, 3))
        self.add(p * grow[:, None] * np.array([r, r, r * flat]) + np.array([x, y, z]), faces, colour, vary=.05, pen=edges)

    def shadow(self, size=1):
        """Only the big shapes, for the shadow."""
        faces = [f for f, quiet in zip(self.faces, self.quiet) if not quiet]
        used = np.unique(np.concatenate([np.array(f) for f in faces]))
        rank = np.zeros(len(self.verts), int)
        rank[used] = np.arange(len(used))
        triangles = np.array([(rank[f[0]], rank[f[i]], rank[f[i + 1]]) for f in faces for i in range(1, len(f) - 1)])
        print('SHADOW triangles', len(triangles))
        return {'at': flip(np.array(self.verts)[used]) * size, 'faces': triangles.astype(np.uint16)}

    def mesh(self, name):
        self._lay_stones()
        made = add(name, self.verts, self.faces)
        assert len(made.data.polygons) == len(self.faces), 'two faces share the same corners, so Blender dropped one'
        layer = made.data.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        c = np.array([(*k, self.glows[p.index]) for p in made.data.polygons for k in np.broadcast_to(self.colours[p.index], (len(p.vertices), 3))])
        layer.data.foreach_set('color', np.clip(c, 0, 1).ravel())
        return made


def noise3(p, seed=0):
    """Soft blotches, from -1 to 1."""
    rng, total = np.random.default_rng(seed), 0
    for _ in range(9):
        way, size = rng.normal(size=3), rng.uniform(1.2, 3.4)
        total = total + np.sin(p @ (way / np.linalg.norm(way) * size) + rng.uniform(0, 6.3))
    return total / 3.6


def refine(thing, longest):
    """Splits long edges, so that soft shade has enough points to show."""
    import bmesh
    b = bmesh.new()
    b.from_mesh(thing.data)
    for _ in range(4):
        long = [e for e in b.edges if e.calc_length() > longest]
        if not long:
            break
        bmesh.ops.subdivide_edges(b, edges=long, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])
    b.to_mesh(thing.data)
    b.free()
    return thing


def shade(thing, others=(), reach=2.2, samples=64):
    """Adds the soft shade of corners. The fourth number of a colour becomes that shade, from 0 to .9; 1 stays light that glows."""
    s = bpy.context.scene
    s.world = s.world or bpy.data.worlds.new('sky')
    s.world.light_settings.distance = reach
    s.render.engine, s.cycles.samples = 'CYCLES', samples
    s.render.bake.target = 'VERTEX_COLORS'
    count = len(thing.data.loops)
    own, soft = np.empty(count * 4), np.empty(count * 4)
    thing.data.color_attributes['Col'].data.foreach_get('color', own)
    layer = thing.data.color_attributes.new('soft', 'FLOAT_COLOR', 'CORNER')
    thing.data.color_attributes.active_color = layer
    if not thing.data.materials:
        thing.data.materials.append(plain_material())
    select(thing)
    bpy.ops.object.bake(type='AO')
    layer = thing.data.color_attributes['soft']
    layer.data.foreach_get('color', soft)
    own, soft = own.reshape(-1, 4), soft.reshape(-1, 4)
    own[:, 3] = np.where(own[:, 3] > .5, 1, np.clip(soft[:, 0], 0, 1) * .9)
    thing.data.color_attributes['Col'].data.foreach_set('color', own.ravel())
    thing.data.color_attributes.remove(thing.data.color_attributes['soft'])
    thing.data.color_attributes.active_color = thing.data.color_attributes['Col']
    return thing


# --- pictures ---

def unwrap(thing, angle=70, margin=.004):
    select(thing)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(shape_method='CONCAVE', margin=margin)
    bpy.ops.object.mode_set(mode='OBJECT')


def save_picture(name, linear, quality=88):
    """Saves rows of linear colours, bottom row first, as WebP next to the models."""
    c = np.clip(linear, 0, 1)
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    h, w = c.shape[:2]
    picture = bpy.data.images.new(name, w, h)
    picture.pixels.foreach_set(np.dstack([c, np.ones((h, w))]).astype(np.float32).ravel())
    os.makedirs(MODELS, exist_ok=True)
    picture.filepath_raw = os.path.join(MODELS, name + '.webp')
    picture.file_format = 'WEBP'
    bpy.context.scene.render.image_settings.quality = quality
    picture.save(quality=quality)
    print('SAVED %s.webp %d kB' % (name, os.path.getsize(picture.filepath_raw) / 1024))
    return picture


def picture_material(picture, roughness=.55):
    m = bpy.data.materials.new(picture.name)
    tree = m.node_tree
    main, image = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED'), tree.nodes.new('ShaderNodeTexImage')
    image.image = picture
    tree.links.new(image.outputs['Color'], main.inputs['Base Color'])
    main.inputs['Roughness'].default_value = roughness
    return m


# --- files for the game ---
# A model is one gzipped file: a list of its parts as JSON, then their numbers. To pack well, every column of numbers is
# stored on its own, as steps from one number to the next, low bytes first. `src/world/model.ts` reads it back.

def _pack(values):
    """Columns of whole numbers to bytes."""
    kind = values.dtype
    steps = np.diff(values, axis=0, prepend=np.zeros((1, values.shape[1]), kind)).astype(kind)
    return np.frombuffer(steps.T.tobytes(), np.uint8).reshape(-1, kind.itemsize).T.tobytes()


def _whole(p):
    """Positions as whole numbers from 0 to 65535, with the corner and size of their box."""
    low, size = p.min(0), np.maximum(np.ptp(p, axis=0), 1e-6)
    return np.round((p - low) / size * 65535).astype(np.uint16), [round(float(v), 5) for v in (*low, *size)]


def flip(p):
    """From Blender's axes to the game's: y up and z towards the viewer."""
    return np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


def write_model(name, parts, **more):
    """`parts` maps a name to columns: `at` as positions, other arrays as whole numbers. `more` goes into the list as it is."""
    head, body = {**more, 'parts': {}}, b''
    for part, arrays in parts.items():
        entry = head['parts'][part] = {}
        for key, values in arrays.items():
            values = np.asarray(values)
            if key == 'at':
                values, entry['box'] = _whole(values)
            data = _pack(values)
            entry[key] = [len(body), len(values), values.shape[1], values.dtype.itemsize]
            body += data
    text = json.dumps(head, separators=(',', ':')).encode()
    os.makedirs(MODELS, exist_ok=True)
    path = os.path.join(MODELS, name + '.bin')
    with open(path, 'wb') as file:
        file.write(gzip.compress(struct.pack('<I', len(text)) + text + body, 9, mtime=0))
    print('SAVED %s.bin %d kB' % (name, os.path.getsize(path) / 1024))


def solid(thing, size=1):
    """The faces of a thing with corner colours, for `write_model`. Colours are stored as square roots, which keeps dark ones smooth."""
    data = thing.data
    data.calc_loop_triangles()
    triangles, points = np.empty(len(data.loop_triangles) * 3, int), np.empty(len(data.loops), int)
    data.loop_triangles.foreach_get('loops', triangles)
    data.loops.foreach_get('vertex_index', points)
    # nearest to the viewer first, so that the game does not draw what they hide
    depth = corners(thing)[0][points[triangles.reshape(-1, 3)], 1].mean(1)
    triangles = triangles.reshape(-1, 3)[np.argsort(np.round(depth / .4), kind='stable')].ravel()
    c = np.empty(len(data.loops) * 4)
    data.color_attributes['Col'].data.foreach_get('color', c)
    c = np.clip(c.reshape(-1, 4), 0, 1)
    c[:, :3] **= .5
    c = np.round(c * 255).astype(np.uint8)
    at = _whole(flip(corners(thing)[0]) * size)
    rows = np.concatenate([at[0][points].astype(int), c.astype(int)], 1)
    _, first, same = np.unique(rows, axis=0, return_index=True, return_inverse=True)
    used = same.ravel()[triangles]
    seen, when = np.unique(used, return_index=True)
    order = seen[np.argsort(when)]  # points in the order of their first use, so neighbours stay together
    rank = np.empty(len(first), int)
    rank[order] = np.arange(len(order))
    keep, index = first[order], rank[used]
    kind = np.uint16 if len(keep) < 65536 else np.uint32
    return {'at': (flip(corners(thing)[0]) * size)[points[keep]], 'colour': c[keep], 'faces': index.reshape(-1, 3).astype(kind)}


def pen_lines(blocks, size=1):
    """The lines a pen would draw, for `write_model`."""
    p = flip(np.array([tuple(q) for pair in blocks.lines for q in pair])) * size
    _, first, same = np.unique(np.round(p, 3), axis=0, return_index=True, return_inverse=True)
    order = np.argsort(first)
    rank = np.empty(len(order), int)
    rank[order] = np.arange(len(order))
    pairs = np.unique(np.sort(rank[same.ravel()].reshape(-1, 2), 1), axis=0)
    pairs = pairs[pairs[:, 0] != pairs[:, 1]]
    return {'at': p[first[order]], 'pairs': pairs.astype(np.uint16 if len(order) < 65536 else np.uint32)}


# --- looking at the result ---

def plain_material():
    """Shows the painted colours, a little soft, for previews."""
    m = bpy.data.materials.new('painted')
    m.use_backface_culling = False
    tree = m.node_tree
    main = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    colour = tree.nodes.new('ShaderNodeVertexColor')
    colour.layer_name = 'Col'
    tree.links.new(colour.outputs['Color'], main.inputs['Base Color'])
    tree.links.new(colour.outputs['Color'], main.inputs['Emission Color'])
    lit = tree.nodes.new('ShaderNodeMath')  # glowing things have 1 in the fourth number
    lit.operation, lit.inputs[1].default_value = 'GREATER_THAN', .95
    bright = tree.nodes.new('ShaderNodeMath')
    bright.operation, bright.inputs[1].default_value = 'MULTIPLY', 1.6
    tree.links.new(colour.outputs['Alpha'], lit.inputs[0])
    tree.links.new(lit.outputs[0], bright.inputs[0])
    tree.links.new(bright.outputs[0], main.inputs['Emission Strength'])
    main.inputs['Roughness'].default_value = 0.6
    return m


def light(sun=(-0.6, -0.7, 0.75), sun_colour='#FFE2B8', strength=4.0, sky='#F3C98B', sky_strength=0.7):
    lamp = bpy.data.lights.new('sun', 'SUN')
    lamp.energy, lamp.angle, lamp.color = strength, math.radians(4), rgb(sun_colour)
    thing = bpy.data.objects.new('sun', lamp)
    thing.rotation_euler = Vector(sun).to_track_quat('Z', 'Y').to_euler()
    bpy.context.collection.objects.link(thing)
    world = bpy.data.worlds.new('sky')
    bpy.context.scene.world = world
    back = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    back.inputs['Color'].default_value, back.inputs['Strength'].default_value = (*rgb(sky), 1), sky_strength


def look(path, eye, at, lens=50, size=(960, 540), samples=24, flat=None):
    """Takes a picture. With `flat`, there is no perspective and the picture is that many units wide."""
    s = bpy.context.scene
    cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    bpy.context.collection.objects.link(cam)
    cam.location = eye
    cam.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens
    if flat:
        cam.data.type, cam.data.ortho_scale = 'ORTHO', flat
    s.camera = cam
    s.render.engine = 'CYCLES'
    s.cycles.samples, s.cycles.use_denoising = samples, True
    s.cycles.max_bounces = 4
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = size
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)


def start():
    """An empty scene. Returns the folder for previews, or None."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    extra = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return extra[0] if extra else None
