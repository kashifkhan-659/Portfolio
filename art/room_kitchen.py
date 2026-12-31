"""The walk through the castle: throne hall, corridor and kitchen, 3,480 units long. Also the small hooded traveller and the cat."""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *

WALL, PALE, SHADE, RED, GOLD, WOOD, DARK = '#D9B79A', '#EBD5B8', '#B98E80', '#9C3A34', '#E6A23C', '#8A5A3A', '#5C3A2E'
BRICK, COPPER, IRON = '#A9654F', '#D9834A', '#3B3444'
GLASS = ['#C9763C', '#B8432F', '#7E9B5E', '#E6A23C', '#7C5573', '#4F8F88', '#D08A62', '#9C3A34']
JAR = (1936, 70, 152, 150, 170, 184)
JARS = 15  # one for each skill; the build checks this
BACK_Y = 1.7  # where the wall stands


def flame(b, x, y, z, s, colours=('#E2502E', '#F59A3C', '#FFE79A')):
    for i, c in enumerate(colours):
        k = s * (1 - .27 * i)
        ring = [(k * w, 2.3 * k * h) for w, h in ((.30, 0), (.48, .10), (.52, .22), (.44, .40), (.28, .62), (.12, .82), (.01, 1.0))]
        with b.at(x, y - .52 * (s - k) - .05 * i, z + .02 * i):  # each smaller flame stands in front
            b.lathe(0, 0, [(r, q, c) for r, q in ring], 18, bend=.05, glow=1, pen=[])


