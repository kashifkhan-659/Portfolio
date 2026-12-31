"""The beacon hill in the storm: four homes with lanterns, and the watchtower whose fire warns everyone."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import woods

WOOD, PLANK, STONE, BARK, LEAF, LIT = woods.WOOD, woods.PLANK, woods.STONE, woods.BARK, woods.LEAF, woods.LIT
HOMES = [(84, 640, 1.08), (238, 554, .92), (392, 650, 1.08), (566, 550, .9)]  # as in src/rooms/outbreak-watch.ts


if __name__ == '__main__':
    studio = Studio('outbreak-watch', floor=706, eye=4.2, distance=13)

    def hill(x, y):
        return .42 * smooth(-1, 4, y) + 2.2 * smooth(5, 13, y) + .10 * np.sin(x * .8 + y) + .06 * np.sin(x * 1.9 - y * 1.3)

    def at(x, y):
        return float(hill(np.array(float(x)), np.array(float(y))))

    def ground_at(sx, sy):
        """The point of the land that is seen at a spot on the stage."""
        for y in np.linspace(-4, 14, 721):
            k = studio.distance / (studio.distance + y)
            x = (sx - studio.middle) / 100 / k
            if studio.spot((x, y, at(x, y)))[1] <= sy:
                return x, float(y), k
    b, lanterns, homes = Blocks(18), [], []
    for sx, sy, k in HOMES:
        homes.append([len(b.faces)])
        x, y, shrink = ground_at(sx - 8 * k, sy)
        with b.at(x, y, at(x, y) - .05, b.rng.uniform(-6, 6), .82 * k / shrink):
            woods.hut(b, 0, 0, 0, 0, 1)
        lx, ly, shrink = ground_at(sx + 80 * k, sy + 4)
        size = k / shrink
        b.box(lx - .18 * size, ly, at(lx, ly) - .1, .08 * size, .08 * size, 1.22 * size, WOOD)
        b.beam((lx - .2 * size, ly, at(lx, ly) + 1.08 * size), (lx + .06 * size, ly, at(lx, ly) + 1.08 * size), WOOD, .06 * size)
        z = at(lx, ly) + .58 * size
        b.box(lx, ly, z + .44 * size, .30 * size, .30 * size, .06 * size, '#3A4A4A')
        b.box(lx, ly, z - .04 * size, .28 * size, .28 * size, .05 * size, '#3A4A4A')
        for p in (-1, 1):
            for q in (-1, 1):
                b.box(lx + p * .11 * size, ly + q * .11 * size, z, .035 * size, .035 * size, .45 * size, '#3A4A4A', pen=[])
        lanterns.append((lx, ly, z + .22 * size, size))
        homes[-1].append(len(b.faces))
    # the tower
    tx, ty, shrink = ground_at(800, 646)
    size = 3.0 / 3.75 / shrink * 1.02
    with b.at(tx, ty, at(tx, ty), 0, size):
        foot, top, h = 1.0, .82, 3.75
        corner = lambda sx, sy, up: (sx * (foot + (top - foot) * up / h), sy * (foot + (top - foot) * up / h), up)
        for sx in (-1, 1):
            for sy in (-1, 1):
                b.box(sx * foot, sy * foot, -.3, .42, .42, .42, STONE)
                b.beam(corner(sx, sy, 0), corner(sx, sy, h), WOOD, .17)
        for lo, hi in ((.35, 1.5), (1.5, 2.6), (2.6, 3.6)):
            for sy in (1, -1):
                b.beam(corner(-1, sy, lo), corner(1, sy, hi), PLANK, .08)
                b.beam(corner(1, sy, lo), corner(-1, sy, hi), PLANK, .08)
                b.beam(corner(-1, sy, hi), corner(1, sy, hi), WOOD, .11)
        for s in (-1, 1):
            b.beam((s * .19, -1.7, -.1), (s * .19, -.9, h + .5), PLANK, .06)
        for i in range(13):
            t = (i + .6) / 13
            b.beam((-.19, -1.7 + .8 * t, (h + .4) * t), (.19, -1.7 + .8 * t, (h + .4) * t), PLANK, .046)
        b.box(0, 0, h, 2.5, 2.2, .14, PLANK)
        for i in range(10):
            b.box(-1.12 + i * .249, -1.1, h + .14, .07, .07, .42, WOOD)
        b.beam((-1.2, -1.1, h + .58), (1.2, -1.1, h + .58), WOOD, .1)
        for sx in (-1, 1):
            for sy in (-1, 1):
                b.box(sx * 1.12, sy * 1.0, h + .1, .13, .13, 2.15, WOOD)
        b.lathe(0, 0, [(.30, h + .14, '#4A5358'), (.12, h + .3, '#4A5358'), (.34, h + .55, '#5B666C'), (.70, h + .98, '#6B777D'), (.74, h + 1.04, '#6B777D'), (.60, h + .98, '#33302E')], 20)
        for a in range(5):  # logs, ready to burn
            b.beam((math.cos(a * 1.3) * .5, math.sin(a * 1.3) * .5, h + 1.0), (math.cos(a * 1.3 + 2.8) * .25, math.sin(a * 1.3 + 2.8) * .25, h + 1.26), '#5B4036', .13)
        b.hip_roof(0, 0, h + 2.25, 2.55, 2.2, 1.15, '#5E7F78', over=.3, tile=.27)
        fire = Vector((0, 0, h + 1.15))
        fire = b.move @ fire
    # the woods around
    for x, y, k, lean in ((-7.4, 4.6, 2.0, .1), (-10.5, 6.6, 2.3, 0), (8.1, 5.0, 2.0, -.1), (11.4, 6.0, 2.3, 0), (-4.6, 9.2, 1.9, .06), (6.0, 10.5, 2.1, 0), (-13.6, 5.2, 2.1, .1), (14.6, 7, 2.2, 0), (1.5, 11, 1.8, .05)):
        b.twisted(x, y, at(x, y), k, BARK, LEAF, lean, 6)
    for i in range(34):
        x, y = b.rng.uniform(-24, 24), b.rng.uniform(13, 24)
        b.pine(x, y, at(x, y) - .2, b.rng.uniform(1.9, 3.0), '#46685F')
    for x, y, k in ((-1.9, -1.4, 2.0), (1.4, -1.9, 1.7), (5.3, -1.0, 2.0), (-6.2, .4, 2.2), (6.8, 1.5, 2.0)):
        woods.mushrooms(b, x, y, at(x, y), k)
    for x, y, r in ((-5.3, -1.6, .3), (4.4, -2.0, .34), (.4, -2.3, .2), (6.9, -.4, .42), (-3.3, 2.9, .3), (.9, 2.4, .26)):
        b.blob(x, y, at(x, y) + r * .1, r, STONE, flat=.7, rough=.22, detail=2)
    for _ in range(150):  # wet grass
        x, y = b.rng.uniform(-14, 14), b.rng.uniform(-3.4, 6)
        for j in range(6):
            a = b.rng.uniform(0, 6.3)
            px, py = x + b.rng.uniform(-.14, .14), y + b.rng.uniform(-.1, .1)
            b.add([(px - .02, py, at(px, py) - .02), (px + .02, py, at(px, py) - .02), (px + math.cos(a) * .10, py, at(px, py) + b.rng.uniform(.14, .34))], [(0, 1, 2)], ('#5F8A74', '#4B7565')[j % 2], vary=.15, pen=[])
    studio.put(b)
    xs, ys = np.linspace(-34, 34, 240), np.linspace(-9, 30, 150)
    gx, gy = np.meshgrid(xs, ys, indexing='ij')
    lines = [spline([(lx, ly - .3), (lx + (tx - lx) * .5, min(ly, ty) - 1.0), (tx, ty - 1.9)], 40)[:, :2] for lx, ly, _, _ in lanterns]
    near = np.minimum.reduce([near_path(gx, gy, line) for line in lines])
    spots = noise3(np.stack([gx, gy, 0 * gx], -1).reshape(-1, 3)).reshape(gx.shape)
    c = mix(mix(np.broadcast_to(rgb('#476F60'), (*gx.shape, 3)), rgb('#36594E'), .5 + .5 * spots), rgb('#8A8C76'), smooth(.42, .22, near + .10 * spots))
    n = len(ys)
    soil = add('soil', np.stack([gx, gy, hill(gx, gy) - .04 * smooth(.5, .2, near)], -1).reshape(-1, 3), [(k, k + n, k + n + 1, k + 1) for i in range(len(xs) - 1) for k in range(i * n, i * n + n - 1)], c.reshape(-1, 3))
    round_off(soil).data.materials.append(studio.skin('clay'))
    studio.backdrop(90, [(-12, '#6C8279'), (8, '#6C8279'), (18, '#4F6864'), (34, '#33464D'), (70, '#24333B')], (-120, -12, 120, 130))
    far = Blocks(5)
    for y, tone, base, lump, seed in ((70, '#587470', 11, 3.4, 2), (48, '#486460', 7.2, 1.8, 6)):
        pts = [(-90 + i * 3.6, base + lump * math.sin(i * .5 + seed) + lump * .4 * math.sin(i * 1.4 + seed * 2)) for i in range(51)]
        far.plate([(-90, -9), (90, -9), *pts[::-1]], y, .1, tone, vary=0, glow=1)
    studio.put(far, 'hills', 'sky').visible_shadow = False
    studio.sky('#8FB0B4', .75)
    studio.sun((-.4, -.45, .8), '#C4DDE2', 1.9, 8)
    glass, warm = [], []
    for i, (x, y, z, k) in enumerate(lanterns):
        for tone in ('#FFE39A', '#FF5A3C'):
            g = Blocks(2)
            g.box(x, y, z - .20 * k, .18 * k, .18 * k, .40 * k, tone, glow=1)
            g = studio.put(g, 'flame', 'glow')
            lamp = studio.lamp((x, y - .3 * k, z), '#FFC46A' if tone == '#FFE39A' else '#FF4A2A', 26 if tone == '#FFE39A' else 110, .12)
            g.hide_render = lamp.hide_render = tone != '#FFE39A'
            (glass if tone == '#FFE39A' else warm).append((g, lamp))
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=72)
    # each home once more with its lantern red
    if not only or only == 'people':
        for i in range(4):
            for (g, lamp), off in ((glass[i], True), (warm[i], False)):
                g.hide_render = lamp.hide_render = off
            sx, sy = studio.spot(lanterns[i][:3])
            k = HOMES[i][2]
            studio.shoot(f'alarm-{i}', box=[sx - 175 * k, sy - 125 * k, sx + 125 * k, min(795, sy + 145 * k)], scale=1.25, samples=24, quality=74, feather=46)
            for (g, lamp), off in ((glass[i], False), (warm[i], True)):
                g.hide_render = lamp.hide_render = off
        # and the hill with the beacon lit
        for g, lamp in glass:
            pass
        big = studio.lamp(fire + Vector((0, -.6, .5)), '#FF9A4A', 2600, .5)
        inside = studio.lamp(fire + Vector((0, 0, .35)), '#FFB45A', 420, .3)
        sx, sy = studio.spot(fire)
        studio.places['fire-at'] = [round(sx, 1), round(sy, 1)]
        studio.shoot('lit', box=(sx - 520, sy - 330, sx + 470, 800), scale=1.0, samples=24, quality=66, feather=150)
        big.hide_render = inside.hide_render = True
        flames = Blocks(6)
        for px, py, s, c in ((0, 0, .52, '#E2502E'), (-.30, .05, .36, '#E2502E'), (.31, .05, .38, '#E2502E'), (0, -.30, .38, '#F59A3C'), (-.24, -.30, .25, '#F59A3C'), (.24, -.30, .27, '#F59A3C'), (.02, -.52, .24, '#FFE79A')):
            tall = 2.5 * s
            with flames.at(fire.x, fire.y, fire.z - .05, 0, size):
                ring = [(s * w, tall * h) for w, h in ((.55, 0), (.82, .10), (.90, .22), (.74, .42), (.46, .64), (.20, .84), (.02, 1.0))]
                flames.lathe(px, py, [(r, z, c) for r, z in ring], 16, bend=.05 * (1 if px > 0 else -1), glow=1, pen=[])
        flames = round_off(flames.mesh('flames'))
        flames.data.materials.append(studio.skin('sky'))
        studio.shoot('fire', [flames], scale=1.6, quality=84)
    if not only or only == 'cuts':
        for i, home in enumerate(homes):
            studio.outline(f'home-{i}', [b.pick('home', *home), glass[i][0]], [b.pick('the rest', *home, inside=False)])
    studio.done()
