"""Check the image judge with synthetic perturbations of the original scan."""
import contextlib
import io
import unittest

import numpy as np
from scipy.ndimage import gaussian_filter, shift

from judge import SOURCE, light, measure, read


class PassageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ref = read(SOURCE)

    def setUp(self):
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))

    def test_reference(self):
        self.assertEqual(min(measure(self.ref, self.ref).values()), 4)
        self.assertEqual(light(self.ref, self.ref), 4)

    def test_blank(self):
        blank = np.full_like(self.ref, 127.)
        self.assertEqual(max(measure(self.ref, blank).values()), 0)
        self.assertEqual(light(self.ref, blank), 0)

    def test_offset(self):
        offset = shift(self.ref, (7, 10), order=1, mode='nearest')
        scores = measure(self.ref, offset)
        self.assertLessEqual(scores['camera'], 1)
        self.assertLessEqual(scores['courses'], 2)
        self.assertLessEqual(scores['intrados'], 2)

    def test_blur(self):
        scores = measure(self.ref, gaussian_filter(self.ref, 7))
        self.assertLessEqual(scores['fan grooves'], 2)

    def test_overlit(self):
        overlit = self.ref.copy()
        overlit[420:740, 590:880] = 165
        self.assertLessEqual(light(self.ref, overlit), 1)


if __name__ == '__main__':
    unittest.main()
