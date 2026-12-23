"""Heights of a low relief from the light and shade of one plate.

A face that turns to the light is pale and one that turns away is dark, so the tone gives
the slope along the light. `slopes` fits one surface to all of those slopes at once, and keeps
it smooth across the light, where the plate says nothing. Lit again from the same side the
surface gives the plate back, and lit from any other side it still reads as carving. Outlines
traced by hand came out as cut biscuits, and heights taken straight from tone as crumpled foil.

It needs a relief of one even colour, with its broad light and its grain taken out first.
"""
import cv2
import numpy as np


def slopes(tone, angle=62, reach=60, smooth=.12, flat=.0009, wrap=False):
    """tone: 1 where the face is level. angle: the way the light falls, in degrees, 90 is
    straight down the picture and 0 to the right. Slopes fade out over `reach` pixels, so the wall
    stays level. Returns heights in pixels, for a slope of 1 where the tone is twice the level's."""
    s = np.clip(np.where(tone > 1, tone - 1, 0.9 * (tone - 1)), -.75, .53).astype('f4')
    s -= cv2.GaussianBlur(s, (0, 0), reach, borderType=cv2.BORDER_REFLECT)
    pad = 0 if wrap else 80
    s = np.pad(s, pad)
    dx, dy = np.cos(np.radians(angle)), np.sin(np.radians(angle))
    fy = np.fft.fftfreq(s.shape[0])[:, None] * 2 * np.pi
    fx = np.fft.rfftfreq(s.shape[1])[None] * 2 * np.pi
    along, across = 1j * (dx * fx + dy * fy), 1j * (dx * fy - dy * fx)
    q = np.fft.rfft2(s) * np.conj(along) / (abs(along) ** 2 + smooth * abs(across) ** 2 + flat)
    h = np.fft.irfft2(q, s.shape)
    return (h[pad:-pad, pad:-pad] if pad else h).astype('f4')


def settle(h, up, down):
    """Level the middle at 0 and ease the extremes, so nothing stands higher or lies deeper than that."""
    h = h - np.median(h)
    return np.where(h > 0, up * np.tanh(h / up), down * np.tanh(h / down)).astype('f4')
