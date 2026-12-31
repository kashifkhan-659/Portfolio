"""The dragon: ember red with a cream belly, long tail, dark horns and large readable wings."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

EMBER, DEEP, NIGHT, CREAM = '#D24B2E', '#8A2D22', '#33262F', '#FBE9C2'

# Joints, in units of roughly a tenth of the dragon. The left side (y > 0) is built and the right side mirrors it.
SPINE = [(-1.3, 0, 0, .60), (-.3, 0, .04, .60), (.9, 0, .10, .78), (1.7, 0, .38, .60), (2.3, 0, .80, .43), (2.78, 0, 1.38, .34), (3.22, 0, 1.92, .31), (3.9, 0, 2.18, .37)]
TAIL = [(-1.3, 0, 0, .60), (-2.3, 0, -.04, .42), (-3.5, 0, -.12, .29), (-4.8, 0, -.10, .19), (-6.0, 0, .04, .11), (-7.1, 0, .24, .05)]
SHOULDER, ELBOW, WRIST = (.95, .50, .62), (.15, 1.95, .86), (1.55, 3.35, .92)
FINGERS = [  # from the wrist to each tip, bending a little on the way
    [(1.55, 3.35, .92), (1.75, 4.8, 1.02), (1.2, 6.4, .98), (.1, 7.8, .80)],
    [(1.50, 3.35, .92), (.75, 4.7, 1.04), (-.55, 5.9, 1.0), (-2.05, 6.7, .78)],
    [(1.42, 3.32, .92), (.2, 4.05, 1.02), (-1.45, 4.55, .96), (-3.05, 4.75, .74)],
    [(1.35, 3.25, .92), (.0, 3.25, .98), (-1.6, 3.05, .90), (-3.0, 2.75, .68)],
]
PATCH = ['skin 1', 'skin 2', 'skin 3', 'skin 4', 'skin front']
HIP_END = (-1.75, .42, .22)
EYE = (4.765, .375, 2.345, .185)
GAZE = np.array([.42, .90, .08]) / np.linalg.norm([.42, .90, .08])  # where the eye looks


def body():
    c = Clay((-7.6, -.12, -1.9), (6.3, 3.8, 3.2), .036)
    c.tube(SPINE, k=.25, count=40, flat=(1, 1.12, 1))
    c.tube(TAIL, k=.2, count=40)
    c.ball((1.0, 0, -.12), (1.0, .66, .74), k=.35)  # deep chest
    c.ball((-1.25, .28, -.02), (.62, .42, .56), k=.3)  # hips
    # wing root and arm
    c.ball((.85, .42, .52), (.62, .34, .36), k=.3)
    c.tube([(*SHOULDER, .26), (.45, 1.25, .80, .17), (*ELBOW, .15)], k=.22, count=8)
    c.tube([(*ELBOW, .15), (.9, 2.7, .95, .125), (*WRIST, .13)], k=.08, count=8)
    # hind legs trail behind, front legs are tucked under the chest
    c.limb((-1.25, .48, -.22), (-.95, .72, -.92), .42, .22, k=.22)
    c.limb((-.95, .72, -.92), (-1.85, .74, -1.22), .22, .12, k=.08)
    c.limb((-1.85, .74, -1.22), (-2.4, .74, -1.18), .13, .15, k=.08, flat=(1, 1, 1.3))
    c.limb((1.2, .50, -.30), (.72, .74, -.86), .30, .17, k=.2)
    c.limb((.72, .74, -.86), (1.38, .72, -1.12), .17, .11, k=.07)
    c.limb((1.38, .72, -1.12), (1.68, .72, -1.18), .13, .14, k=.06, flat=(1, 1, 1.3))
    # head
    c.ball((4.30, 0, 2.30), (.70, .54, .50), k=.2, turn=(0, 8, 0))
    c.limb((4.78, 0, 2.20), (5.50, 0, 2.06), .38, .25, k=.2, flat=(1, .92, 1.16))
    c.ball((5.52, .14, 2.22), .125, k=.12)
    c.limb((5.0, 0, 2.42), (5.45, 0, 2.28), .12, .10, k=.12)  # bridge of the nose
    c.ball((4.10, .38, 2.02), (.38, .26, .33), k=.16)  # cheek
    c.ball((4.78, .50, 2.36), (.25, .17, .16), k=.06, carve=True)  # eye socket
    c.limb((4.38, .43, 2.66), (5.06, .27, 2.42), .125, .06, k=.11)  # brow, hanging over the eye
    c.limb((4.52, .46, 2.17), (4.98, .37, 2.15), .06, .05, k=.05)  # lower lid
    c.ball((5.68, .17, 2.24), .055, k=.03, carve=True)  # nostril
    c.ball((5.05, 0, 1.74), (.85, .30, .12), k=.06, carve=True)  # roof of the mouth
    return c.mesh('body')


def jaw():
    c = Clay((3.4, -.12, 1.0), (6.2, .8, 2.2), .03)
    c.limb((4.02, 0, 1.84), (5.36, 0, 1.79), .29, .17, k=.1, flat=(1, .82, 1.4))
    c.ball((4.02, .32, 1.92), (.28, .15, .22), k=.12)
    c.ball((5.42, 0, 1.72), (.16, .14, .10), k=.1)  # chin
    c.ball((4.95, 0, 1.98), (.60, .18, .09), k=.05, carve=True)
    return c.mesh('jaw')


def eye():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=EYE[3], location=EYE[:3], rotation=(math.radians(90), 0, 0))
    made = round_off(bpy.context.object)
    bpy.ops.object.transform_apply(location=True, rotation=True)
    return made


def lid():
    """A shell over the front of the eye. Built closed; the game turns it up under the brow."""
    side = np.cross((0, 0, 1), GAZE)
    side /= np.linalg.norm(side)
    top, r, rings, n = np.cross(GAZE, side), EYE[3] * 1.075, 12, 28
    verts, colours = [np.array(EYE[:3]) + GAZE * r], [rgb('#A23322')]
    for i in range(1, rings + 1):
        a = math.radians(84) * i / rings
        for j in range(n):
            t = 2 * math.pi * j / n
            verts.append(np.array(EYE[:3]) + (GAZE * math.cos(a) + (side * math.cos(t) + top * math.sin(t)) * math.sin(a)) * r)
            across, up = math.cos(t) * math.sin(a), math.sin(t) * math.sin(a)
            crease = abs(up + .38 - .30 * across ** 2)  # where the lids meet, a smiling line
            colours.append(mix(rgb('#A23322'), rgb('#2A0F12'), float(smooth(.13, .05, crease))) * (.82 + .25 * float(smooth(-.4, .8, up))))
    faces = [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)] + [(1 + (i - 1) * n + j, 1 + (i - 1) * n + (j + 1) % n, 1 + i * n + (j + 1) % n, 1 + i * n + j) for i in range(1, rings) for j in range(n)]
    return round_off(add('lid', verts, [f[::-1] for f in faces], np.array(colours)))


def horns():
    made = [
        horn('horn', [(3.98, .27, 2.66, .16), (3.50, .43, 2.98, .145), (2.92, .54, 3.14, .112), (2.36, .52, 3.34, .066), (1.98, .44, 3.66, .008)], rgb(NIGHT), count=22, rings=.12),
        horn('cheek horn', [(3.92, .46, 2.34, .09), (3.45, .63, 2.42, .058), (3.02, .69, 2.56, .006)], rgb(NIGHT), sides=8, count=8),
        horn('cheek spike', [(3.88, .47, 1.96, .08), (3.48, .64, 1.86, .052), (3.12, .70, 1.86, .006)], rgb(NIGHT), sides=8, count=8),
    ]
    for x, y, long in ((5.50, .19, .17), (5.24, .235, .10), (5.02, .265, .11), (4.80, .285, .09)):  # teeth
        made.append(horn('tooth', [(x, y, 1.93, .038), (x - .01, y + .012, 1.93 - long, .004)], rgb('#FFF6DC'), sides=6, count=3))
    # claws: three on each foot and one at the bend of the wing
    for x, z, ahead in ((-2.45, -1.20, -1), (1.76, -1.22, 1)):
        for side in (-.11, 0, .11):
            made.append(horn('claw', [(x - .1 * ahead, .73 + side * .8, z, .055), (x + .08 * ahead, .73 + side * 1.3, z - .03, .045), (x + .24 * ahead, .73 + side * 1.6, z - .13, .004)], rgb(NIGHT), sides=6, count=6))
    made.append(horn('thumb', [(1.62, 3.32, .95, .07), (1.95, 3.42, 1.02, .05), (2.2, 3.62, .94, .004)], rgb(NIGHT), sides=8, count=8))
    return made


def spikes():
    """A crest from the neck to the tail."""
    line = np.vstack([spline(TAIL[::-1], 60)[:-1], spline(SPINE, 60)])
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line[:, :3], axis=0), axis=1))])
    made, at = [], .9
    while at < far[-1] - .3:
        x, _, z, r = [np.interp(at, far, line[:, i]) for i in range(4)]
        ahead = np.array([np.interp(at + .1, far, line[:, 0]) - x, np.interp(at + .1, far, line[:, 2]) - z])
        ahead /= np.linalg.norm(ahead)
        up, share = np.array([-ahead[1], ahead[0]]), at / far[-1]
        tall = np.interp(share, (0, .25, .55, .72, .9, 1), (.12, .26, .46, .44, .36, .24))
        base, spot = tall * .42, np.array([x, z]) + up * (r * .9)
        p = lambda a, b, y=0: (spot[0] + ahead[0] * a + up[0] * b, y, spot[1] + ahead[1] * a + up[1] * b)
        verts = [p(base, 0), p(0, .02, tall * .13), p(-base, 0), p(0, .02, -tall * .13), p(-base * .3, tall * .6, tall * .06), p(-base * .3, tall * .6, -tall * .06), p(-base * 1.5, tall * 1.08)]
        made.append(add('spike', verts, [(0, 1, 4), (1, 2, 4), (2, 3, 5), (3, 0, 5), (0, 4, 5), (4, 6, 5), (2, 6, 4), (2, 5, 6)], rgb(DEEP)))
        at += .16 + tall * .72
    return made


def tail_fin():
    outline = [(-6.75, .17), (-7.05, .62), (-7.75, .98), (-8.55, 1.05), (-8.05, .58), (-7.95, .28), (-8.35, -.18), (-7.6, -.12), (-7.1, .06)]
    verts = [(x, y * .02, z) for y in (-1, 1) for x, z in outline] + [(-7.35, -.07, .32), (-7.35, .07, .32)]
    n, faces = len(outline), []
    for i in range(n):
        j = (i + 1) % n
        faces += [(j, i, 2 * n), (n + i, n + j, 2 * n + 1), (i, j, n + j, n + i)]
    return add('tail fin', verts, faces, rgb(DEEP))


def membrane(name, left, right, dip, puff, rows=10, cols=8, top=None):
    """Skin between two edges, each a curve from the arm outwards. The free edge is scooped, the middle is blown up."""
    a, b = spline(left, 24)[:, :3], spline(right, 24)[:, :3]
    at = lambda s, t: np.array([np.interp(t * 23, range(24), s[:, i]) for i in range(3)])
    verts, faces = [], []
    for i in range(rows + 1):
        for j in range(cols + 1):
            u, v = j / cols, i / rows
            arch = 4 * u * (1 - u)
            t = v * (1 - dip * arch ** .8)
            p = at(a, t) * (1 - u) + at(b, t) * u
            if top is not None:  # follow the arm at the inner end
                edge = np.array([np.interp(u * (len(top) - 1), range(len(top)), [q[k] for q in top]) for k in range(3)])
                p += (edge - (at(a, 0) * (1 - u) + at(b, 0) * u)) * (1 - v) ** 1.5
            p[2] += puff * arch * math.sin(math.pi * min(1, .15 + v * .85) ** .8)
            verts.append(p)
    for i in range(rows):
        for j in range(cols):
            k = i * (cols + 1) + j
            faces.append((k, k + 1, k + cols + 2, k + cols + 1))
    place = [(j / cols, i / rows, PATCH.index(name) / 8) for i in range(rows + 1) for j in range(cols + 1)]
    return mark(round_off(add(name, verts, faces)), .5, place)


def wing():
    made = [horn(f'finger {i + 1}', [(*p, r) for p, r in zip(f, (.105, .075, .05, .012))], rgb(DEEP), sides=8, count=14) for i, f in enumerate(FINGERS)]
    for i, (dip, puff) in enumerate(((.24, .16), (.26, .2), (.24, .2))):
        made.append(membrane(f'skin {i + 1}', FINGERS[i], FINGERS[i + 1], dip, puff))
    inner = [SHOULDER, (.1, .60, .52), (-.8, .56, .40), HIP_END]
    made.append(membrane('skin 4', FINGERS[3], inner, .20, .18, rows=10, cols=12, top=[WRIST, (.9, 2.7, .95), ELBOW, (.45, 1.25, .80), SHOULDER]))
    front = [(1.5, .42, .74), (1.75, 1.4, .92), (1.8, 2.5, .98), (1.62, 3.3, .95)]
    arm = [(.95, .50, .66), (.40, 1.35, .84), (.75, 2.4, .94), (1.5, 3.3, .93)]
    made.append(membrane('skin front', arm, front, 0, .06, rows=8, cols=4))
    return made


def halve(thing, faces=None):
    """Keeps the left half. The cut stays exactly in the middle, so the two halves meet without a seam."""
    select(thing)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.bisect(plane_co=(0, 0, 0), plane_no=(0, 1, 0), clear_inner=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    if faces:
        tool = thing.modifiers.new('thin', 'DECIMATE')
        tool.ratio = min(1, faces / sum(len(p.vertices) - 2 for p in thing.data.polygons))
        bpy.ops.object.modifier_apply(modifier=tool.name)
    p, _ = corners(thing)
    edges = np.array([e.vertices for e in thing.data.edges])
    count = np.zeros(len(edges), int)
    look_up = {tuple(sorted(e)): i for i, e in enumerate(edges.tolist())}
    for face in thing.data.polygons:
        for k in face.edge_keys:
            count[look_up[tuple(sorted(k))]] += 1
    rim = np.unique(edges[count == 1])
    rim = rim[np.abs(p[rim, 1]) < .06]
    p[rim, 1] = 0
    thing.data.vertices.foreach_set('co', p.ravel())
    thing.data.update()
    return thing


# --- colour ---
# Each point says how it is painted, in the fourth number of its colour: 1 = with its own colour, 0 = as skin,
# .5 = as wing (the colour holds its place on the wing), .25 = as eye (the colour holds the direction from the middle).

def mark(thing, code, data=None):
    n = len(thing.data.vertices)
    layer = thing.data.color_attributes.get('Col') or thing.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c = np.ones((n, 4))
    layer.data.foreach_get('color', c.ravel()) if data is None else None
    if data is not None:
        c[:, :3] = data
    c[:, 3] = code
    layer.data.foreach_set('color', c.ravel())
    return thing


def centre_line():
    """The middle of the body from the tail to the nose: position, radius and distance along it."""
    line = np.vstack([spline(TAIL[::-1], 90)[:-1], spline(SPINE, 110), [(4.6, 0, 2.2, .45), (5.2, 0, 2.05, .3), (5.8, 0, 2.0, .2)]])
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line[:, :3], axis=0), axis=1))])
    fine = np.linspace(0, far[-1], 400)
    line = np.stack([np.interp(fine, far, line[:, i]) for i in range(4)], 1)
    ahead = np.gradient(line[:, :3], axis=0)
    ahead /= np.linalg.norm(ahead, axis=1, keepdims=True)
    return line, ahead, fine


def noise(p, seed=0):
    """Soft blotches, from -1 to 1."""
    rng, total = np.random.default_rng(seed), 0
    for _ in range(9):
        way, size = rng.normal(size=3), rng.uniform(1.2, 3.4)
        total = total + np.sin(p @ (way / np.linalg.norm(way) * size) + rng.uniform(0, 6.3))
    return total / 3.6


def skin_colour(p, n):
    line, ahead, far = centre_line()
    near = np.empty(len(p), int)
    for i in range(0, len(p), 20000):
        near[i:i + 20000] = np.argmin(((p[i:i + 20000, None] - line[None, :, :3]) ** 2).sum(-1), 1)
    along, r, out = far[near], line[near, 3], p - line[near, :3]
    distance = np.linalg.norm(out, axis=1)
    up = np.stack([-ahead[near, 2], np.zeros(len(p)), ahead[near, 0]], 1)
    turn = np.degrees(np.arctan2(np.abs(out[:, 1]), -(out * up).sum(1)))  # 0 under the belly, 180 on the back
    torso = 1 - smooth(1.28, 1.55, distance / (r + .12))
    total = far[-1]
    head = smooth(total - 1.75, total - 1.35, along)

    ember, deep, cream = rgb(EMBER), rgb(DEEP), rgb(CREAM)
    c = mix(np.broadcast_to(ember, p.shape), rgb('#D9603A'), .35 * smooth(120, 60, turn) * torso)
    c = mix(c, deep, .55 * smooth(118, 175, turn) * torso)
    c = mix(c, deep, .18 * np.clip(noise(p * 1.6, 3), 0, 1))
    # scales: rows of rounded tiles that point to the tail, each covering the start of the next
    size = np.interp(along / total, (0, .3, .6, .85, 1), (.10, .18, .22, .15, .10))
    a, b = -along / size, np.radians(turn) * (r + .1) / size
    row = np.floor(a)
    def tile(row):
        side = b + .5 * (row % 2)
        return np.hypot((a - row) / 1.35, ((side % 1) - .5) * 1.12), (np.floor(side) * 7 + row * 13) % 11
    (d, luck), (d2, luck2) = tile(row - 1), tile(row)
    on_top = d < .82
    edge, luck = np.where(on_top, d / .82, np.clip(d2 / .82, 0, 1) * .55), np.where(on_top, luck, luck2)
    c = c * (1 - .26 * smooth(.72, 1.0, edge) * (1 - head * .6) * (.4 + .6 * torso))[:, None]
    c = mix(c, rgb('#EE8A52'), .20 * (luck < 2) * torso * smooth(60, 80, turn))
    # belly plates
    wide = np.interp(along / total, (0, .12, .35, .55, .75, .9, 1), (22, 34, 58, 60, 62, 52, 40))
    belly = smooth(wide + 2.5, wide - 2.5, turn) * torso * (1 - .0 * head)
    plate = (along / .235 + .20 * (turn / wide) ** 2) % 1
    under = mix(np.broadcast_to(cream, p.shape), rgb('#D9A671'), .75 * smooth(.80, .97, plate) + .30 * smooth(.45, 1.0, turn / wide))
    c = mix(c, under, belly)
    # legs and arms get darker towards the feet
    limb = 1 - torso
    c = mix(c, deep, limb * .55 * smooth(-.55, -1.25, p[:, 2]))
    c = mix(c, deep, limb * .55 * smooth(1.2, 3.2, p[:, 1]))
    # face: warm nose, dark lids, dark nostrils and mouth
    eye = np.linalg.norm(p - np.array(EYE[:3]), axis=1)
    c = mix(c, rgb('#E07A4A'), .35 * smooth(4.95, 5.7, p[:, 0]) * smooth(1.9, 2.3, p[:, 2]))
    c = mix(c, rgb('#5A1D1A'), .85 * smooth(.30, .20, eye) + .30 * smooth(.52, .28, eye))
    c = mix(c, rgb('#3A1418'), smooth(.10, .055, np.linalg.norm(p - np.array([5.70, .19, 2.24]), axis=1)))
    c = mix(c, rgb('#6B1F22'), smooth(-.55, -.8, n[:, 2]) * (p[:, 0] > 4.35) * (p[:, 2] > 1.80) * (p[:, 1] < .24) * head)
    return c


def jaw_colour(p, n):
    c = mix(np.broadcast_to(rgb(EMBER), p.shape), rgb(CREAM), smooth(-.05, -.45, n[:, 2]))
    plate = (p[:, 0] / .22) % 1
    c = mix(c, rgb('#D9A671'), .6 * smooth(.82, .97, plate) * smooth(-.2, -.5, n[:, 2]))
    return mix(c, rgb('#8E2B2C'), smooth(.55, .8, n[:, 2]) * (p[:, 1] < .22))


def wing_colour(place, p):
    u, v, patch = place.T
    c = mix(np.broadcast_to(rgb('#8E3024'), place.shape), rgb('#D0532F'), smooth(.02, .62, v))
    c = mix(c, rgb('#EE9A4E'), .85 * smooth(.62, 1.02, v))
    bone = np.minimum(u, 1 - u)
    c = mix(c, rgb('#6E241E'), .75 * smooth(.16, .0, bone))
    veins = np.abs(np.sin(u * 16 + 1.7 * np.sin(v * 5 + patch * 9)))
    c = mix(c, rgb('#7E2A20'), .34 * smooth(.20, .02, veins) * smooth(.1, .35, v))
    return mix(c, rgb('#F2B36A'), .22 * np.clip(noise(p * 1.3, 8), 0, 1) * smooth(.2, .6, v))


def eye_colour(way):
    d = way * 2 - 1
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    gaze, side = GAZE, np.cross((0, 0, 1), GAZE)
    side /= np.linalg.norm(side)
    top = np.cross(gaze, side)
    a, x, z = np.degrees(np.arccos(np.clip(d @ gaze, -1, 1))), d @ side, d @ top
    c = mix(np.broadcast_to(rgb('#F6C24A'), d.shape), rgb('#E0862B'), smooth(8, 48, a))
    c = mix(c, rgb('#FFE79A'), .8 * smooth(.1, -.6, z) * smooth(52, 30, a))
    c = mix(c, rgb('#4A1C18'), smooth(50, 58, a))
    c = mix(c, rgb('#1D1015'), smooth(1.12, .88, np.hypot(x / .20, z / .62)))
    return mix(c, rgb('#FFFFFF'), smooth(.17, .13, np.hypot(x + .20, z - .36)))


def paint_skin(whole, size=1024):
    """Turns the colour rules above into one picture, which both halves share."""
    s = bpy.context.scene
    s.render.engine, s.cycles.samples = 'CYCLES', 4
    s.render.bake.margin, s.render.bake.use_clear = 0, True
    m = bpy.data.materials.new('bake')
    tree = m.node_tree
    out = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL')
    glow, attribute, image = tree.nodes.new('ShaderNodeEmission'), tree.nodes.new('ShaderNodeAttribute'), tree.nodes.new('ShaderNodeTexImage')
    attribute.attribute_name = 'Col'
    whole.data.materials.clear()
    whole.data.materials.append(m)

    def bake(kind, samples=4, source=None):
        picture = bpy.data.images.new(kind, size, size, alpha=True, float_buffer=True, is_data=True)
        picture.generated_color = (0, 0, 0, 0)
        image.image = picture
        tree.nodes.active = image
        if source:
            tree.links.new(attribute.outputs[source], glow.inputs['Color'])
            tree.links.new(glow.outputs[0], out.inputs['Surface'])
        s.cycles.samples = samples
        select(whole)
        bpy.ops.object.bake(type=kind, normal_space='OBJECT')
        px = np.empty(size * size * 4, np.float32)
        picture.pixels.foreach_get(px)
        return px.reshape(-1, 4)

    own, code = bake('EMIT', source='Color'), bake('EMIT', source='Alpha')
    place, normal = bake('POSITION', 1), bake('NORMAL')  # positions add up over samples, so take one
    s.world = s.world or bpy.data.worlds.new('sky')
    shade = bake('AO', 96)
    used = own[:, 3] > .5
    p, n, k = place[used, :3].astype(float), normal[used, :3] * 2 - 1, code[used, 0]
    print('RANGES position', p.min(0).round(2), p.max(0).round(2), 'normal', n.min(0).round(2), n.max(0).round(2), 'kinds', np.unique(k.round(2), return_counts=True))
    p[:, 1] = np.abs(p[:, 1])
    c = own[used, :3].astype(float)
    skin, wing_, eye_, jaw_ = np.abs(k) < .06, np.abs(k - .5) < .06, np.abs(k - .25) < .06, np.abs(k - .75) < .06
    c[skin], c[jaw_] = skin_colour(p[skin], n[skin]), jaw_colour(p[jaw_], n[jaw_])
    c[wing_], c[eye_] = wing_colour(c[wing_], p[wing_]), eye_colour(c[eye_])
    dark = np.clip(shade[used, 0] * 1.15, 0, 1) ** .7
    c = c * mix(np.array([.46, .24, .30]), np.ones(3), np.where(eye_, 1, dark))
    full = np.zeros((size * size, 3))
    full[used] = c
    # let the colours run past the edges, so no dark lines show at the seams
    grid, seen = full.reshape(size, size, 3), used.reshape(size, size).copy()
    for _ in range(12):
        total, count = np.zeros_like(grid), np.zeros((size, size, 1))
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            ok = np.roll(seen, (dy, dx), (0, 1))[..., None]
            total += np.roll(grid, (dy, dx), (0, 1)) * ok
            count += ok
        new = ~seen & (count[..., 0] > 0)
        grid[new] = (total / np.maximum(count, 1))[new]
        seen |= new
    print('PICTURE used %.0f%%' % (used.mean() * 100))
    return save_picture('dragon', grid)


# --- bones ---
# All bones keep the world's own axes, so in the game turning one around x flaps, around y steers and around z nods.

BONES = {  # name: (parent, joint)
    'root': (None, (0, 0, 0)), 'hips': ('root', (-.6, 0, .02)), 'chest': ('root', (.5, 0, .08)),
    'neck1': ('chest', (1.7, 0, .38)), 'neck2': ('neck1', (2.3, 0, .80)), 'neck3': ('neck2', (2.78, 0, 1.38)), 'neck4': ('neck3', (3.22, 0, 1.92)),
    'head': ('neck4', (3.9, 0, 2.18)), 'jaw': ('head', (4.05, 0, 1.98)), 'eye.L': ('head', EYE[:3]), 'lid.L': ('head', EYE[:3]),
    **{f'tail{i + 1}': ('hips' if i == 0 else f'tail{i}', (x, 0, z)) for i, (x, z) in enumerate(((-1.5, 0), (-2.3, -.04), (-3.1, -.10), (-3.9, -.12), (-4.7, -.10), (-5.5, -.03), (-6.2, .07), (-6.9, .20)))},
    'arm.L': ('chest', SHOULDER), 'forearm.L': ('arm.L', ELBOW), 'hand.L': ('forearm.L', WRIST),
    **{f'f{i + 1}a.L': ('hand.L', f[0]) for i, f in enumerate(FINGERS)},
    **{f'f{i + 1}b.L': (f'f{i + 1}a.L', tuple(spline(f, 9)[4][:3])) for i, f in enumerate(FINGERS)},
    'thigh.L': ('hips', (-1.25, .48, -.22)), 'shin.L': ('thigh.L', (-.95, .72, -.92)), 'foot.L': ('shin.L', (-1.85, .74, -1.22)),
    'upper.L': ('chest', (1.2, .50, -.30)), 'lower.L': ('upper.L', (.72, .74, -.86)), 'paw.L': ('lower.L', (1.38, .72, -1.12)),
}
NAMES = list(BONES)
LIMBS = [  # bones, line and thickness
    (('arm.L', 'forearm.L', 'hand.L'), (SHOULDER, ELBOW, WRIST, (1.62, 3.42, .92)), (.27, .16, .14, .14)),
    (('thigh.L', 'shin.L', 'foot.L'), ((-1.25, .48, -.22), (-.95, .72, -.92), (-1.85, .74, -1.22), (-2.5, .74, -1.18)), (.44, .23, .13, .15)),
    (('upper.L', 'lower.L', 'paw.L'), ((1.2, .50, -.30), (.72, .74, -.86), (1.38, .72, -1.12), (1.78, .72, -1.18)), (.31, .18, .12, .14)),
]


def one(name, n=1):
    w = np.zeros((n, len(NAMES)))
    w[:, NAMES.index(name)] = 1
    return w


def chain(names, joints, at):
    """Weights along a row of bones; at each joint one bone hands over to the next."""
    w = np.zeros((len(at), len(NAMES)))
    left = np.ones(len(at))
    for i, name in enumerate(names):
        if i < len(names) - 1:
            before, after = joints[i + 1] - joints[i], joints[min(i + 2, len(joints) - 1)] - joints[i + 1]
            soft = .5 * min(before, after or before)
            go = smooth(joints[i + 1] - soft, joints[i + 1] + soft, at)
        else:
            go = 0
        w[:, NAMES.index(name)] = left * (1 - go)
        left = left * go
    return w


def trunk(p):
    line, _, far = centre_line()
    near = np.concatenate([np.argmin(((q[:, None] - line[None, :, :3]) ** 2).sum(-1), 1) for q in np.array_split(p, len(p) // 8000 + 1)])
    names = [f'tail{i}' for i in range(8, 0, -1)] + ['hips', 'root', 'chest', 'neck1', 'neck2', 'neck3', 'neck4', 'head']
    place = lambda name: far[np.argmin(((line[:, :3] - np.array(BONES[name][1])) ** 2).sum(-1))]
    # a tail bone reaches from its joint to the next one further out, so its near end is the start of the bone before
    starts = [0.] + [place(f'tail{i}') for i in range(8, 0, -1)] + [place('hips'), place('chest'), place('neck1'), place('neck2'), place('neck3'), place('neck4'), place('head'), far[-1]]
    return chain(names, starts, far[near]), np.linalg.norm(p - line[near, :3], axis=1) / line[near, 3]


def flesh(p):
    """Weights for the body: mostly the trunk, handing over to a limb where that is closer."""
    w, depth = trunk(p)
    for names, line, thick in LIMBS:
        line = np.array(line, float)
        best, at, far = np.full(len(p), 99.), np.zeros(len(p)), np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        for i, (a, b) in enumerate(zip(line, line[1:])):
            t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
            d = np.linalg.norm(p - a - t[:, None] * (b - a), axis=1) / (thick[i] + (thick[i + 1] - thick[i]) * t)
            at = np.where(d < best, far[i] + t * (far[i + 1] - far[i]), at)
            best = np.minimum(best, d)
        share = smooth(-.45, .55, depth - best)[:, None]
        w = w * (1 - share) + chain(names, far, at) * share
    return w


def weigh(thing, w):
    """Gives a thing its bones: at most four for each point."""
    w = np.clip(w, 0, None)
    low = np.sort(w, 1)[:, -4][:, None]
    w = np.where(w >= np.maximum(low, .01), w, 0)
    w /= w.sum(1, keepdims=True)
    for j in np.nonzero(w.any(0))[0]:
        group = thing.vertex_groups.new(name=NAMES[j])
        for i in np.nonzero(w[:, j])[0]:
            group.add([int(i)], float(w[i, j]), 'REPLACE')
    return thing


def along_finger(i, t):
    """Weights along finger i (0 to 3), t from the wrist to the tip."""
    go = smooth(.25, .75, np.asarray(t))[..., None]
    return one(f'f{i + 1}a.L') * (1 - go) + one(f'f{i + 1}b.L') * go


def weigh_wing(parts):
    for i, part in enumerate(parts[:4]):  # fingers: rings of 8 points
        n = len(part.data.vertices)
        weigh(part, along_finger(i, np.repeat(np.linspace(0, 1, n // 8), 8)))
    for name, part in zip(PATCH, parts[4:]):
        layer = np.empty(len(part.data.vertices) * 4)
        part.data.color_attributes['Col'].data.foreach_get('color', layer)
        u, v = layer.reshape(-1, 4)[:, 0], layer.reshape(-1, 4)[:, 1]
        lean = lambda a, b, t: a * (1 - t[:, None]) + b * t[:, None]
        if name in PATCH[:3]:
            i = PATCH.index(name)
            w = lean(along_finger(i, v), along_finger(i + 1, v), u)
        elif name == 'skin 4':  # between the last finger, the arm and the flank
            arm = np.stack([np.interp(u, (0, .25, .5, .75, 1), k) for k in np.vstack([one('hand.L'), one('forearm.L'), one('forearm.L') * .5 + one('arm.L') * .5, one('arm.L'), one('arm.L') * .4 + one('chest') * .6]).T], 1)
            flank = lean(one('chest'), one('hips'), smooth(.1, .9, v))
            edge = lean(along_finger(3, v), flank, u)
            w = lean(arm, edge, smooth(0, .75, v))
        else:
            back = np.stack([np.interp(v, (0, .3, .6, 1), k) for k in np.vstack([one('arm.L') * .5 + one('chest') * .5, one('arm.L'), one('forearm.L'), one('hand.L')]).T], 1)
            fore = np.stack([np.interp(v, (0, .4, .75, 1), k) for k in np.vstack([one('chest'), one('arm.L') * .6 + one('forearm.L') * .4, one('forearm.L') * .5 + one('hand.L') * .5, one('hand.L')]).T], 1)
            w = lean(back, fore, u)
        weigh(part, w)


def skeleton():
    data = bpy.data.armatures.new('bones')
    made = bpy.data.objects.new('bones', data)
    bpy.context.collection.objects.link(made)
    select(made)
    bpy.ops.object.mode_set(mode='EDIT')
    for name, (parent, joint) in BONES.items():
        for side, flip in (('.L', 1), ('.R', -1)) if name.endswith('.L') else (('', 1),):
            bone = data.edit_bones.new(name.replace('.L', side))
            bone.head = Vector((joint[0], joint[1] * flip, joint[2]))
            bone.tail = bone.head + Vector((0, .3, 0))
            bone.roll = 0
            if parent:
                bone.parent = data.edit_bones[parent.replace('.L', side)]
    bpy.ops.object.mode_set(mode='OBJECT')
    return made


def build():
    b, j = halve(body(), 3600), halve(jaw(), 480)
    round_off(b), round_off(j)
    mark(b, 0, 1), mark(j, .75, 1)
    weigh(b, flesh(corners(b)[0])), weigh(j, one('jaw', len(j.data.vertices)))
    e = eye()
    p, _ = corners(e)
    mark(e, .25, (p - np.array(EYE[:3])) / EYE[3] * .5 + .5)
    weigh(e, one('eye.L', len(p)))
    cover = lid()
    weigh(cover, one('lid.L', len(cover.data.vertices)))
    hard, skin = horns(), wing()
    for part in hard:
        x, y, z = corners(part)[0].mean(0)
        weigh(part, one('hand.L' if y > 2 else 'foot.L' if z < -.9 and x < 0 else 'paw.L' if z < -.9 else 'head', len(part.data.vertices)))
    weigh_wing(skin)
    crest = [*spikes(), tail_fin()]
    for part in crest:  # stiff: every point moves with the spot it stands on
        n = len(part.data.vertices)
        weigh(part, one('tail8', n) if part is crest[-1] else np.repeat(trunk(corners(part)[0][:4].mean(0)[None])[0], n, 0))
        halve(part)
    return join('dragon', [b, j, e, cover, *hard, *skin, *crest])


def export(dragon):
    """The mesh with its bones and picture places. Points are shared where the normal and the picture place agree."""
    data = dragon.data
    data.calc_loop_triangles()
    triangles, points = np.empty(len(data.loop_triangles) * 3, int), np.empty(len(data.loops), int)
    data.loop_triangles.foreach_get('loops', triangles)
    data.loops.foreach_get('vertex_index', points)
    uv, normal = np.empty(len(data.loops) * 2), np.empty(len(data.loops) * 3)
    data.uv_layers.active.data.foreach_get('uv', uv)
    data.corner_normals.foreach_get('vector', normal)
    uv = np.round(np.clip(uv.reshape(-1, 2), 0, 1) * 65535).astype(np.uint16)
    normal = np.round(flip(normal.reshape(-1, 3)) * 127).astype(np.int8)
    names = [n.replace('.L', side) for n in BONES for side in (('.L', '.R') if n.endswith('.L') else ('',))]
    joints, weights = np.zeros((len(data.vertices), 4), np.uint8), np.zeros((len(data.vertices), 4), np.uint8)
    for v in data.vertices:
        four = sorted(((g.weight, names.index(dragon.vertex_groups[g.group].name)) for g in v.groups if g.weight > .004), reverse=True)[:4]
        total, left = sum(w for w, _ in four), 255
        for i, (w, j) in reversed(list(enumerate(four))):
            joints[v.index, i] = j
            weights[v.index, i] = left if i == 0 else round(w / total * 255)
            left -= weights[v.index, i]
    p = corners(dragon)[0]
    rows = np.concatenate([points[:, None], uv.astype(int), normal.astype(int)], 1)
    _, first, same = np.unique(rows, axis=0, return_index=True, return_inverse=True)
    order = np.argsort(first)
    rank = np.empty(len(order), int)
    rank[order] = np.arange(len(order))
    keep, index = first[order], rank[same.ravel()][triangles]
    bones = []
    for n in BONES:
        for side, flip_y in (('.L', 1), ('.R', -1)) if n.endswith('.L') else (('', 1),):
            parent, joint = BONES[n]
            x, y, z = joint
            bones.append([n.replace('.L', side), names.index(parent.replace('.L', side)) if parent else -1, round(x, 4), round(z, 4), round(-y * flip_y, 4)])
    write_model('dragon', {'dragon': {'at': flip(p)[points[keep]], 'normal': normal[keep], 'uv': uv[keep], 'joints': joints[points[keep]], 'weights': weights[points[keep]], 'faces': index.reshape(-1, 3).astype(np.uint16)}}, bones=bones)
    print('DRAGON points', len(keep), 'bones', len(bones))


def wingbeat(bones, up, fold=0, lag=0):
    """A test pose: wings up or down by an angle, folded by a share."""
    for side, s in (('.L', 1), ('.R', -1)):
        turn = lambda name, x=0, y=0, z=0: setattr(bones.pose.bones[name + side], 'rotation_euler', [math.radians(v) for v in (x * s, y, z * s)])
        for bone in bones.pose.bones:
            bone.rotation_mode = 'XYZ'
        turn('arm', x=up, z=20 * fold)
        turn('forearm', x=up * .25, z=-42 * fold)
        turn('hand', x=up * .15 + lag, z=64 * fold)
        for i in range(4):
            turn(f'f{i + 1}a', x=lag * .6, z=(66, 44, 22, 4)[i] * fold)
            turn(f'f{i + 1}b', x=lag)


if __name__ == '__main__':
    out = start()
    dragon = build()
    unwrap(dragon)
    for group in [g.name for g in dragon.vertex_groups if g.name.endswith('.L')]:  # so the mirror can hand its half to the right side
        dragon.vertex_groups.new(name=group.replace('.L', '.R'))
    twin = dragon.modifiers.new('other side', 'MIRROR')
    twin.use_axis, twin.merge_threshold = (False, True, False), .002
    select(dragon)
    bpy.ops.object.modifier_apply(modifier=twin.name)
    print('TRIANGLES', sum(len(p.vertices) - 2 for p in dragon.data.polygons))
    picture = paint_skin(dragon)
    dragon.data.materials.clear()
    dragon.data.materials.append(picture_material(picture))
    bones = skeleton()
    hold = dragon.modifiers.new('bones', 'ARMATURE')
    hold.object, dragon.parent = bones, bones
    export(dragon)
    if out:
        light(sky='#FFF1D8', sky_strength=.9)
        look(out + '/dragon-head.png', (9.5, -6.5, 3.0), (4.4, 0, 2.15), lens=70)
        for name, pose in (('up', (52, 0, -10)), ('down', (-34, 0, 12)), ('fold', (22, .55, 0))):
            wingbeat(bones, *pose)
            look(f'{out}/dragon-{name}.png', (7, -29, 5), (-.4, 0, 1.6 if name == 'up' else .4), lens=52)
