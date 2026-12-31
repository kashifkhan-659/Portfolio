"""Pines, clouds, rocks, grass and the cliff where the flight begins."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

WHITE = '#FFFFFF'  # these take their colour from the light and mood of the place they stand in


def cloud(name, puffs, faces):
    """Balls melted together with a flat underside. The shade is painted from white on top to grey below."""
    r = max(x + s for x, _, _, s in puffs) + .4
    c = Clay((-r, -r * .7, -.7), (r, r * .7, max(z + s for _, _, z, s in puffs) + .3), .07, mirror=False)
    for x, y, z, s in puffs:
        c.ball((x, y, z), (s * 1.05, s, s * .95), k=.10)
    c.ball((0, 0, -1.08), (r * 1.4, r * 1.2, .82), k=.14, carve=True)
    made = round_off(c.mesh(name, faces))
    p, n = corners(made)
    tall = p[:, 2].max()
    lit = .62 + .20 * smooth(-.4, .8, n[:, 2]) + .18 * smooth(-.2, tall, p[:, 2])
    data = made.data.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    points = np.empty(len(made.data.loops), int)
    made.data.loops.foreach_get('vertex_index', points)
    data.data.foreach_set('color', np.stack([lit, lit, lit, np.full(len(p), .9)], 1)[points].ravel())
    return made


def cliff(b):
    """A ledge of layered rock with grass on top, reaching out over the clouds."""
    top = spline([(-9.5, -2.6), (-4, -2.9), (0, -2.4), (2.6, -1.5), (4.3, -.2), (4.5, .9), (3.4, 2.4), (.5, 3.6), (-4, 4.2), (-9.5, 4.4)], 44)[:, :2]
    layers = [(1.0, 0, '#6A6A92'), (1.035, -.28, '#54507E'), (.985, -.36, '#5D5988'), (1.0, -1.1, '#4B4776'), (.93, -1.25, '#565284'), (.95, -2.2, '#433F6C'), (.84, -2.4, '#4C487A'), (.86, -3.6, '#3B3862'), (.72, -3.9, '#434072'), (.70, -5.6, '#34315A'), (.5, -6.0, '#3B3866'), (.44, -9.0, '#2C294C')]
    verts, faces, colours, n = [], [], [], len(top)
    for k, (size, z, _) in enumerate(layers):
        for i, (x, y) in enumerate(top):
            wobble = 1 + (.035 * math.sin(i * 2.7 + k * 1.9) + .03 * math.sin(i * 1.3 - k)) * (k > 0)
            verts.append(((x + 9.5) * size * wobble - 9.5, y * size * wobble, z + (.06 * math.sin(i * 1.7 + k) if k else 0)))
    for k in range(len(layers) - 1):
        for i in range(n - 1):
            a = k * n + i
            faces.append((a, a + n, a + n + 1, a + 1))
            colours.append(rgb(layers[k][2]) * (1 + b.rng.uniform(-.07, .07)))
    faces.append(tuple(range(n)))
    colours.append(rgb('#5B7A78'))
    pen = [(k * n + i, k * n + i + 1) for k in (0, 1, 3, 5, 7, 9) for i in range(n - 1)] + [(k * n + i, k * n + n + i) for k in range(len(layers) - 1) for i in range(3, n, 5)]
    b.add(verts, faces, np.array(colours), vary=0, pen=pen)
    for x, y, r in ((-1.8, 2.6, .5), (-3.4, -1.9, .34), (2.4, 1.7, .3), (-6.4, 2.8, .7), (-7.8, -1.7, .5), (-1.2, 3.1, .28)):
        b.blob(x, y, r * .2, r, '#6C6C96', flat=.75, rough=.2, detail=1)
    for x, y, k in ((-5.0, 2.9, 1.2), (-6.9, 3.4, 1.5), (-8.4, 2.2, 1.35), (-3.2, 3.5, .95)):
        b.pine(x, y, 0, k, '#3E4A6B')
    for x, y, r in ((-3.4, -2.2, .2), (-5.6, -2.2, .26), (3.6, 1.2, .2), (1.2, 2.6, .34), (1.9, 2.4, .2)):
        b.blob(x, y, r * .15, r, '#77779E', flat=.7, rough=.25, detail=1)
    for k in range(330):  # grass: along the edge, where some of it hangs over, and on top
        f = b.rng.uniform(0, n - 1.001)
        i, edge = int(f), k % 3 < 2
        t = b.rng.uniform(.95, 1.0) if edge else b.rng.uniform(.3, .95)
        q = top[i] + (top[i + 1] - top[i]) * (f - i)
        x, y = (q[0] + 9.5) * t - 9.5, q[1] * t
        if y < 0 and -2.6 < x < 4 and (not edge or k % 2):
            continue  # room for the dragon
        tall, tint = b.rng.uniform(.04, .10) if y < 0 and x > -3 else b.rng.uniform(.09, .22), rgb('#7FA294') * b.rng.uniform(.75, 1.25)
        for j in range(4):
            a, w = b.rng.uniform(0, 6.3), .014
            lean = np.array([math.cos(a), math.sin(a)]) * b.rng.uniform(.02, .07) + np.array([0, -.10 if edge and y < 0 else 0])
            b.add([(x - w + .03 * j, y, -.01), (x + w + .03 * j, y, -.01), (x + .03 * j + lean[0], y + lean[1], tall * (.55 if edge and j % 2 else 1))], [(0, 1, 2)], tint, vary=.12, pen=[(0, 2)] if j == 0 else [])
    for _ in range(26):  # ivy hanging over the edge
        f = b.rng.uniform(1, n * .62)
        q = top[int(f)] + (top[int(f) + 1] - top[int(f)]) * (f % 1)
        x, y, z, long = (q[0] + 9.5) * 1.05 - 9.5, q[1] * 1.055, .02, b.rng.uniform(.35, 1.7)
        tint, way = rgb('#5F8C7C') * b.rng.uniform(.75, 1.2), 1
        while z > -long:
            z, x, way = z - b.rng.uniform(.05, .085), x + b.rng.uniform(-.018, .018), -way
            s = .075 * (1 - .45 * -z / long)
            b.add([(x, y, z), (x + way * s, y - .03, z - s * .2), (x + way * s * 1.1, y - .02, z - s * 1.1), (x + way * s * .2, y - .01, z - s * .8)], [(0, 1, 2, 3)], tint, vary=.16, pen=[(0, 1), (1, 2)])
    for _ in range(34):  # pale flowers of the night
        f = b.rng.uniform(0, n - 1.001)
        q, t = top[int(f)], b.rng.uniform(.55, .97)
        x, y, h, r = (q[0] + 9.5) * t - 9.5, q[1] * t, b.rng.uniform(.07, .15), .030
        b.box(x, y, 0, .008, .008, h, '#6F9486', pen=[])
        b.add([(x + math.cos(j * math.pi / 5) * r * (1 if j % 2 else .45), y - .01, h + math.sin(j * math.pi / 5) * r * (1 if j % 2 else .45)) for j in range(10)] + [(x, y - .02, h)], [(j, (j + 1) % 10, 10) for j in range(10)], ('#DCE2FF', '#F7D9E6', '#FFF3D0')[_ % 3], pen=[])


if __name__ == '__main__':
    out = start()
    parts, shown = {}, []
    skin = plain_material()
    clouds = {
        'cloud1': ([(-1.7, .1, -.02, .44), (-1.05, -.25, .16, .56), (-.75, .35, .52, .60), (.0, -.15, .52, .74), (.45, .3, .92, .66), (.95, -.2, .30, .62), (1.55, .15, .24, .52), (2.1, -.05, -.02, .40)], 520),
        'cloud2': ([(-1.1, 0, .0, .42), (-.55, .2, .34, .52), (.05, -.2, .44, .58), (.5, .25, .62, .48), (.95, -.05, .14, .48), (1.45, .1, -.04, .34)], 480),
        'cloud3': ([(-2.5, 0, -.04, .38), (-1.95, .2, .16, .50), (-1.35, -.25, .34, .58), (-.75, .25, .72, .64), (-.05, -.1, .62, .74), (.55, .35, 1.08, .62), (1.05, -.2, .58, .68), (1.7, .2, .42, .58), (2.25, -.1, .12, .48), (2.75, .1, -.06, .36)], 620),
    }
    for i, (name, (puffs, faces)) in enumerate(clouds.items()):
        made = cloud(name, puffs, faces)
        parts[name] = solid(made)
        made.location, shown = (i * 6 - 6, 4, 4), [*shown, made]
    for i in (1, 2):
        b = Blocks(10 + i)
        b.pine(0, 0, 0, 1, '#FFFFFF', '#C9A9A0')
        made = shade(b.mesh(f'pine{i}'), reach=1.2)
        parts[f'pine{i}'], parts[f'pine{i} pen'] = solid(made), pen_lines(b)
        made.location, shown = (i * 3 - 4, 0, 0), [*shown, made]
    b = Blocks(13)  # a pine for the far hills, with hardly any corners
    for r, low, tall, tone in ((.60, .18, 1.1, .82), (.42, .85, 1.0, .92), (.25, 1.5, .85, 1.0)):
        b.add([(math.cos(math.pi * j / 3 + low) * r, math.sin(math.pi * j / 3 + low) * r, low) for j in range(6)] + [(0, 0, low + tall)], [(j, (j + 1) % 6, 6) for j in range(6)], np.full(3, tone), vary=.04)
    parts['pine3'] = solid(shade(b.mesh('pine3'), reach=1.2))
    b = Blocks(14)  # one in between, for the nearer hills
    for i, (r, low, tall) in enumerate(((.60, .26, .95), (.48, .76, .85), (.35, 1.22, .75), (.22, 1.64, .70))):
        n, turn, left = 8, i * .7, (0, 4)
        verts = [(math.cos(turn + math.pi * j / 4) * r * (1 if j % 2 else .84), math.sin(turn + math.pi * j / 4) * r * (1 if j % 2 else .84), low - (.07 if j % 2 else 0)) for j in range(n)] + [(0, 0, low + tall)]
        b.add(verts, [(j, (j + 1) % n, n) for j in range(n)], np.full(3, .80 + .07 * i), vary=.05, pen=[(j, (j + 1) % n) for j in range(n)] + [(j, n) for j in left])
    parts['pine4'], parts['pine4 pen'] = solid(shade(b.mesh('pine4'), reach=1.2)), pen_lines(b)
    b = Blocks(21)
    cliff(b)
    made = shade(refine(b.mesh('cliff'), 1.2))
    parts['cliff'], parts['cliff pen'] = solid(made), pen_lines(b)
    made.location, shown = (9, 4, -1), [*shown, made]
    write_model('nature', parts)
    for thing in shown:
        thing.data.materials.clear()
        thing.data.materials.append(skin)
    if out:
        light(sky='#C9B7E0', sky_strength=.9)
        look(out + '/nature.png', (0, -26, 6), (0, 0, 1.5), lens=40, size=(1200, 600), samples=24)
