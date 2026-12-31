"""The healers' sanctuary at dawn: a domed hall of pale stone between blossoming trees, with a pond and herb beds."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

MARBLE, SHADE, BLUSH, TEAL, DEEP, GOLD = '#F6EDE2', '#DDCFC8', '#EFB9AF', '#3F9C92', '#2B6C69', '#E8B95C'
GLASS, BLOSSOM, PALE, TRUNK, WOOD = '#FFE9B0', '#EC9FAE', '#FFDFE0', '#7D5A58', '#7B5A4C'
OPEN = '#5F9685'
POND = (-4.0, .55, 1.45, .72)


def ground(x, y):
    rise = smooth(8.6, 5.6, np.abs(x)) * smooth(-.6, 1.9, y - .2 * np.sin(x)) * smooth(10.5, 8.5, y)
    z = .75 * rise + .06 * np.sin(x * 1.1 + y) * smooth(9.2, 7, np.abs(x)) * smooth(-2.4, 0, y)
    d = np.hypot((x - POND[0]) / POND[2], (y - POND[1]) / POND[3])
    return z + (.22 - z) * smooth(1.45, 1.05, d) - .3 * smooth(1.0, .8, d)


def at(x, y):
    return float(ground(np.array(float(x)), np.array(float(y))))


def way(t):
    p = spline([(0, 2.4), (0, 1.5), (.05, .5), (-.1, -.6), (-.5, -1.8), (-.7, -3.1)], 60)
    return np.array([np.interp(t * 59, range(60), p[:, i]) for i in range(2)]).T


def column(b, x, y, z, r, h):
    b.box(x, y, z, r * 2.9, r * 2.9, .1, SHADE)
    b.lathe(x, y, [(r * 1.3, z + .1, MARBLE), (r * 1.05, z + .17, MARBLE), (r, z + h * .4, MARBLE), (r * .86, z + h - .2, SHADE), (r * 1.15, z + h - .14, BLUSH), (r * 1.3, z + h - .08, MARBLE)], 12)
    b.box(x, y, z + h - .08, r * 2.9, r * 2.9, .08, MARBLE)


def dome(b, x, y, z, r, h):
    """Copper panels between ribs, a lantern on top."""
    out = lambda t: (r * math.cos(t) ** .8, z + h * math.sin(t))
    b.lathe(x, y, [(*out(t), DEEP if i % 2 else TEAL) for i, t in enumerate(np.linspace(0, 1.45, 11))], 24, vary=.02)
    for i in range(12):
        a = 2 * math.pi * (i + .5) / 12
        b.tube([(x + math.cos(a) * out(t)[0] * 1.012, y + math.sin(a) * out(t)[0] * 1.012, out(t)[1] + .01, .045 - .015 * t) for t in np.linspace(0, 1.42, 6)], '#5FB8AC', sides=5, count=9)
    top = z + h
    b.lathe(x, y, [(.34, top - .06, MARBLE), (.34, top + .06, MARBLE), (.24, top + .08, GLASS), (.24, top + .42, MARBLE), (.33, top + .46, BLUSH), (.3, top + .54, TEAL), (.12, top + .8, TEAL), (.05, top + .95, GOLD), (.09, top + 1.03, GOLD), (.02, top + 1.22, GOLD)], 12)
    for i in range(6):
        a = 2 * math.pi * i / 6
        b.box(x + math.cos(a) * .25, y + math.sin(a) * .25, top + .08, .05, .05, .36, MARBLE, turn=math.degrees(a))


def leaf_sign(b, x, y, z, k):
    """A sprig in a golden ring: the sign of the healers."""
    b.disc(x, y, z, .42 * k, GOLD, 22)
    b.disc(x, y - .02, z, .36 * k, MARBLE, 22)
    b.beam((x, y - .05, z - .3 * k), (x, y - .05, z + .12 * k), DEEP, .045 * k)
    for s, up, long in ((-1, -.12, .28), (1, -.04, .28), (-1, .04, .2), (0, .1, .24)):
        a = math.radians(90 + s * -48)
        ax, az = math.cos(a), math.sin(a)
        p = lambda u, v: (x + (ax * u - az * v) * k, z + (up + az * u + ax * v) * k)
        b.plate([p(0, 0), p(long * .5, -.075), p(long, 0), p(long * .5, .075)], y - .06, .03, TEAL)


def hall(b, x, y, z):
    """The round hall with its porch."""
    b.lathe(x, y, [(2.5, z - .5, SHADE), (2.42, z + .15, MARBLE), (2.2, z + .16, MARBLE), (2.2, z + 2.5, BLUSH), (2.34, z + 2.6, MARBLE), (2.34, z + 2.78, SHADE), (1.86, z + 2.8, MARBLE), (1.86, z + 3.5, BLUSH), (2.0, z + 3.58, MARBLE), (2.0, z + 3.72, SHADE)], 28)
    b.stones(x, y, 2.2, z + .3, z + 2.4, SHADE, 46, sides=(180, 360))
    for i in range(9):
        a = math.radians(-90 + (i - 4) * 22.5)
        b.window(x + math.cos(a) * 1.86, y + math.sin(a) * 1.86, z + 2.9, .36, .58, turn=math.degrees(a) + 90, frame=MARBLE, glass=GLASS)
    dome(b, x, y, z + 3.72, 1.92, 1.9)
    # porch
    front = y - 2.5
    for px in (-1.22, -.66, .66, 1.22):
        column(b, x + px, front - .35, z + .16, .13, 2.05)
    b.box(x, front + .15, z - .4, 3.1, 1.6, .56, SHADE)
    b.box(x, front + .1, z + 2.21, 2.95, 1.2, .2, MARBLE)
    b.box(x, front + .1, z + 2.41, 3.05, 1.3, .07, BLUSH)
    b.plate([(x - 1.5, z + 2.48), (x + 1.5, z + 2.48), (x, z + 3.3)], front - .45, .9, MARBLE)
    for s in (-1, 1):
        b.beam((x + s * 1.62, front - .5, z + 2.47), (x, front - .5, z + 3.36), TEAL, .1, .16)
    for s in (-1, 1):  # the slopes of its roof
        b.add([(x + s * 1.62, front - .5, z + 2.5), (x, front - .5, z + 3.4), (x, y - 1.2, z + 3.4), (x + s * 1.62, y - 1.2, z + 2.5)], [(0, 1, 2, 3)], TEAL)
    leaf_sign(b, x, front - .5, z + 2.80, .72)
    b.window(x, front + .32, z + .18, 1.0, 1.85, frame=BLUSH, glass=GLASS, bars=3, deep=.12)
    for i in range(4):  # steps
        b.box(x, front - .8 - i * .24, z - .42, 2.5 + i * .16, .26, .52 - i * .13, MARBLE if i % 2 else SHADE)


def wing(b, x, y, z, side):
    w, d, h = 3.5, 2.0, 1.75
    b.box(x, y, z - .6, w + .2, d + .2, .8, SHADE)
    b.box(x, y, z + .2, w, d, h, MARBLE)
    b.wall_stones(x - w / 2 + .1, x + w / 2 - .1, y - d / 2, z + .3, z + h, SHADE, 18)
    b.box(x, y, z + .2 + h, w + .16, d + .16, .1, BLUSH)
    for i in range(4):
        b.window(x + (i - 1.5) * .84, y - d / 2, z + .42, .5, 1.32, frame=BLUSH, glass=GLASS)
    for i in range(5):
        column(b, x + (i - 2) * .84, y - d / 2 - .22, z + .2, .075, h)
    b.hip_roof(x, y, z + h + .3, w, d + .3, 1.05, TEAL, over=.22, tile=.26, ridge=w - 1.4, trim='#5FB8AC')
    end = x + side * (w / 2 + .35)  # a small round room at the end
    b.lathe(end, y, [(.86, z - .6, SHADE), (.8, z + .2, MARBLE), (.76, z + 2.2, BLUSH), (.88, z + 2.28, MARBLE), (.88, z + 2.4, SHADE)], 18)
    for a in (-90, -90 + side * 48):
        r = math.radians(a)
        b.window(end + math.cos(r) * .77, y + math.sin(r) * .77, z + .8, .34, .95, turn=a + 90, frame=BLUSH, glass=GLASS)
    b.cone_roof(end, y, z + 2.38, 1.02, 1.35, TEAL, rows=6, ridge=GOLD)


def blossom(b, x, y, k, lean=0):
    """A tree in bloom."""
    z, r = at(x, y), b.rng
    b.tube([(x, y, z - .2, .19 * k), (x + .1 * k, y, z + .6 * k, .13 * k), (x + (lean - .06) * k, y, z + 1.2 * k, .1 * k), (x + lean * 1.3 * k, y, z + 1.8 * k, .06 * k)], TRUNK, sides=7, count=9, rough=.08)
    for way, up in ((-1, 0), (1, .1)):
        b.tube([(x + lean * .6 * k, y, z + 1.05 * k, .08 * k), (x + (lean + way * .45) * k, y - .1, z + 1.45 * k, .06 * k), (x + (lean + way * .85) * k, y - .15, z + (1.72 + up) * k, .03 * k)], TRUNK, sides=6, count=6)
    for dx, dz, s in ((-.88, 1.85, .56), (.9, 1.95, .55), (-.42, 2.3, .62), (.45, 2.42, .6), (0, 1.95, .55), (.05, 2.78, .48)):
        b.leaves(x + (lean + dx) * k, y + r.uniform(-.3, .3) * k, z + dz * k, s * k, BLOSSOM, count=62, size=.19 * k, light=PALE)
    for _ in range(26):  # fallen petals
        a, far = r.uniform(0, 6.3), r.uniform(.3, 1.5) * k
        px, py = x + math.cos(a) * far, y + math.sin(a) * far * .8 - .3
        pz, s, t = at(px, py) + .015, .05, r.uniform(0, 3)
        b.add([(px - s, py, pz), (px, py - s * .7, pz), (px + s, py, pz), (px, py + s * .7, pz)], [(0, 1, 2, 3)], PALE, vary=.08, pen=[])


def stone_lantern(b, x, y, k=1):
    with b.at(x, y, at(x, y), 0, k):
        b.box(0, 0, -.1, .34, .34, .2, SHADE)
        b.lathe(0, 0, [(.1, .1, SHADE), (.075, .3, MARBLE), (.09, .56, SHADE)], 8)
        b.box(0, 0, .56, .34, .34, .07, SHADE)
        b.box(0, 0, .63, .2, .2, .22, '#FFD98A', glow=1)
        for sx in (-1, 1):
            for sy in (-1, 1):
                b.box(sx * .11, sy * .11, .63, .04, .04, .22, SHADE, pen=[])
        b.hip_roof(0, 0, .86, .3, .3, .2, DEEP, over=.09, tile=.14)
        b.spot('lamp', 0, 0, .74)


def lantern():
    """A paper lantern on a string."""
    b = Blocks(6)
    b.box(0, 0, -.34, .014, .014, .34, WOOD, pen=[])
    b.lathe(0, 0, [(.05, -.74, GOLD), (.09, -.71, '#FF9C86'), (.165, -.6, '#FFB49C'), (.175, -.52, '#FF9C86'), (.13, -.4, '#FFB49C'), (.07, -.34, GOLD)], 10, glow=1)
    b.box(0, 0, -.88, .02, .02, .14, BLUSH, pen=[])
    return b


def pond(b):
    x, y, a, d = POND
    n = 30
    rim = lambda k, z: [(x + math.cos(2 * math.pi * i / n) * a * k, y + math.sin(2 * math.pi * i / n) * d * k, z) for i in range(n)]
    b.add(rim(.97, .13), [tuple(range(n))], '#8FD6CF', vary=0)
    b.add(rim(.62, .134), [tuple(range(n))], '#B6E7E0', vary=0, pen=[(i, (i + 1) % n) for i in range(0, n, 2)])
    for i in range(24):
        t = 2 * math.pi * i / 24
        b.blob(x + math.cos(t) * a * 1.03, y + math.sin(t) * d * 1.05, .2, b.rng.uniform(.11, .17), MARBLE if i % 3 else SHADE, flat=.7, rough=.2, detail=1)
    for px, py, r in ((-.75, -.2, .16), (-.45, .1, .12), (.5, -.25, .17), (.8, .08, .12), (.1, -.42, .13)):
        q = lambda t: (x + px + math.cos(t) * r, y + py + math.sin(t) * r, .15)
        b.add([(x + px, y + py, .15)] + [q(.35 + i * .7) for i in range(9)], [(0, i, i + 1) for i in range(1, 9)], '#4F9A6E')
    for px, py in ((.5, -.25), (-.75, -.18)):
        for i in range(8):
            t = i * math.pi / 4
            b.add([(x + px, y + py, .17), (x + px + math.cos(t) * .09 - math.sin(t) * .035, y + py + math.sin(t) * .09, .23), (x + px + math.cos(t) * .13, y + py + math.sin(t) * .12, .32)], [(0, 1, 2)], '#F6B9C4', pen=[])


def herbs(b, x, y, turn):
    """A raised bed with rows of healing plants."""
    with b.at(x, y, at(x, y), turn):
        for s in (-1, 1):
            b.box(0, s * .42, -.15, 1.7, .08, .32, '#A98069')
            b.box(s * .85, 0, -.15, .08, .9, .32, '#A98069')
        b.box(0, 0, -.1, 1.62, .78, .28, '#6B4A44')
        for i in range(7):
            for j, c in enumerate(('#6DAE7C', '#8CC08A', '#5E9E86')):
                px, py = -.66 + i * .22, -.25 + j * .25
                h = b.rng.uniform(.18, .32)
                for t in range(4):
                    a = t * 1.57 + b.rng.uniform(0, 1)
                    b.add([(px - .02, py, .18), (px + .02, py, .18), (px + math.cos(a) * .1, py + math.sin(a) * .1, .18 + h)], [(0, 1, 2)], c, vary=.12, pen=[])
                if (i + j) % 2:
                    b.lathe(px, py, [(.012, .16 + h, '#FFFFFF'), (.04, .19 + h, ('#F2A9B8', '#C9B2F0', '#FFE08A')[j]), (.01, .24 + h, '#FFFFFF')], 6, pen=[])


def build():
    b = Blocks(17)
    z = at(0, 5.4)
    hall(b, 0, 5.4, z)
    wing(b, -3.75, 5.3, z, -1)
    wing(b, 3.75, 5.3, z, 1)
    blossom(b, -5.7, 2.3, 1.15, .12)
    blossom(b, 5.6, 2.2, 1.2, -.1)
    blossom(b, -7.6, 4.3, 1.3)
    blossom(b, 7.7, 4.1, 1.25)
    blossom(b, 7.3, .7, .8, .15)
    for sx in (-1, 1):  # lanterns between the trees and the porch
        a, c = (sx * 5.0, 1.9, z + 2.25), (sx * 1.75, 2.4, z + 2.3)
        hang = lambda t: tuple(np.array(a) * (1 - t) + np.array(c) * t - np.array([0, 0, 1.6 * t * (1 - t)]))
        b.tube([(*hang(t), .014) for t in np.linspace(0, 1, 5)], WOOD, sides=4, count=11, pen=[(i * 4, i * 4 + 4) for i in range(10)])
        b.beam((sx * 1.75, 2.4, z + 2.3), (sx * 1.75, 2.4, z - .3), WOOD, .08)
        for t in (.2, .5, .8):
            b.spot('lantern', *hang(t))
    for t in (.38, .68):
        (x, y), = way(np.array([t]))
        for sx in (-1, 1):
            stone_lantern(b, x + sx * (.95 + .1 * t), y, 1.0)
    pond(b)
    herbs(b, 3.3, 1.3, -8)
    herbs(b, 4.0, .15, -14)
    herbs(b, 2.2, .1, -4)
    for x, y, r in ((-2.4, 2.6, .34), (-3.2, 2.9, .4), (2.5, 2.7, .36), (3.4, 3.0, .42), (-6.9, 1.6, .4), (6.4, 3.4, .36), (-8.2, 2.2, .36), (8.4, 1.8, .4)):  # clipped bushes
        b.leaves(x, y, at(x, y) + r * .55, r, '#5FA583', count=36, size=.17, light='#9FD0A4')
    for x, y, r in ((-6.4, .3, .2), (5.6, -.4, .18), (-2.2, -.4, .16), (8.0, 0, .24), (-8.0, .6, .26)):
        b.blob(x, y, at(x, y) + r * .2, r, SHADE, flat=.7, rough=.2, detail=1)
    return b


if __name__ == '__main__':
    out = start()
    b, field = build(), Blocks(3)
    land(field, (-9.4, 9.4, -2.86, 11), ground, way(np.linspace(0, 1, 160)), (shows('#7DB493', OPEN), shows('#EADFD2', OPEN), shows('#86A89A', OPEN)), wide=.5, steps=(94, 60))
    finish('sanctuary', b, field, hanging={'lantern': lantern()})
    if out:
        light(sun=(.5, -.6, .55), sun_colour='#FFE9D2', sky='#BFE0DA', sky_strength=1)
        look(out + '/sanctuary-game.png', (0, -20, 3.6), (0, 0, 3.6), lens=36 * 20 / 18, size=(1200, 600), samples=16)
