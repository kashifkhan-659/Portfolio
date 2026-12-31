"""The training grounds in the morning: a timber fort with a gate, and a yard full of things to train with."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TIMBER, LIGHT, DARK, IRON = '#A9713F', '#D09A5C', '#6E4630', '#59606E'
BLUE, RED, CREAM, STRAW, STONE = '#3F72AC', '#C8452F', '#F3E4C0', '#E8C06C', '#B9AFA6'
OPEN = '#B99A56'  # the open land of this region


def ground(x, y):
    """A low, flat rise that the fort stands on."""
    rise = smooth(8.8, 6.6, np.abs(x)) * smooth(-1.0, .8, y - .15 * np.sin(x * 1.1)) * smooth(10.5, 8.5, y)
    return .42 * rise + .05 * np.sin(x * 1.3 + y) * smooth(9.2, 7, np.abs(x)) * smooth(-2.4, 0, y)


def at(x, y):
    return float(ground(np.array(float(x)), np.array(float(y))))


def way(t):
    p = spline([(0, 6.4), (0, 3.4), (.02, 1.4), (.2, 0), (.45, -1.6), (.55, -3.1)], 60)
    return np.array([np.interp(t * 59, range(60), p[:, i]) for i in range(2)]).T


def log(b, x, y, z, r, h, colour, lean=0):
    b.lathe(x, y, [(r, z, colour), (r * .97, z + h, LIGHT), (.012, z + h + r * 2.1, LIGHT)], 7, turn=b.rng.uniform(0, 1), bend=lean, vary=.13)


def palisade(b, points):
    p = spline(points, 200)
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    for s in np.arange(.1, far[-1], .31):
        x, y = (np.interp(s, far, p[:, i]) for i in range(2))
        log(b, x, y, at(x, y) - .15, .158, 1.95 + b.rng.uniform(-.13, .13), TIMBER if b.rng.random() < .7 else '#B9804A')
    for up in (.55, 1.5):
        for q, r in zip(p[::20], [*p[20::20], p[-1]]):
            b.beam((q[0], q[1] - .2, at(*q) + up), (r[0], r[1] - .2, at(*r) + up), DARK, .09, .13)


def gate_tower(b, x, y, z, flag):
    b.box(x, y, z - .4, 1.72, 1.6, 1.05, STONE, taper=.05)
    b.wall_stones(x - .8, x + .8, y - .81, z - .1, z + .6, STONE, 16)
    b.box(x, y, z + .6, 1.42, 1.3, 2.75, TIMBER)
    for i in range(7):  # planks
        b.box(x - .6 + i * .2, y - .66, z + .62, .185, .05, 2.7 + b.rng.uniform(-.03, .03), '#B47A45' if i % 2 else TIMBER, vary=.1)
    for sx in (-1, 1):
        b.box(x + sx * .72, y - .64, z + .5, .17, .17, 2.95, DARK)
    b.beam((x - .66, y - .73, z + .8), (x + .66, y - .73, z + 1.75), DARK, .1, .09)
    b.box(x, y - .69, z + 1.82, 1.5, .1, .12, DARK)
    b.window(x, y - .69, z + 2.12, .34, .72, bars=1)
    # the platform under the roof
    b.box(x, y, z + 3.35, 1.98, 1.8, .16, LIGHT)
    for i in range(5):
        b.beam((x - .8 + i * .4, y - .62, z + 3.0), (x - .8 + i * .4, y - .92, z + 3.36), DARK, .09)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box(x + sx * .87, y + sy * .78, z + 3.5, .13, .13, 1.12, DARK)
        b.beam((x + sx * .87, y - .78, z + 4.0), (x + sx * .87, y + .78, z + 4.0), DARK, .07)
    b.beam((x - .87, y - .8, z + 4.0), (x + .87, y - .8, z + 4.0), DARK, .08)
    for i in range(8):
        b.box(x - .73 + i * .21, y - .8, z + 3.5, .13, .04, .42, LIGHT, vary=.1)
    b.box(x, y + .2, z + 3.5, 1.3, .9, 1.05, '#7A4E33')
    b.hip_roof(x, y, z + 4.6, 1.95, 1.8, 1.45, BLUE, over=.2, tile=.25)
    b.lathe(x, y, [(.06, z + 6.0, '#E6A23C'), (.085, z + 6.1, '#E6A23C'), (.02, z + 6.35, '#E6A23C')], 8)
    b.spot('flag', x, y, z + 6.55, colour=flag, long=.7)
    b.tube([(x, y, z + 6.0, .022), (x, y, z + 6.6, .018)], DARK, sides=5, count=2, pen=[(0, 5)])


def dumbbell(b, x, y, z, long, r, colour=IRON):
    rod = lambda x0, x1, r, c, sides=12: b.tube([(x0, y, z, r), (x1, y, z, r)], c, sides=sides, count=2)
    rod(x - long / 2, x + long / 2, r * .17, '#8A909C', 7)
    for s in (-1, 1):
        rod(x + s * long * .30, x + s * long * .30 + s * r * .42, r, colour)
        rod(x + s * long * .30 + s * r * .46, x + s * long * .30 + s * r * .80, r * .74, '#717A8A')


def sign(b, x, y, z):
    """The board above the gate."""
    b.box(x, y, z, 2.0, .12, .92, DARK)
    b.box(x, y - .07, z + .07, 1.86, .06, .78, CREAM)
    dumbbell(b, x, y - .16, z + .46, 1.35, .27, '#4B5464')
    for sx in (-1, 1):
        b.beam((x + sx * .7, y, z + .9), (x + sx * .7, y, z + 1.25), '#4A3A3A', .045)


def gate(b, y, z):
    for sx, flag in ((-1, '#C8452F'), (1, '#E6A23C')):
        gate_tower(b, sx * 1.78, y, z, flag)
    for up, deep in ((2.35, .2), (3.28, .18)):
        b.box(0, y - .25, z + up, 2.3, .22, deep, DARK)
    b.box(0, y + .3, z + 3.36, 2.2, .9, .1, LIGHT)
    for i in range(9):
        b.box(-.92 + i * .23, y - .28, z + 3.46, .06, .06, .42, TIMBER)
    b.box(0, y - .28, z + 3.86, 2.1, .08, .08, DARK)
    sign(b, 0, y - .42, z + 2.42)
    for sx in (-1, 1):  # the doors stand open
        with b.at(sx * .98, y - .5, z, sx * 62):
            for i in range(5):
                b.box(sx * (-.1 - i * .19), 0, .02, .175, .08, 1.95 + .05 * i, '#8E5C38', vary=.1)
            for up in (.35, 1.45):
                b.box(sx * -.48, -.06, up, .94, .05, .1, IRON)
        b.lamp_post(sx * 1.02, y - 1.35, at(sx, y - 1.3), .85, DARK)


def longhouse(b, x, y, z):
    b.box(x, y, z - .3, 8.4, 2.6, .6, STONE)
    b.box(x, y, z + .3, 8.2, 2.4, 1.9, LIGHT)
    for i in range(12):
        b.box(x - 4.0 + i * .727, y - 1.21, z + .3, .12, .1, 1.9, DARK)
    b.tile_roof(x, y, z + 2.2, 8.2, 2.4, 1.75, BLUE, ends=LIGHT, tile=.3)
    for px in (-3, -1.5, 1.5, 3):
        b.window(x + px, y - 1.22, z + 1.0, .42, .8)
    b.window(x, y - 1.23, z + .35, .95, 1.6, bars=1)
    b.box(x + 2.4, y + .3, z + 3.2, .42, .42, 1.5, STONE)
    b.spot('smoke', x + 2.4, y + .3, z + 4.8)


def bag_frame(b, x, y):
    z = at(x, y)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.beam((x + sx * 1.0, y + sy * .42, z - .1), (x + sx * .92, y, z + 2.45), DARK, .1)
        b.beam((x + sx * .97, y - .2, z + 1.1), (x + sx * .97, y + .2, z + 1.1), DARK, .07)
        b.beam((x + sx * .93, y, z + 1.95), (x + sx * .5, y, z + 2.42), DARK, .07)
    b.beam((x - 1.15, y, z + 2.45), (x + 1.15, y, z + 2.45), TIMBER, .13)
    b.spot('bag', x, y, z + 2.38)


def bag():
    """Hangs from its chain."""
    b = Blocks(5)
    for i in range(5):
        b.box(0, 0, -.1 - i * .09, .028 if i % 2 else .05, .05 if i % 2 else .028, .09, IRON, pen=[])
    b.lathe(0, 0, [(.02, -1.72, RED), (.2, -1.68, RED), (.235, -1.5, RED), (.235, -1.28, CREAM), (.24, -1.1, CREAM), (.24, -.98, RED), (.23, -.68, RED), (.17, -.56, DARK), (.03, -.5, DARK)], 14)
    return b


def dummy(b, x, y, turn=0, k=1):
    with b.at(x, y, at(x, y), turn, k):
        for a in (0, 90):
            with b.at(turn=a):
                b.box(0, 0, 0, .8, .1, .09, DARK)
        b.box(0, 0, 0, .1, .1, 1.1, DARK)
        b.lathe(0, 0, [(.16, .62, STRAW), (.25, .72, STRAW), (.29, 1.0, STRAW), (.27, 1.3, STRAW), (.15, 1.44, STRAW), (.06, 1.46, STRAW)], 10, vary=.05)
        for z in (.78, 1.24):
            b.lathe(0, 0, [(.285, z, DARK), (.285, z + .05, DARK)], 10)
        b.tube([(-.72, 0, 1.24, .06), (0, 0, 1.28, .07), (.72, 0, 1.24, .06)], DARK, sides=6, count=5)
        for s in (-1, 1):
            b.tube([(s * .30, 0, 1.27, .1), (s * .55, 0, 1.255, .095)], STRAW, sides=8, count=3)
        b.blob(0, 0, 1.66, .2, '#F0D08C', flat=1.12, rough=.05)
        b.lathe(0, 0, [(.21, 1.72, RED), (.2, 1.78, RED), (.04, 1.94, RED)], 10)
        b.disc(0, -.295, 1.03, .17, CREAM, 14)
        b.disc(0, -.305, 1.03, .11, RED, 14)
        b.disc(0, -.315, 1.03, .05, CREAM, 10)


def target(b, x, y, turn=0):
    with b.at(x, y, at(x, y), turn):
        for s in (-1, 1):
            b.beam((s * .55, .1, -.05), (s * .12, .12, 1.95), DARK, .08)
        b.beam((0, .75, -.05), (0, .14, 1.8), DARK, .08)
        b.tube([(0, .12, 1.08, .68), (0, -.1, 1.08, .68)], STRAW, sides=22, count=2)
        for i, (r, c) in enumerate(((.62, CREAM), (.48, RED), (.33, CREAM), (.18, RED), (.07, '#F2C94C'))):
            b.disc(0, -.11 - i * .008, 1.08, r, c, 22)
        for px, pz, lean in ((.1, 1.2, .1), (-.22, .96, -.06), (.02, 1.04, .02)):
            b.beam((px, -.1, pz), (px + lean, -.62, pz + .06), '#8A5A38', .025)
            b.box(px + lean, -.62, pz + .02, .09, .02, .09, '#E8EDF2', pen=[])


def rack(b, x, y):
    """Dumbbells on three shelves, kettlebells in front."""
    z = at(x, y)
    for s in (-1, 1):
        b.beam((x + s * 1.0, y - .35, z - .05), (x + s * 1.0, y + .15, z + 1.75), DARK, .1)
        b.beam((x + s * 1.0, y + .5, z - .05), (x + s * 1.0, y + .15, z + 1.7), DARK, .1)
    for i, up in enumerate((.42, .92, 1.42)):
        b.box(x, y - .22 + i * .13, z + up, 2.1, .3, .07, TIMBER)
        for j in range(3):
            dumbbell(b, x - .66 + j * .66, y - .3 + i * .13, z + up + .07 + (.17 - i * .025), .56, .165 - i * .025, ('#4B5464', '#3F72AC', '#C8452F')[(i + j) % 3])
    for px, k in ((-.75, 1.1), (-.2, .9), (.3, 1.2), (.85, 1.0)):
        r = .15 * k
        b.lathe(x + px, y - .85, [(r * .6, z, IRON), (r, z + r * .7, IRON), (r * .98, z + r * 1.2, IRON), (r * .5, z + r * 1.8, IRON), (.02, z + r * 1.9, IRON)], 10)
        b.tube([(x + px - r * .5, y - .85, z + r * 1.5, .026), (x + px - r * .55, y - .85, z + r * 2.3, .026), (x + px, y - .85, z + r * 2.7, .026), (x + px + r * .55, y - .85, z + r * 2.3, .026), (x + px + r * .5, y - .85, z + r * 1.5, .026)], IRON, sides=5, count=9)


def weapons(b, x, y, turn=0):
    """Wooden swords and spears for practice, leaning on a rail."""
    with b.at(x, y, at(x, y), turn):
        for s in (-1, 1):
            b.beam((s * .75, 0, -.05), (s * .75, 0, 1.0), DARK, .1)
        b.beam((-.9, 0, .92), (.9, 0, .92), DARK, .09)
        for i in range(6):
            px = -.6 + i * .24
            if i % 2:
                b.beam((px, -.3, 0), (px, -.02, 1.75), LIGHT, .04)
                b.plate([(px - .06, 1.68), (px + .06, 1.68), (px, 1.98)], -.04, .03, '#C9CFD8')
            else:
                b.beam((px, -.3, 0), (px, -.08, .95), '#D9AE72', .075, .03)
                b.box(px, -.08, .95, .24, .05, .05, DARK)
                b.beam((px, -.08, .98), (px, -.03, 1.2), DARK, .045)


def build():
    b = Blocks(11)
    z = at(0, 3.2)
    gate(b, 3.2, z)
    palisade(b, [(-2.7, 3.2), (-4.5, 3.35), (-6.4, 3.9), (-7.7, 5.2)])
    palisade(b, [(2.7, 3.2), (4.5, 3.35), (6.4, 3.9), (7.7, 5.2)])
    longhouse(b, .3, 7.6, at(0, 7.6))
    for x, y, k in ((-6.3, 6.4, 1.25), (-4.4, 5.6, 1.0), (5.9, 6.0, 1.25), (4.3, 5.4, .95), (-8.3, 7.4, 1.4), (8.2, 7.6, 1.35)):
        b.tree(x, y, at(x, y), k, '#86A84A', '#C2CE62')
    bag_frame(b, -3.55, 1.35)
    dummy(b, -1.75, .55, 8)
    dummy(b, -5.85, 1.5, 24, .95)
    rack(b, 3.25, 1.45)
    target(b, 5.5, 1.2, -16)
    weapons(b, 7.0, 2.6, -14)
    for x, y, turn, k in ((-7.3, 1.6, 14, 1), (-7.0, 1.0, -30, 1), (6.7, .9, 24, 1), (7.4, 1.25, -12, 1), (-6.75, 2.5, 5, 1.1)):
        b.bale(x, y, at(x, y), turn, k)
    b.bale(-7.2, 1.35, at(-7.2, 1.3) + .38, 40, .92)
    for x, y in ((2.0, 1.9), (2.3, 1.6), (-2.75, 2.3), (4.85, 2.6)):
        b.barrel(x, y, at(x, y), 1.15)
    for x, y, s in ((-4.9, 2.6, .5), (-4.45, 2.75, .4)):
        b.box(x, y, at(x, y), s, s, s, LIGHT, turn=12)
        b.box(x, y, at(x, y) + s * .4, s + .03, s + .03, .06, DARK, turn=12)
    # a rope around the ring where the training happens
    ring = [(1.35, .05), (2.6, -.55), (4.6, -.6), (6.0, -.1)]
    for side in (-1, 1):
        posts = [(side * x + (0 if side > 0 else .15), y) for x, y in ring]
        for x, y in posts:
            b.box(x, y, at(x, y) - .1, .09, .09, .72, DARK)
            b.box(x, y, at(x, y) + .58, .13, .13, .06, RED)
        for (x0, y0), (x1, y1) in zip(posts, posts[1:]):
            z0, z1 = at(x0, y0) + .5, at(x1, y1) + .5
            b.tube([(x0, y0, z0, .022), ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2 - .14, .022), (x1, y1, z1, .022)], CREAM, sides=4, count=7, pen=[(i * 4, i * 4 + 4) for i in range(6)])
    for x, y, r in ((-8.0, .4, .2), (8.2, .2, .24), (7.9, 3.4, .34), (-8.3, 3.2, .3), (1.6, -1.0, .13)):
        b.blob(x, y, at(x, y) + r * .2, r, '#A79A86', flat=.7, rough=.2, detail=1)
    return b


if __name__ == '__main__':
    out = start()
    b, field = build(), Blocks(3)
    sand, straw = shows('#E2C07C', OPEN), shows('#C9A860', OPEN)
    land(field, (-9.4, 9.4, -2.86, 11), ground, way(np.linspace(0, 1, 160)), (straw, shows('#EFD9A0', OPEN), shows('#A98C5C', OPEN)), wide=.55, steps=(70, 46),
         more=lambda x, y, c: mix(c, sand, smooth(1.1, .8, np.hypot(x / 6.6, (y - 1.2) / 2.0))))
    finish('grounds', b, field, hanging={'bag': bag()})
    if out:
        light(sun=(.55, -.45, .75), sun_colour='#FFF1D2', sky='#9CC4E8', sky_strength=1)
        look(out + '/grounds-game.png', (0, -20, 3.6), (0, 0, 3.6), lens=36 * 20 / 18, size=(1200, 600), samples=24)
        look(out + '/grounds-near.png', (-4, -9, 3.4), (0, 3, 2.2), lens=32, size=(1200, 720), samples=24)
