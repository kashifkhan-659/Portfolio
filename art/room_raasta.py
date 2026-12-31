"""The throne hall at sunset: tall windows, banners, and four heralds around the stand with Raasta's scroll."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *

WALL, PALE, SHADE, RED, GOLD, WOOD = '#D9B79A', '#EBD5B8', '#B98E80', '#9C3A34', '#E6A23C', '#6B4038'


def column(b, x, y, high):
    b.box(x, y, 0, 1.0, 1.0, .28, PALE)
    b.lathe(x, y, [(.44, .28, SHADE), (.40, .42, PALE), (.33, .52, WALL), (.31, high * .5, WALL), (.29, high - .4, PALE), (.36, high - .3, SHADE), (.46, high, PALE)], 24)
    for i in range(12):  # flutes
        a = 2 * math.pi * i / 12
        b.beam((x + math.cos(a) * .325, y + math.sin(a) * .325, .6), (x + math.cos(a) * .30, y + math.sin(a) * .30, high - .5), SHADE, .05)


def banner(x, y, top, long, wide, swing):
    """Cloth with a golden vine, hanging in soft folds."""
    n, m, verts, faces, c = 36, 110, [], [], []
    for j in range(m + 1):
        for i in range(n + 1):
            u, v = i / n - .5, j / m
            tip = .42 * wide * (1 - abs(u) * 2) if j == m else 0
            verts.append((x + u * wide, y + .06 * math.sin(u * 13 + swing) * (.25 + v) + .05 * math.sin(v * 7 + swing), top - v * long - (0 if j < m else tip) * 1))
            vine = .07 < v < .88 and (abs(u - .17 * math.sin(v * 15)) < .030 or min(math.hypot((u + s * .12) * wide, (v - q) * long) for q, s in ((.17, 1), (.38, -1), (.59, 1), (.80, -1))) < .075)
            edge = abs(u) > .44
            c.append(rgb(GOLD) if vine or edge else rgb(RED) * (1 - .22 * abs(math.sin(u * 13 + swing))))
    for j in range(m):
        for i in range(n):
            k = j * (n + 1) + i
            faces.append((k + n + 1, k + n + 2, k + 1, k))
    return round_off(add('banner', verts, faces, np.array(c)))


def trumpet(side, flag):
    """A golden horn with a small flag, held up from the hand. Built around the hand at x .66, z 1.32."""
    b = Blocks(3)
    b.tube([(side * .50, -.10, 1.40, .030), (side * .80, -.10, 1.43, .034), (side * 1.12, -.10, 1.455, .05), (side * 1.30, -.10, 1.47, .13), (side * 1.36, -.10, 1.475, .19)], GOLD, sides=16, count=20, end='#F2C15C', pen=[])
    b.tube([(side * .47, -.10, 1.397, .046), (side * .51, -.10, 1.40, .046)], '#C07F24', sides=12, count=2, pen=[])
    horn_ = round_off(b.mesh('horn'), 60)
    n, m, verts, faces, c = 8, 10, [], [], []
    for j in range(m + 1):
        for i in range(n + 1):
            u, v = i / n, j / m
            verts.append((side * (.66 + u * .42), -.10 + .035 * math.sin(u * 9 + v * 4), 1.40 - v * .46 - (.10 * (1 - abs(u - .5) * 2) * -1 if j == m else 0)))
            c.append(rgb(flag) * (1 - .2 * abs(math.sin(u * 9 + v * 4))))
    faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)]
    return horn_, round_off(add('flag', verts, faces, np.array(c)))


def scroll():
    b = Blocks(4)
    for s in (-1, 1):
        b.tube([(s * .82, -.02, 1.62, .11), (s * .82, -.02, 2.0, .11)], '#E3CD9B', sides=16, count=2, pen=[])
        for z in (1.56, 2.03):
            b.lathe(s * .82, -.02, [(.07, z, WOOD), (.07, z + .05, WOOD)], 12, pen=[])
    return b


if __name__ == '__main__':
    studio = Studio('raasta', floor=706, eye=2.5, distance=13)
    b = Blocks(11)
    windows = [-6.6, -3.3, 0, 3.3, 6.6]
    wide = [w * 1.33 for w in windows]  # the wall stands further back
    arched_wall(b, 4.6, .9, wide, 1.02, 1.5, 6.4, 1.75, 17, (-17, 17), WALL, PALE, stones=.27)
    for x in wide:
        lattice(b, x, 5.0, 1.02, 1.5, 8.0, bars=2, rows=5, thick=.07)
    for x in (*[(p + q) / 2 for p, q in zip(wide, wide[1:])], wide[0] - 2.2, wide[-1] + 2.2):
        column(b, x, 3.9, 10.5)
    b.box(0, 3.9, 10.5, 34, 1.1, .5, PALE)
    b.box(0, 3.95, 11.0, 34, 1.2, .3, SHADE)
    for i in range(9):  # beams of the ceiling
        b.box(-13.2 + i * 3.3, 0, 13.0, .5, 10, .7, WOOD)
    b.box(0, 4.55, 0, 34, .2, .34, SHADE)
    slabs(b, -7, 4.7, ['#8E6A80', '#7F5C74', '#86637A'], 1.25)
    # the carpet
    for w, c, z in ((2.3, GOLD, .012), (2.06, RED, .018), (1.7, '#B4483E', .022)):
        b.box(0, -1.2, 0, w, 11.4, z, c, vary=0)
    for i in range(20):
        for s in (-1, 1):
            b.box(s * .94, -6.6 + i * .57, 0, .10, .22, .027, GOLD, turn=45, pen=[])
    # the stand, a thing of its own
    table = Blocks(12)
    table.lathe(0, 0, [(.62, 0, WOOD), (.62, .08, WOOD), (.5, .10, '#8F5A4A'), (.46, .17, '#8F5A4A'), (.12, .24, '#8F5A4A'), (.10, .5, WOOD), (.15, .62, '#8F5A4A'), (.09, .74, WOOD), (.09, 1.24, WOOD), (.22, 1.38, '#8F5A4A')], 24)
    table.box(0, 0, 1.40, 1.75, .62, .1, '#8F5A4A')
    table.box(0, -.30, 1.44, 1.75, .06, .12, WOOD)
    studio.put(b)
    table = studio.put(table, 'stand')
    for i, x in enumerate((*[(p + q) / 2 for p, q in zip(wide, wide[1:])], wide[0] - 2.2, wide[-1] + 2.2)):
        cloth = banner(x, 3.42, 8.9, 3.6, .95, i * 1.7)
        cloth.data.materials.append(studio.skin('cloth'))
        rod = Blocks(2)
        rod.tube([(x - .62, 3.42, 8.93, .045), (x + .62, 3.42, 8.93, .045)], GOLD, sides=10, count=2, pen=[])
        studio.put(rod, 'rod', 'metal')
    # outside
    studio.backdrop(60, [(-12, '#E58E5B'), (2, '#F09A5E'), (9, '#F7BE7C'), (18, '#F3C98B'), (40, '#C9B0C0')], (-70, -12, 70, 60))
    far = Blocks(5)
    for y, c, base, lump, seed in ((44, '#D98F74', 5.2, 2.2, 1), (30, '#B7677A', 3.4, 1.6, 4), (20, '#8C5872', 2.0, .9, 8)):
        pts = [(-60 + i * 2.4, base + lump * math.sin(i * .55 + seed) + lump * .5 * math.sin(i * 1.33 + seed * 2)) for i in range(51)]
        far.plate([(-60, -9), (60, -9), *pts[::-1]], y, .1, c, vary=0, glow=1)
    hills = studio.put(far, 'hills', 'sky')
    hills.visible_shadow = False
    sun = Blocks(6)
    sun.disc(4.2, 55, 13.5, 3.0, '#FFF3CF', 40, glow=1)
    studio.put(sun, 'sun disc', 'glow').visible_shadow = False
    # light
    studio.sky('#C79AA8', .55)
    studio.sun((.30, .86, .52), '#FFC27A', 9, 1)
    studio.lamp((-3, -8, 9), '#FFD9B0', 700, 6, (0, 0, 1.2))
    studio.lamp((6, -6, 4), '#D9A0C0', 260, 4, (0, 0, 1.4))
    # the heralds
    looks = [
        {'skin': '#C98F6B', 'shape': 'short', 'top': '#8A5F80', 'shade': '#5E4058', 'legs': '#3A3350', 'hat': cap('#6B4866', feather='#EFE3C6')},
        {'skin': '#8D5A3C', 'shape': 'long', 'top': '#A8403A', 'shade': '#6E2626', 'legs': '#3A3350', 'hat': cap('#7F2C2B', feather='#EFE3C6')},
        {'skin': '#E0AE86', 'shape': 'bun', 'top': '#48706C', 'shade': '#2E4A4A', 'legs': '#3A3350', 'hat': cap('#334A4A', feather='#EFE3C6')},
        {'skin': '#B07A55', 'shape': 'short', 'top': '#44568C', 'shade': '#2A3456', 'legs': '#3A3350', 'hat': cap('#2A3456', feather='#EFE3C6')},
    ]
    people = []
    for i, (x, look) in enumerate(zip((-3.8, -2.0, 2.0, 3.8), looks)):
        side = 1 if i < 2 else -1
        body, (one, other), spin = figure(studio, x, look, yaw=side * 16, k=1.06, arms=[
            [(side * .22, 0, 1.36), (side * .44, -.06, 1.12), (side * .66, -.10, 1.34)],
            [(-side * .22, 0, 1.36), (-side * .36, -.02, 1.06), (-side * .24, -.22, .92)]])
        horn_, flag = trumpet(side, (RED, GOLD, RED, GOLD)[i])
        horn_.data.materials.append(studio.skin('metal'))
        flag.data.materials.append(studio.skin('cloth'))
        horn_.matrix_world = flag.matrix_world = spin
        people.append((body + other, [*one, horn_, flag]))
        sx, sy = studio.spot(spin @ Vector((side * .22, 0, 1.36)))
        studio.places[f'shoulder-{i}'] = [round(sx, 1), round(sy, 1)]
    page = studio.put(scroll(), 'scroll', 'matt', 40)
    sheet = Blocks(7)
    sheet.box(0, -.02, 1.63, 1.62, .03, .36, '#F3E7C8', vary=0)
    seal = Blocks(8)
    seal.tube([(0, -.045, 1.81, .17), (0, -.09, 1.81, .16)], '#B8432F', sides=22, count=2, pen=[])
    seal.tube([(0, -.09, 1.81, .11), (0, -.10, 1.81, .10)], '#D2604F', sides=22, count=2, pen=[])
    scroll_things = [page, studio.put(sheet, 'sheet'), studio.put(seal, 'seal', 'shine')]
    moving = [*sum((p for pair in people for p in pair), []), *scroll_things]
    for thing in moving:  # the background is empty
        thing.hide_render = True
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=74)
    if not only or only == 'people':
        table.hide_render = True  # the inner trumpets are lowered right into it
        for i, (body, limb) in enumerate(people):
            studio.shoot(f'body-{i}', body, scale=1.7, quality=84)
            studio.shoot(f'arm-{i}', limb, scale=1.7, quality=84)
        studio.shoot('scroll', scroll_things, scale=1.7, quality=84)
    studio.done()
