"""The raven tower by moonlight: a tall, slightly crooked tower on a rock, with a gallery where the ravens come and go."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

STONE, PALE, SHADE, ROOF, WOOD, GLASS = '#A9A8C0', '#CBCADB', '#7F7E9C', '#46518C', '#6E566A', '#FFE08A'
CRAG = '#7F7F9C'
OPEN = '#27325E'
X, Y = .5, 3.6  # of the tower
SIZE = .8  # of everything in the game, so that the top of the tower is in view


def ground(x, y):
    """A crag, steepest on the right, with the open land around it."""
    d = np.hypot((x - X) / 4.6, (y - Y - .3) / 3.4)
    ridge = 1 + .16 * np.sin(x * 2.3 + y) + .12 * np.sin(y * 3.1 - x * 1.4)
    return 1.75 * smooth(1.0, .42, d * ridge) + .06 * np.sin(x * 1.2 + y) * smooth(11.5, 9, np.abs(x)) * smooth(-3, 0, y)


def at(x, y):
    return float(ground(np.array(float(x)), np.array(float(y))))


STEPS = [(.35, 2.3), (-.3, 1.75), (-1.35, 1.55), (-2.35, 1.2), (-2.7, .35), (-2.2, -.6), (-1.7, -1.9), (-1.5, -3.6)]


def way(t):
    p = spline(STEPS, 70)
    return np.array([np.interp(t * 69, range(70), p[:, i]) for i in range(2)]).T


def tower(b, x, y, z):
    bend = lambda h: .010 * h * h  # it leans a little more the higher it gets
    h = 6.0
    b.lathe(x, y, [(1.5, z - .9, SHADE), (1.28, z + .2, STONE), (1.12, z + 1.2, PALE), (1.17, z + 1.24, PALE), (1.15, z + 1.36, STONE), (1.05, z + 1.4, STONE), (.95, z + 2.7, SHADE), (.9, z + 3.9, STONE), (.95, z + 3.94, PALE), (.94, z + 4.06, STONE), (.86, z + 4.1, STONE), (.84, z + 5.3, SHADE), (1.32, z + h, PALE), (1.36, z + h + .16, STONE)], 20, bend=.010)
    b.stones(x, y, 1.26, z + .1, z + 1.15, STONE, 40, narrow=.1, sides=(170, 370))
    b.stones(x + bend(2), y, 1.05, z + 1.5, z + 3.8, STONE, 60, narrow=.12, sides=(170, 370))
    b.stones(x + bend(4.6), y, .87, z + 4.15, z + 5.2, STONE, 24, sides=(170, 370))
    # the door and the windows
    b.window(x - .1, y - 1.22, z - .02, .82, 1.5, frame=PALE, glass='#FFC06A', bars=None, deep=.22)
    b.plate([(x - .1 - .37, z), (x - .12, z), (x - .12, z + 1.42), (x - .1 - .3, z + 1.2), (x - .1 - .37, z + 1.0)], y - 1.36, .07, WOOD)
    for up, angle, r in ((2.0, -100, 1.0), (3.05, -72, .95), (4.45, -96, .86)):
        a = math.radians(angle)
        b.window(x + bend(up) + math.cos(a) * r, y + math.sin(a) * r, z + up, .34, .8, turn=angle + 90, frame=PALE, glass=GLASS)
    for i in range(12):  # what holds the gallery up
        a = 2 * math.pi * i / 12
        cx = x + bend(5.6)
        b.beam((cx + math.cos(a) * .8, y + math.sin(a) * .8, z + 5.2), (cx + .05 + math.cos(a) * 1.3, y + math.sin(a) * 1.3, z + 5.95), PALE, .13)
    # the gallery, open all around, with light inside
    gx, gz = x + bend(h), z + h + .16
    b.lathe(gx, y, [(.62, gz, '#FFCF7A'), (.62, gz + 1.15, '#FFCF7A')], 14, glow=.96)
    for i in range(8):
        a = 2 * math.pi * (i + .5) / 8
        b.box(gx + math.cos(a) * 1.02, y + math.sin(a) * 1.02, gz, .2, .2, 1.2, PALE, turn=math.degrees(a))
        b.beam((gx + math.cos(a) * 1.05, y + math.sin(a) * 1.05, gz + .85), (gx + math.cos(a) * 1.4, y + math.sin(a) * 1.4, gz + 1.25), WOOD, .08)
    for i in range(22):
        a = 2 * math.pi * i / 22
        b.box(gx + math.cos(a) * 1.26, y + math.sin(a) * 1.26, gz, .07, .07, .42, STONE, turn=math.degrees(a))
    b.lathe(gx, y, [(1.2, gz + .42, PALE), (1.34, gz + .42, PALE), (1.34, gz + .52, PALE), (1.2, gz + .52, PALE)], 22, cap=False)
    b.lathe(gx, y, [(1.12, gz + 1.18, PALE), (1.18, gz + 1.3, STONE)], 20)
    b.cone_roof(gx, y, gz + 1.26, 1.66, 3.0, ROOF, rows=11, bend=.018, ridge='#C9CEE6')
    top = gz + 1.26 + 3.0
    b.spot('flag', gx + .018 * 9 + .02, y, top + .3, colour='#6F7DC4', long=.8 * SIZE)
    # a turret half way up
    a = math.radians(-22)
    tx, ty = x + bend(3) + math.cos(a) * 1.12, y + math.sin(a) * 1.12
    b.lathe(tx, ty, [(.05, z + 1.75, SHADE), (.42, z + 2.6, STONE), (.42, z + 3.7, PALE), (.5, z + 3.78, PALE), (.5, z + 3.92, STONE)], 14)
    b.window(tx, ty - .42, z + 2.85, .22, .55, frame=PALE, glass=GLASS)
    b.cone_roof(tx, ty, z + 3.9, .62, 1.35, ROOF, rows=6, ridge='#C9CEE6')
    # perches, with ravens on them
    for px, pz, side in ((-1.0, gz + .1, -1), (1.02, gz - .02, 1)):
        b.beam((gx + px, y - .75, pz), (gx + px + side * 1.35, y - .85, pz + .16), WOOD, .08)
        b.beam((gx + px + side * .95, y - .84, pz - .18), (gx + px + side * .95, y - .84, pz + .42), WOOD, .05)
    b.raven(gx - 2.1, y - .85, gz + .29, .95, -1)
    b.raven(gx + 1.85, y - .85, gz + .13, .9, 1)
    b.raven(gx + 2.3, y - .86, gz + .19, .8, -1)
    b.raven(gx - .55, y - 1.24, gz + .52, .85, 1)
    b.raven(tx - .55, ty - .05, z + 4.35, .7, -1)


def signpost(b, x, y):
    """Three boards, one for each way to get in touch."""
    z = at(x, y)
    b.beam((x, y, z - .2), (x + .04, y, z + 1.75), WOOD, .13)
    for up, side, long, c in ((1.38, 1, .92, '#B7A08C'), (1.04, -1, .86, '#A8917F'), (.70, 1, .78, '#BFA78F')):
        a, d = x - side * .14, .11
        shape = [(a, z + up - d), (a + side * long, z + up - d + .03), (a + side * (long + .17), z + up + .02), (a + side * long, z + up + d + .03), (a, z + up + d)]
        b.plate(shape[::side], y - .1, .05, c)
        b.box(a + side * long * .5, y - .115, z + up - .01, long * .55, .01, .035, '#6E566A', pen=[])
    b.raven(x + .06, y, z + 1.76, .85, -1)


def dead_tree(b, x, y, k, lean=.3):
    z = at(x, y)
    b.tube([(x, y, z - .2, .2 * k), (x + .1 * k, y, z + .7 * k, .13 * k), (x + lean * k, y, z + 1.6 * k, .09 * k), (x + lean * 1.2 * k, y, z + 2.6 * k, .03 * k)], '#5C5676', sides=7, count=11, rough=.08)
    for up, way, long in ((1.0, -1, .9), (1.45, 1, 1.0), (1.9, -1, .7), (2.15, 1, .5)):
        q = lean * min(1.2, up / 1.6)
        b.tube([(x + q * k, y, z + up * k, .07 * k), (x + (q + way * long * .5) * k, y - .1, z + (up + .22) * k, .05 * k), (x + (q + way * long) * k, y - .1, z + (up + .62) * k, .012 * k)], '#5C5676', sides=6, count=7)
        b.tube([(x + (q + way * long * .5) * k, y - .1, z + (up + .22) * k, .04 * k), (x + (q + way * long * .75) * k, y - .2, z + (up + .22) * k, .025 * k), (x + (q + way * long * 1.0) * k, y - .2, z + (up + .34) * k, .008 * k)], '#5C5676', sides=5, count=5)


def bird():
    """A raven in the air, seen from its left, its wings along y. The game lets them beat."""
    b = Blocks(4)
    b.tube([(-.34, 0, .0, .015), (-.2, 0, .0, .05), (0, 0, .01, .085), (.16, 0, .03, .06), (.25, 0, .045, .05), (.31, 0, .04, .028), (.39, 0, .02, .004)], '#1F2238', sides=6, count=11, pen=[])
    b.add([(-.32, -.015, .0), (-.32, .015, .001), (-.52, .09, 0), (-.52, -.09, 0)], [(0, 1, 2, 3)], '#1F2238', pen=[])
    for s in (-1, 1):
        pts = [(.13, s * .04, .03), (.16, s * .32, .04), (.05, s * .72, .03), (-.08, s * .66, .02), (-.12, s * .48, .02), (-.17, s * .36, .02), (-.15, s * .06, .02)]
        b.add(pts, [(0, 1, 5, 6), (1, 2, 3, 4), (1, 4, 5)], '#2D3154', pen=[])
    return b


def build():
    b = Blocks(29)
    z = at(X, Y)
    tower(b, X, Y, z)
    for t in np.linspace(.02, .62, 19):  # steps down the crag
        (x, y), (x2, y2) = way(np.array([t, t + .02]))
        b.box(x, y, at(x, y) - .16, 1.0, .3, .23, PALE, turn=math.degrees(math.atan2(y2 - y, x2 - x)) + 90, vary=.1)
    signpost(b, -3.5, -.35)
    for x, y, r, flat in ((2.4, 1.9, .75, 1.0), (3.2, 2.6, .95, 1.15), (1.7, 1.4, .5, .9), (3.9, 1.7, .5, .8), (-1.7, 2.6, .6, 1.0), (-2.6, 2.9, .8, 1.1), (-3.4, 2.3, .5, .8), (2.9, 1.0, .34, .8), (-1.0, .7, .24, .7), (4.8, 2.9, .5, .9), (-4.2, 3.4, .55, .9), (.9, 1.2, .3, .8)):
        b.blob(x, y, at(x, y) + r * .1, r, CRAG, flat=flat, rough=.3, detail=2 if r > .55 else 1)
    for x, y, h, lean in ((5.6, 1.4, 1.5, .12), (6.4, 1.9, 1.15, -.1), (7.1, 1.3, .8, .16), (-6.2, 1.8, 1.25, -.1), (-7.0, 1.4, .8, .08)):  # standing stones
        b.box(x, y, at(x, y) - .2, .55, .34, h + .2, '#8E8DAA', taper=.24, lean=lean, turn=b.rng.uniform(-20, 20))
    dead_tree(b, -5.0, 2.8, 1.25, .25)
    dead_tree(b, 6.0, 3.6, 1.4, -.3)
    dead_tree(b, 8.2, 3.0, .95, .2)
    b.raven(-5.75, 2.65, at(-5, 2.8) + 1.90, .8, 1)
    b.raven(6.55, 3.45, at(6, 3.6) + 2.9, .85, -1)
    for x, y in ((-2.05, 1.95), (-3.25, .75), (-1.45, -1.3)):
        b.lamp_post(x, y, at(x, y), .9, WOOD)
    # what is left of an old wall
    for x, h in ((3.6, .8), (4.1, 1.15), (4.6, .95), (5.1, .5)):
        b.box(x, .55, at(x, .55) - .2, .5, .4, h + .2, STONE, vary=.09)
    b.wall_stones(3.4, 5.3, .33, at(4, .5), at(4, .5) + .6, STONE, 14)
    for px, pz, r, side in ((0, 1.6, 2.7, 1), (.8, .7, 3.4, -1), (-.6, 2.6, 2.1, 1), (.2, -.4, 4.2, 1)):
        b.spot('bird', X + px, Y - .6, at(X, Y) + 5.6 + pz, long=r * SIZE, wide=side)
    return b


if __name__ == '__main__':
    out = start()
    b, field = build(), Blocks(3)
    land(field, tuple(v / SIZE for v in (-9.4, 9.4, -2.86, 11)), ground, way(np.linspace(0, 1, 160)), (shows('#33437A', OPEN), shows('#7C82B4', OPEN), shows('#5A628F', OPEN)), wide=.45, steps=(84, 58))
    finish('tower', b, field, SIZE, {'bird': bird()})