if __name__ == '__main__':
    studio = Studio('kitchen', floor=668, eye=3.0, distance=40, middle=1740)
    P = studio.place
    b, r = Blocks(31), np.random.default_rng(6)
    left, mid1, mid2, right = (P(x, 640, BACK_Y)[0] for x in (-900, 1000, 1840, 4300))
    top, y = 13.5, BACK_Y

    # --- throne hall ---
    windows = [P(x, 0, y)[0] for x in (-300, 220, 740)]
    arched_wall(b, y, .8, windows, .82, P(0, 466, y)[1], P(0, 150, y)[1], 1.35, top, (left, mid1), WALL, PALE, stones=.27)
    for x in windows:
        lattice(b, x, y + .35, .82, P(0, 466, y)[1], P(0, 60, y)[1], bars=2, rows=4, thick=.06)
    b.box((left + mid1) / 2, y - .06, 0, mid1 - left, .14, .28, SHADE)
    for sx in (-40, 482, 960):
        x = P(sx, 0, y - .2)[0]
        if sx != 482:
            b.lathe(x, y - .15, [(.30, 0, SHADE), (.27, .2, PALE), (.22, .3, WALL), (.20, 8.2, PALE), (.30, 8.4, PALE)], 20)
    b.box((left + mid1) / 2, y - .15, 8.4, mid1 - left, .7, .3, PALE)
    # --- corridor: rough stone, a round window, two torches ---
    b.box((mid1 + mid2) / 2, y + .4, 0, mid2 - mid1, .8, top, '#A98E86', vary=0)
    for j in range(30):
        for i in range(-1, 14):
            x = mid1 + (i + .5 * (j % 2)) * .74
            if x < mid1 or x + .7 > mid2:
                continue
            cx, cz = P(1420, 250, y)
            if math.hypot(x + .35 - cx, .23 + j * .45 - cz) < 1.32:
                continue
            b.box(x + .36, y - .03, .02 + j * .45, .70 - r.uniform(0, .05), .10, .41, rgb('#A98E86') * r.uniform(.78, 1.06), vary=.03)
    cx, cz = P(1420, 250, y)
    b.tube([(cx, y + .05, cz, 1.16), (cx, y - .20, cz, 1.16)], '#8A6C66', sides=36, count=2, pen=[])
    b.disc(cx, y - .205, cz, .92, '#F2B878', 40, glow=1)
    b.plate([(cx - .90, cz - .25), (cx - .5, cz - .05), (cx, cz - .22), (cx + .45, cz + .02), (cx + .9, cz - .2), (cx + .75, cz - .52), (cx + .45, cz - .78), (cx, cz - .91), (cx - .45, cz - .78), (cx - .75, cz - .52)][::-1][::-1], y - .22, .01, '#B7677A', glow=1, vary=0)
    b.disc(cx - .22, y - .215, cz + .18, .24, '#FFF3CF', 24, glow=1)
    for a in (0, 90):
        dx, dz = (.95, 0) if a == 0 else (0, .95)
        b.beam((cx - dx, y - .25, cz - dz), (cx + dx, y - .25, cz + dz), '#5E4644', .08)
    torches = []
    for sx in (1210, 1640):
        x, z = P(sx, 262, y - .5)
        b.beam((x, y - .1, z - .75), (x, y - .5, z - .15), IRON, .09)
        b.lathe(x, y - .5, [(.05, z - .8, WOOD), (.08, z - .1, WOOD), (.19, z - .02, IRON), (.21, z + .12, IRON)], 14)
        torches.append((x, y - .5, z + .10))
    # --- kitchen: brick, beams and shelves ---
    b.box((mid2 + right) / 2, y + .4, 0, right - mid2, .8, top, BRICK, vary=0)
    for j in range(44):
        for i in range(int((right - mid2) / .62) + 1):
            x = mid2 + (i + .5 * (j % 2)) * .62
            b.box(x + .3, y - .02, .02 + j * .31, .585, .09, .275, rgb(BRICK) * r.uniform(.72, 1.12), vary=.03)
    for sx in (2193, 2773, 3353, 3933):
        x = P(sx, 0, 0)[0]
        b.box(x, 0, 7.5, .34, 7, .42, DARK)
    b.box((mid2 + right) / 2, y - .25, 7.1, right - mid2, .4, .4, DARK)
    for row in range(3):
        a, z = P(1912, JAR[1] + 150 + row * JAR[5], y - .55)
        e = P(2792, 0, y - .55)[0]
        b.box((a + e) / 2, y - .42, z - .17, e - a, .85, .17, WOOD, vary=.04)
        for i in range(5):
            b.beam((a + .5 + i * (e - a - 1) / 4, y - .7, z - .16), (a + .5 + i * (e - a - 1) / 4, y - .06, z - .62), DARK, .09)
    for sx in (1905, 2797):
        x = P(sx, 0, y - .5)[0]
        b.box(x, y - .42, 0, .17, .9, P(0, 30, y - .5)[1], DARK)
    x0, z0 = P(1905, 34, y - .5)
    b.box((x0 + P(2797, 0, y - .5)[0]) / 2, y - .42, z0, P(2797, 0, y - .5)[0] - x0 + .4, 1.0, .16, WOOD)
    jars, shells = Blocks(32), Blocks(33)
    for i in range(JARS):
        if i in (7, 8):  # one jar in the middle, whose outline serves for all
            one = (len(jars.faces), len(shells.faces)) if i == 7 else (*one, len(jars.faces), len(shells.faces))
        x, z = P(JAR[0] + (i % 5) * JAR[4] + 76, JAR[1] + (i // 5) * JAR[5] + 150, y - .5)
        c = GLASS[(i * 3 + i // 5 * 4) % len(GLASS)]
        jars.lathe(x, y - .5, [(.50, z + .06, c), (.57, z + .12, c), (.57, z + .92, c), (.50, z + .98, c)], 26, vary=0)
        jars.lathe(x, y - .5, [(.42, z + 1.26, '#8A5A3A'), (.45, z + 1.29, '#9A6644'), (.45, z + 1.42, '#9A6644'), (.40, z + 1.46, '#9A6644')], 24)
        shells.lathe(x, y - .5, [(.54, z + .01, '#FFF6E6'), (.62, z + .07, '#FFF6E6'), (.63, z + 1.0, '#FFF6E6'), (.55, z + 1.13, '#FFF6E6'), (.44, z + 1.20, '#FFF6E6'), (.44, z + 1.28, '#FFF6E6')], 30, vary=0)
    # the hearth with its pot
    hx, hz = P(3000, 640, y - .7)
    for s in (-1, 1):
        b.box(hx + s * 1.60, y - .45, 0, .56, 1.6, 4.35, '#A08C80', vary=0)
        for j in range(9):
            b.box(hx + s * 1.60, y - 1.27, .05 + j * .48, .5 - r.uniform(0, .05), .08, .43, rgb('#A08C80') * r.uniform(.82, 1.08), vary=.03)
    b.box(hx, y + .30, 0, 3.0, .2, 4.35, '#3A2A2A', vary=0)
    arch = [(hx + 1.36 * math.cos(math.pi * i / 16), 2.2 + 1.18 * math.sin(math.pi * i / 16)) for i in range(17)]
    b.plate([*arch[::-1], (hx + 1.36, 4.35), (hx - 1.36, 4.35)], y - 1.25, 1.5, '#A08C80', vary=0)
    for i in range(11):  # stones around the opening
        a = math.pi * (i + .5) / 11
        with b.at(hx + 1.52 * math.cos(a), y - 1.30, 2.2 + 1.34 * math.sin(a)):
            u, v = Vector((math.cos(a), 0, math.sin(a))) * .19, Vector((-math.sin(a), 0, math.cos(a))) * .185
            q = [tuple(-u - v * .9), tuple(u - v), tuple(u + v), tuple(-u + v * .9)]
            b.add([(p[0], -.08, p[2]) for p in q] + [(p[0], .1, p[2]) for p in q], [(0, 1, 2, 3), (4, 0, 3, 7), (1, 5, 6, 2), (0, 4, 5, 1), (3, 2, 6, 7)], '#C2AC9C', vary=.09)
    b.box(hx, y - .5, 4.35, 4.1, 1.95, .28, '#C2AC9C')
    b.box(hx, y - .1, 4.63, 3.1, 1.1, 9, '#97827A', taper=.12)
    b.box(hx, y - .7, 0, 2.7, 1.5, .10, '#6E5A54')
    for s, t in ((-1, .12), (1, -.1), (0, .3)):
        b.tube([(hx - .85, y - .75 + t, .24 + abs(s) * .06, .13), (hx + .85, y - .75 - t, .28 + (s == 0) * .16, .12)], '#5B4036', sides=12, count=2, pen=[])
    b.box(hx, y - .7, 3.05, .05, .05, 1.0, IRON)
    pot = [len(b.faces)]  # without its chain, which the arch hides
    b.tube([(hx - .74, y - .75, 1.98, .035), (hx - .4, y - .75, 2.62, .035), (hx, y - .75, 2.86, .035), (hx + .4, y - .75, 2.62, .035), (hx + .74, y - .75, 1.98, .035)], IRON, sides=8, count=16, pen=[])
    b.lathe(hx, y - .75, [(.30, .84, IRON), (.62, .98, IRON), (.86, 1.36, IRON), (.80, 1.80, IRON), (.74, 1.92, IRON), (.84, 1.98, '#5A5068'), (.84, 2.06, '#5A5068'), (.74, 2.06, IRON), (.72, 2.0, '#F0A040')], 32)
    for i, (dx, dy, c) in enumerate(((-.3, 0, '#D9603A'), (.15, -.25, '#8DAA5E'), (.36, .1, '#D9603A'), (-.05, .2, '#F6D48A'), (-.42, -.25, '#8DAA5E'))):
        b.blob(hx + dx, y - .75 + dy, 2.02, .10, c, detail=2)
    pot.append(len(b.faces))
    # copper pans above it
    pans = Blocks(34)
    for sx, k in ((2852, .32), (2938, .40), (3062, .42), (3150, .33)):
        x, z = P(sx, 110 + k * 90, y - 1.6)
        pans.tube([(x, y - 1.44, z, k * .86), (x, y - 1.60, z, k * .98), (x, y - 1.66, z, k)], COPPER, sides=34, count=8, pen=[])
        pans.tube([(x, y - 1.665, z, k * .86), (x, y - 1.60, z, k * .80), (x, y - 1.58, z, k * .80)], '#EFA06A', sides=34, count=3, pen=[])
        pans.tube([(x, y - 1.62, z + k * .95, .045), (x, y - 1.60, z + k + .55, .035), (x, y - 1.60, P(0, 40, y - 1.6)[1], .03)], IRON, sides=10, count=6, pen=[])
    b.box(hx, y - 1.6, P(0, 40, y - 1.6)[1], 4.0, .09, .09, IRON)
    # the tall mirror
    mx = P(3330, 0, y - .3)[0]
    low, high = P(0, 640, y - .3)[1], P(0, 214, y - .3)[1]
    gold = Blocks(35)
    n = 20
    curve = lambda half, rise: [(mx + half * math.cos(math.pi * i / n), high + rise * math.sin(math.pi * i / n)) for i in range(n + 1)]
    outer, inner = [(mx + 1.02, low), *curve(1.02, 1.36), (mx - 1.02, low)], [(mx + .80, low + .2), *curve(.80, 1.13), (mx - .80, low + .2)]
    m = len(outer)
    verts = [(px, y - .42, pz) for px, pz in outer] + [(px, y - .30, pz) for px, pz in inner] + [(px, y - .05, pz) for px, pz in outer] + [(px * .5 + qx * .5, y - .52, pz * .5 + qz * .5) for (px, pz), (qx, qz) in zip(outer, inner)]
    faces = [(3 * m + i, i, i + 1, 3 * m + i + 1)[::-1] for i in range(m - 1)] + [(m + i, 3 * m + i, 3 * m + i + 1, m + i + 1)[::-1] for i in range(m - 1)] + [(i, 2 * m + i, 2 * m + i + 1, i + 1)[::-1] for i in range(m - 1)]
    gold.add(verts, faces, GOLD, vary=0, pen=[])
    gold.box(mx, y - .28, low - .02, 2.1, .34, .24, GOLD, vary=0)
    gold.tube([(mx, y - .40, high + 1.40, .21), (mx, y - .58, high + 1.40, .17)], GOLD, sides=24, count=6, pen=[])
    gold.tube([(mx, y - .56, high + 1.40, .12), (mx, y - .64, high + 1.40, .09)], '#C9402E', sides=20, count=4, pen=[])
    for s in (-1, 1):  # leaves on the frame
        for i in range(5):
            a = math.pi / 2 - s * (.35 + i * .27)
            px, pz = mx + .95 * math.cos(a), high + 1.28 * math.sin(a)
            gold.blob(px, y - .5, pz, .085, '#F2BC5C', detail=2)
    looking = len(b.faces)
    b.plate([*inner[::-1]][::-1], y - .28, .02, '#5B5A8A', vary=0)
    looking = (looking, len(b.faces))
    # hanging herbs, onions and a small table
    for sx, c, k in ((2300, '#7FA05E', 1), (2560, '#9AAF62', .9), (3480, '#7FA05E', 1), (3560, '#B98AB0', .9), (3640, '#9AAF62', 1.05)):
        x = P(sx, 0, y - .9)[0]
        z = 7.05 if sx < 2700 else 6.4
        b.box(x, y - .9, z, .02, .02, .7, WOOD, pen=[])
        b.leaves(x, y - .9, z - .18 * k, .24 * k, c, flat=1.5, count=50, size=.13)
    tx = P(3640, 0, .7)[0]
    b.box(tx, .8, .92, 2.0, 1.0, .12, WOOD)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box(tx + sx * .86, .8 + sy * .38, 0, .13, .13, .92, DARK)
    for dx, k, c in ((-.55, .24, '#E8C27A'), (-.15, .20, '#E8C27A')):
        b.blob(tx + dx, .7, 1.04 + k * .5, k, c, flat=.62, rough=.05, detail=3)
    b.lathe(tx + .5, .75, [(.12, 1.04, '#7FB6A8'), (.2, 1.12, '#7FB6A8'), (.2, 1.36, '#7FB6A8'), (.10, 1.5, '#7FB6A8'), (.13, 1.58, '#7FB6A8')], 18)
    # --- floors ---
    slabs(b, -14, y, ['#8E6A80', '#7F5C74', '#86637A'], 1.1, left, mid1)
    slabs(b, -14, y, ['#8D746C', '#7E6660', '#96807A'], .95, mid1, mid2)
    planks(b, -14, y, ['#8A5A40', '#7C4E36', '#96654A'], .55, mid2, right)
    for w, c, z in ((1.25, GOLD, .015), (1.05, RED, .022), (.84, '#B4483E', .026)):
        b.box((left + P(980, 0, 0)[0]) / 2, -.25, 0, P(980, 0, 0)[0] - left - (1.25 - w), w, z, c, vary=0)
    # the stand with Raasta's scroll
    stand = [len(b.faces)]
    sx, _ = P(482, 0, .9)
    b.lathe(sx, .9, [(.42, 0, DARK), (.42, .07, DARK), (.30, .12, WOOD), (.09, .2, WOOD), (.08, 1.0, WOOD), (.2, 1.12, WOOD)], 22)
    b.box(sx, .9, 1.10, 1.6, .6, .12, WOOD)
    b.box(sx, .86, 1.24, 1.42, .04, .46, '#F3E7C8', vary=0)
    for s in (-1, 1):
        b.tube([(sx + s * .74, .84, 1.20, .11), (sx + s * .74, .84, 1.76, .11)], '#E3CD9B', sides=18, count=2, pen=[])
    b.tube([(sx, .84, 1.47, .15), (sx, .78, 1.47, .13)], '#B8432F', sides=20, count=2, pen=[])
    stand.append(len(b.faces))
    studio.put(b)
    studio.put(jars, 'jars', 'shine')
    glass = studio.put(shells, 'glass', 'shine')
    clear = material('clear', .06)
    main = next(k for k in clear.node_tree.nodes if k.type == 'BSDF_PRINCIPLED')
    main.inputs['Alpha'].default_value = .11
    glass.data.materials.clear()
    glass.data.materials.append(clear)
    round_off(glass, 50)
    round_off(studio.put(gold, 'gold', 'metal'), 40)
    round_off(studio.put(pans, 'pans', 'shine'), 40)
    # a banner between the windows
    from room_raasta import banner
    bx, bz = P(482, 20, y - .25)
    cloth = banner(bx, y - .25, bz, 3.3, .86, 1.2)
    cloth.data.materials.append(studio.skin('cloth'))
    # outside the windows
    studio.backdrop(50, [(-12, '#E58E5B'), (3, '#F09A5E'), (8, '#F7BE7C'), (16, '#F3C98B'), (40, '#C9B0C0')], (-90, -12, 40, 60))
    far = Blocks(5)
    for d, c, base, lump, seed in ((40, '#D98F74', 4.6, 1.6, 1), (26, '#B7677A', 3.2, 1.1, 4)):
        pts = [(-80 + i * 2.4, base + lump * math.sin(i * .55 + seed) + lump * .5 * math.sin(i * 1.33 + seed * 2)) for i in range(51)]
        far.plate([(-80, -9), (40, -9), *pts[::-1]], d, .1, c, vary=0, glow=1)
    studio.put(far, 'hills', 'sky').visible_shadow = False
    # light: sunset through the windows, torches, and the fire
    studio.sky('#C79AA8', .38)
    studio.sun((-.34, .84, .52), '#FFC27A', 8, 1)
    for sx, colour, power in ((400, '#FFD9B0', 620), (1420, '#FFCFA8', 320), (2350, '#FFC890', 640), (3200, '#FFC080', 460)):
        x = P(sx, 0)[0]
        studio.lamp((x, -8, 7.5), colour, power, 5, (x, 0, 2))
    for x, ty, z in torches:
        studio.lamp((x, ty - .35, z + .35), '#FF9A4A', 120, .15)
    studio.lamp((hx, y - 1.0, .8), '#FF8A3A', 260, .3)
    studio.lamp((hx, y - 2.2, 1.2), '#FFA050', 160, .5)
    # --- what moves: flames, pillars, the traveller and the cat ---
    fires = []
    for x, ty, z in torches:
        f = Blocks(7)
        flame(f, x, ty, z, .30)
        fires.append(studio.put(f, 'torch', 'sky', 60))
    f = Blocks(8)
    for dx, s in ((-.62, .40), (.60, .42), (-.26, .56), (.28, .60), (0, .50)):
        flame(f, hx + dx, y - 1.0 - .1 * s, .34, s)
    fires.append(studio.put(f, 'fire', 'sky', 60))
    pillars = []
    for sx in (1000, 1840):
        x = P(sx, 0, -1.2)[0]
        p = Blocks(9)
        p.box(x, -1.2, 0, 1.15, 1.0, .34, SHADE)
        p.box(x, -1.2, .34, .86, .8, 14, '#CDA991', vary=0)
        for j in range(26):
            p.box(x, -1.62, .38 + j * .54, .80 - r.uniform(0, .05), .06, .49, rgb('#CDA991') * r.uniform(.84, 1.06), vary=.03)
        pillars.append(studio.put(p, 'pillar'))
    at_x = P(2350, 0)[0]
    navy, dark = '#3E4E86', '#28325C'

    def cloak(p, n):
        c = mix(np.broadcast_to(rgb(navy), p.shape), rgb(dark), .8 * smooth(.1, -.7, n[:, 2]) + .35 * smooth(.6, 1, np.abs(np.sin(p[:, 0] * 10 + p[:, 2] * 2))) * (p[:, 2] < 1.2))
        return mix(c, rgb(GOLD), smooth(.05, .04, np.abs(p[:, 2] - .50 - .05 * np.sin(p[:, 0] * 8))))
    body = [
        clay('cloak', ((-.7, -.5, .3), (.7, .6, 1.7)), lambda c: (c.limb((-.05, .02, .74), (0, 0, 1.30), .36, .20, k=.05, flat=(1, 1.15, 1)), c.ball((-.12, .04, .55), (.38, .30, .20), k=.12), c.ball((0, 0, .22), (.9, .9, .25), k=.03, carve=True), c.limb((-.13, 0, 1.34), (.13, 0, 1.34), .13, .13, k=.1)), cloak, step=.02),
        clay('head', ((-.3, -.4, 1.4), (.5, .4, 2.2)), lambda c: (c.ball((.05, 0, 1.80), (.215, .21, .23), k=.05), c.ball((.265, -.02, 1.77), (.04, .035, .035), k=.03)), '#C98F6B', step=.018),
        clay('hood', ((-.6, -.6, 1.2), (.6, .6, 2.5)), lambda c: (c.ball((-.02, .01, 1.85), (.31, .30, .32), k=.04), c.limb((-.10, .02, 2.05), (-.30, .02, 2.24), .15, .05, k=.10), c.limb((0, 0, 1.58), (0, 0, 1.36), .20, .26, k=.10), c.ball((.30, -.10, 1.79), (.24, .24, .22), k=.04, carve=True)), lambda p, n: mix(np.broadcast_to(rgb(navy), p.shape), rgb(dark), .8 * smooth(.2, -.7, n[:, 2])), step=.02)]
    eyes = Blocks(1)
    for q in ((.17, -.185), (.235, .10)):
        eyes.blob(q[0], q[1], 1.83, .030, '#231A2A', flat=1.2, rough=0, detail=3)
    eyes.blob(.165, -.21, 1.842, .010, '#FFFFFF', rough=0, detail=2)
    eyes.tube([(.14, -.19, 1.715, .007), (.19, -.18, 1.700, .009), (.235, -.15, 1.715, .007)], '#7A2E2C', sides=6, count=7, pen=[])
    body.append(round_off(eyes.mesh('face')))
    clasp = Blocks(1)
    clasp.blob(.10, -.235, 1.36, .055, GOLD, rough=0, detail=3)
    body.append(round_off(clasp.mesh('clasp')))
    leg = lambda dy, tone: [clay('leg', ((-.3, -.4, -.05), (.4, .4, .9)), lambda c: (c.limb((0, dy, .14), (0, dy, .72), .085, .10, k=.02)), tone), clay('boot', ((-.3, -.5, -.05), (.5, .5, .5)), lambda c: (c.limb((0, dy, .10), (0, dy, .25), .098, .094, k=.03), c.ball((.07, dy, .066), (.17, .095, .072), k=.06), c.ball((0, 0, -.5), (2, 2, .5), k=.01, carve=True)), '#2B2233')]
    legs = [leg(.10, '#3A3350'), leg(-.10, '#4A3F5E')]
    for thing in [*body, *legs[0], *legs[1]]:
        thing.matrix_world = Matrix.Translation((at_x, 0, 0)) @ Matrix.Scale(1.12, 4)
        thing.data.materials.append(studio.skin('skin' if thing.name.startswith(('head', 'face')) else 'cloth'))
    kx = P(2726, 0, .4)[0]
    fur = lambda p, n: mix(np.broadcast_to(rgb('#3A3246'), p.shape), rgb('#5A4E68'), .8 * smooth(.3, .95, n[:, 2]))
    cat = [clay('cat', ((-1, -.7, -.1), (1, .7, .9)), lambda c: (c.ball((0, .05, .22), (.52, .34, .26), k=.05), c.ball((.42, -.12, .25), (.215, .20, .19), k=.10), c.limb((.33, -.13, .38), (.29, -.13, .52), .07, .012, k=.03), c.limb((.51, -.13, .38), (.55, -.13, .52), .07, .012, k=.03),
           c.tube([(-.46, .06, .16, .09), (-.60, -.20, .10, .08), (-.30, -.36, .08, .075), (.08, -.36, .08, .06)], k=.06, count=14), c.ball((.42, -.31, .19), (.09, .06, .06), k=.05)), fur, step=.018)]
    nap = Blocks(1)
    for s in (-1, 1):
        nap.tube([(.42 + s * .13, -.292, .262, .008), (.42 + s * .088, -.318, .288, .012), (.42 + s * .045, -.318, .262, .008)], '#F0E2C8', sides=6, count=7, pen=[])
    nap.blob(.42, -.372, .205, .020, '#E58A7A', rough=0, detail=2)
    cat.append(round_off(nap.mesh('nap')))
    for thing in cat:
        thing.matrix_world = Matrix.Translation((kx, .4, 0)) @ Matrix.Scale(1.15, 4)
        thing.data.materials.append(studio.skin('cloth' if thing.name.startswith('cat') else 'skin'))
    bpy.context.view_layer.update()
    for thing in [*fires, *pillars, *body, *legs[0], *legs[1], *cat]:
        thing.hide_render = True
    studio.places['traveller-at'], studio.places['jars'] = [2350, 668], [JARS]
    only = os.environ.get('ONLY')
    for i in range(3):
        if not only or only == f'back{i}' or only == 'back':
            studio.shoot(f'back-{i}', box=(-440 + i * 1456, -560, -440 + (i + 1) * 1456, 800), scale=1.25, samples=24, quality=74)
    if not only or only == 'people':
        for i, f in enumerate(fires):
            studio.shoot(('torch-0', 'torch-1', 'fire')[i], [f], scale=1.6, quality=84)
        for i, p in enumerate(pillars):
            sx = (1000, 1840)[i]
            studio.shoot(f'pillar-{i}', [p], box=(sx - 72, -560, sx + 72, 712), scale=1.25, quality=78)
        studio.shoot('traveller', body, scale=1.9, quality=84)
        studio.shoot('leg-back', legs[0], scale=1.9, quality=84)
        studio.shoot('leg-front', legs[1], scale=1.9, quality=84)
        studio.shoot('cat', cat, scale=1.8, quality=84)
    if not only or only == 'cuts':
        frame = gold.pick('frame', 0, len(gold.faces))
        for name, pieces in (('pot', [b.pick('pot', *pot)]), ('mirror', [frame, b.pick('looking glass', *looking)]), ('stand', [b.pick('stand', *stand)]), ('jar', [jars.pick('jar', one[0], one[2]), shells.pick('shell', one[1], one[3])])):
            studio.outline(name, pieces)
    studio.done()
