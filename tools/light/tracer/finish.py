"""How surfaces throw light back, and what leaves, cloth and leaded glass let through.

All finishes share one piece of code with their numbers in tables, as asking a separate finish of each
mesh took nine tenths of the time.
"""
import re

import drjit as dr
import mitsuba as mi

MATT, GLOSS, LEAF, CLOTH, LAMP = range(5)
# Leaves of broad-leaved trees let through about as much as they throw back, and that is greener
# (PROSPECT, Jacquemoud and Baret 1990). Cloth and leaded glass let their own colour through.
LEAVES = (1.1, 1.3, 0.6)


def cloth(paint):
    """Pale cloth throws much back and lets the less through: together never more than nine tenths."""
    most = dr.maximum(dr.max(paint), 0.01)
    return dr.minimum(1, dr.maximum(0.9 - most, 0.05) / most)


# The mean of old and young leaves in src/plants/treeCrown.ts.
CROWN = (0.068, 0.099, 0.042)
PANE = re.compile(r'pane|glass|lattice|glazing|lantern|clerestory', re.I)
# Drawn on what lies behind them, so they are no body: lettering, labels, wires and the earth at a tree.
DRAWN = re.compile(r'^Signs|Tree feet|label|name$|board$|thread')
# Mirrors and polish are blurred to this once their light falls on something matt, where a sharper one
# only shows as grain (path space regularisation, Kaplanyan and Dachsbacher 2013).
BLUR = 0.3


def look(m):
    """The finish of a material of tools/exportFair.js as kind, roughness and metal. Nothing for what is no body."""
    kind, name = m['kind'], m['mesh'] + ' ' + m['name']
    if kind == 'clear':
        if DRAWN.search(m['mesh']):
            return None
        return 'clear' if PANE.search(name) or m['rough'] < 0.3 else None
    if kind in ('leaf', 'cloth', 'leaded', 'lamp'):
        return {'leaf': LEAF, 'lamp': LAMP}.get(kind, CLOTH), 1.0, 0.0
    rough, metal = round(max(BLUR, m['rough']), 1), round(m['metal'], 1)
    # Above this a gloss is as good as matt after the first reflection.
    return (MATT, 1.0, 0.0) if rough > 0.6 and metal < 0.2 else (GLOSS, rough, metal)


class Finish:
    """The finish at points of the scene, for light that comes and goes in the frame of the surface."""

    def __init__(self, kind, rough, metal, paint):
        self.gloss, self.leaf = kind == GLOSS, kind == LEAF
        self.thin = self.leaf | (kind == CLOTH)
        self.paint = paint
        self.matt = paint * (1 - metal)
        self.shine = dr.lerp(mi.Color3f(0.04), paint, metal)
        self.waves = mi.MicrofacetDistribution(mi.MicrofacetType.GGX, dr.square(rough), dr.square(rough), True)
        self.graze = dr.maximum(1 - rough, 0.04) - 0.04
        self.through = dr.select(self.leaf, mi.Color3f(*LEAVES), mi.Color3f(cloth(paint)))
        # How often a ray is sent to the gloss instead of the matt part.
        a, b = dr.mean(self.shine) + 0.05, dr.mean(self.matt)
        self.often = dr.select(self.gloss, dr.clip(a / (a + b), 0.15, 0.95), 0)

    def eval(self, wi, wo):
        """The share thrown from `wi` to `wo` times the cosine, and how often `sample` goes there."""
        up = dr.sign(wi.z)
        wi, wo = mi.Vector3f(wi.x, wi.y, wi.z * up), mi.Vector3f(wo.x, wo.y, wo.z * up)
        front = wo.z > 0
        c = dr.abs(wo.z) * dr.inv_pi
        f = self.matt * c * dr.select(front, 1, dr.select(self.thin, self.through, 0))
        pdf = c * dr.select(self.thin, 0.5, dr.select(front, 1 - self.often, 0))
        shiny = self.gloss & front & (wi.z > 1e-4)
        h = dr.normalize(wi + wo)
        turn = dr.maximum(dr.dot(wi, h), 1e-4)
        fresnel = self.shine + (1 - self.shine) * (1 - turn) ** 5
        many = self.waves.eval(h) * self.waves.G(wi, wo, h) / (4 * dr.maximum(wi.z, 1e-4))
        # What the polish throws back does not reach the paint under it, on the way in and out.
        # A rough polish throws back less at a low angle.
        lost = lambda c: 0.96 - self.graze * (1 - c) ** 5
        f = dr.select(shiny, f * 1.04 * lost(wi.z) * lost(wo.z) + fresnel * many, f)
        pdf = dr.select(shiny, pdf + self.often * self.waves.pdf(wi, h) / (4 * turn), pdf)
        return f, pdf

    def sample(self, wi, which, spot):
        """A way on, and what is left of the light there."""
        up = dr.sign(wi.z)
        front = mi.Vector3f(wi.x, wi.y, wi.z * up)
        matt = mi.warp.square_to_cosine_hemisphere(spot)
        matt.z = dr.select(self.thin & (which < 0.5), -matt.z, matt.z)
        h, _ = self.waves.sample(front, spot)
        wo = dr.select(self.gloss & (which < self.often), mi.reflect(front, h), matt)
        wo.z *= up
        f, pdf = self.eval(wi, wo)
        return wo, dr.select(pdf > 1e-6, f / pdf, 0)
