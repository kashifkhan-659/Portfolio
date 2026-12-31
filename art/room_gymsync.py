"""The gate of the training grounds in the morning: three members in line, a scanner on a post, and the gatekeeper."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import grounds as yard
import nature

yard.ground = lambda x, y: 0 * x + 0 * y  # flat here
TIMBER, LIGHT, DARK, IRON = yard.TIMBER, yard.LIGHT, yard.DARK, yard.IRON
K, GATE = 1.35, (3.57, 3.0)  # size and place of the gate


def grass(b, spots, tint=('#D9BE62', '#C4A84E', '#A9B45A')):
    for x, y, k in spots:
        for _ in range(9):
            a, lean = b.rng.uniform(0, 6.3), b.rng.uniform(.05, .16)
            px, py = x + b.rng.uniform(-.12, .12) * k, y + b.rng.uniform(-.08, .08)
            b.add([(px - .018, py, 0), (px + .018, py, 0), (px + math.cos(a) * lean, py + math.sin(a) * lean * .5, b.rng.uniform(.18, .38) * k)], [(0, 1, 2)], tint[b.rng.integers(3)], vary=.12, pen=[])


def card():
    b = Blocks(3)
    b.box(.70, -.13, 1.12, .44, .02, .30, '#F7EBCB', vary=0)
    b.box(.70, -.145, 1.35, .44, .01, .07, '#B8432F', vary=0)
    b.box(.58, -.145, 1.17, .12, .01, .12, '#94643A', vary=0)
    for i, w in enumerate((.18, .14)):
        b.box(.78, -.145, 1.24 - i * .07, w, .01, .035, '#94643A', vary=0)
    return b


if __name__ == '__main__':
    studio = Studio('gymsync', floor=700, eye=3.0, distance=13)
    b = Blocks(12)
    gx, gy = GATE
    with b.at(gx, gy, 0, 0, K):
        for side, flag in ((-1, '#C8452F'), (1, '#E6A23C')):
            yard.gate_tower(b, side * 1.78, 0, 0, flag)
        for up, deep in ((2.35, .2), (3.28, .18)):
            b.box(0, -.25, up, 2.3, .22, deep, DARK)
        b.box(0, .3, 3.36, 2.2, .9, .1, LIGHT)
        for i in range(9):
            b.box(-.92 + i * .23, -.28, 3.46, .06, .06, .42, TIMBER)
        b.box(0, -.28, 3.86, 2.1, .08, .08, DARK)
        yard.sign(b, 0, -.42, 2.42)
        for a, z in ((-1, 1), (1, 1)):
            yard.palisade(b, [(a * 2.7, 0), (a * 5, .1), (a * 8, .25), (a * 12, .5), (a * 17, 1.2)])
    with b.at(gx - 3.0, 11.5, 0, 0, 1.45):
        yard.longhouse(b, 1.6, 0, 0)
    with b.at(0, 0, 0, 0, 1.2):  # the yard behind the gate, and things along the fence
        yard.dummy(b, 3.35, 5.6, -10)
        yard.target(b, -3.6, 1.9, 14)
    for x, y, turn, k in ((-6.6, 2.0, 12, 1.5), (-7.5, 1.7, -20, 1.5), (-7.0, 2.1, 5, 1.4), (7.9, 1.2, -14, 1.5), (8.9, 1.6, 20, 1.5)):
        b.bale(x, y, .55 if (x, y) == (-7.0, 2.1) else 0, turn, k)
    with b.at(-.75, 2.1, 0, 0, 1.3):
        yard.weapons(b, 0, 0, -4)
    for x, y, k in ((7.0, .5, 2.0), (.55, 2.5, 1.9), (.95, 2.2, 1.7)):
        b.barrel(x, y, 0, k, '#A5643F')
    for x, y, k in ((-9.5, 8, 2.4), (-6.0, 9.5, 2.6), (-2.2, 10, 2.3), (9.6, 9, 2.5), (12.5, 7, 2.6), (-13, 7, 2.6)):
        b.tree(x, y, 0, k, '#86A84A', '#C2CE62')
    r = b.rng
    grass(b, [(r.uniform(-12, 1.6), r.uniform(1.6, 3.4), r.uniform(.8, 1.4)) for _ in range(60)] + [(r.uniform(5.6, 14), r.uniform(1.2, 3.4), r.uniform(.8, 1.4)) for _ in range(40)] + [(r.uniform(-9, 11), r.uniform(-3.3, -1.6), r.uniform(.7, 1.2)) for _ in range(22)])
    for x, y, s in ((-5.2, -2.2, .16), (2.4, -2.5, .12), (6.4, -1.4, .2), (-2.9, 2.6, .24), (5.0, -.6, .1)):
        b.blob(x, y, s * .2, s, '#B5A78F', flat=.7, rough=.2, detail=2)
    # the scanner: a post with a glass eye that looks at whoever comes
    b.box(.10, 0, 0, .70, .5, .14, '#A79A86')
    b.box(.10, 0, .14, .34, .30, .92, DARK, taper=.06)
    b.box(.10, 0, 1.04, .62, .42, .64, TIMBER)
    for up in (1.04, 1.62):
        b.box(.10, 0, up, .67, .47, .07, DARK)
    studio.put(b)
    lens = Blocks(4)
    lens.tube([(-.14, -.20, 1.33, .17), (-.14, -.30, 1.33, .17)], IRON, sides=24, count=2, pen=[])
    lens.tube([(-.14, -.30, 1.33, .12), (-.14, -.32, 1.33, .11)], '#7FD0E6', sides=24, count=2, pen=[])
    lens.tube([(.27, 0, 1.69, .11), (.27, 0, 1.74, .11)], IRON, sides=20, count=2, pen=[])
    studio.put(lens, 'lens', 'shine')
    x, y = studio.spot((.27, 0, 1.80))
    studio.places['lamp'] = [round(x, 1), round(y, 1)]
    x, y = studio.spot((-.14, -.32, 1.33))
    studio.places['lens'] = [round(x, 1), round(y, 1)]
    # sandy ground with a lighter path into the gate
    xs, ys = np.linspace(-26, 26, 210), np.linspace(-9, 34, 172)
    gridx, gridy = np.meshgrid(xs, ys, indexing='ij')
    way = spline([(-14, -1.2), (-4, -.5), (1.2, .1), (3.2, 1.3), (gx, 3.2), (gx, 12)], 90)
    near = near_path(gridx, gridy, way)
    spots_ = noise3(np.stack([gridx, gridy, 0 * gridx], -1).reshape(-1, 3)).reshape(gridx.shape)
    z = -.05 * smooth(1.5, .7, near) + .025 * spots_
    c = mix(mix(np.broadcast_to(rgb('#D8B766'), (*gridx.shape, 3)), rgb('#C6A152'), .5 + .5 * spots_), rgb('#F0DCA6'), smooth(1.35, .8, near + .16 * spots_))
    n = len(ys)
    soil = add('soil', np.stack([gridx, gridy, z], -1).reshape(-1, 3), [(k, k + n, k + n + 1, k + 1) for i in range(len(xs) - 1) for k in range(i * n, i * n + n - 1)], c.reshape(-1, 3))
    round_off(soil).data.materials.append(studio.skin('clay'))
    # far away
    studio.backdrop(80, [(-12, '#EFF0DC'), (4, '#EFF0DC'), (12, '#C3E1EA'), (24, '#9CCDE6'), (60, '#6FB2DA')], (-100, -12, 100, 120))
    far = Blocks(5)
    for y, tone, base, lump, seed in ((60, '#A9CBD2', 7.5, 2.6, 2), (42, '#A8BF92', 4.6, 1.5, 5), (27, '#97AE68', 2.8, .8, 9)):
        pts = [(-70 + i * 2.8, base + lump * math.sin(i * .5 + seed) + lump * .4 * math.sin(i * 1.4 + seed * 2)) for i in range(51)]
        far.plate([(-70, -9), (70, -9), *pts[::-1]], y, .1, tone, vary=0, glow=1)
    studio.put(far, 'hills', 'sky').visible_shadow = False
    for i, (x, y, z, k) in enumerate(((-13, 58, 21, 3.0), (6, 62, 26, 3.4), (22, 55, 19, 2.6), (-30, 60, 27, 3.2), (38, 60, 30, 3.0))):
        puffs = [(-1.7, .1, -.02, .44), (-1.05, -.25, .16, .56), (-.75, .35, .52, .60), (.0, -.15, .52, .74), (.45, .3, .92, .66), (.95, -.2, .30, .62), (1.55, .15, .24, .52), (2.1, -.05, -.02, .40)]
        puff = nature.cloud(f'cloud{i}', puffs, 6000)
        puff.location, puff.scale = (x, y, z), (k * 1.1, k, k)
        puff.data.materials.clear()
        puff.data.materials.append(studio.skin('clay'))
        puff.visible_shadow = False
    studio.sky('#A9CDEB', .85)
    studio.sun((-.52, -.55, .72), '#FFF0CF', 4.4, 1.5)
    # people
    looks = {5: {'skin': '#C98F6B', 'shape': 'short', 'top': '#3E6E9E', 'shade': '#274A6C', 'legs': '#4B4F5C'},
             6: {'skin': '#8D5A3C', 'shape': 'scarf', 'hair': '#B8432F', 'top': '#8FB06C', 'shade': '#5E7E42', 'legs': '#6B4628', 'long': True},
             2: {'skin': '#D9A67E', 'shape': 'bun', 'top': '#E6A23C', 'shade': '#A8701E', 'trim': '#9C3A34', 'legs': '#4A3F5E'}}
    members = {}
    for i, (who, look) in enumerate(looks.items()):
        body, arms, spin = figure(studio, (66 + i * 114 - 500) / 100, look, yaw=30, k=1.02, arms=[
            [(.22, 0, 1.36), (.38, -.10, 1.08), (.56, -.16, 1.17)], [(-.22, 0, 1.36), (-.33, 0, 1.08), (-.30, -.10, .84)]])
        ticket = studio.put(card(), 'card')
        ticket.matrix_world = spin
        members[who] = [*body, *sum(arms, []), ticket]
    keeper, (one, other), spin = figure(studio, 1.14, {'skin': '#B07A55', 'shape': 'short', 'hair': '#5C4D4A', 'top': '#6A5A8C', 'shade': '#40335C', 'legs': '#3A3350', 'hat': cap('#4B4F5C')}, yaw=-30, k=1.12, arms=[
        [(-.22, 0, 1.36), (-.40, -.10, 1.06), (-.50, -.24, .90)], [(.22, 0, 1.36), (.38, 0, 1.08), (.24, -.20, .96)]])
    x, y = studio.spot(spin @ Vector((-.22, 0, 1.36)))
    studio.places['shoulder'] = [round(x, 1), round(y, 1)]
    # the doors, shut
    doors = []
    for side in (-1, 1):
        d = Blocks(20 + side)
        with d.at(gx, gy, 0, 0, K):
            for i in range(5):
                d.box(side * (1.07 - .107 - i * .214), -.92, .02, .205, .08, 2.32, '#A8743F' if i % 2 else '#9A6838', vary=.08)
            for up in (.35, 1.75):
                d.box(side * .535, -.99, up, 1.06, .05, .13, IRON)
            d.tube([(side * .16, -1.0, 1.0, .07), (side * .16, -1.05, 1.0, .07)], IRON, sides=14, count=2, pen=[])
        doors.append(studio.put(d, 'door'))
    for thing in [*doors, *keeper, *one, *other, *sum(members.values(), [])]:
        thing.hide_render = True
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=74)
    if not only or only == 'people':
        for who, things in members.items():
            studio.shoot(f'member-{who}', things, scale=1.7, quality=84)
        studio.shoot('keeper', keeper + other, scale=1.7, quality=84)
        studio.shoot('keeper-arm', one, scale=1.7, quality=84)
        for name, door in zip(('door-l', 'door-r'), doors):
            studio.shoot(name, [door], scale=1.5, quality=80, pad=0)
    studio.done()
