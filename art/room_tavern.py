"""Inside the arcade tavern: a wooden stage under strings of lights, game machines on both sides, ghosts and a vacuum."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import tavern as inn

inn.ground = lambda x, y: 0 * x + 0 * y
PLASTER, BEAM, WOOD, WARM, STONE = '#E9BE84', '#4A2838', '#9A6644', '#FFCF6B', inn.STONE
LAMPS = ['#FFCF6B', '#FF8F7A', '#7FE0CC']


def ghost(colour):
    """A soft little ghost with a wavy hem, seen from the front. Its middle is at x 0, z 0."""
    def build(c):
        c.ball((0, 0, .10), (.34, .27, .36), k=.02)
        c.limb((0, 0, .08), (0, 0, -.22), .335, .345, k=.04, flat=(1, 1.25, 1))
        for x in (-.23, 0, .23):
            c.ball((x, -.02, -.36), (.105, .20, .13), k=.05)
        c.ball((0, 0, -.62), (.6, .6, .16), k=.05, carve=True)
        for s in (-1, 1):
            c.ball((s * .35, -.05, -.04), (.10, .09, .07), k=.06)
    body = clay('ghost', ((-.6, -.5, -.7), (.6, .5, .6)), build, lambda p, n: mix(np.broadcast_to(rgb(colour), p.shape), rgb('#FFFFFF'), .35 * smooth(-.1, .45, p[:, 2])), step=.02)
    b = Blocks(3)
    for s in (-1, 1):
        for r, c, dx, dy, dz in ((.062, '#33203A', 0, 0, 0), (.020, '#FFFFFF', -.018, -.050, .028)):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1)
            ball = bpy.context.object
            p, _ = corners(ball)
            faces = [tuple(f.vertices) for f in ball.data.polygons]
            bpy.data.objects.remove(ball)
            b.add(p * np.array([r * .85, r * .5, r * 1.25]) + np.array([s * .125 + dx, -.262 + dy, .12 + dz]), faces, c, vary=0, pen=[])
        for k in range(1):
            b.disc(s * .23, -.262, .01, .045, '#F08C8C', 14)
    b.tube([(-.05, -.285, .0, .010), (0, -.292, -.025, .014), (.05, -.285, .0, .010)], '#33203A', sides=6, count=7, pen=[])
    return [body, round_off(b.mesh('face'))]


if __name__ == '__main__':
    studio = Studio('tumblepop', floor=712, eye=2.7, distance=13)
    b = Blocks(16)
    # the back wall: panels below, plaster and beams above
    b.box(0, 4.6, 0, 40, .4, 16, PLASTER, vary=0)
    for i in range(60):
        b.box(-15 + i * .51, 4.36, 0, .46, .1, 2.7, '#7A4168' if i % 2 else '#6E3A60', vary=.06)
    b.box(0, 4.28, 2.7, 40, .3, .18, BEAM)
    b.box(0, 4.28, 0, 40, .3, .26, BEAM)
    for x in (-12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6):
        b.box(x, 4.3, 0, .34, .3, 16, BEAM)
    for z in (7.4, 11.2):
        b.box(0, 4.3, z, 40, .34, .3, BEAM)
    for i in range(6):
        x = -10.5 + i * 4.2
        b.beam((x - 1.9, 4.34, 7.7), (x + 1.9, 4.34, 11.1), BEAM, .24, .2) if i % 2 else b.beam((x + 1.9, 4.34, 7.7), (x - 1.9, 4.34, 11.1), BEAM, .24, .2)
    for i in range(6):
        x = -10.5 + i * 4.2
        b.window(x, 4.38, 3.45, 1.5, 3.0, bars=3, glass='#FFC76A', frame=BEAM, deep=.2)
    for i in range(8):  # beams of the ceiling
        b.box(-14 + i * 4, -1, 12.6, .4, 13, .6, BEAM)
    # shelves with mugs and bottles between the windows
    for x in (-8.4, 8.4, 0):
        b.box(x, 3.95, 5.2, 1.5, .5, .1, WOOD)
        for i in range(5):
            c = ('#7FB6A8', '#C98A4E', '#E58A7A', '#8E7AB8', '#D9B05A')[(i + int(abs(x))) % 5]
            b.lathe(x - .56 + i * .28, 3.95, [(.09, 5.3, c), (.10, 5.34, c), (.10, 5.62, c), (.04, 5.74, c), (.04, 5.9, c), (.05, 5.92, BEAM)], 12)
    planks(b, -8, 4.6, ['#8C5F43', '#7E5339', '#99694A'], .62)
    # the stage: a rug and two ledges the ghosts hover over
    for w, d, c, z in ((8.4, 2.6, '#E6A23C', .012), (8.1, 2.36, '#8E3E50', .018), (7.6, 1.96, '#A84C5C', .022)):
        b.box(0, -.6, 0, w, d, z, c, vary=0)
    for i in range(27):
        b.box(-3.7 + i * .285, -1.46, 0, .10, .10, .03, '#E6A23C', turn=45, pen=[])
        b.box(-3.7 + i * .285, .26, 0, .10, .10, .03, '#E6A23C', turn=45, pen=[])
    for x0, x1 in ((130, 340), (660, 870)):
        x, w = ((x0 + x1) / 2 - 500) / 100, (x1 - x0) / 100
        z = (712 - 332) / 100
        b.box(x, 1.0, z - .16, w, .7, .16, WOOD)
        b.box(x, .66, z - .2, w + .1, .1, .1, BEAM)
        for s in (-1, 1):
            b.beam((x + s * (w / 2 - .18), 1.0, z - .16), (x + s * (w / 2 - .18), 4.4, z - 1.5), BEAM, .12)
        b.barrel(x + .6, 1.05, z, 1.25, '#A5643F')
        b.lathe(x - .5, 1.05, [(.09, z, '#C98A4E'), (.09, z + .22, '#FFF1D0'), (.08, z + .28, '#FFF1D0')], 12)
    # game machines along both sides
    for i, (x, y, c, screen, turn) in enumerate(((-6.0, 1.7, '#C23B52', '#8FE3D0', 16), (-7.7, 1.2, '#3C6FB0', '#FFB09A', 22), (-9.5, .6, '#7A4AA8', '#FFE08A', 28), (6.0, 1.7, '#3C6FB0', '#FFB09A', -16), (7.7, 1.2, '#C23B52', '#8FE3D0', -22), (9.5, .6, '#3F8F7A', '#FFE08A', -28))):
        with b.at(x, y, 0, turn, 2.0):
            inn.machine(b, 0, 0, c, screen)
    with b.at(-4.6, 3.0, 0, 6, 1.7):
        inn.table(b, 0, 0)
    with b.at(4.7, 3.0, 0, -6, 1.7):
        inn.table(b, 0, 0)
    for x, y, k in ((-3.0, 3.6, 2.2), (3.0, 3.7, 2.2), (3.55, 3.3, 2.0)):
        b.barrel(x, y, 0, k, '#A5643F')
    # strings of lamps
    studio.places['lamps'] = []
    for i in range(5):
        for j in range(7):  # the page lets them glow by turns
            t = (j + 1) / 8
            x, y = studio.spot((-12.5 + i * 5 + 5 * t, .6, 7.55 - 3 * t * (1 - t) - .25))
            studio.places['lamps'] += [round(x), round(y)]
        b.lights((-12.5 + i * 5, .6, 7.55), (-7.5 + i * 5, .6, 7.55), .75, LAMPS[i % 3:] + LAMPS[:i % 3], 7, size=.17, rope='#2C1830')
    studio.put(b)
    studio.sky('#6E4A7A', .30)
    studio.lamp((0, -7, 9.5), '#FFCB90', 900, 5, (0, 1, 1.5))
    studio.lamp((-7.5, -1.5, 3.4), '#8FE3D0', 130, .6)
    studio.lamp((7.5, -1.5, 3.4), '#FF9E80', 130, .6)
    for i in range(6):
        studio.lamp((-12.5 + i * 5, .2, 6.6), '#FFC070', 90, .3)
    # the ghosts and the hero
    ghosts = [ghost(c) for c in ('#F6E4C2', '#EE8E7C', '#86D6C4')]
    for i, g in enumerate(ghosts):
        for thing in g:
            thing.location = (-1.5 + i * 1.5, -.2, 3.6)
            thing.data.materials.append(studio.skin('skin'))
    bpy.context.view_layer.update()
    hero, arms, spin = figure(studio, 0, {'skin': '#C98F6B', 'shape': 'short', 'hair': '#9A3F48', 'top': '#4A74A8', 'shade': '#2C4A70', 'trim': '#FFCF6B', 'legs': '#3B2438'}, yaw=14, k=.92, arms=[
        [(-.22, 0, 1.36), (-.40, -.08, 1.10), (-.18, -.30, 1.02)]])
    pack = Blocks(4)
    pack.tube([(-.40, .16, .72, .17), (-.40, .16, .80, .19), (-.40, .16, 1.36, .19), (-.40, .16, 1.46, .12)], '#7FD0C0', sides=20, count=14, pen=[])
    pack.tube([(-.40, .16, .98, .197), (-.40, .16, 1.06, .197)], '#4E8E82', sides=20, count=2, pen=[])
    pack.tube([(-.38, .10, 1.42, .05), (-.20, .16, 1.62, .05), (.16, .02, 1.40, .05), (.36, -.12, 1.06, .05)], '#3B2438', sides=10, count=18, pen=[])
    pack = round_off(pack.mesh('pack'), 50)
    pack.data.materials.append(studio.skin('shine'))
    pack.matrix_world = spin
    hero = [*hero, *sum(arms, []), pack]
    # the nozzle, pointing up. The page turns it around the hand, at x .5, z .96
    nozzle = Blocks(5)
    nozzle.tube([(0, -.3, -.05, .055), (0, -.3, .40, .06)], '#3B2438', sides=14, count=2, pen=[])
    nozzle.tube([(0, -.3, .38, .12), (0, -.3, .46, .13), (0, -.3, .84, .30), (0, -.3, .86, .30)], '#7FD0C0', sides=22, count=16, end='#A6E8DA', pen=[])
    nozzle = round_off(nozzle.mesh('nozzle'), 50)
    hand = arm('hand', [(-.42, -.12, .28), (-.30, -.22, .02), (0, -.30, .03)], '#4A74A8', '#C98F6B', '#FFCF6B')
    nozzle.data.materials.append(studio.skin('shine'))
    for thing in hand:
        thing.data.materials.append(studio.skin('cloth' if thing.name != 'hand hand' else 'skin'))
    for thing in (nozzle, *hand):
        thing.matrix_world = Matrix.Translation((.5, 0, .96))
    bpy.context.view_layer.update()
    for thing in [*sum(ghosts, []), *hero, nozzle, *hand]:
        thing.hide_render = True
    only = os.environ.get('ONLY')
    if not only or only == 'back':
        studio.shoot('back', scale=1.25, samples=24, quality=74)
    if not only or only == 'people':
        for i, g in enumerate(ghosts):
            studio.shoot(f'ghost-{i}', g, scale=1.8, quality=84)
        studio.shoot('hero', hero, scale=1.8, quality=84)
        studio.shoot('nozzle', [nozzle, *hand], scale=1.8, quality=84)
    studio.done()
