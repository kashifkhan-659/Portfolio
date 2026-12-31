"""Inside the clearing of the hollow tree: its light, hanging pages, and the scrolls that are forked and merged."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import woods

BARK, LEAF, LIT, STONE = '#8A7F72', woods.LEAF, woods.LIT, woods.STONE


def scroll(x, z, w, h):
    """An open scroll with rolled ends, its middle at x, z."""
    paper = Blocks(3)
    n = 24
    verts = [(x - w / 2 + .12 + (w - .24) * (i % 2), -.02 - .05 * math.sin(math.pi * (i // 2) / n) , z - h / 2 + .1 + (h - .2) * (i // 2) / n) for i in range(2 * n + 2)]
    paper.add(verts, [(i, i + 1, i + 3, i + 2) for i in range(0, 2 * n, 2)], '#F3E8CB', vary=0, pen=[])
    sheet = round_off(paper.mesh('sheet'))
    rolls = Blocks(4)
    for up in (-1, 1):
        y = z + up * (h / 2 - .10)
        rolls.tube([(x - w / 2 + .10, -.06, y, .15), (x + w / 2 - .10, -.06, y, .15)], '#E4CF9F', sides=22, count=2, pen=[])
        rolls.tube([(x - w / 2 + .09, -.06, y, .085), (x - w / 2 + .10, -.06, y, .085)], '#B99C66', sides=16, count=2, pen=[])
        for s in (-1, 1):
            rolls.tube([(x + s * (w / 2 - .10), -.06, y, .055), (x + s * (w / 2 - .02), -.06, y, .055), (x + s * (w / 2 + .02), -.06, y, .095), (x + s * (w / 2 + .10), -.06, y, .06)], '#8A5A42', sides=14, count=9, pen=[])
    return [sheet, round_off(rolls.mesh('rolls'), 40)]


if __name__ == '__main__':
    studio = Studio('papertrail', floor=706, eye=2.8, distance=13)
    b, r = Blocks(21), np.random.default_rng(8)

    def ground(x, y):
        return .5 * smooth(2.0, 6.5, y) + 1.6 * smooth(8, 16, y) + .07 * np.sin(x * .9 + y) + .05 * np.sin(x * 2.1 - y)
    at = lambda x, y: float(ground(np.array(float(x)), np.array(float(y))))
    # the tree: two trunks around a hollow as wide as the stage
    y, z = 5.0, at(0, 5) - .2
    for s in (-1, 1):
        b.tube([(s * 4.6, y, z - .8, 1.9), (s * 4.0, y, z + 1.2, 1.35), (s * 4.35, y, z + 4.2, 1.15), (s * 4.0, y, z + 7.4, 1.15), (s * 2.6, y, z + 10.0, 1.25), (s * .9, y, z + 12.0, 1.4), (s * .5, y, z + 14.5, 1.5)], BARK, sides=22, count=46, rough=.05, end='#6E665C', pen=[])
        for i in range(9):  # ridges of the bark
            a = -2.4 + i * .42
            path = [(s * 4.6, z - .4, 1.8), (s * 4.0, z + 1.2, 1.34), (s * 4.35, z + 4.2, 1.15), (s * 4.0, z + 7.4, 1.15), (s * 2.7, z + 9.8, 1.22)]
            b.tube([(px + math.cos(a + .1 * j) * rad, y + math.sin(a + .1 * j) * rad, pz, .10 if 0 < j < 4 else .03) for j, (px, pz, rad) in enumerate(path)], '#6E6458', sides=6, count=26, rough=.12, pen=[])
        for ry, long, away, rad in ((-1.8, 3.2, 3.0, .8), (-2.8, 2.2, .6, .7), (-2.2, 2.0, -1.0, .5), (.4, 3.0, 3.4, .7)):  # roots
            b.tube([(s * 4.5, y - .4, z + 1.0, rad), (s * (4.6 + away * .45), y + ry * .5, z + .6, rad * .72), (s * (4.6 + away), y + ry, at(s * (4.6 + away), y + ry) + .12, rad * .42), (s * (4.6 + away * 1.5), y + ry * 1.35, at(s * (4.6 + away * 1.5), y + ry * 1.35) - .15, .08)], BARK, sides=12, count=16, rough=.07, pen=[])
        for up, long, rise, rad in ((5.6, 5.5, 2.4, .5), (8.2, 6.0, 3.0, .55), (10.6, 5.0, 3.4, .5)):
            b.tube([(s * 3.6, y, z + up, rad), (s * (3.6 + long * .5), y - 1.0, z + up + rise * .35, rad * .7), (s * (3.6 + long), y - 1.2, z + up + rise, rad * .2)], BARK, sides=10, count=16, rough=.07, pen=[])
        for up, side in ((2.4, .1), (5.4, -.2), (8.0, .1)):
            b.tube([(s * (4.2 + side), y - 1.1, z + up, .34), (s * (4.2 + side), y - 1.32, z + up, .28), (s * (4.2 + side), y - 1.30, z + up, .12)], '#5A5047', sides=16, count=9, pen=[])
    for x, dy, up, rad in ((-9, 0, 11.4, 2.3), (-6, -1, 13.0, 2.5), (-3, -1.2, 13.8, 2.3), (0, -1.4, 13.4, 2.2), (3, -1.2, 13.9, 2.3), (6, -1, 13.0, 2.5), (9, 0, 11.4, 2.3), (-11.5, .5, 9.6, 1.8), (11.5, .5, 9.6, 1.8), (-7.4, 0, 9.9, 1.5), (7.4, 0, 9.9, 1.5)):
        b.leaves(x, y + dy, z + up, rad, LEAF, count=330, size=.42, light=LIT)
    # hanging pages, vines and lamps
    for x, y1, top, long in ((-6.6, 3.2, 9.4, 3.0), (6.7, 3.2, 9.6, 3.4), (-8.6, 3.0, 10.4, 4.4), (8.8, 3.0, 10.6, 4.8), (-2.9, 3.6, 11.0, 2.6), (3.0, 3.6, 11.0, 2.4)):
        b.box(x, y1, top - long, .02, .02, long, '#5A5047', pen=[])
        with b.at(x, y1, top - long, r.uniform(-14, 14), 1.5):
            b.tube([(-.3, 0, 0, .05), (.3, 0, 0, .05)], '#E4CF9F', sides=12, count=2, pen=[])
            b.box(0, 0, -.62, .48, .02, .62, '#F3E8CB', vary=.02)
            b.tube([(-.3, 0, -.64, .05), (.3, 0, -.64, .05)], '#E4CF9F', sides=12, count=2, pen=[])
            for i in range(5):
                b.box(-.03 * (i % 2), -.014, -.16 - i * .09, .34 - .08 * (i % 2), .006, .028, '#8A7A66', pen=[])
    for x, y1, k in ((-6.0, 1.2, 1.0), (6.3, 1.0, 1.1)):
        b.box(x, y1, at(x, y1) - .1, .16, .16, 2.1 * k, woods.WOOD)
        b.box(x, y1, at(x, y1) + 2.0 * k, .42, .42, .08, '#3E4A48')
        b.box(x, y1, at(x, y1) + 2.08 * k, .32, .32, .44, '#FFDF9A', glow=1)
        b.hip_roof(x, y1, at(x, y1) + 2.52 * k, .4, .4, .26, '#3E4A48', over=.10, tile=.16)
    for x, y1, k in ((-4.6, .6, 2.6), (4.4, .3, 2.4), (-2.4, 3.2, 2.0), (2.1, 3.3, 2.2), (7.8, .2, 2.4), (-8.4, .4, 2.4), (1.2, -2.0, 1.8), (-1.6, -2.2, 1.6)):
        woods.mushrooms(b, x, y1, at(x, y1), k)
    # a table of stone with ink and quills, in front
    b.box(0, .2, -.1, 2.7, 1.0, .62, STONE, taper=.06)
    b.box(0, .2, .52, 3.0, 1.16, .16, '#B4C0BC')
    b.lathe(-1.0, .1, [(.12, .68, '#3B4668'), (.15, .72, '#3B4668'), (.13, .86, '#3B4668'), (.07, .92, '#55628C')], 14)
    b.tube([(-1.0, .1, .90, .012), (-.92, .12, 1.25, .03), (-.76, .16, 1.62, .045), (-.62, .2, 1.84, .006)], '#F2EEE2', sides=6, count=12, pen=[])
    for i, (x, turn) in enumerate(((.95, 12), (.7, -16), (1.15, 40))):
        b.box(x, .15, .68 + i * .014, .5, .36, .012, '#F3E8CB', turn=turn)
    for _ in range(170):
        x, y1 = r.uniform(-15, 15), r.uniform(-3.4, 7.5)
        if abs(x) < 1.8 and -1 < y1 < 1:
            continue
        tone = ('#4F7D69', '#5E9079')[r.integers(2)]
        for j in range(7):
            a = r.uniform(0, 6.3)
            px, py = x + r.uniform(-.16, .16), y1 + r.uniform(-.1, .1)
            b.add([(px - .022, py, at(px, py) - .02), (px + .022, py, at(px, py) - .02), (px + math.cos(a) * .14, py, at(px, py) + r.uniform(.16, .42))], [(0, 1, 2)], tone, vary=.15, pen=[])
    for x, y1, k in ((-8.6, -.6, .5), (8.4, -1.0, .6), (-3.0, -2.2, .25), (3.4, -2.0, .3), (10.6, 1.4, .7), (-11, 1.6, .7)):
        b.blob(x, y1, at(x, y1) + k * .1, k, STONE, flat=.7, rough=.22, detail=2)
    for i in range(14):
        x = -20 + i * 3.1
        b.twisted(x, 14 + (i % 3) * 2, at(x, 14) - .1, 2.4, '#6E6A62', LEAF, 0, 4) if i % 2 else b.pine(x, 15, at(x, 15) - .1, 3.2, '#46685F')
    studio.put(b)
    xs, ys = np.linspace(-34, 34, 200), np.linspace(-9, 32, 130)
    gx, gy = np.meshgrid(xs, ys, indexing='ij')
    spots = noise3(np.stack([gx, gy, 0 * gx], -1).reshape(-1, 3)).reshape(gx.shape)
    c = mix(mix(np.broadcast_to(rgb('#476F60'), (*gx.shape, 3)), rgb('#36594E'), .5 + .5 * spots), rgb('#7F8772'), smooth(2.6, 1.6, np.hypot(gx / 1.8, gy - .5) + .3 * spots))
    n = len(ys)
    soil = add('soil', np.stack([gx, gy, ground(gx, gy)], -1).reshape(-1, 3), [(k, k + n, k + n + 1, k + 1) for i in range(len(xs) - 1) for k in range(i * n, i * n + n - 1)], c.reshape(-1, 3))
    round_off(soil).data.materials.append(studio.skin('clay'))
    studio.backdrop(80, [(-12, '#7FA094'), (8, '#7FA094'), (18, '#587470'), (34, '#3A5054'), (70, '#2B3B43')], (-110, -12, 110, 120))
    studio.sky('#8FB0B4', .55)
    studio.sun((-.4, -.5, .8), '#CDE6E4', 1.5, 8)
    studio.lamp((0, 6.6, 5.4), '#FFD98A', 2600, 1.6)
    studio.lamp((0, 3.4, 4.6), '#FFE2A8', 520, 1.2)
    for x in (-6.0, 6.3):
        studio.lamp((x, .8, 2.4), '#FFC46A', 60, .2)
    studio.mist(0, 9.0, 5.2, 7.5, 7.2, '#FFE3A4', 1.15, .95)
    studio.mist(0, 8.6, 5.2, 3.6, 4.4, '#FFF6DC', 1.1, .9)
    paper = scroll(0, 0, 4.6, 2.96)
    for thing in paper:
        thing.location = (0, 0, (706 - 362) / 100)
        thing.data.materials.append(studio.skin('clay'))
        thing.hide_render = True
    bpy.context.view_layer.update()
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=74)
    if not only or only == 'people':
        light = studio.lamp((-1.5, -6, 7), '#FFF4DC', 380, 3, (0, 0, 3.4))
        studio.shoot('scroll', paper, box=[500 - 250, 362 - 168, 500 + 250, 362 + 168], scale=1.8, quality=84)
    studio.done()
