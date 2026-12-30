"""The castle at sunset: great hall with the tall windows, keep, gatehouse, round towers, and cottages at its foot."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

STONE, PALE, SHADE, ROOF, WOOD = '#D9BA9E', '#EBD5B8', '#A98A7E', '#A3423A', '#6B4038'
GRASS, MEADOW, PATH, ROCK, PINE = '#84647C', '#A87C80', '#B8937F', '#8F7484', '#56456A'
SIZE = .84  # of the whole castle in the game


def ground(x, y):
    """The castle hill: flat on top, steep in front, fading out to the plain around it."""
    side = smooth(10.5, 6.8, np.abs(x + .2)) * smooth(2.2, 5.0, y - .25 * np.sin(x * .9)) * smooth(17, 13.5, y)
    lumps = .10 * np.sin(x * 1.3 + y) + .08 * np.sin(x * .6 - y * 1.7)
    return 1.9 * side + lumps * smooth(14, 9, np.abs(x)) * smooth(-3, 0, y)


def way(t):
    """The path from the gate down to the meadow, t from 0 to 1."""
    p = spline([(1.4, 4.9), (1.35, 3.6), (.4, 2.5), (-1.4, 1.5), (-3.6, .5), (-5.2, -.9), (-5.9, -2.4), (-6.0, -3.6)], 80)
    return np.array([np.interp(t * 79, range(80), p[:, i]) for i in range(2)]).T


def land(b):
    xs, ys = np.linspace(-13.5, 13.5, 82), np.linspace(-3.4, 16.5, 58)
    x, y = np.meshgrid(xs, ys, indexing='ij')
    path = way(np.linspace(0, 1, 160))
    near = np.min(np.hypot(x[..., None] - path[:, 0], y[..., None] - path[:, 1]), -1)
    z = ground(x, y) - .05 * smooth(.75, .3, near)
    verts = np.stack([x, y, z], -1).reshape(-1, 3)
    n = len(ys)
    faces = [(k, k + n, k + n + 1, k + 1) for i in range(len(xs) - 1) for k in range(i * n, i * n + n - 1)]
    steep = np.hypot(*np.gradient(z, xs[1] - xs[0], ys[1] - ys[0]))
    spots = noise3(np.stack([x * .9, y * .9, z * 0], -1).reshape(-1, 3)).reshape(x.shape)
    rim = smooth(13.4, 11.5, np.abs(x)) * np.maximum(smooth(-3.3, -2.0, y), smooth(.9, .5, near)) * smooth(16.4, 14.5, y)  # plain at the edge, where the open land goes on
    c = mix(np.broadcast_to(rgb(GRASS), (*x.shape, 3)), rgb(MEADOW), (.5 + .5 * spots) * rim)
    c = mix(c, rgb(ROCK), smooth(.55, .95, steep) * rim)
    c = mix(c, rgb(PATH), smooth(.60, .44, near + .10 * spots) * rim)
    b.add(verts, faces, c.reshape(-1, 3), vary=0, soft=True)


def tower(b, x, y, z, r, h, roof, bend=0, seed=0, windows=((-90, .55),), stones=26, flag=None):
    b.lathe(x, y, [(r * 1.18, z - .6, SHADE), (r * 1.06, z + .35, STONE), (r, z + h * .52, PALE), (r * 1.05, z + h * .52 + .05, PALE), (r * 1.05, z + h * .52 + .15, STONE), (r * .97, z + h * .52 + .2, STONE), (r * .96, z + h - .55, SHADE), (r * 1.17, z + h - .28, PALE), (r * 1.17, z + h - .06, STONE), (r * 1.1, z + h, STONE)], 22)
    b.stones(x, y, r * 1.03, z + .3, z + h * .5, STONE, stones, narrow=.04)
    b.stones(x, y, r * .97, z + h * .55, z + h - .7, STONE, stones // 2)
    for i in range(12):  # little arches under the top
        a = 2 * math.pi * i / 12
        b.box(x + math.cos(a) * r * 1.05, y + math.sin(a) * r * 1.05, z + h - .55, .1, .14, .28, PALE, turn=math.degrees(a) + 90)
    for angle, share in windows:
        a = math.radians(angle)
        out = r * (1.045 if share < .5 else .985)  # the lower part of a tower is wider
        b.window(x + math.cos(a) * out, y + math.sin(a) * out, z + h * share, r * .42, r * .95, turn=angle + 90)
    b.cone_roof(x, y, z + h - .02, r * 1.36, roof, ROOF, rows=round(roof * 3.3), bend=bend)
    if flag:
        b.spot('flag', x + bend * roof * roof, y, z + h + roof + .2, colour=flag, long=.62)


def hall(b, x, y, z, w, d, h, roof):
    b.box(x, y, z - .6, w + .16, d + .16, .85, SHADE)
    b.box(x, y, z, w, d, h, STONE)
    b.box(x, y, z + h - .42, w + .08, d + .1, .14, PALE)
    b.wall_stones(x - w / 2 + .2, x + w / 2 - .2, y - d / 2, z + .3, z + h - .4, STONE, 60)
    b.tile_roof(x, y, z + h, w, d, roof, ROOF)
    for i in range(3):  # the tall windows of the throne hall
        b.window(x + (i - 1) * w * .29, y - d / 2, z + .75, .78, h * .68, bars=2, deep=.1)
    for i in range(4):  # buttresses between them
        bx = x + (i - 1.5) * w * .29
        b.box(bx, y - d / 2 - .16, z - .5, .26, .42, h * .82, STONE, taper=.12)
        b.box(bx, y - d / 2 - .20, z + h * .76, .3, .5, .1, PALE)
    for i in (-1, 1):  # dormers
        dx = x + i * w * .22
        b.box(dx, y - d * .27, z + h + .25, .5, .55, .55, STONE)
        b.window(dx, y - d * .27 - .275, z + h + .36, .24, .4, bars=1)
        with b.at(dx, y - d * .27, 0, 90):
            b.tile_roof(0, 0, z + h + .8, .6, .56, .42, ROOF, over=.1, tile=.2)
    b.box(x + w * .36, y + .35, z + h + roof * .35, .42, .42, roof * 1.05, SHADE)
    b.box(x + w * .36, y + .35, z + h + roof * 1.4, .52, .52, .12, PALE)
    b.spot('smoke', x + w * .36, y + .35, z + h + roof * 1.5)


def keep(b, x, y, z):
    w, h = 2.7, 6.1
    b.box(x, y, z - .6, w + .5, w + .5, 1.1, SHADE, taper=.05)
    b.box(x, y, z, w, w, h, STONE, taper=.03)
    for low in (2.2, 4.42):
        b.box(x, y, z + low, w + .10, w + .10, .13, PALE)
    b.wall_stones(x - w / 2 + .15, x + w / 2 - .15, y - w / 2 + .03, z + .5, z + h - .5, STONE, 70)
    for sx in (-1, 1):  # corner strips
        b.box(x + sx * (w / 2 - .12), y - w / 2 - .01, z - .3, .34, .16, h + .1, PALE, vary=.03)
    for i in range(9):
        b.box(x - w / 2 + (i + .5) * w / 9, y - w / 2 - .08, z + h - .32, .13, .3, .34, PALE)
    b.box(x, y, z + h, w + .55, w + .55, .32, STONE)
    e = w / 2 + .2
    for ax, ay, bx, by in ((-e, -e, e, -e), (e, -e, e, e), (e, e, -e, e), (-e, e, -e, -e)):
        b.merlons(x + ax, y + ay, x + bx, y + by, z + h + .32, STONE, size=.27)
    b.window(x - .62, y - w / 2 + .02, z + 4.75, .42, .95)
    b.window(x + .62, y - w / 2 + .02, z + 4.75, .42, .95)
    b.window(x, y - w / 2 + .0, z + 1.4, .5, .85)
    b.spot('banner', x, y - w / 2 - .06, z + 4.3, wide=.85, long=1.6)
    b.box(x, y - w / 2 - .06, z + 4.28, 1.05, .07, .07, WOOD)
    # the top tower, with the highest roof of the kingdom
    b.lathe(x, y, [(1.02, z + h + .2, STONE), (.98, z + h + 1.75, SHADE), (1.18, z + h + 2.0, PALE), (1.18, z + h + 2.18, STONE)], 8, turn=.5)
    for angle in (-112.5, -67.5, -22.5, -157.5):
        a = math.radians(angle)
        b.window(x + math.cos(a) * .93, y + math.sin(a) * .93, z + h + .72, .34, .78, turn=angle + 90)
    b.cone_roof(x, y, z + h + 2.16, 1.42, 3.1, ROOF, rows=11, bend=.006)
    b.spot('flag', x + .006 * 9.6, y, z + h + 5.5, colour='#AE3F36', long=.95)
    with b.at(x + 1.2, y - 1.2, z + h - 1.2):  # a turret on the corner
        b.lathe(0, 0, [(.05, -.9, SHADE), (.42, -.1, STONE), (.42, 1.5, PALE), (.5, 1.6, PALE), (.5, 1.75, STONE)], 14)
        b.window(.0, -.41, .55, .2, .5)
        b.cone_roof(0, 0, 1.72, .62, 1.5, ROOF, rows=6)


def gatehouse(b, x, y, z):
    for side in (-1, 1):
        cx = x + side * 1.12
        b.lathe(cx, y, [(.74, z - .8, SHADE), (.64, z + .3, STONE), (.60, z + 2.5, SHADE), (.74, z + 2.75, PALE), (.74, z + 3.0, STONE)], 20)
        b.stones(cx, y, .64, z + .2, z + 2.2, STONE, 22, sides=(180, 360))
        b.ring_merlons(cx, y, .66, z + 3.0, STONE, 9, .22)
        b.window(cx, y - .60, z + 1.45, .17, .55, bars=0)
        b.spot('lamp', x + side * .56, y - .52, z + 1.15)
        b.box(x + side * .56, y - .5, z + 1.05, .12, .12, .2, '#FFD977', glow=1)
        b.box(x + side * .56, y - .5, z + 1.25, .17, .17, .05, '#4A2A2E')
    b.box(x, y + .15, z + 1.72, 1.6, .9, .95, STONE)
    b.merlons(x - .7, y - .26, x + .7, y - .26, z + 2.67, STONE)
    b.wall_stones(x - .55, x + .55, y - .30, z + 1.85, z + 2.45, STONE, 9)
    # the arch, the dark way in and the raised grille
    n, arc = 11, []
    for i in range(n):
        a = math.pi * i / (n - 1)
        arc.append((x - math.cos(a) * .52, z + 1.02 + math.sin(a) * .72))
    inside = [(x - .52, z - .2)] + arc + [(x + .52, z - .2)]
    b.add([(p, y + .25, q) for p, q in inside], [tuple(range(len(inside)))[::-1]], '#3A2433', vary=0)
    b.add([(x - .34, y + .24, z - .1), (x + .34, y + .24, z - .1), (x + .34, y + .24, z + .85), (x, y + .24, z + 1.2), (x - .34, y + .24, z + .85)], [(0, 1, 2, 3, 4)], '#F0A850', glow=.8, vary=0)
    for (p, q), (p2, q2) in zip(inside, inside[1:]):
        grow = lambda u, v: (x + (u - x) * 1.24, (v - z - 1.0) * 1.2 + z + 1.0 if v > z + 1.0 else v)
        a, c = grow(p, q), grow(p2, q2)
        b.add([(p, y - .36, q), (p2, y - .36, q2), (c[0], y - .36, c[1]), (a[0], y - .36, a[1]), (p, y + .3, q), (p2, y + .3, q2), (c[0], y - .2, c[1]), (a[0], y - .2, a[1])], [(0, 1, 2, 3)[::-1], (0, 4, 5, 1)[::-1], (3, 2, 6, 7)[::-1]], PALE, vary=.09)
    for i in range(5):
        b.box(x - .4 + i * .2, y - .05, z + 1.02, .045, .045, .62, '#4A2A2E')
    b.box(x, y - .05, z + 1.12, 1.0, .04, .05, '#4A2A2E')
    b.box(x, y - .05, z + 1.4, 1.0, .04, .05, '#4A2A2E')


def curtain(b, x0, y0, x1, y1, z, h, slits=2):
    long, turn = math.hypot(x1 - x0, y1 - y0), math.degrees(math.atan2(y1 - y0, x1 - x0))
    with b.at((x0 + x1) / 2, (y0 + y1) / 2, z, turn):
        b.box(0, 0, -.8, long, .62, 1.0, SHADE)
        b.box(0, 0, 0, long, .5, h, STONE)
        b.box(0, 0, h - .2, long, .62, .2, PALE)
        b.merlons(-long / 2, -.23, long / 2, -.23, h, STONE)
        b.wall_stones(-long / 2 + .1, long / 2 - .1, -.25, .15, h - .3, STONE, round(long * 8))
        for i in range(slits):
            b.box((i + 1) / (slits + 1) * long - long / 2, -.25, h * .42, .07, .03, .42, '#4A2A2E')


def cottage(b, x, y, turn=0, size=1, roof='#B5553F'):
    with b.at(x, y, float(ground(np.array(x), np.array(y))) - .05, turn, size):
        b.box(0, 0, -.2, 1.55, 1.15, .45, ROCK)
        b.box(0, 0, .2, 1.45, 1.05, .8, '#EAD2B0')
        for px in (-.7, -.24, .24, .7):
            b.box(px, -.53, .2, .08, .05, .82, WOOD)
        for pz in (.2, .92):
            b.box(0, -.53, pz, 1.5, .06, .08, WOOD)
        b.box(-.47, -.54, .2, .3, .05, .55, '#4A2A2E')
        b.box(.47, -.53, .5, .26, .03, .28, '#FFD977', glow=1)
        b.box(.0, -.53, .5, .2, .03, .28, '#FFD977', glow=1)
        b.tile_roof(0, 0, 1.0, 1.5, 1.1, .85, roof, over=.16, ends='#EAD2B0', tile=.2)
        b.box(.42, .2, 1.35, .22, .22, .75, ROCK)
        b.spot('smoke', .42, .2, 2.15)


def fence(b, points):
    p = spline(points, len(points) * 4)
    at = lambda q: float(ground(np.array(q[0]), np.array(q[1])))
    for q, r in zip(p, p[1:]):
        turn, long = math.degrees(math.atan2(r[1] - q[1], r[0] - q[0])), math.hypot(*(r - q))
        b.box(*q, at(q) - .1, .08, .08, .5, WOOD, turn=turn)
        for up in (.16, .32):
            m = (q + r) / 2
            b.box(*m, (at(q) + at(r)) / 2 + up, long, .035, .06, '#7E5040', turn=turn)


def props(b):
    at = lambda x, y: float(ground(np.array(float(x)), np.array(float(y))))
    for x, y, turn in ((-7.7, 1.9, 20), (-8.2, 1.5, -35), (8.0, 2.4, 10), (11.6, 2.6, -20)):  # hay
        with b.at(x, y, at(x, y), turn):
            b.box(0, 0, 0, .62, .42, .36, '#E0B565')
            for px in (-.18, .18):
                b.box(px, 0, -.01, .04, .44, .39, '#B98A45')
    with b.at(-9.7, 1.2, at(-9.7, 1.2)):  # a well
        b.lathe(0, 0, [(.42, 0, ROCK), (.42, .42, PALE), (.3, .42, '#3A2F48'), (.3, .2, '#3A2F48')], 12)
        for px in (-.4, .4):
            b.box(px, 0, .3, .07, .07, .85, WOOD)
        b.tile_roof(0, 0, 1.12, .8, .7, .34, '#B5553F', over=.08, tile=.18)
    for x, y in ((-10.0, 3.2), (-10.25, 3.05), (9.9, 2.6)):  # barrels
        b.lathe(x, y, [(.13, at(x, y), WOOD), (.17, at(x, y) + .17, WOOD), (.13, at(x, y) + .36, '#7E5040')], 10)
    fence(b, [(-12.8, 1.6), (-11.5, .9), (-10.6, .7), (-9.0, .9)])
    fence(b, [(7.2, 1.4), (8.8, 1.1), (10.6, 1.4), (12.6, 1.2)])
    for t in np.linspace(.02, .30, 9):  # steps up to the gate
        (x, y), (x2, y2) = way(t), way(t + .01)
        turn = math.degrees(math.atan2(y2 - y, x2 - x)) + 90
        b.box(x, y, at(x, y) - .12, 1.0, .2, .17, PALE, turn=turn, vary=.08)


def build():
    b = Blocks(7)
    z = 1.9
    props(b)
    # behind
    tower(b, -3.7, 10.2, z, .78, 7.6, 2.9, bend=-.008, windows=((-90, .80), (-90, .38)), flag='#E6A23C')
    tower(b, 4.5, 9.8, z, .82, 6.3, 2.7, bend=.01, windows=((-90, .80), (-90, .5)), flag='#AE3F36')
    b.box(3.2, 8.3, z, 3.4, 2.4, 2.5, STONE)
    b.wall_stones(1.8, 4.7, 7.1, z + .8, z + 2.2, STONE, 24)
    b.tile_roof(3.2, 8.3, z + 2.5, 3.4, 2.4, 1.5, ROOF)
    b.window(2.9, 7.1, z + 1.35, .4, .8)
    b.window(3.9, 7.1, z + 1.35, .4, .8)
    b.box(4.2, 8.0, z + 3.2, .4, .4, 1.5, SHADE)
    b.box(4.2, 8.0, z + 4.7, .5, .5, .12, PALE)
    b.spot('smoke', 4.2, 8.0, z + 4.9)
    # middle
    keep(b, .7, 8.4, z)
    hall(b, -3.6, 7.6, z, 5.0, 2.9, 3.3, 2.3)
    tower(b, -6.6, 6.5, z, 1.0, 4.9, 3.1, bend=.006, windows=((-90, .70), (-118, .30), (-60, .34)), flag='#AE3F36')
    tower(b, 6.9, 6.7, z, .95, 4.3, 2.8, bend=-.008, windows=((-90, .66), (-70, .28)), flag='#E6A23C')
    # front
    gatehouse(b, 1.4, 5.2, z)
    curtain(b, -6.0, 5.6, -.35, 5.15, z - .1, 1.25, slits=4)
    curtain(b, 3.15, 5.2, 6.3, 6.1, z - .1, 1.95, slits=2)
    # at the foot of the hill
    for x, y, turn, size, roof in ((-9.0, 3.4, 12, 1.0, '#B5553F'), (-10.6, 5.2, -14, .95, '#A2483C'), (-11.4, 2.4, 20, .9, '#C26A48'), (9.3, 3.6, -16, 1.0, '#B5553F'), (11.0, 5.4, 10, .9, '#A2483C')):
        cottage(b, x, y, turn, size, roof)
    at = lambda x, y: float(ground(np.array(float(x)), np.array(float(y))))
    for x, y, k in ((-8.2, 6.4, 1.3), (-9.0, 8.4, 1.7), (-10.2, 7.6, 1.4), (-12.2, 6.6, 1.6), (-12.8, 4.2, 1.2), (8.5, 6.4, 1.3), (9.6, 7.8, 1.7), (10.8, 8.4, 1.5), (12.4, 6.8, 1.6), (12.9, 3.4, 1.1), (-7.6, 11.5, 1.6), (7.4, 11.6, 1.7), (-5.6, 12.6, 1.4), (1.8, 13.4, 1.5), (-1.4, 13.0, 1.7), (5.4, 13.2, 1.4), (7.6, 2.0, .9), (-6.4, 2.2, .8), (8.4, 1.2, .7), (-13.0, 9.4, 1.5), (13.0, 9.8, 1.7)):
        b.pine(x, y, at(x, y), k)
    for x, y, r in ((-8.0, 4.2, .5), (-7.1, 3.5, .36), (3.5, 3.6, .42), (4.4, 3.2, .3), (5.8, 3.9, .55), (7.6, 4.4, .5), (-3.2, 3.9, .4), (-4.6, 3.6, .5), (-2.2, 3.2, .24), (6.8, 2.6, .28), (0.1, 3.9, .26)):  # rocks in the slope
        b.blob(x, y, at(x, y) + r * .15, r, ROCK, flat=.72, rough=.2, detail=1)
    for x, y, r, c in ((-5.4, 4.6, .34, '#7A5468'), (-2.6, 4.4, .28, '#8A5B66'), (4.1, 4.4, .32, '#7A5468'), (5.0, 4.8, .26, '#94646C'), (-8.4, 2.6, .3, '#7A5468'), (10.1, 2.6, .34, '#8A5B66'), (2.9, 3.9, .22, '#94646C'), (6.3, 1.4, .26, '#7A5468'), (-5.4, .2, .22, '#8A5B66')):
        b.blob(x, y, at(x, y) + r * .4, r, c, flat=.8, rough=.16)
    path = way(np.linspace(.12, .95, 9))
    for i, (x, y) in enumerate(path):  # posts with lamps along the path
        side = .62 if i % 2 else -.55
        px, py = x + side * .3, y + side
        pz = at(px, py)
        b.box(px, py, pz - .1, .07, .07, .72, WOOD)
        if i % 2 == 0:
            b.box(px, py, pz + .62, .13, .13, .17, '#FFD977', glow=1)
            b.box(px, py, pz + .79, .18, .18, .05, '#4A2A2E')
            b.spot('lamp', px, py, pz + .7)
    return b


if __name__ == '__main__':
    out = start()
    b, meadow = build(), Blocks(3)
    land(meadow)
    castle, field, skin = refine(b.mesh('castle'), 1.1), meadow.mesh('land'), plain_material()
    for thing in (castle, field):
        thing.data.materials.append(skin)
        print(thing.name, 'TRIANGLES', sum(len(p.vertices) - 2 for p in thing.data.polygons), 'POINTS', len(thing.data.vertices))
        shade(thing)
    spots = [{**s, 'at': [round(v * SIZE, 3) for v in (s['at'][0], s['at'][2], -s['at'][1])]} for s in b.spots]
    write_model('castle', {'castle': solid(castle, SIZE), 'pen': pen_lines(b, SIZE), 'land': solid(field, SIZE), 'shadow': b.shadow(SIZE)}, spots=spots)
    print('LINES', len(b.lines))
    for thing in (castle, field):
        thing.scale = (SIZE,) * 3
    if out:
        light(sun=(-.80, -.55, .46), sun_colour='#FFC68C', strength=4.4, sky='#B58CC0', sky_strength=.8)
        look(out + '/castle-game.png', (0, -20, 3.6), (0, 0, 3.6), lens=36 * 20 / 19.2, size=(1200, 600), samples=32)
        look(out + '/castle-near.png', (-5, -11, 5.2), (-.4, 7, 4.4), lens=34, size=(1200, 720), samples=32)
