import unittest
import numpy as np
from shape_layers import ridges, score


class LayerTests(unittest.TestCase):
    def setUp(self):
        y,x = np.mgrid[0:160,0:160]
        self.field = np.exp(-((y-68-0.15*x)/1.9)**2) * 28
        self.field += 23*np.exp(-((x-61)/3.)**2)
        self.bounds = (25,25,135,135)
        self.ref = ridges(self.field, 1.5)

    def check(self, im):
        return score(self.ref, self.ref, ridges(im, 1.5), self.bounds)

    def test_polarity_and_gain(self):
        self.assertAlmostEqual(self.check(4*self.field+60).match, 1)
        self.assertAlmostEqual(self.check(80-self.field).match, -1)

    def test_coverage(self):
        self.assertEqual(self.check(0*self.field).match, 0)
        result = self.check(np.roll(self.field,13,axis=1))
        self.assertLess(result.match, .9)
        self.assertLess(self.check(self.field).shifted, .85)

    def test_bounds(self):
        with self.assertRaises(ValueError):
            score(self.ref,self.ref,self.ref,(5,40,120,110))

    def test_missing_detail(self):
        x=np.arange(160)
        small = np.exp(-((x-105)/1.5)**2)
        large = np.exp(-((x-49)/15)**2)
        a = np.tile(small+large,(160,1))
        b = np.tile(large,(160,1))
        def run(sigma):
            reference = ridges(a,sigma)
            return score(reference,reference,ridges(b,sigma),self.bounds)
        self.assertGreater(run(10).match,run(1.5).match + .3)


if __name__ == '__main__':
    unittest.main()
