"""Three clearings in the stormy woods: the beacon with its village, the stone chess board, and the hollow tree."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

BARK, LEAF, LIT, WOOD, PLANK, STONE, PALE, MOSS, GLASS = '#80766C', '#5E9484', '#9CC9AE', '#77604F', '#9A7D64', '#9AA7A6', '#C3CCC6', '#7FA070', '#FFD977'
OPEN = '#2F4842'
EDGE = (-5, 5, -2.86, 9.5)  # the three patches lie side by side


def rises(size, x0=0, y0=2.6, wide=3.9, deep=(-.4, 1.8)):
    """A gentle rise in the middle of a clearing."""
    return lambda x, y: size * smooth(wide, wide - 2.2, np.abs(x - x0)) * smooth(*deep, y) * smooth(9.2, 7.2, y) + .05 * np.sin(x * 1.4 + y) * smooth(4.9, 3.6, np.abs(x)) * smooth(-2.4, 0, y)


def level(height):
    return lambda x, y: float(height(np.array(float(x)), np.array(float(y))))


def path(points):
    p = spline(points, 60)
    return lambda t: np.array([np.interp(t * 59, range(60), p[:, i]) for i in range(2)]).T


def mushrooms(b, x, y, z, k=1):
    """They glow a little, like some do in wet woods."""
    for dx, dy, s in ((0, 0, 1), (.16, .05, .7), (-.13, -.04, .55)):
        s *= k
        b.lathe(x + dx * k, y + dy * k, [(.035 * s, z - .03, PALE), (.03 * s, z + .16 * s, PALE)], 6, pen=[])
        b.lathe(x + dx * k, y + dy * k, [(.05 * s, z + .14 * s, '#8FE8CF'), (.13 * s, z + .15 * s, '#8FE8CF'), (.10 * s, z + .23 * s, '#B6F5E2'), (.01, z + .28 * s, '#B6F5E2')], 9, glow=1, pen=[])


def stones(b, at, spots, colour=STONE):
    for x, y, r in spots:
        b.blob(x, y, at(x, y) + r * .15, r, colour, flat=.72, rough=.22, detail=1)


# --- the beacon ---

def hut(b, x, y, z, turn=0, k=1):
    with b.at(x, y, z, turn, k):
        b.box(0, 0, -.2, 1.35, 1.05, .32, STONE)
        b.box(0, 0, .12, 1.25, .95, .8, PLANK)
        for i in range(7):
            b.box(-.53 + i * .177, -.49, .12, .15, .04, .8, WOOD if i % 2 else PLANK, vary=.1)
        b.window(.3, -.50, .38, .26, .4, bars=1)
        b.window(-.28, -.50, .12, .32, .64, glass='#FFB860', bars=None)
        b.hip_roof(0, 0, .92, 1.25, .95, .72, '#6E8F84', over=.2, tile=.2, ridge=.5)
        b.box(.35, .2, 1.2, .18, .18, .55, STONE)


def beacon():
    b, height = Blocks(31), rises(.42)
    at = level(height)
    z, y = at(0, 3), 3.0
    foot, top, h = 1.12, .72, 3.75
    corner = lambda sx, sy, up: (sx * (foot + (top - foot) * up / h), y + sy * (foot + (top - foot) * up / h), z + up)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box(sx * foot, y + sy * foot, z - .2, .42, .42, .34, STONE)
            b.beam(corner(sx, sy, 0), corner(sx, sy, h), WOOD, .17)
    for lo, hi in ((.35, 1.5), (1.5, 2.6), (2.6, 3.6)):
        for sy in (1, -1):
            b.beam(corner(-1, sy, lo), corner(1, sy, hi), PLANK, .08)
            b.beam(corner(1, sy, lo), corner(-1, sy, hi), PLANK, .08)
            b.beam(corner(-1, sy, hi), corner(1, sy, hi), WOOD, .11)
        for sx in (-1, 1):
            b.beam(corner(sx, -1, lo), corner(sx, 1, hi), PLANK, .08)
            b.beam(corner(sx, -1, hi), corner(sx, 1, hi), WOOD, .11)
    # ladder
    for s in (-1, 1):
        b.beam((s * .19, y - 1.75, z - .05), (s * .19, y - .85, z + h + .5), PLANK, .06)
    for i in range(13):
        t = (i + .6) / 13
        b.beam((-.19, y - 1.75 + .9 * t, z + (h + .4) * t), (.19, y - 1.75 + .9 * t, z + (h + .4) * t), PLANK, .046)
    # platform with the fire bowl, under a roof
    b.box(0, y, z + h, 2.35, 2.2, .14, PLANK)
    for i in range(10):
        b.box(-1.06 + i * .235, y - 1.1, z + h + .14, .07, .07, .5, WOOD)
    b.beam((-1.15, y - 1.1, z + h + .66), (1.15, y - 1.1, z + h + .66), WOOD, .1)
    for sx in (-1, 1):
        b.beam((sx * 1.1, y - 1.1, z + h + .66), (sx * 1.1, y + 1.0, z + h + .66), WOOD, .09)
        for sy in (-1, 1):
            b.box(sx * 1.05, y + sy * 1.0, z + h + .1, .13, .13, 1.95, WOOD)
    b.lathe(0, y, [(.16, z + h + .14, '#4A5358'), (.1, z + h + .4, '#4A5358'), (.3, z + h + .55, '#5B666C'), (.58, z + h + .98, '#6B777D'), (.62, z + h + 1.02, '#6B777D'), (.5, z + h + .96, '#FF8A4A')], 14)
    for i, (px, pz, s, c) in enumerate(((0, 0, .34, '#FFB050'), (-.22, .02, .24, '#FF8A4A'), (.22, .0, .25, '#FF8A4A'), (.04, .1, .2, '#FFE79A'))):  # the fire
        b.lathe(px, y - .04 * i, [(s * .75, z + h + .94 + pz, c), (s * .8, z + h + 1.06 + pz, c), (s * .42, z + h + 1.06 + s * .9 + pz, c), (.01, z + h + 1.06 + s * 1.7 + pz, c)], 8, turn=i * .3, glow=1)
    b.hip_roof(0, y, z + h + 2.05, 2.4, 2.2, 1.05, '#5E7F78', over=.28, tile=.27)
    b.lathe(0, y, [(.06, z + h + 3.08, '#C9A25A'), (.09, z + h + 3.2, '#C9A25A'), (.01, z + h + 3.45, '#C9A25A')], 8)
    b.spot('smoke', 0, y - .1, z + h + 3.0)
    for x, hy, turn, k in ((-2.75, 1.7, 14, 1.0), (-1.95, 4.6, -8, .95), (2.6, 1.9, -14, 1.05), (3.55, 3.4, -20, .95)):
        hut(b, x, hy, at(x, hy), turn, k)
    for x, py in ((-1.45, .35), (-3.7, .7), (1.55, .45), (3.75, .55)):
        b.lamp_post(x, py, at(x, py), 1.0, WOOD)
    b.twisted(-4.1, 4.4, at(-4.1, 4.4), 1.35, BARK, LEAF, .1)
    b.twisted(4.4, 5.4, at(4.4, 5.4), 1.4, BARK, LEAF, -.1)
    b.twisted(1.9, 6.6, at(1.9, 6.6), 1.25, BARK, LEAF, .05)
    mushrooms(b, -.75, .5, at(-.75, .5), .9)
    mushrooms(b, 4.35, 1.6, at(4.3, 1.6), 1.1)
    mushrooms(b, -4.4, 2.2, at(-4.4, 2.2), 1.2)
    stones(b, at, ((-3.2, -.2, .2), (2.7, .4, .16), (4.5, .3, .26), (-1.8, 2.9, .22), (1.55, 2.3, .2)))
    return b, height, path([(0, 1.6), (.05, .8), (-.1, -.4), (-.5, -1.7), (-.7, -3.1)])


# --- the chess board ---

def pawn(b, x, y, z, k, c):
    b.lathe(x, y, [(.17 * k, z, c), (.17 * k, z + .06 * k, c), (.10 * k, z + .13 * k, c), (.065 * k, z + .32 * k, c), (.12 * k, z + .36 * k, c), (.07 * k, z + .39 * k, c), (.115 * k, z + .47 * k, c), (.11 * k, z + .55 * k, c), (.02, z + .62 * k, c)], 11)


def rook(b, x, y, z, k, c):
    b.lathe(x, y, [(.2 * k, z, c), (.2 * k, z + .08 * k, c), (.13 * k, z + .17 * k, c), (.12 * k, z + .48 * k, c), (.19 * k, z + .55 * k, c), (.19 * k, z + .66 * k, c)], 12)
    b.ring_merlons(x, y, .165 * k, z + .66 * k, c, 6, .1 * k)


def bishop(b, x, y, z, k, c, crown=False):
    b.lathe(x, y, [(.2 * k, z, c), (.2 * k, z + .08 * k, c), (.11 * k, z + .18 * k, c), (.07 * k, z + .55 * k, c), (.14 * k, z + .6 * k, c), (.08 * k, z + .64 * k, c), (.13 * k, z + .78 * k, c), (.03 * k, z + .98 * k, c), (.05 * k, z + 1.02 * k, c), (.01, z + 1.08 * k, c)] if not crown else
            [(.22 * k, z, c), (.22 * k, z + .09 * k, c), (.12 * k, z + .2 * k, c), (.075 * k, z + .68 * k, c), (.15 * k, z + .74 * k, c), (.09 * k, z + .79 * k, c), (.17 * k, z + 1.0 * k, c), (.05 * k, z + 1.06 * k, c)], 12)
    if crown:
        b.box(x, y, z + 1.06 * k, .05 * k, .05 * k, .24 * k, c)
        b.box(x, y, z + 1.15 * k, .17 * k, .05 * k, .05 * k, c)


def knight(b, x, y, z, k, c, side=1):
    """A horse's head on a round foot."""
    b.lathe(x, y, [(.27 * k, z - .3 * k, c), (.27 * k, z + .09 * k, c), (.2 * k, z + .13 * k, c), (.2 * k, z + .2 * k, c), (.13 * k, z + .23 * k, c)], 16)
    head = [(-.17, .2), (.18, .2), (.15, .36), (.08, .50), (.12, .56), (.27, .53), (.33, .60), (.31, .68), (.15, .82), (.10, .92), (.04, .84), (-.08, .80), (-.17, .66), (-.21, .45)]
    p = [(x + a * k * side, z + h * k) for a, h in head][::side]
    n, deep = len(p), .11 * k
    middle = (sum(a for a, _ in p) / n, sum(h for _, h in p) / n)
    inner = [(middle[0] + (a - middle[0]) * .80, middle[1] + (h - middle[1]) * .86) for a, h in p]
    verts = [(a, y - deep, h) for a, h in inner] + [(a, y - deep * .35, h) for a, h in p] + [(a, y + deep * .35, h) for a, h in p] + [(a, y + deep, h) for a, h in inner]
    faces = [tuple(range(n)), tuple(range(4 * n - 1, 3 * n - 1, -1))] + [(r * n + i, r * n + n + i, r * n + n + (i + 1) % n, r * n + (i + 1) % n) for r in range(3) for i in range(n)]
    b.add(verts, faces, c, pen=[(n + i, n + (i + 1) % n) for i in range(n)] + [(i, (i + 1) % n) for i in range(n)])
    for i in range(6):  # mane
        t = i / 5
        mx, mz = x + side * (-.20 + .15 * t ** 2) * k, z + (.42 + .40 * t) * k
        b.box(mx, y, mz, .09 * k, .16 * k, .1 * k, rgb(c) * .72, turn=8 * side)
    b.disc(x + side * .145 * k, y - deep - .004, z + .70 * k, .022 * k, '#33413F', 9)
    b.beam((x + side * .235 * k, y - deep * .95, z + .585 * k), (x + side * .31 * k, y - deep * .8, z + .60 * k), rgb(c) * .5, .012 * k)


