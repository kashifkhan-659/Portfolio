"""The studio for the rooms: a camera that matches the rooms' own stage, soft light, and sculpted people.

A room is drawn on a stage of 1000 by 760 that may run past its edges. Here 100 of those units are 1, the middle of the
stage is x 0, and people stand on y 0 with their feet on z 0. `Studio.shoot` writes a picture and remembers its place, so the
page can put it exactly where it belongs. Results go to src/rooms/pictures/<room>.

    blender -b --factory-startup --python art/room_raasta.py -- [quick]

With `quick`, the pictures are small and grainy, for trying things out.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

PICTURES = os.path.join(HERE, '..', 'src', 'rooms', 'pictures')
BACK = (-440, -560, 1560, 800)  # left, top, right and bottom of the background, in units of the stage


def material(name, roughness=.6, glow=1.25, sheen=0, metal=0):
    """Shows the painted colours. What glows (1 in the fourth number of its colour) gives light."""
    m = plain_material()
    m.name = name
    main = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    main.inputs['Roughness'].default_value = roughness
    main.inputs['Sheen Weight'].default_value = sheen
    main.inputs['Metallic'].default_value = metal
    for n in m.node_tree.nodes:
        if n.type == 'MATH' and n.operation == 'MULTIPLY':
            n.inputs[1].default_value = glow
    if name in ('sky', 'glow'):  # only its own light, none from the sun
        for link in main.inputs['Base Color'].links:
            m.node_tree.links.remove(link)
        main.inputs['Base Color'].default_value = (0, 0, 0, 1)
        main.inputs['Specular IOR Level'].default_value = 0
    elif name != 'matt':  # clay and cloth use the fourth number for nothing, and must not shine
        for link in main.inputs['Emission Strength'].links:
            m.node_tree.links.remove(link)
        main.inputs['Emission Strength'].default_value = 0
    return m


class Studio:
    def __init__(self, room, floor=706, eye=2.3, distance=13, middle=500):
        start()
        self.quick = 'quick' in sys.argv
        self.room, self.floor, self.eye, self.distance, self.middle = room, floor, eye, distance, middle
        self.folder, self.places, self.skins = os.path.join(PICTURES, room), {}, {}
        os.makedirs(self.folder, exist_ok=True)
        s = bpy.context.scene
        s.render.engine = 'CYCLES'
        s.cycles.use_denoising, s.cycles.max_bounces, s.cycles.diffuse_bounces = True, 4, 2
        s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
        s.cycles.use_adaptive_sampling, s.cycles.adaptive_threshold = True, .04
        s.view_settings.view_transform = 'Standard'
        s.render.image_settings.file_format = 'WEBP'
        s.render.film_transparent = True
        self.camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
        bpy.context.collection.objects.link(self.camera)
        self.camera.location, self.camera.rotation_euler = (0, -distance, eye), (math.radians(90), 0, 0)
        self.camera.data.sensor_fit, self.camera.data.sensor_width = 'HORIZONTAL', 36
        self.camera.data.clip_end = 400
        s.camera = self.camera

    # --- light ---
    def sky(self, colour, strength):
        world = bpy.context.scene.world = bpy.data.worlds.new('sky')
        back = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
        back.inputs['Color'].default_value, back.inputs['Strength'].default_value = (*rgb(colour), 1), strength

    def sun(self, way, colour, strength, soft=3):
        """Light from far away. `way` points to where it comes from."""
        lamp = bpy.data.lights.new('sun', 'SUN')
        lamp.energy, lamp.angle, lamp.color = strength, math.radians(soft), rgb(colour)
        thing = bpy.data.objects.new('sun', lamp)
        thing.rotation_euler = Vector(way).to_track_quat('Z', 'Y').to_euler()
        bpy.context.collection.objects.link(thing)
        return thing

    def lamp(self, at, colour, power, size=.3, to=None):
        """A glowing ball of light, or a soft panel that faces the point `to`."""
        lamp = bpy.data.lights.new('lamp', 'AREA' if to else 'POINT')
        lamp.energy, lamp.color = power, rgb(colour)
        if to:
            lamp.shape, lamp.size = 'DISK', size
        else:
            lamp.shadow_soft_size = size
        thing = bpy.data.objects.new('lamp', lamp)
        thing.location = at
        if to:
            thing.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler()
        thing.visible_camera = False
        bpy.context.collection.objects.link(thing)
        return thing

    # --- things ---
    def skin(self, kind='matt'):
        if kind not in self.skins:
            self.skins[kind] = {'matt': lambda: material('matt', .7), 'clay': lambda: material('clay', .75), 'cloth': lambda: material('cloth', .85, sheen=.12), 'skin': lambda: material('skin', .5), 'shine': lambda: material('shine', .22), 'metal': lambda: material('metal', .3, metal=.75), 'sky': lambda: material('sky', 1, glow=1), 'glow': lambda: material('glow', .5, glow=4)}[kind]()
        return self.skins[kind]

    def put(self, blocks, name='set', kind='matt', smooth=None):
        """Turns collected blocks into a thing in the studio."""
        thing = blocks.mesh(name)
        thing.data.materials.append(self.skin(kind))
        if smooth:
            round_off(thing, smooth)
        return thing

    def backdrop(self, y, colours, box=(-60, -12, 60, 60)):
        """A far sky, from top to horizon, that gives its own light and lets the sun through. Colours are (height, colour)."""
        left, low, right, high = box
        zs = np.linspace(low, high, 80)
        tones = np.array([rgb(c) for _, c in colours])
        heights = [z for z, _ in colours]
        verts = [(x, y, z) for z in zs for x in (left, right)]
        shade = [[np.interp(z, heights, tones[:, i]) for i in range(3)] for z in zs for _ in range(2)]
        thing = add('sky', verts, [(i, i + 1, i + 3, i + 2) for i in range(0, len(verts) - 2, 2)])
        c = np.ones((len(verts), 4))
        c[:, :3] = shade
        thing.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel())
        thing.data.materials.append(self.skin('sky'))
        thing.visible_shadow = False
        return thing

    def mist(self, x, y, z, wide, tall, colour, strength=1, thick=1):
        """A glow in the air that fades towards its edge."""
        n, m, verts, faces, tones = 40, 12, [], [], []
        for i in range(m + 1):
            for j in range(n):
                a, r_ = 2 * math.pi * j / n, i / m
                verts.append((x + math.cos(a) * wide * r_, y, z + math.sin(a) * tall * r_))
                tones.append((*rgb(colour), thick * float(smooth(1, 0, r_)) ** 1.4))
        faces = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m) for j in range(n)]
        thing = add('mist', verts, faces)
        thing.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.array(tones).ravel())
        m_ = bpy.data.materials.new('mist')
        tree = m_.node_tree
        out = next(k for k in tree.nodes if k.type == 'OUTPUT_MATERIAL')
        tone, glow, clear, both = tree.nodes.new('ShaderNodeVertexColor'), tree.nodes.new('ShaderNodeEmission'), tree.nodes.new('ShaderNodeBsdfTransparent'), tree.nodes.new('ShaderNodeMixShader')
        tone.layer_name, glow.inputs['Strength'].default_value = 'Col', strength
        for a, b in ((tone.outputs['Color'], glow.inputs['Color']), (tone.outputs['Alpha'], both.inputs[0]), (clear.outputs[0], both.inputs[1]), (glow.outputs[0], both.inputs[2]), (both.outputs[0], out.inputs['Surface'])):
            tree.links.new(a, b)
        thing.data.materials.append(m_)
        thing.visible_shadow = False
        return thing

    # --- pictures ---
    def place(self, sx, sy, y=0):
        """The other way round: the point at depth y that is seen at a spot on the stage."""
        k = self.distance / (self.distance + y)
        return (sx - self.middle) / 100 / k, self.eye + ((self.floor - sy) / 100 - self.eye) / k

    def spot(self, p):
        """Where a point ends up on the stage."""
        x, y, z = p
        k = self.distance / (self.distance + y)
        return self.middle + x * k * 100, self.floor - (self.eye + (z - self.eye) * k) * 100

    def shoot(self, name, things=None, box=None, scale=1.3, samples=48, quality=80, pad=6, feather=0):
        """Takes a picture of everything, or of some things alone on a clear ground, lit as if the rest were there.
        `feather` lets the edges fade out over that many units, for a piece that is laid over the background."""
        s, cam = bpy.context.scene, self.camera
        shown = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
        if things is not None:
            if box is None:
                bpy.context.view_layer.update()
                at = np.array([self.spot(o.matrix_world @ v.co) for o in things for v in o.data.vertices])
                box = [*(at.min(0) - pad), *(at.max(0) + pad)]
            before = [(o, o.visible_camera, o.hide_render) for o in shown]
            for o in shown:
                o.visible_camera = o in things
                if o in things:
                    o.hide_render = False
        left, top, right, bottom = box or BACK
        if self.quick:
            scale, samples = scale * .4, 14
        w, h = max(8, round((right - left) * scale)), max(8, round((bottom - top) * scale))
        right, bottom = left + w / scale, top + h / scale
        wide = (right - left) / 100
        cam.data.lens = 36 * self.distance / wide
        cam.data.shift_x = ((left + right) / 2 - self.middle) / 100 / wide
        cam.data.shift_y = ((self.floor - (top + bottom) / 2) / 100 - self.eye) / wide
        s.render.resolution_x, s.render.resolution_y, s.cycles.samples = w, h, samples
        s.render.image_settings.quality, s.render.image_settings.color_mode = quality, 'RGB' if things is None and not feather else 'RGBA'
        s.render.film_transparent = things is not None
        s.render.filepath = os.path.join(self.folder, name + '.webp')
        bpy.ops.render.render(write_still=True)
        if things is not None:
            for o, seen, off in before:
                o.visible_camera, o.hide_render = seen, off
        self.places[name] = [round(v, 1) for v in (left, top, right - left, bottom - top)]
        if feather:
            made = bpy.data.images.load(s.render.filepath)
            px = np.empty(w * h * 4, np.float32)
            made.pixels.foreach_get(px)
            px = px.reshape(h, w, 4)
            x, y = np.meshgrid(np.arange(w), np.arange(h))
            px[:, :, 3] *= smooth(0, feather * scale, np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)))
            faded = bpy.data.images.new('faded', w, h, alpha=True)
            faded.alpha_mode = 'STRAIGHT'
            faded.pixels.foreach_set(px.ravel())
            faded.filepath_raw, faded.file_format = s.render.filepath, 'WEBP'
            faded.save(quality=quality)
        if name.startswith('back'):  # the colours at its upper and lower edge go on beyond it
            made = bpy.data.images.load(s.render.filepath)
            px = np.empty(w * h * 4, np.float32)
            made.pixels.foreach_get(px)
            rows = px.reshape(h, w, 4)[:, :, :3]
            self.places['ground'] = ['#%02x%02x%02x' % tuple(int(v * 255 + .5) for v in rows[part].mean((0, 1))) for part in (slice(-4, None), slice(0, 4))]
        print('PICTURE %s %dx%d %d kB' % (name, w, h, os.path.getsize(s.render.filepath) / 1024))

    def outline(self, name, pieces, front=(), scale=1.25, pad=10):
        """The exact shape of something in the background, in plain parchment white. The page lays it over the thing to
        brighten it, and draws the outline for the keyboard from it. `front` is what may stand in front of it."""
        s, everything = bpy.context.scene, [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
        before = [(o, o.hide_render) for o in everything]
        for o in everything:
            o.hide_render = o not in pieces and o not in front
            o.is_holdout = o in front
        self.shoot('cut-' + name, [*pieces], scale=scale, samples=24, pad=pad)
        path, (left, top, w, h) = s.render.filepath, self.places['cut-' + name]
        for o, off in before:
            o.hide_render, o.is_holdout = off, False
        made = bpy.data.images.load(path)
        px = np.empty(made.size[0] * made.size[1] * 4, np.float32)
        made.pixels.foreach_get(px)
        px = px.reshape(-1, 4)
        px[:, :3] = (1, .965, .867)
        plain = bpy.data.images.new('plain', *made.size, alpha=True)
        plain.alpha_mode = 'STRAIGHT'
        plain.pixels.foreach_set(px.ravel())
        plain.filepath_raw, plain.file_format = path, 'WEBP'
        plain.save(quality=60)
        print('OUTLINE %s %d kB' % (name, os.path.getsize(path) / 1024))

    def done(self):
        old = os.path.join(self.folder, 'places.json')
        if os.environ.get('ONLY') and os.path.exists(old):  # keep what was not made again
            self.places = {**json.load(open(old)), **self.places}
        with open(os.path.join(self.folder, 'places.json'), 'w', newline='\n') as file:
            json.dump(self.places, file, separators=(',', ':'))
            file.write('\n')


# --- people ---

HAIR = '#2B2233'


def clay(name, box, build, colour, step=.024, k=.05):
    """One soft form in one colour, or painted by a function of positions and normals."""
    c = Clay(*box, step, mirror=False)
    build(c)
    made = round_off(c.mesh(name))
    paint(made, rgb(colour) if isinstance(colour, str) else colour)
    return made


def arm(name, joints, sleeve, skin, cuff=None, hand=True, r=.085):
    """An arm from the shoulder over the elbow to the hand, in a sleeve that widens a little."""
    a, e, h = [np.array(p, float) for p in joints]
    low, high = np.minimum(np.minimum(a, e), h) - .3, np.maximum(np.maximum(a, e), h) + .3
    wrist = h + (e - h) * .22
    made = [clay(name, (low, high), lambda c: (c.limb(a, e, r * 1.12, r, k=.05), c.limb(e, wrist, r, r * 1.16, k=.05)), sleeve)]
    if hand:
        ahead = (h - e) / np.linalg.norm(h - e)
        made.append(clay(name + ' hand', (low, high), lambda c: (c.limb(wrist, h, .055, .06, k=.03), c.ball(h + ahead * .03, (.085, .085, .09), k=.04), c.ball(h + ahead * .01 + np.array([.05, -.05, .05]), .034, k=.03)), skin))
    if cuff:
        made.append(clay(name + ' cuff', (low, high), lambda c: c.limb(wrist + (h - wrist) * -.12, wrist + (h - wrist) * .12, r * 1.26, r * 1.26, k=.02), cuff))
    return made


def figure(studio, x, look, yaw=0, k=1, y=0, arms=(), z=0):
    """A person as a small sculpture. `look` holds skin, hair, shape (short, long, bun or scarf), top, shade, trim, legs and hat.
    `arms` lists rows of three joints; each arm is a thing of its own. Returns the body and the arms, each as a list."""
    v = {'skin': '#C98F6B', 'hair': HAIR, 'shape': 'short', 'top': '#9C3A34', 'trim': '#E6A23C', 'legs': '#4A3F5E', 'boots': '#2B2233', 'hat': None, 'long': False, **look}
    skin, top, shade = v['skin'], v['top'], rgb(v.get('shade', v['top']))
    parts = []
    hem = .30 if v['long'] else .56
    parts.append(clay('legs', ((-.4, -.4, -.05), (.4, .4, .9)), lambda c: [c.limb((s * .115, 0, .16), (s * .11, 0, .74), .088, .10, k=.02) for s in (-1, 1)], v['legs']))
    parts.append(clay('boots', ((-.4, -.5, -.05), (.4, .4, .5)), lambda c: [(c.limb((s * .12, .01, .10), (s * .12, 0, .25), .10, .096, k=.03), c.ball((s * .125, -.07, .068), (.10, .175, .075), k=.06)) for s in (-1, 1)] + [c.ball((0, 0, -.5), (2, 2, .5), k=.01, carve=True)], v['boots']))

    def tunic(p, n):
        c = np.broadcast_to(rgb(top), p.shape)
        c = mix(c, shade, .8 * smooth(.05, -.75, n[:, 2]) + .25 * smooth(.02, .0, np.abs(np.sin(p[:, 0] * 14 + p[:, 2])) * (p[:, 2] < .9)))
        c = mix(c, rgb(v['trim']), smooth(.055, .045, p[:, 2] - hem) + smooth(.03, .022, np.abs(p[:, 2] - .93)) + smooth(.026, .018, np.abs(p[:, 0])) * (p[:, 1] < -.05) * smooth(1.10, 1.14, p[:, 2]))
        return c
    parts.append(clay('tunic', ((-.6, -.5, .2), (.6, .5, 1.6)), lambda c: (
        c.limb((0, 0, hem + .27), (0, 0, 1.24), .34, .215, k=.02, flat=(1, 1.22, 1)), c.ball((0, 0, hem - .34), (.7, .7, .36), k=.03, carve=True),
        c.limb((-.17, 0, 1.33), (.17, 0, 1.33), .115, .115, k=.12), c.ball((0, 0, 1.47), (.13, .12, .05), k=.03)), tunic, step=.02))
    # head
    face = lambda p, n: mix(mix(np.broadcast_to(rgb(skin), p.shape), rgb('#D2604F'), .30 * (smooth(.09, .02, np.hypot(p[:, 0] - .135, p[:, 2] - 1.755)) + smooth(.09, .02, np.hypot(p[:, 0] + .135, p[:, 2] - 1.755))) * (p[:, 1] < 0)), rgb(skin) * .6, .5 * smooth(1.62, 1.52, p[:, 2]))
    parts.append(clay('head', ((-.4, -.45, 1.35), (.4, .4, 2.2)), lambda c: (
        c.limb((0, .01, 1.42), (0, .01, 1.6), .08, .08, k=.03), c.ball((0, 0, 1.83), (.245, .235, .26), k=.06), c.ball((0, -.03, 1.70), (.17, .17, .13), k=.09),
        c.ball((-.245, .02, 1.81), (.035, .05, .06), k=.03), c.ball((.245, .02, 1.81), (.035, .05, .06), k=.03), c.ball((0, -.245, 1.785), (.035, .04, .034), k=.035)), face, step=.018))
    eyes = Blocks(1)
    for s in (-1, 1):
        for r, c, dx, dy, dz in ((.032, '#231A2A', 0, 0, 0), (.010, '#FFFFFF', -.010, -.030, .012)):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=9, radius=1)
            ball = bpy.context.object
            p, _ = corners(ball)
            faces = [tuple(f.vertices) for f in ball.data.polygons]
            bpy.data.objects.remove(ball)
            eyes.add(p * np.array([r * .85, r * .6, r * 1.15]) + np.array([s * .092 + dx, -.226 + dy, 1.838 + dz]), faces, c, vary=0, pen=[])
        eyes.tube([(s * .130, -.205, 1.915, .010), (s * .092, -.228, 1.928, .012), (s * .050, -.234, 1.918, .009)], HAIR if v['shape'] == 'scarf' else v['hair'], sides=6, count=7, pen=[])
    eyes.tube([(-.055, -.222, 1.722, .007), (0, -.232, 1.708, .009), (.055, -.222, 1.722, .007)], '#7A2E2C', sides=6, count=9, pen=[])
    parts.append(round_off(eyes.mesh('face')))

    def hair(c):
        shape, fringe = v['shape'], v['hat']  # no fringe under a hat
        c.ball((0, .035, 1.875), (.278, .27, .272), k=.03)
        c.ball((0, -.33, 1.72), (.25, .26, .27), k=.05, carve=True)
        if shape == 'short':
            c.ball((0, .05, 1.55), (.5, .5, .20), k=.05, carve=True)
            fringe or c.limb((-.13, -.215, 2.02), (.13, -.19, 2.05), .062, .055, k=.06)
        if shape == 'long':
            for s in (-1, 1):
                c.tube([(s * .23, -.02, 1.9, .085), (s * .27, .02, 1.66, .10), (s * .22, .04, 1.42, .075)], k=.06, count=6)
            c.ball((0, .14, 1.62), (.25, .13, .27), k=.08)
            fringe or c.limb((-.16, -.19, 2.0), (.10, -.19, 2.06), .06, .06, k=.06)
        if shape == 'bun':
            c.ball((0, .05, 1.55), (.5, .5, .20), k=.05, carve=True)
            c.ball((0, .11, 2.17), .12, k=.04)
            fringe or c.limb((-.15, -.20, 2.0), (.13, -.20, 2.03), .05, .05, k=.06)
    if v['shape'] == 'scarf':
        def scarf(c):
            c.ball((0, .02, 1.85), (.295, .285, .31), k=.03)
            c.limb((0, .02, 1.62), (0, 0, 1.42), .19, .25, k=.10, flat=(1, 1.1, 1))
            c.ball((0, -.31, 1.80), (.185, .22, .215), k=.03, carve=True)
        parts.append(clay('scarf', ((-.5, -.5, 1.2), (.5, .5, 2.3)), scarf, lambda p, n: mix(np.broadcast_to(rgb(v['hair']), p.shape), rgb(v['hair']) * .62, smooth(.4, .9, np.abs(np.sin(p[:, 0] * 11 + p[:, 2] * 7))) * .5), step=.018))
    else:
        parts.append(clay('hair', ((-.5, -.5, 1.2), (.5, .5, 2.4)), hair, v['hair'], step=.018))
    if v['hat']:
        parts += v['hat'](v)
    made, limbs = parts, []
    for i, joints in enumerate(arms):
        limbs.append(arm(f'arm {i}', joints, v.get('sleeve', top), skin, v['trim']))
    spin = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Scale(k, 4)
    for thing in [*made, *sum(limbs, [])]:
        thing.matrix_world = spin
        thing.data.materials.append(studio.skin('skin' if thing.name.split('.')[0].split(' ')[0] in ('head', 'face') or 'hand' in thing.name else 'cloth'))
    return made, limbs, spin


def cap(colour, band='#E6A23C', feather=None):
    """A soft round cap with a band."""
    def make(v):
        made = [clay('cap', ((-.5, -.5, 1.7), (.5, .5, 2.6)), lambda c: (c.ball((.03, .04, 2.09), (.33, .31, .15), k=.05), c.ball((0, .03, 1.99), (.30, .29, .12), k=.05), c.ball((0, 0, 1.78), (.6, .6, .17), k=.02, carve=True)), colour),
                clay('band', ((-.5, -.5, 1.7), (.5, .5, 2.4)), lambda c: (c.ball((0, .02, 1.99), (.305, .295, .11), k=.02), c.ball((0, 0, 1.76), (.6, .6, .19), k=.01, carve=True), c.ball((0, 0, 2.20), (.6, .6, .19), k=.01, carve=True)), band, step=.018)]
        if feather:
            b = Blocks(2)
            b.tube([(.24, -.10, 2.02, .02), (.34, -.04, 2.24, .055), (.28, .06, 2.46, .04), (.14, .12, 2.55, .008)], feather, sides=8, count=12, pen=[])
            made.append(round_off(b.mesh('feather')))
        return made
    return make


# --- buildings ---

def arched_wall(b, y, deep, windows, half, sill, spring, rise, top, ends, colour, trim=None, stones=0, low=0):
    """A wall with real arched openings at the given x, so that light falls through."""
    n = 14
    arch = lambda x, half, extra=0: [(x + half * math.cos(math.pi * i / n), spring + (rise + extra) * math.sin(math.pi * i / n) ** .9) for i in range(n + 1)]
    edges = [ends[0]] + [v for x in windows for v in (x - half, x + half)] + [ends[1]]
    for a, c in zip(edges[::2], edges[1::2]):
        b.box((a + c) / 2, y + deep / 2, low, c - a, deep, top - low, colour, vary=0)
    for x in windows:
        b.box(x, y + deep / 2, low, half * 2, deep, sill - low, colour, vary=0)
        curve = arch(x, half)
        b.plate([*curve[::-1], (x + half, top), (x - half, top)], y, deep, colour, vary=0)
        if trim:
            outer, inner = arch(x, half + .16, .16), arch(x, half - .02, -.02)
            frame = [(x + half + .16, sill), *outer, (x - half - .16, sill), (x - half + .02, sill), *inner[::-1], (x + half - .02, sill)]
            m = len(outer) + 2
            verts = [(px, yy, pz) for yy in (y - .12, y + .05) for px, pz in frame]
            t = 2 * m
            faces = [(i, t - 1 - i, t - 2 - i, i + 1) for i in range(m - 1)] + [(t + i, t + i + 1, t + t - 2 - i, t + t - 1 - i) for i in range(m - 1)] + [(i, i + 1, i + 1 + t, i + t) for i in range(t - 1)]
            b.add(verts, faces, trim, vary=.02)
            b.box(x, y - .06, sill - .16, half * 2 + .5, .34, .17, trim)
    if stones:
        for a, c in zip(edges[::2], edges[1::2]):
            if c - a > .6:
                bricks(b, max(a, -14) + .05, min(c, 14) - .05, y, low + .5, top - .3, colour, stones)


def bricks(b, x0, x1, y, low, high, colour, share=.3, wide=.78, tall=.36, out=.035):
    """Single stones that stand out of a plastered wall, in small groups."""
    colour = rgb(colour) if isinstance(colour, str) else colour
    for i in range(int((high - low) / tall)):
        for j in range(-1, int((x1 - x0) / wide) + 1):
            x, z = x0 + (j + .5 * (i % 2)) * wide, low + i * tall
            patch = math.sin(x * .9 + 1.3 * math.sin(z * .7)) + math.sin(z * 1.1 + x * .35 + 2)
            if patch < 1.9 - share * 5 or b.rng.random() < .25 or x < x0 or x + wide > x1:
                continue
            b.box(x + wide / 2, y - out / 2, z, wide - .05 - b.rng.uniform(0, .1), out + .02, tall - .05, colour * b.rng.uniform(.80, 1.0), vary=.03)


def lattice(b, x, y, half, sill, high, colour='#4A2A2E', bars=3, rows=5, thick=.05):
    for i in range(bars):
        b.box(x - half + (i + 1) * 2 * half / (bars + 1), y, sill, thick, thick, high - sill, colour)
    for i in range(rows):
        b.box(x, y, sill + (i + 1) * (high - sill) / (rows + 1), half * 2, thick, thick, colour)


def slabs(b, y0, y1, colours, size=1.2, x0=-26, x1=26, z=0):
    """A floor of stone slabs, each a little different."""
    row, y = 0, y0
    while y < y1:
        x = x0 - size * .5 * (row % 2)
        while x < x1:
            b.box(x + size / 2, y + size / 2, z - .1 + b.rng.uniform(-.008, .008), size - .03, size - .03, .1, colours[b.rng.integers(len(colours))], vary=.05)
            x += size
        y, row = y + size, row + 1
    b.box((x0 + x1) / 2, (y0 + y1) / 2, z - .3, x1 - x0, y1 - y0, .18, rgb(colours[0]) * .35)


def planks(b, y0, y1, colours, wide=.62, x0=-26, x1=26, z=0):
    """A floor of boards running from left to right."""
    y, row = y0, 0
    while y < y1:
        x = x0 - b.rng.uniform(0, 3)
        while x < x1:
            long = b.rng.uniform(3, 5.5)
            b.box(x + long / 2, y + wide / 2, z - .08 + b.rng.uniform(-.006, .006), long - .025, wide - .025, .08, colours[b.rng.integers(len(colours))], vary=.08)
            x += long
        y, row = y + wide, row + 1
    b.box((x0 + x1) / 2, (y0 + y1) / 2, z - .3, x1 - x0, y1 - y0, .2, rgb(colours[0]) * .3)
