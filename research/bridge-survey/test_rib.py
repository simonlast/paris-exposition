"""Synthetic controls for the rib repeat diagnostic."""

import unittest

import numpy as np

from rib import agreement, spectrum


class TestPitch(unittest.TestCase):
    def test_phases_and_pitch(self):
        x = np.arange(1800) / 180

        def wave(frequency, phase=0.0, gain=15.0):
            a = 128 + gain * np.cos(x * 2 * np.pi * frequency + phase)
            return spectrum(np.stack([a, 255 - a]), 180)

        base, old = wave(3), wave(4.2)
        self.assertEqual(base[0], 3)
        self.assertEqual(old[0], 4.2)
        self.assertLess(abs(agreement(base, old)), 0.005)
        self.assertGreater(agreement(base, wave(3, gain=8)), 0.999)
        self.assertLess(agreement(base, wave(3, np.pi)), -0.999)
        self.assertLess(abs(agreement(base, wave(3, np.pi / 2))), 0.005)

    def test_no_signal(self):
        with self.assertRaises(ValueError):
            spectrum(np.ones((10, 1800)), 180)


if __name__ == "__main__":
    unittest.main()