def board():
    b, height = Blocks(37), rises(.3, wide=4.6)
    at = level(height)
    size, deep, up, front = .66, .5, .185, 1.5
    z = at(0, front) + .22
    white, black = '#CFD6CD', '#5F7472'
    where = lambda file, rank: ((file - 3.5) * size, front + (rank + .5) * deep, z + rank * up)
    for rank in range(8):  # every row stands a step higher than the one before it
        x, y, h = where(0, rank)
        b.box(0, y, h - up - .5, size * 8 + .36, deep, .5 + up - .02, '#7D8C8A', pen=[(0, 1), (1, 5), (5, 4), (4, 0)])
        for file in range(8):
            x, y, h = where(file, rank)
            c = white if (file + rank) % 2 else black
            b.box(x, y - .012, h - up + .015, size - .02, deep + .012, up, c, vary=.09, pen=[(0, 1), (1, 5), (5, 4), (4, 0)])
    for s in (-1, 1):  # steps and posts at the sides
        for rank in range(0, 8, 2):
            x, y, h = where(3.5, rank)
            b.box(s * (size * 4 + .36), y + deep / 2, h - .75, .36, deep * 2, .95, STONE, vary=.08)
        px, py, ph = s * (size * 4 + .36), front - .02, z - .4
        b.box(px, py, ph, .5, .5, .95, STONE)
        b.lathe(px, py, [(.12, ph + .95, PALE), (.2, ph + 1.05, GLASS), (.22, ph + 1.18, GLASS), (.12, ph + 1.32, PALE), (.02, ph + 1.45, PALE)], 10, glow=.96)
    light_, dark_ = '#E9E6D6', '#485A5E'
    for kind, file, rank, c in ((rook, 0, 7, dark_), (bishop, 2, 7, dark_), (rook, 7, 7, dark_), (pawn, 0, 6, dark_), (pawn, 1, 6, dark_), (pawn, 5, 6, dark_), (pawn, 6, 6, dark_), (pawn, 3, 4, dark_), (pawn, 4, 3, light_), (pawn, 2, 2, light_), (pawn, 0, 1, light_), (pawn, 6, 1, light_), (pawn, 7, 1, light_), (rook, 0, 0, light_), (bishop, 5, 2, light_)):
        kind(b, *where(file, rank), 1.12, c)
    bishop(b, *where(4, 7), 1.18, dark_, crown=True)
    bishop(b, *where(4, 0), 1.18, light_, crown=True)
    knight(b, *where(5, 4), 1.1, dark_, -1)
    # a giant knight and a fallen tower, from a much older game
    knight(b, -4.0, 3.9, at(-4.0, 3.9) + .5, 4.1, STONE, 1)
    b.lathe(-4.0, 3.9, [(1.35, at(-4, 3.9) - .3, '#7D8C8A'), (1.3, at(-4, 3.9) + .25, STONE)], 18)
    b.lathe(4.1, 5.0, [(1.0, at(4.1, 5) - .3, STONE), (.8, at(4.1, 5) + .7, STONE), (.74, at(4.1, 5) + 2.5, PALE), (.98, at(4.1, 5) + 2.8, PALE), (.98, at(4.1, 5) + 3.1, STONE)], 18, bend=-.02)
    b.stones(4.1, 5.0, .8, at(4.1, 5) + .5, at(4.1, 5) + 2.4, STONE, 34, narrow=.06, sides=(170, 370))
    for a in (150, 200, 245, 340, 20):
        r = math.radians(a)
        b.box(3.95 + math.cos(r) * .84, 5 + math.sin(r) * .84, at(4.1, 5) + 3.1, .42, .3, .46, STONE, turn=a + 90)
    for x, y, zz, r in ((-4.6, 3.1, .35, .32), (-3.6, 2.9, .3, .26), (3.5, 4.3, .5, .3), (4.6, 4.3, .4, .36), (-3.3, 1.2, .12, .24), (3.3, 1.25, .1, .2)):
        b.leaves(x, y, at(x, y) + zz * .5, r, MOSS, count=30, size=.16, light='#B4CC8C')
    b.twisted(-2.7, 6.9, at(-2.7, 6.9), 1.35, BARK, LEAF, .08)
    b.twisted(1.4, 7.0, at(1.4, 7.0), 1.45, BARK, LEAF, -.05)
    b.twisted(4.55, 2.2, at(4.5, 2.2), .95, BARK, LEAF, .1, 4)
    mushrooms(b, -3.1, .5, at(-3.1, .5), 1.1)
    mushrooms(b, 3.7, .3, at(3.7, .3), .9)
    stones(b, at, ((-4.4, 1.0, .3), (2.6, .3, .18), (-1.9, .3, .16), (4.2, .9, .22)))
    return b, height, path([(0, 1.5), (0, .6), (.2, -.6), (.6, -1.8), (.7, -3.1)])


