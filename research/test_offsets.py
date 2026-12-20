"""Control cases for the fixed-pose offset diagnostic."""

import unittest

import numpy as np
from scipy.ndimage import gaussian_filter
from offsets import offsets


class Offsets(unittest.TestCase):
    def setUp(self):
        yy, xx = np.indices((336, 448))
        rng = np.random.default_rng(1925)
        self.texture = gaussian_filter(rng.normal(0, 45, xx.shape), 1.5) + 128
        self.grid = 110 + np.cos(xx * np.pi / 8) * 50 + np.sin(yy * np.pi / 10) * 50

    def test_identity(self):
        rows = offsets(self.texture, self.texture)
        self.assertEqual(rows["attempted"], rows["accepted"])
        self.assertTrue(
            all(
                v["dx"] == v["dy"] == 0 and v["correlation"] == 1.0
                for v in rows["vectors"]
            )
        )

    def test_shift_with_inverted_contrast_and_blur(self):
        sim = gaussian_filter(np.roll(255 - self.texture, (-6, 13), axis=(0, 1)), 0.75)
        rows = offsets(self.texture, sim)
        self.assertGreaterEqual(rows["accepted"], 2)
        for v in rows["vectors"]:
            self.assertEqual((v["dx"], v["dy"]), (13, -6))

    def test_repeated_and_ambiguous(self):
        for a in (
            self.grid,
            np.zeros_like(self.grid),
            self.grid[:1].repeat(336, axis=0),
        ):
            self.assertEqual(offsets(a, a)["accepted"], 0)

    def test_repeat_beyond_displacement_limit(self):
        # The neighbouring bay at +58 would otherwise yield a perfect
        # match at -6 within the allowed 36-pixel displacement.
        tile = np.tile(self.texture[:, :64], (1, 8))
        self.assertEqual(offsets(tile, np.roll(tile, 58, axis=1))["accepted"], 0)

    def test_narrow_fascia_is_symmetric(self):
        # There is room for only one row of windows. A vertical shift
        # must not drop a whole sign just because it goes upwards.
        a = self.texture[:151, :]
        for dx, dy in [(1, 1), (-1, -1), (7, -6), (-7, 6)]:
            b = np.roll(a, (dy, dx), axis=(0, 1))
            rows = offsets(a, b)
            self.assertGreater(rows["attempted"], 0)
            self.assertEqual(rows["accepted"], rows["attempted"])
            for v in rows["vectors"]:
                self.assertEqual((v["dx"], v["dy"]), (dx, dy))

    def test_mismatched_sizes(self):
        with self.assertRaises(ValueError):
            offsets(self.grid, self.grid[1:])


if __name__ == "__main__":
    unittest.main()
