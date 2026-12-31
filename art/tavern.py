"""The arcade tavern in the evening: a tall timber house with a glowing sign, game machines outside and strings of lights."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

PLASTER, BEAM, ROOF, STONE, WOOD, GLASS = '#F0D3A0', '#54303A', '#A63C44', '#8E7488', '#8A5642', '#FFD977'
LAMPS = ['#FFD977', '#FF9E80', '#8FE3D0', '#FFB6D0']
OPEN = '#4E2E4A'


def ground(x, y):
    rise = smooth(8.6, 5.8, np.abs(x)) * smooth(-1.0, 1.4, y - .2 * np.sin(x * .9)) * smooth(10.5, 8.5, y)
    return .55 * rise + .06 * np.sin(x * 1.2 + y) * smooth(9.2, 7, np.abs(x)) * smooth(-2.4, 0, y)


def at(x, y):
    return float(ground(np.array(float(x)), np.array(float(y))))


def way(t):
    p = spline([(.1, 2.4), (.1, 1.2), (.0, .2), (.3, -1.0), (.9, -2.1), (1.2, -3.1)], 60)
    return np.array([np.interp(t * 59, range(60), p[:, i]) for i in range(2)]).T


def frame(b, x0, x1, y, z, h, posts, braces=()):
    """Dark timbers on a wall: sill, top, posts, and slanting braces between posts."""
    for up in (0, h):
        b.beam((x0, y, z + up), (x1, y, z + up), BEAM, .09, .15)
    at_x = [x0 + (x1 - x0) * i / posts for i in range(posts + 1)]
    for px in at_x:
        b.beam((px, y, z), (px, y, z + h), BEAM, .13, .09)
    for i, way in braces:
        lo, hi = (at_x[i], at_x[i + 1]) if way > 0 else (at_x[i + 1], at_x[i])
        b.beam((lo, y + .01, z + .05), (hi, y + .01, z + h - .05), BEAM, .1, .08)


def house(b, x, y, z):
    w, d, front = 3.9, 4.4, y - 2.2
    b.box(x, y, z - .5, w + .25, d + .25, .95, STONE)
    b.wall_stones(x - w / 2, x + w / 2, front - .12, z - .2, z + .45, STONE, 24)
    b.box(x, y, z + .45, w, d, 1.65, PLASTER)
    b.box(x, y, z + 2.1, w + .34, d + .34, .16, BEAM)
    for i in range(9):
        b.beam((x - w / 2 + i * w / 8, front + .1, z + 2.08), (x - w / 2 + i * w / 8, front - .24, z + 2.12), BEAM, .13)
    b.box(x, y - .06, z + 2.26, w + .3, d + .36, 1.7, PLASTER)
    face = front - .24
    frame(b, x - w / 2 + .05, x + w / 2 - .05, front - .03, z + .5, 1.55, 4)
    frame(b, x - w / 2 - .1, x + w / 2 + .1, face - .03, z + 2.32, 1.58, 5, ((0, 1), (4, -1)))
    for px in (-.84, .84):  # upstairs
        b.window(x + px, face, z + 2.62, .56, .98, bars=2)
    b.window(x, face, z + 2.62, .56, .98, bars=2)
    for px in (-1.42, 1.42):
        b.window(x + px, front, z + .85, .52, .88, bars=1)
    # the steep roof, its gable towards the viewer
    gable, tall = z + 3.94, 3.35
    with b.at(x, y - .06, 0, 90):
        b.tile_roof(0, 0, gable, d + .3, w + .3, tall, ROOF, over=.34, ends=PLASTER, tile=.3)
    e = face - .03
    half = lambda up: (w + .3) / 2 * (1 - up / tall)
    for up in (.95, 1.95):
        b.beam((x - half(up), e, gable + up), (x + half(up), e, gable + up), BEAM, .12)
    b.beam((x, e, gable + 1.95), (x, e, gable + tall - .1), BEAM, .12)
    for s in (-1, 1):
        b.beam((x + s * .75, e, gable), (x + s * .75, e, gable + .95), BEAM, .12)
        b.beam((x + s * 1.75, e, gable + .03), (x + s * .75, e, gable + .92), BEAM, .1)
        b.beam((x + s * .72, e + .01, gable + 1.0), (x + s * .3, e + .01, gable + 1.9), BEAM, .1)
        b.beam((x + s * (half(0) + .32), face - .33, gable - .5), (x, face - .33, gable + tall + .06), '#6B2A34', .12, .2)  # edge of the roof
    b.tube([(x, e + .04, gable + 1.42, .47), (x, e - .08, gable + 1.42, .47)], BEAM, sides=20, count=2)  # round window
    b.disc(x, e - .085, gable + 1.42, .38, GLASS, 20, glow=1)
    b.beam((x - .38, e - .1, gable + 1.42), (x + .38, e - .1, gable + 1.42), BEAM, .05)
    b.beam((x, e - .1, gable + 1.04), (x, e - .1, gable + 1.80), BEAM, .05)
    # the door, wide open
    b.window(x, front - .02, z - .05, 1.05, 1.95, frame='#6B3A3C', glass='#FFB45A', bars=None, deep=.2)
    b.window(x, front - .03, z - .05, .7, 1.55, frame='#FFE3A0', glass='#FFE79A', bars=None, deep=.02)
    for i in range(3):
        b.box(x, front - .5 - i * .26, z - .5, 1.7 + i * .2, .28, .42 - i * .13, STONE)
    for s in (-1, 1):
        b.spot('lamp', x + s * .82, front - .2, z + 1.4)
        b.box(x + s * .82, front - .16, z + 1.26, .14, .14, .24, GLASS, glow=1)
        b.box(x + s * .82, front - .16, z + 1.5, .2, .2, .06, BEAM)
    # chimney
    b.box(x + 1.45, y - .2, z + 4.0, .56, .56, 3.0, STONE)
    b.wall_stones(x + 1.2, x + 1.74, y - .48, z + 5.0, z + 6.9, STONE, 14)
    b.box(x + 1.45, y - .2, z + 7.0, .7, .7, .16, '#A58CA0')
    b.spot('smoke', x + 1.45, y - .2, z + 7.25)


def side_house(b, x, y, z):
    w, d, h, front = 3.1, 2.7, 1.55, y - 1.35
    b.box(x, y, z - .5, w + .2, d + .2, .95, STONE)
    b.wall_stones(x - w / 2, x + w / 2, front - .1, z - .2, z + .42, STONE, 18)
    b.box(x, y, z + .45, w, d, h, PLASTER)
    frame(b, x - w / 2 + .05, x + w / 2 - .05, front - .03, z + .5, h - .1, 4, ((0, 1), (3, -1)))
    for px in (-.39, .39):
        b.window(x + px, front, z + .82, .5, .8, bars=2)
    b.tile_roof(x, y, z + .45 + h, w, d, 1.75, ROOF, over=.3, ends=PLASTER, tile=.3)
    dx, dy = x - .3, y - d * .30  # a dormer
    b.box(dx, dy, z + h + .7, .72, .8, .72, PLASTER)
    b.window(dx, dy - .4, z + h + .84, .36, .5, bars=1)
    with b.at(dx, dy, 0, 90):
        b.tile_roof(0, 0, z + h + 1.42, .84, .74, .5, ROOF, over=.12, tile=.22, ends=PLASTER)


def machine(b, x, y, colour, screen, turn=0):
    """An arcade cabinet."""
    with b.at(x, y, at(x, y), turn):
        side = [(-.42, 0), (.34, 0), (.34, 1.72), (-.26, 1.72), (-.34, 1.42), (-.06, 1.34), (.0, .86), (-.4, .74)]  # seen from its side: depth and height
        for s in (-1, 1):
            verts = [(s * .37 + e * .03, p, q) for e in (-1, 1) for p, q in side]
            n = len(side)
            b.add(verts, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i + n, i, (i + 1) % n, (i + 1) % n + n) for i in range(n)], colour, pen=[(i, (i + 1) % n) for i in range(n)])
        b.box(0, .2, 0, .7, .3, 1.68, rgb(colour) * .55)
        b.box(0, -.12, 0, .7, .5, .72, rgb(colour) * .8)
        b.add([(-.34, -.4, .73), (.34, -.4, .73), (.34, .0, .87), (-.34, .0, .87)], [(0, 1, 2, 3)], '#3A2840')  # controls
        b.beam((-.18, -.22, .8), (-.18, -.25, .96), '#C9BCC8', .03)
        b.blob(-.18, -.25, .98, .045, '#E8505B', detail=1)
        for i, c in enumerate(('#FFD35C', '#8FE3D0', '#FF9E80')):
            b.box(.04 + i * .11, -.24, .79, .07, .07, .035, c, glow=1, pen=[])
        b.add([(-.31, -.015, .9), (.31, -.015, .9), (.31, -.065, 1.33), (-.31, -.065, 1.33)], [(0, 1, 2, 3)], screen, glow=1, pen=[(0, 1), (1, 2), (2, 3), (3, 0)])
        for px, pz, s in ((-.18, 1.2, .05), (0, 1.24, .05), (.18, 1.2, .05), (.02, .97, .07)):  # little shapes on the screen
            b.box(px, -.062 + (1.33 - pz) * .1, pz, s, .02, s, '#3A2840', pen=[])
        b.add([(-.34, -.33, 1.44), (.34, -.33, 1.44), (.34, -.27, 1.7), (-.34, -.27, 1.7)], [(0, 1, 2, 3)], '#FFE3A0', glow=1, pen=[(0, 1), (1, 2), (2, 3), (3, 0)])
        for i in range(4):
            b.box(-.21 + i * .14, -.33, 1.52, .085, .02, .1, colour, pen=[])


def sign():
    """The board with the ghost, hanging from its beam."""
    b = Blocks(8)
    for s in (-1, 1):
        b.beam((s * .45, 0, 0), (s * .45, 0, -.24), '#3A2840', .035)
    b.box(0, 0, -1.62, 1.42, .14, 1.4, '#4A2650')
    b.box(0, -.075, -1.52, 1.2, .03, 1.2, '#6E3A78')
    ghost = [(-.34, -1.30)] + [(-math.cos(math.pi * i / 10) * .34, -.86 + math.sin(math.pi * i / 10) * .34) for i in range(11)] + [(.34, -1.30), (.22, -1.2), (.11, -1.32), (0, -1.2), (-.11, -1.32), (-.22, -1.2)]
    ghost = ghost[::-1]
    n = len(ghost)
    b.add([(x, -.115, z) for x, z in ghost] + [(0, -.115, -.95)], [(i, (i + 1) % n, n) for i in range(n)][::1], '#FFF3D6', glow=1, vary=0)
    for s in (-1, 1):
        b.disc(s * .125, -.13, -.86, .062, '#4A2650', 12)
    for i in range(7):  # bulbs around the edge
        for x, z in ((-.64 + i * 1.28 / 6, -.28), (-.64 + i * 1.28 / 6, -1.56), *(((-.64, -.28 - i * 1.28 / 6), (.64, -.28 - i * 1.28 / 6)) if 0 < i < 6 else ())):
            b.box(x, -.1, z - .035, .07, .05, .07, LAMPS[0], glow=1, pen=[])
    return b


def table(b, x, y, turn=0):
    with b.at(x, y, at(x, y), turn):
        b.box(0, 0, .5, 1.3, .55, .07, WOOD)
        for s in (-1, 1):
            b.beam((s * .5, -.2, 0), (s * .5, .2, .5), BEAM, .07)
            b.beam((s * .5, .2, 0), (s * .5, -.2, .5), BEAM, .07)
            b.box(0, s * .52, .28, 1.2, .2, .06, WOOD)
            for t in (-1, 1):
                b.box(t * .45, s * .52, 0, .07, .14, .28, BEAM)
        for px, py in ((-.35, -.1), (.1, .08), (.42, -.12)):
            b.lathe(px, py, [(.055, .57, '#C98A4E'), (.055, .7, '#FFF1D0'), (.05, .74, '#FFF1D0')], 8)
        b.box(-.1, -.12, .57, .1, .1, .13, GLASS, glow=1)


def build():
    b = Blocks(23)
    z = at(0, 4.4)
    house(b, .1, 4.6, z)
    side_house(b, -3.3, 4.7, z)
    # the sign on its beam
    b.beam((2.0, 2.3, z + 3.55), (3.85, 2.3, z + 3.55), BEAM, .13)
    b.beam((2.05, 2.3, z + 2.75), (2.9, 2.3, z + 3.5), BEAM, .1)
    b.spot('sign', 3.05, 2.3, z + 3.5)
    machine(b, -1.45, 1.55, '#C23B52', '#8FE3D0', 6)
    machine(b, -2.45, 1.7, '#3C6FB0', '#FFB09A', 14)
    machine(b, -3.45, 1.95, '#7A4AA8', '#FFE08A', 20)
    posts = [(-7.3, 1.9), (-5.3, 1.3), (4.9, 1.3), (7.2, 1.9)]
    for x, y in posts:
        b.box(x, y, at(x, y) - .2, .12, .12, 3.0, BEAM)
        b.lathe(x, y, [(.1, at(x, y) + 2.78, BEAM), (.12, at(x, y) + 2.85, '#E6A23C'), (.01, at(x, y) + 3.02, '#E6A23C')], 8)
    top = lambda i: (*posts[i], at(*posts[i]) + 2.7)
    b.lights(top(0), top(1), .3, LAMPS, 6)
    b.lights(top(1), (-1.9, 2.1, z + 3.6), .4, LAMPS[1:] + LAMPS[:1], 9)
    b.lights((3.85, 2.3, z + 3.5), top(2), .3, LAMPS[2:] + LAMPS[:2], 4)
    b.lights(top(2), top(3), .34, LAMPS, 7)
    table(b, 3.4, .9, -8)
    table(b, 5.9, .75, 10)
    table(b, -5.9, .55, -12)
    for x, y, k in ((2.55, 2.0, 1.45), (2.95, 1.75, 1.3), (2.72, 1.88, 1.2), (-4.75, 2.6, 1.4), (-5.15, 2.4, 1.3), (7.6, 1.2, 1.3)):
        if (x, y) != (2.72, 1.88):
            b.barrel(x, y, at(x, y), k, '#A5643F')
    b.barrel(2.74, 1.86, at(2.7, 1.9) + .57, 1.2, '#B57048')
    for x, y, k, c, l in ((-6.7, 4.6, 1.35, '#A24A3E', '#E8924A'), (5.0, 5.2, 1.35, '#8E3E50', '#D9705A'), (6.9, 4.2, 1.15, '#A24A3E', '#E8924A'), (-8.3, 3.2, 1.0, '#8E3E50', '#D9705A'), (8.4, 5.6, 1.3, '#8E3E50', '#D9705A')):
        b.tree(x, y, at(x, y), k, c, l, '#5B3440')
    for x, y, r in ((-7.6, .8, .26), (-4.0, 2.6, .34), (3.6, 2.8, .4), (4.4, 2.6, .3), (8.2, .9, .3), (-8.5, 1.6, .34)):
        b.leaves(x, y, at(x, y) + r * .5, r, '#7A3A52', count=34, size=.17, light='#C06A5A')
    for x, y, r in ((-6.9, -.2, .16), (6.6, -.5, .2), (1.9, -.6, .13), (-2.4, -.3, .15)):
        b.blob(x, y, at(x, y) + r * .2, r, STONE, flat=.7, rough=.2, detail=1)
    for x, y in ((-1.1, .0), (1.45, -.3)):
        b.lamp_post(x, y, at(x, y), .85, BEAM)
    return b


if __name__ == '__main__':
    out = start()
    b, field = build(), Blocks(3)
    land(field, (-9.4, 9.4, -2.86, 11), ground, way(np.linspace(0, 1, 160)), (shows('#6A3E58', OPEN), shows('#A5706C', OPEN), shows('#6A4A68', OPEN)), wide=.55, steps=(76, 48))
    finish('tavern', b, field, hanging={'sign': sign()})
    if out:
        light(sun=(-.7, -.5, .35), sun_colour='#FF9A5C', strength=2.4, sky='#7A4A8C', sky_strength=1)
        look(out + '/tavern-game.png', (0, -20, 3.6), (0, 0, 3.6), lens=36 * 20 / 18, size=(1200, 600), samples=16)