# --- the hollow tree ---

def scroll():
    """A written page, hanging on a thread."""
    b = Blocks(9)
    b.box(0, 0, -.42, .014, .014, .42, WOOD, pen=[])
    b.tube([(-.3, 0, -.46, .055), (.3, 0, -.46, .055)], '#E6D3A6', sides=8, count=2)
    b.box(0, 0, -1.02, .46, .02, .56, '#E9D7A8', glow=1)
    b.tube([(-.3, 0, -1.04, .055), (.3, 0, -1.04, .055)], '#E6D3A6', sides=8, count=2)
    for i in range(5):
        b.box(-.03 * (i % 2), -.014, -.60 - i * .085, .34 - .06 * (i % 2), .006, .026, '#7A6A5C', pen=[])
    return b


def hollow_tree():
    b, height = Blocks(41), rises(.5)
    at = level(height)
    x, y = 0, 3.4
    z = at(x, y)
    # two trunks that grew apart and together again
    for s in (-1, 1):
        b.tube([(s * 1.35, y, z - .35, .62), (s * 1.12, y, z + .5, .46), (s * 1.12, y, z + 1.5, .40), (s * .98, y, z + 2.5, .40), (s * .42, y, z + 3.45, .44), (s * .12, y, z + 4.3, .46), (s * .5, y, z + 5.2, .30), (s * 1.3, y, z + 6.0, .14)], BARK, sides=10, count=24, rough=.09, end='#6B6660')
        for ry, long, away in ((-.55, 1.5, 1.4), (-.9, 1.1, .5), (.3, 1.4, 1.2)):  # roots
            b.tube([(s * 1.3, y, z + .45, .34), (s * (1.3 + away * .5), y + ry, z + .22, .22), (s * (1.3 + away), y + ry * 2, z + .02, .12), (s * (1.3 + away * 1.4), y + ry * 2.4, z - .16, .04)], BARK, sides=7, count=8, rough=.08)
        for up, long, rise, r in ((2.7, 2.2, 1.1, .2), (3.7, 2.6, 1.5, .22), (4.6, 2.0, 1.7, .18)):  # branches
            b.tube([(s * .7, y, z + up, r), (s * (.7 + long * .45), y - .3, z + up + rise * .35, r * .75), (s * (.7 + long), y - .35, z + up + rise, r * .3)], BARK, sides=7, count=9, rough=.08)
        for up, w in ((.9, .46), (1.7, .41), (2.5, .41)):  # knots
            b.tube([(s * 1.13, y - w, z + up, .11), (s * 1.13, y - w - .05, z + up, .06)], '#5E564E', sides=9, count=2)
    # the light in the hollow
    b.lathe(0, y + .25, [(.02, z + .75, '#FFD982'), (.46, z + 1.05, '#FFE7A6'), (.68, z + 1.6, '#FFF0C4'), (.6, z + 2.2, '#FFE7A6'), (.3, z + 2.7, '#FFD982'), (.02, z + 2.95, '#FFD982')], 16, glow=1)
    b.spot('scroll', 0, y - .5, z + 2.95)
    for px, py, up in ((-2.45, -.35, 3.35), (2.5, -.35, 3.4), (-3.25, -.4, 4.55), (3.3, -.4, 4.6), (-1.6, -.4, 3.9), (1.65, -.4, 4.1)):
        b.spot('scroll', px, y + py, z + up)
    for dx, dy, dz, r in ((-3.1, 0, 5.0, 1.05), (3.1, .1, 5.1, 1.05), (-2.1, -.3, 5.9, 1.2), (2.2, -.2, 6.0, 1.2), (-.95, -.4, 5.6, 1.0), (1.0, -.4, 5.7, 1.0), (0, 0, 6.6, 1.35), (-1.2, .3, 6.9, 1.05), (1.25, .3, 6.95, 1.05), (-3.7, .2, 4.4, .72), (3.75, .2, 4.5, .72)):
        b.leaves(x + dx, y + dy, z + dz, r, LEAF, count=110, size=.27, light=LIT)
    b.twisted(-4.4, 5.6, at(-4.4, 5.6), 1.15, BARK, LEAF, .1)
    b.twisted(4.4, 5.8, at(4.4, 5.8), 1.2, BARK, LEAF, -.1)
    for px, py, k in ((-1.9, 1.5, 1.4), (1.7, 1.3, 1.2), (-.7, 2.5, 1.0), (.75, 2.45, 1.1), (3.0, 1.6, 1.3), (-3.2, 1.9, 1.2)):
        mushrooms(b, px, py, at(px, py), k)
    for px, py in ((-1.2, .1), (1.3, -.1)):
        b.lamp_post(px, py, at(px, py), .95, WOOD)
    b.box(-2.7, .5, at(-2.7, .5) - .1, .8, .5, .32, STONE)  # a reading bench with loose pages
    for px, turn in ((-2.85, 12), (-2.55, -20)):
        b.box(px, .42, at(-2.7, .5) + .22, .26, .2, .012, '#FBEFCB', turn=turn)
    stones(b, at, ((-3.9, .7, .26), (3.8, .5, .3), (2.5, .2, .17), (-1.7, .5, .14)))
    return b, height, path([(0, 2.6), (0, 1.4), (-.1, .2), (.2, -1.3), (.5, -3.1)])


if __name__ == '__main__':
    out = start()
    for name, make, hanging in (('woods-beacon', beacon, None), ('woods-board', board, None), ('woods-tree', hollow_tree, {'scroll': scroll})):
        b, height, way = make()
        field = Blocks(3)
        land(field, EDGE, height, way(np.linspace(0, 1, 160)), (shows('#3F6355', OPEN), shows('#7F8F7C', OPEN), shows('#5C716A', OPEN)), wide=.42, steps=(46, 46))
        finish(name, b, field, hanging={k: v() for k, v in (hanging or {}).items()})
        for thing in list(bpy.data.objects):
            bpy.data.objects.remove(thing)
