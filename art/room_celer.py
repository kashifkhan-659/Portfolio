"""The healers' hall at dawn: arches open to the garden, a clay figure on a board to point at, and the doctor."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import sanctuary as temple

temple.ground = lambda x, y: 0 * x + 0 * y
MARBLE, SHADE, BLUSH, TEAL, DEEP, GOLD, WOOD = temple.MARBLE, temple.SHADE, temple.BLUSH, temple.TEAL, temple.DEEP, temple.GOLD, '#8A6660'
SMALL, FOOT = .9, (432, 662)  # as in src/rooms/celer-sanitas.ts


def on(x, y):
    """From the drawing of the figure to the studio."""
    return (FOOT[0] + (x - FOOT[0]) * SMALL - 500) / 100, (706 - (FOOT[1] + (y - FOOT[1]) * SMALL)) / 100


def doll():
    """The figure people point at, a smooth clay doll standing out from the board."""
    c = Clay((-3.0, -.7, .1), (1.6, .25, 6.4), .03, mirror=False)
    p = lambda x, y, r, back=-.05: (*[on(x, y)[0], back], on(x, y)[1], r)
    c.ball((*on(432, 176)[:1], -.10, on(432, 176)[1]), (.45, .34, .49), k=.03)
    c.tube([p(432, 215, .17), p(432, 262, .19)], k=.10, count=4)
    c.ball((on(432, 310)[0], -.06, on(432, 310)[1]), (.70, .30, .60), k=.12)
    c.ball((on(432, 395)[0], -.06, on(432, 395)[1]), (.60, .27, .62), k=.20)
    c.ball((on(432, 455)[0], -.05, on(432, 455)[1]), (.60, .27, .34), k=.20)
    c.ball((on(432, 500)[0], -.10, on(432, 500)[1]), (.40, .22, .26), k=.22)
    for s in (-1, 1):
        c.tube([p(432 + s * 74, 284, .17), p(432 + s * 98, 340, .155), p(432 + s * 112, 410, .135), p(432 + s * 122, 466, .13)], k=.12, count=10)
        c.ball((on(432 + s * 123, 484)[0], -.07, on(432 + s * 123, 484)[1]), (.14, .13, .17), k=.06)
        c.tube([p(432 + s * 32, 470, .27), p(432 + s * 42, 560, .215), p(432 + s * 44, 640, .17)], k=.12, count=10)
        c.ball((on(432 + s * 46, 652)[0], -.16, on(432, 652)[1]), (.19, .28, .12), k=.08)
    c.ball((on(432, 180)[0], -.43, on(432, 180)[1]), (.05, .06, .05), k=.05)
    return round_off(c.mesh('doll'))


ZONES = {  # centre and size of the red spots, in the drawing's units
    'head': ((432, 176, 60, 66),), 'chest': ((432, 304, 74, 50),), 'stomach': ((432, 408, 70, 46),),
    'arm': ((330, 390, 34, 116), (534, 390, 34, 116)), 'leg': ((388, 566, 44, 106), (476, 566, 44, 106))}


def skin_tone(zone=None):
    def tone(p, n):
        c = mix(np.broadcast_to(rgb('#E0AE92'), p.shape), rgb('#C98C76'), .5 * smooth(.2, -.7, n[:, 2]))
        neck, hem, foot, wrist = on(0, 236)[1], on(0, 474)[1], on(0, 634)[1], on(0, 462)[1]
        inner = np.abs(p[:, 0] - on(432, 0)[0]) < .72  # the trunk and legs, not the arms
        suit = smooth(neck + .02, neck - .02, p[:, 2]) * np.where(inner, smooth(foot - .02, foot + .02, p[:, 2]), smooth(wrist - .02, wrist + .02, p[:, 2]))
        cloth = mix(np.broadcast_to(rgb('#B9D8DC'), p.shape), rgb('#93BDC6'), smooth(hem + .015, hem - .015, p[:, 2]) * inner)
        for z in (neck, hem, foot + .05):
            cloth = mix(cloth, rgb('#F4FBFA'), smooth(.045, .03, np.abs(p[:, 2] - z)) * inner)
        cloth = mix(cloth, rgb('#F4FBFA'), smooth(.030, .018, np.abs(p[:, 0] - on(432, 0)[0])) * (p[:, 2] > hem) + smooth(wrist + .10, wrist + .08, p[:, 2]) * ~inner)
        c = mix(c, cloth, suit)
        for x, y, w, h in ZONES.get(zone, ()):
            cx, cz = on(x, y)
            d = np.hypot((p[:, 0] - cx) / (w * SMALL / 100), (p[:, 2] - cz) / (h * SMALL / 100))
            c = mix(c, rgb('#D2432F'), smooth(1.15, .55, d))
        return c
    return tone


if __name__ == '__main__':
    studio = Studio('celer-sanitas', floor=706, eye=2.9, distance=13)
    b = Blocks(14)
    arches = [-9.9, -6.6, -3.3, 0, 3.3, 6.6, 9.9]
    arched_wall(b, 4.2, .7, arches, 1.28, .0, 4.9, 1.6, 20, (-19, 19), MARBLE, BLUSH, low=-.02)
    bricks(b, -16, 16, 4.2, 8.6, 19, rgb(MARBLE) * 1.0, .28, out=.02)
    for i in range(8):  # garlands of blossom along the wall
        for j in range(11):
            t = j / 10
            x, z = -13.2 + (i + t) * 3.3, 10.6 - 4 * 1.1 * t * (1 - t)
            r = b.rng.uniform(.17, .26) * (1.5 if j in (0, 10) else 1)
            b.leaves(x, 4.05, z, r, '#EC9FAE' if j % 3 else '#5FA583', count=26, size=.15, light='#FFDFE0' if j % 3 else '#A9D8AE')
    for x in [a + 1.65 for a in arches[:-1]] + [arches[0] - 1.65, arches[-1] + 1.65]:
        with b.at(x, 3.95, 0, 0, 2.1):
            temple.column(b, 0, 0, 0, .13, 2.55)
    b.box(0, 4.1, 7.0, 40, .3, .26, BLUSH)
    b.box(0, 4.05, 7.26, 40, .4, .12, GOLD)
    for i in range(24):  # a frieze of leaves
        x = -11.5 + i
        for s in (-1, 1):
            b.plate([(x, 7.62), (x + s * .20, 7.72), (x + s * .36, 7.95), (x + s * .14, 7.88)][::s], 4.17, .04, TEAL, pen=[])
    slabs(b, -8, 4.2, ['#8FBDB2', '#83B1A6', '#99C5BA'], 1.3)
    slabs(b, 4.9, 9.0, ['#E9DFD2', '#DFD3C5'], 1.1)
    # plants in pots, and a low table with herbs
    for x, y, k in ((-4.35, 2.9, 1.25), (4.95, 2.6, 1.3), (-7.2, 2.4, 1.2), (9.0, 2.6, 1.3)):
        b.lathe(x, y, [(.22 * k, 0, '#D08F78'), (.32 * k, .42 * k, '#D08F78'), (.36 * k, .46 * k, '#E0A48E'), (.36 * k, .55 * k, '#6B4A44')], 18)
        for dx, dz, r in ((0, .95, .36), (-.2, .8, .26), (.22, .84, .27)):
            b.leaves(x + dx * k, y, dz * k, r * k, '#5FA583', count=60, size=.15 * k, light='#A9D8AE')
    b.box(-4.5, .9, .82, 1.7, .9, .09, WOOD)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box(-4.5 + sx * .74, .9 + sy * .34, 0, .10, .10, .82, WOOD)
    for x, h, c in ((-5.1, .34, '#7FB6E0'), (-4.8, .46, '#E9A7B4'), (-4.45, .30, '#E8C06C'), (-4.1, .40, '#9CD0A8')):
        b.lathe(x, .85, [(.11, .91, c), (.13, .95, c), (.13, .91 + h * .7, c), (.05, .91 + h * .85, c), (.05, .91 + h, c), (.07, .93 + h, WOOD), (.06, 1.0 + h, WOOD)], 16)
    # the board on its stand
    left, top = (238 - 500) / 100, (706 - 84) / 100
    wide, tall, middle = 3.9, 6.05, (432 - 500) / 100
    b.box(middle, .16, top - tall, wide, .14, tall, WOOD, vary=0)
    b.box(middle, .06, top - tall + .14, wide - .28, .06, tall - .28, '#FBF4E4', vary=0)
    b.box(middle, .0, top - tall - .06, wide + .3, .34, .12, WOOD)
    b.box(middle, .14, top - .02, wide * .5, .2, .16, WOOD)
    for s in (-1, 1):
        b.beam((middle + s * 1.5, .3, .25), (middle + s * 1.95, .1, -.02), WOOD, .16)
    for i in range(5):  # faint measuring lines
        z = top - .8 - i * 1.05
        b.box(middle - wide / 2 + .45, .025, z, .34, .012, .025, '#D8C7A8', pen=[], vary=0)
        b.box(middle + wide / 2 - .45, .025, z, .34, .012, .025, '#D8C7A8', pen=[], vary=0)
    # the garden
    for x, y, k, lean in ((-9.2, 13, 2.7, .1), (-1.4, 15, 2.9, -.08), (5.2, 12.5, 2.6, .12), (12, 14, 2.8, 0), (-15, 14, 2.6, 0)):
        temple.blossom(b, x, y, k, lean)
    for i in range(26):
        x = -15 + i * 1.2
        r = b.rng.uniform(.5, .8)
        b.leaves(x, 10.2 + b.rng.uniform(-.4, .4), r * .5, r, '#6FA98F', count=40, size=.26, light='#B4DCB6')
    b.box(0, 24, -.35, 90, 30, .3, '#8DB79E')
    for x in (-5.0, 1.65, 8.2):  # lanterns in the hall
        b.box(x, 2.6, 7.2, .03, .03, 9, WOOD)
        b.lathe(x, 2.6, [(.10, 6.28, GOLD), (.26, 6.36, '#FFE2A6'), (.34, 6.62, '#FFEFC4'), (.32, 6.86, '#FFE2A6'), (.16, 7.12, GOLD), (.08, 7.2, GOLD)], 18, glow=1)
    studio.put(b)
    studio.backdrop(70, [(-12, '#F5D3CA'), (5, '#F6DCD0'), (12, '#E9E4D9'), (22, '#CDE5DC'), (50, '#A9D3CF')], (-90, -12, 90, 90))
    far = Blocks(5)
    for y, tone, base, lump, seed in ((55, '#C9DDD6', 8.0, 2.4, 2), (38, '#AFCFC4', 4.8, 1.3, 6)):
        pts = [(-70 + i * 2.8, base + lump * math.sin(i * .5 + seed) + lump * .4 * math.sin(i * 1.4 + seed * 2)) for i in range(51)]
        far.plate([(-70, -9), (70, -9), *pts[::-1]], y, .1, tone, vary=0, glow=1)
    studio.put(far, 'hills', 'sky').visible_shadow = False
    studio.sky('#D6E6E2', .8)
    studio.sun((-.45, .72, .60), '#FFE3C4', 5.0, 2)
    studio.lamp((-2, -9, 9), '#FFF2E2', 620, 7, (0, 0, 2.5))
    studio.lamp((5, -5, 5), '#CFE8E2', 160, 4, (1, 0, 2))
    # the doll, once plain and once for every place that hurts
    dolls = {}
    first = doll()
    for zone in (None, *ZONES):
        d = first if zone is None else first.copy()
        if zone:
            d.data = first.data.copy()
            d.data.materials.clear()
            bpy.context.collection.objects.link(d)
        paint(d, skin_tone(zone))
        d.data.materials.append(studio.skin('cloth'))
        dolls[zone] = d
    face = Blocks(2)
    cx, cz = on(432, 176)
    for s in (-1, 1):
        face.tube([(cx + s * .21, -.40, cz + .01, .012), (cx + s * .15, -.425, cz - .03, .016), (cx + s * .09, -.435, cz + .01, .012)], '#9A6A5C', sides=6, count=8, pen=[])
    face.tube([(cx - .11, -.42, cz - .19, .012), (cx, -.43, cz - .225, .016), (cx + .11, -.42, cz - .19, .012)], '#9A6A5C', sides=6, count=9, pen=[])
    face = studio.put(face, 'face')
    # the doctor, with a clipboard
    body, arms, spin = figure(studio, 3.2, {'skin': '#B07A55', 'shape': 'scarf', 'hair': '#4F9A92', 'top': '#FBF4E4', 'shade': '#C9BDA6', 'trim': '#5B9A92', 'legs': '#5B6E72', 'long': True}, yaw=-32, k=1.5, arms=[
        [(-.22, 0, 1.36), (-.40, -.10, 1.05), (-.24, -.34, 1.02)], [(.22, 0, 1.36), (.40, -.06, 1.05), (.16, -.33, .98)]])
    clip = Blocks(3)
    clip.box(-.06, -.42, .96, .50, .03, .62, WOOD, lean=0)
    clip.box(-.06, -.445, 1.0, .42, .01, .50, '#FFFFFF', vary=0)
    clip.box(-.06, -.45, 1.53, .2, .03, .07, GOLD)
    for i, w in enumerate((.30, .24, .28, .18)):
        clip.box(-.06 - (.30 - w) / 2, -.455, 1.41 - i * .10, w, .008, .035, '#8DB9B0', vary=0)
    clip = studio.put(clip, 'clip')
    clip.matrix_world = spin
    doctor = [*body, *sum(arms, []), clip]
    for thing in [*doctor, *[d for z, d in dolls.items() if z]]:
        thing.hide_render = True
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=74)
    first.hide_render = True
    if not only or only == 'people':
        studio.shoot('doctor', doctor, scale=1.6, quality=84)
        for zone in ZONES:  # only the part around the red spot
            box = [min(FOOT[0] + (x - 1.35 * w - FOOT[0]) * SMALL for x, y, w, h in ZONES[zone]), min(FOOT[1] + (y - 1.3 * h - FOOT[1]) * SMALL for x, y, w, h in ZONES[zone]),
                   max(FOOT[0] + (x + 1.35 * w - FOOT[0]) * SMALL for x, y, w, h in ZONES[zone]), max(FOOT[1] + (y + 1.3 * h - FOOT[1]) * SMALL for x, y, w, h in ZONES[zone])]
            studio.shoot(f'zone-{zone}', [dolls[zone], *([face] if zone == 'head' else [])], box, scale=1.5, quality=82, feather=14)
    if not only or only == 'cuts':  # each part of the doll
        p, _ = corners(first)
        quads = [tuple(f.vertices) for f in first.data.polygons]
        middle, side = np.array([p[list(f)].mean(0) for f in quads]), on(432, 0)[0]
        x, z = np.abs(middle[:, 0] - side), middle[:, 2]
        neck, waist, hem = on(0, 236)[1], on(0, 358)[1], on(0, 474)[1]
        sleeve = (x > .60) & (z < neck) & (z > on(0, 520)[1])
        for name, those in (('head', z >= neck), ('arm', sleeve), ('chest', ~sleeve & (z < neck) & (z >= waist)), ('stomach', ~sleeve & (z < waist) & (z >= hem)), ('leg', ~sleeve & (z < hem))):
            faces = [f for f, yes in zip(quads, those) if yes]
            used = sorted({i for f in faces for i in f})
            rank = {i: n for n, i in enumerate(used)}
            studio.outline(name, [add(name, p[used], [[rank[i] for i in f] for f in faces])])
    studio.done()
