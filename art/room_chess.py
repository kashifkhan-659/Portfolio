"""The stone chess board in the woods, seen from above: the corner with files d to h and ranks 5 to 8."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import woods

SIZE, LEFT, TOP = 116, 210, 238  # as in src/rooms/chess-op5.ts
FLAT = Matrix.Rotation(math.radians(90), 4, 'X')  # what stands up points at the viewer, what lies behind goes up


def centre(square):
    return (LEFT + ('defgh'.index(square[0]) + .5) * SIZE - 500) / 100, (706 - (TOP + (8 - int(square[1]) + .5) * SIZE)) / 100


class Above(Blocks):
    """Blocks laid out on the ground as seen from above: x to the right, y up the picture, z towards the viewer."""
    def __init__(self, seed):
        super().__init__(seed)
        self.move = FLAT.copy()

    def _lay_stones(self):
        super()._lay_stones()


if __name__ == '__main__':
    # The board lies parallel to the picture, so its squares stay square. The low eye lets the pieces lean upwards.
    studio = Studio('chess-op5', floor=706, eye=-3.6, distance=10.5)
    b, r = Above(19), np.random.default_rng(4)
    x0, z0 = (LEFT - 500) / 100, (706 - TOP - 4 * SIZE) / 100
    wide, tall = 5 * SIZE / 100, 4 * SIZE / 100
    cx, cz = x0 + wide / 2, z0 + tall / 2
    b.box(cx, cz, -.9, wide + .72, tall + .72, .78, '#7D8C8A', taper=.03)
    for i in range(5):
        for j in range(4):
            white = (i + 3 - j) % 2 == 1  # d8 is dark and e8 is light
            b.box(x0 + (i + .5) * SIZE / 100, z0 + (j + .5) * SIZE / 100, -.16 + r.uniform(-.012, .012), SIZE / 100 - .035, SIZE / 100 - .035, .16, '#C6CFC6' if white else '#627876', vary=.05)
    for i in range(11):  # the stone frame, in worn pieces
        for z in (z0 - .19, z0 + tall + .19):
            b.box(x0 - .3 + i * .64, z, -.2 + r.uniform(-.015, .015), .61, .33, .24, '#9DAAA6', vary=.06)
    for j in range(8):
        for x in (x0 - .19, x0 + wide + .19):
            b.box(x, z0 + .02 + (j + .5) * .58, -.2 + r.uniform(-.015, .015), .33, .55, .24, '#9DAAA6', vary=.06)
    for x, z, k in ((x0 - .15, z0 - .12, .42), (x0 + wide + .1, z0 + tall + .05, .46), (x0 + .5, z0 - .28, .26), (x0 + wide + .28, z0 + 1.3, .28), (x0 - .3, z0 + tall - .9, .30)):  # moss
        for _ in range(5):
            b.blob(x + r.uniform(-.3, .3) * k * 2, z + r.uniform(-.25, .25) * k * 2, -.02, k * r.uniform(.4, .75), '#7FA070', flat=.35, rough=.25, detail=2)
    # the floor of the woods around it
    for _ in range(560):
        x, z = r.uniform(-14, 15), r.uniform(-4.5, 14)
        if x0 - .5 < x < x0 + wide + .5 and z0 - .5 < z < z0 + tall + .5:
            continue
        kind = r.random()
        if kind < .62:  # grass and ferns
            tone = ('#4F7D69', '#5E9079', '#3F6A5A')[r.integers(3)]
            for a in np.arange(7) * .9 + r.uniform(0, 6):
                long, side = r.uniform(.28, .62), Vector((-math.sin(a), math.cos(a), 0)) * .05
                p, q = Vector((x, z, -.85)), Vector((x + math.cos(a) * long, z + math.sin(a) * long, -.85 + r.uniform(.12, .4)))
                m = (p + q) / 2 + Vector((0, 0, .16))
                b.add([tuple(p), tuple(m + side), tuple(q), tuple(m - side)], [(0, 1, 2, 3)], tone, vary=.15, pen=[])
        elif kind < .78:
            b.blob(x, z, -.85, r.uniform(.12, .42), '#8C9B98', flat=.6, rough=.24, detail=2)
        elif kind < .97:  # fallen leaves
            s, a = r.uniform(.08, .15), r.uniform(0, 3)
            c, d = math.cos(a) * s, math.sin(a) * s
            b.add([(x - c, z - d, -.8), (x + d * .5, z - c * .5, -.76), (x + c, z + d, -.8), (x - d * .5, z + c * .5, -.76)], [(0, 1, 2, 3)], ('#B98A4E', '#8E9A54', '#A8674A')[r.integers(3)], vary=.12, pen=[])
        else:
            woods.mushrooms(b, x, z, -.85, 2.2)
    for x, z, k in ((-7.6, 2.4, 1.5), (8.2, 1.2, 1.6), (-6.0, 8.6, 1.7), (6.9, 8.4, 1.6), (0.6, 10.6, 1.9), (-11, 6, 2), (12, 6, 2)):  # tree tops and roots
        for a in np.arange(6) * 1.05 + r.uniform(0, 1):
            b.tube([(x, z, -.4, .42 * k), (x + math.cos(a) * 1.0 * k, z + math.sin(a) * 1.0 * k, -.72, .2 * k), (x + math.cos(a + .2) * 1.9 * k, z + math.sin(a + .2) * 1.9 * k, -.95, .05 * k)], woods.BARK, sides=8, count=9, rough=.08, pen=[])
        b.tube([(x, z, -.9, .6 * k), (x, z + .1, 1.6, .45 * k), (x, z + .2, 3.0, .35 * k)], woods.BARK, sides=11, count=9, rough=.07, pen=[])
        for a in np.arange(5) * 1.26 + r.uniform(0, 1):
            b.leaves(x + math.cos(a) * 1.0 * k, z + math.sin(a) * 1.0 * k, 2.7, .95 * k, woods.LEAF, count=120, size=.34, light=woods.LIT)
    thing = studio.put(b)
    base = Blocks(3)
    base.box(0, .92, -30, 80, .1, 80, '#36564B', vary=0)
    studio.put(base, 'earth')
    studio.sky('#A4C0C0', .75)
    studio.sun((-.55, -.70, .60), '#DDEFEC', 3.0, 5)
    studio.lamp((2.5, -7, 6), '#FFD9A0', 260, 2.5, (.5, 0, 2.5))

    def piece(kind, square, colour):
        p = Above(5)
        x, z = centre(square)
        p.move = FLAT @ Matrix.Translation((x, z - .05, 0)) @ Matrix.Scale(1.5, 4)
        if kind == 'king':
            woods.bishop(p, 0, 0, 0, 1.0, colour, crown=True)
        elif kind == 'rook':
            woods.rook(p, 0, 0, 0, 1.12, colour)
        else:
            woods.pawn(p, 0, 0, 0, 1.0, colour)
        made = round_off(p.mesh(kind), 35)
        made.data.materials.append(studio.skin('stone'))
        return made
    studio.skins['stone'] = material('stone', .38)
    pieces = {'rook': piece('rook', 'e5', '#F1ECDC'), 'king': piece('king', 'g8', '#3C4A4E'), **{f'pawn-{s}': piece('pawn', s, '#3C4A4E') for s in ('f7', 'g7', 'h7')}}
    x, y = centre('g8')
    for thing in (pieces['rook'], pieces['king']):
        thing.hide_render = True
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=74)
    if not only or only == 'people':
        for name in ('rook', 'king'):
            studio.shoot(name, [pieces[name]], scale=1.8, quality=84)
    studio.done()
