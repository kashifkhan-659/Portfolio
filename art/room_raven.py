"""On top of the raven tower at night: the parapet, the moon, and three ravens waiting for a letter."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import nature

STONE, PALE, SHADE, WOOD, INK = '#A3A6C6', '#C3C6DE', '#7C80A6', '#7A5F78', '#262A48'


def raven(side):
    """A raven that sits and looks to one side, its feet on z 0. Returns the body and the wing."""
    def build(c):
        c.ball((0, 0, .46), (.42, .27, .30), k=.05, turn=(0, -24 * side, 0))
        c.ball((side * .16, 0, .58), (.27, .23, .27), k=.12)
        c.limb((side * .20, 0, .68), (side * .30, 0, .92), .19, .155, k=.12)
        c.ball((side * .33, 0, 1.00), (.20, .175, .175), k=.06)
        c.limb((-side * .30, 0, .34), (-side * .74, 0, .10), .15, .10, k=.12, flat=(1, 1.1, 2.2))
        for i in range(4):  # ruffled throat
            c.limb((side * (.36 - i * .02), -.05 + .03 * i, .84 - i * .05), (side * (.40 - i * .02), -.06 + .03 * i, .74 - i * .05), .04, .012, k=.03)
    body = clay('raven', ((-1.0, -.5, -.1), (1.0, .5, 1.4)), build, lambda p, n: mix(np.broadcast_to(rgb(INK), p.shape), rgb('#4B5590'), .7 * smooth(.2, .95, n[:, 2]) + .25 * np.clip(np.sin(p[:, 0] * 26 + p[:, 2] * 14), 0, 1)), step=.018)
    b = Blocks(2)
    b.tube([(side * .46, 0, 1.01, .085), (side * .60, 0, .99, .06), (side * .72, 0, .94, .034), (side * .78, 0, .89, .004)], '#4A4D68', sides=12, count=12, pen=[])
    for x in (-.02, .12):
        b.tube([(side * x, -.05 if x < 0 else .05, .24, .022), (side * x, -.05 if x < 0 else .05, .04, .02)], '#4A4D68', sides=8, count=3, pen=[])
        for t in (-.10, .0, .10):
            b.tube([(side * x, -.05 if x < 0 else .05, .02, .02), (side * (x + .13), (-.05 if x < 0 else .05) + t, .012, .006)], '#4A4D68', sides=6, count=3, pen=[])
    for s in (-1, 1):
        for r, c, dx, dy, dz in ((.036, '#F5E8B8', 0, 0, 0), (.022, '#14162A', side * .006, -.022, 0), (.008, '#FFFFFF', -side * .004, -.036, .010)):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=9, radius=1)
            ball = bpy.context.object
            p, _ = corners(ball)
            faces = [tuple(f.vertices) for f in ball.data.polygons]
            bpy.data.objects.remove(ball)
            b.add(p * r + np.array([side * .40 + dx, s * -.150 + (dy if s > 0 else -dy), 1.045 + dz]), faces, c, vary=0, pen=[])
    parts = [body, round_off(b.mesh('beak'), 50)]
    w = Blocks(3)  # the wing, in rows of feathers
    for row, (count, long, drop) in enumerate(((7, .62, .0), (6, .46, .05), (5, .30, .10))):
        for i in range(count):
            t = i / (count - 1)
            x, z = side * (.26 - .20 * t - .02 * row), .72 - .26 * t + drop * .2
            a = math.radians(196 + 30 * t) if side > 0 else math.radians(-16 - 30 * t)
            dx, dz, half = math.cos(a) * long * (1.15 - .35 * t), math.sin(a) * long * (1.15 - .35 * t), .085
            nx, nz = -dz / long * half, dx / long * half
            y = -.27 - .018 * row + .02 * t
            w.add([(x - nx * .6, y, z - nz * .6), (x + dx * .8 - nx, y + .015, z + dz * .8 - nz), (x + dx, y + .03, z + dz), (x + dx * .8 + nx, y + .015, z + dz * .8 + nz), (x + nx * .6, y, z + nz * .6)], [(0, 1, 2, 3, 4)] if side < 0 else [(4, 3, 2, 1, 0)], ('#1C2040', '#262C54', '#333B6C')[row], vary=.10, pen=[])
    wing = [w.mesh('wing'), clay('shoulder', ((-.6, -.6, .2), (.6, .1, 1.0)), lambda c: c.ball((side * .18, -.17, .64), (.17, .10, .13), k=.02), '#333B6C', step=.018)]
    return parts, wing


if __name__ == '__main__':
    studio = Studio('raven-tower', floor=706, eye=3.4, distance=13)
    b, r = Blocks(23), np.random.default_rng(3)
    top = (706 - 536) / 100  # the ravens' feet and the top of the wall
    b.box(0, .55, -3, 34, 1.5, 3 + top - .22, STONE, vary=0)
    b.box(0, .5, top - .22, 34, 1.75, .22, PALE, vary=0)
    for i in range(26):  # single stones of the wall and its cover
        b.box(-13 + i * 1.04, -.40, top - .215, 1.0, .1, .19, PALE, vary=.06)
    for j in range(5):
        for i in range(24):
            x = -12.5 + i * 1.08 + .54 * (j % 2)
            b.box(x, -.225, top - .62 - j * .40, 1.02 - r.uniform(0, .08), .07, .355, rgb(STONE) * r.uniform(.82, 1.08), vary=.03)
    for x in (-9.3, -6.6, 6.6, 9.3):  # teeth of the wall
        b.box(x, .55, top, 1.35, 1.3, 1.3, STONE, vary=.04)
        b.box(x, .55, top + 1.3, 1.55, 1.5, .18, PALE)
        for i in range(3):
            b.box(x - .36 + (i % 2) * .7, -.12, top + .2 + i * .36, .56, .06, .28, rgb(STONE) * .88, vary=.05)
    # a perch, a lantern and a bundle of letters
    b.box(-4.95, .4, top, .16, .16, 3.4, WOOD)
    b.beam((-4.95, .4, top + 3.2), (-3.75, .4, top + 3.2), WOOD, .13)
    b.beam((-4.95, .4, top + 2.6), (-4.35, .4, top + 3.15), WOOD, .1)
    b.tube([(-3.9, .4, top + 3.15, .015), (-3.9, .4, top + 2.72, .015)], INK, sides=6, count=2, pen=[])
    b.lathe(-3.9, .4, [(.10, top + 2.10, '#4A4D68'), (.17, top + 2.14, '#FFE2A0'), (.17, top + 2.55, '#4A4D68'), (.22, top + 2.58, '#4A4D68'), (.05, top + 2.76, '#4A4D68')], 10, glow=0)
    b.lathe(-3.9, .4, [(.15, top + 2.16, '#FFE2A0'), (.15, top + 2.54, '#FFE2A0')], 10, glow=1)
    b.lathe(5.0, .5, [(.34, top, WOOD), (.42, top + .1, WOOD), (.44, top + .62, WOOD), (.40, top + .72, '#5E4860')], 16)
    for i, (dx, dy, lean) in enumerate(((-.16, 0, -.16), (.0, .1, .02), (.15, -.02, .18), (.05, -.12, .08), (-.06, .12, -.05))):
        b.tube([(5.0 + dx, .5 + dy, top + .3, .075), (5.0 + dx + lean, .5 + dy, top + 1.25 + .08 * i, .075)], '#EBDDB8', sides=14, count=2, pen=[])
        b.tube([(5.0 + dx + lean * .62, .5 + dy, top + .88, .082), (5.0 + dx + lean * .72, .5 + dy, top + .96, .082)], '#B8432F', sides=14, count=2, pen=[])
    # far below: hills and pines in the moonlight
    for i in range(70):
        x, y = r.uniform(-30, 30), r.uniform(18, 40)
        b.pine(x, y, -7.5 + (y - 18) * .10, r.uniform(2.6, 4.4), '#4A5C94')
    b.box(0, 40, -9, 160, 60, 1.4, '#3A4A80', vary=0)
    studio.put(b)
    for i, (x, y, z, k) in enumerate(((-15, 46, 9, 3.6), (17, 50, 13, 4.0), (-26, 52, 17, 3.8), (30, 48, 8, 3.4), (2, 44, 3.4, 3.0), (-6, 56, 22, 3.4))):
        puffs = [(-1.7, .1, -.02, .44), (-1.05, -.25, .16, .56), (-.75, .35, .52, .60), (.0, -.15, .52, .74), (.45, .3, .92, .66), (.95, -.2, .30, .62), (1.55, .15, .24, .52), (2.1, -.05, -.02, .40)]
        puff = nature.cloud(f'cloud{i}', puffs, 6000)
        puff.data.color_attributes.remove(puff.data.color_attributes['Col'])
        paint(puff, rgb('#7E8CC4'))
        puff.location, puff.scale = (x, y, z), (k * 1.1, k, k)
        puff.data.materials.clear()
        puff.data.materials.append(studio.skin('clay'))
    studio.backdrop(90, [(-20, '#6878B0'), (4, '#5B6CA6'), (16, '#3E4C86'), (34, '#26325F'), (70, '#161E40')], (-120, -40, 120, 130))
    far = Blocks(5)
    for y, tone, base, lump, seed in ((75, '#55659E', 5.0, 3.6, 2), (60, '#46558E', 1.6, 2.2, 6)):
        pts = [(-90 + i * 3.6, base + lump * math.sin(i * .5 + seed) + lump * .4 * math.sin(i * 1.4 + seed * 2)) for i in range(51)]
        far.plate([(-90, -29), (90, -29), *pts[::-1]], y, .1, tone, vary=0, glow=1)
    for _ in range(170):  # stars
        x, z, s = r.uniform(-75, 75), r.uniform(12, 95), r.uniform(.10, .28)
        far.disc(x, 88, z, s, '#F2ECD6', 8, glow=1)
    studio.put(far, 'far', 'sky').visible_shadow = False
    # the moon, with its seas
    k = (studio.distance + 80) / studio.distance
    mx, mz = 2.0 * k, 3.4 + ((706 - 70) / 100 - 3.4) * k
    moon = clay('moon', ((-1.3, -1.3, -1.3), (1.3, 1.3, 1.3)), lambda c: (c.ball((0, 0, 0), 1.0), *[c.ball((math.sin(a) * math.cos(e) * 1.06, -math.cos(a) * math.cos(e) * 1.06, math.sin(e) * 1.06), s, k=.05, carve=True) for a, e, s in ((-.5, .3, .22), (.35, -.35, .26), (.3, .55, .13), (-.2, -.6, .14), (.75, .1, .12), (-.85, -.2, .13))]),
                lambda p, n: mix(np.broadcast_to(rgb('#F7F3E4'), p.shape), rgb('#BFC3D6'), smooth(.995, .93, np.linalg.norm(p, axis=1))), step=.03)
    moon.location, moon.scale = (mx, 80, mz), (.96 * k,) * 3
    moon.data.materials.append(studio.skin('sky'))
    c = np.empty(len(moon.data.vertices) * 4)
    layer = moon.data.color_attributes['Col'].data
    layer.foreach_get('color', c)
    studio.sky('#6E80C0', .62)
    studio.sun((.42, .40, .80), '#C6D4FF', 3.6, 2)
    studio.lamp((-3.9, -.1, top + 2.3), '#FFC670', 85, .15)
    studio.lamp((0, -9, 7), '#A9BAFF', 480, 6, (0, 0, 2.2))
    birds = []
    for sx, side in ((176, 1), (500, 1), (824, -1)):
        body, wing = raven(side)
        spin = Matrix.Translation(((sx - 500) / 100, -.05, top)) @ Matrix.Rotation(math.radians(side * -10), 4, 'Z') @ Matrix.Scale(1.42, 4)
        for thing in (*body, *wing):
            thing.matrix_world = spin
            thing.data.materials.append(studio.skin('skin'))
        x, y = studio.spot(spin @ Vector((side * .22, -.2, .66)))
        studio.places[f'wing-at-{len(birds)}'] = [round(x, 1), round(y, 1)]
        birds.append((body, wing))
    letter = Blocks(6)  # a letter with rolled ends and a seal ribbon
    letter.box(0, 0, -.52, 2.2, .03, 1.04, '#F0E4C6', vary=0)
    for s in (-1, 1):
        letter.tube([(s * 1.14, -.03, -.58, .13), (s * 1.14, -.03, .58, .13)], '#E0CA98', sides=20, count=2, pen=[])
        for q in (-1, 1):
            letter.tube([(s * 1.14, -.03, q * .58, .05), (s * 1.14, -.03, q * .66, .085), (s * 1.14, -.03, q * .72, .05)], '#8A5A42', sides=14, count=7, pen=[])
    letter = round_off(letter.mesh('letter'), 40)
    letter.location = (0, -.75, (706 - 612) / 100)
    letter.data.materials.append(studio.skin('clay'))
    bpy.context.view_layer.update()
    for thing in [*sum((body + wing for body, wing in birds), []), letter]:
        thing.hide_render = True
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=74)
    if not only or only == 'people':
        for i, (body, wing) in enumerate(birds):
            studio.shoot(f'raven-{i}', body, scale=1.8, quality=84)
            studio.shoot(f'wing-{i}', wing, scale=1.8, quality=84)
        x, y = studio.spot(letter.location)
        studio.lamp((-1.2, -6, 4), '#FFE7BE', 420, 3, (0, -.75, .9))
        studio.shoot('letter', [letter], box=[x - 140, y - 80, x + 140, y + 80], scale=1.8, quality=84)
    studio.done()
