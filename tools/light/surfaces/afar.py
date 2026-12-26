"""Packs what the walk needs from afar anew, so that it fits the card and comes over the net in time.

A square leaves light of 80 cm a spot in cells that reach as far as one can see, and all of the fair is within that.
For one place these were 16,000 pages, four times what the card has room for, and 280 MB. Here
the 80 cm go only to those who are near enough to tell them, and large faces get a coarser picture for farther off.
What is small there has its corners. join.py asks for it.
"""
import numpy as np
from scipy.ndimage import distance_transform_edt

from demand import TILE
from pack import PAGE, file_of, picture, runs, shelves
from samples import PATCH, STEP
from shapes import moved

# Side of the cells of 80 and 160 cm a spot. src/light/surfaces.ts says up to where each is fetched.
SIDES = [128, 256]
# How long a face must be, in metres, to have a picture of each.
LONG = [8, 24]
FLAT = 14


def unpacked(pages):
    """The other way round than `picture` in pack.py: number, column, row, channel."""
    a = pages.transpose(0, 2, 3, 1).copy()
    a[:, :, 0] = np.cumsum(a[:, :, 0], axis=1, dtype='u1')
    return np.cumsum(a, axis=2, dtype='u1')


def count(many, patches, level):
    return -(-np.minimum(PATCH, many - np.asarray(patches) * PATCH) // 4 ** level)


def patches_of(some):
    return np.concatenate([np.arange(a, a + n) for a, n in zip(some[::2], some[1::2])])


def spots_of(numbers, level):
    """Spots of a face at a level, along both sides."""
    return np.ceil(numbers[12:14] / 2 ** level - 1e-4).astype(int) + 1


def place_of(head, copy, numbers, spot):
    """Where a spot of a face lies in the fair. What the numbers leave open is as in the middle of the shape."""
    A = np.stack([numbers[:3], numbers[4:7], numbers[8:11]]).astype('f8')
    b = np.array([numbers[3] if A[0].any() else 0, spot[0] - numbers[7], spot[1] - numbers[11]])
    there = np.linalg.norm(A, axis=1) > 0
    size, middle = head['size'], (head['low'] + head['high']) / 2
    # In metres, or a flat shape would be left along its thin side.
    A, b = A[there] / size, b[there] - A[there] @ middle
    return moved(head['M'][copy].astype('f8'), middle + np.linalg.lstsq(A, b, rcond=None)[0] / size)


class Afar:
    def __init__(self, home):
        self.home, self.words, self.places, self.tiles, self.numbers = home, {}, {}, {}, {}

    def add(self, told, raw):
        """Takes in a cell of 80 cm."""
        home, at = self.home, 0

        def take(many):
            nonlocal at
            at += many
            return raw[at - many:at]

        for si, level, some, space in told['places']:
            for p, n in zip(patches_of(some), count(home.heads[si]['many'], patches_of(some), level)):
                self.places[si, level, int(p)] = take(8 * n), space
        for copy, level, some in told['words']:
            many = home.heads[self.shape(copy)]['many']
            for p, n in zip(patches_of(some), count(many, patches_of(some), level)):
                self.words[copy, level, int(p)] = take(8 * n)
        for copy, ids in told['faces']:
            for face, one in zip(ids, np.frombuffer(take(4 * FLAT * len(ids)), '<f4').reshape(-1, FLAT)):
                self.numbers[copy, face] = one
        pages = np.frombuffer(take(8 * PAGE ** 2 * told['pages']), 'u1')
        # The two of a page behind one another, eight channels for each spot.
        pages = unpacked(pages.reshape(-1, 4, PAGE, PAGE)).reshape(-1, 2, PAGE, PAGE, 4)
        pages = np.concatenate([pages[:, 0], pages[:, 1]], -1)
        for copy, face, level, x, y, page, left, top, *_ in told['tiles']:
            numbers = self.numbers[copy, face]
            if self.long(numbers, level) < LONG[0]:
                continue
            w, h = np.minimum(spots_of(numbers, level) - TILE * np.array([x, y]), PAGE)
            self.tiles[copy, face, level, x, y] = pages[page, top:top + h, left:left + w].copy()

    def shape(self, copy):
        return int(np.searchsorted(self.home.first, copy, 'right') - 1)

    @staticmethod
    def long(numbers, level):
        return max(numbers[12:14]) / 2 ** level * STEP * 16

    def coarser(self):
        """Pictures with every second spot, from those of a face that lie side by side."""
        under = {}
        for (copy, face, level, x, y), a in self.tiles.items():
            if self.long(self.numbers[copy, face], level) >= LONG[1]:
                under.setdefault((copy, face, level + 1, x // 2, y // 2), []).append((x % 2, y % 2, a))
        for name, some in under.items():
            whole, there = np.zeros((2 * TILE + 1, 2 * TILE + 1, 8), 'u1'), np.zeros((2 * TILE + 1,) * 2, '?')
            for x, y, a in some:
                part = np.s_[y * TILE:y * TILE + a.shape[0], x * TILE:x * TILE + a.shape[1]]
                whole[part], there[part] = a, True
            w, h = np.minimum(spots_of(self.numbers[name[:2]], name[2]) - TILE * np.array(name[3:]), PAGE)
            a, there = whole[::2, ::2][:h, :w], there[::2, ::2][:h, :w]
            if not there.all():
                # What nobody sees, or the last half of a spot.
                a = a[tuple(distance_transform_edt(~there, return_distances=False, return_indices=True))]
            yield name, a

    def cells(self):
        """Gives each new cell: its name, its head, and its file."""
        home, all_ = self.home, {}

        def at(fine, p):
            side = SIDES[fine - 4]
            return all_.setdefault((fine, int(p[0] // side), int(p[2] // side)), dict(words={}, tiles=[]))

        stands = {}
        for (copy, level, p), data in self.words.items():
            if copy not in stands:
                h = home.heads[self.shape(copy)]
                stands[copy] = moved(h['M'][copy - home.first[self.shape(copy)]].astype('f8'), h['middles'])
            at(4, stands[copy][p])['words'].setdefault((copy, level), []).append((p, data))
        for fine, some in ((4, self.tiles.items()), (5, self.coarser())):
            for (copy, face, level, x, y), a in some:
                si = self.shape(copy)
                spot = (np.array([x, y]) * TILE + np.array(a.shape[1::-1]) / 2) * 2 ** level
                p = place_of(home.heads[si], copy - home.first[si], self.numbers[copy, face], spot)
                at(fine, p)['tiles'].append((copy, face, level, x, y, a))
        for name in sorted(all_):
            yield name, *self.packed(all_[name])

    def packed(self, cell):
        head = dict(places=[], words=[], faces=[], pages=0, masks=0, tiles=[], shared=[])
        parts, need, faces = [], {}, {}
        for copy, level in cell['words']:
            need.setdefault((self.shape(copy), level), set()).update(p for p, _ in cell['words'][copy, level])
        for (si, level), some in need.items():
            if len(self.home.heads[si]['M']) > 1:
                head['shared'].append([si, level])
                continue
            by = {}
            for p in sorted(some):
                by.setdefault(self.places[si, level, p][1], []).append(p)
            for space, those in by.items():
                head['places'].append([si, level, runs(those), space])
                parts += [self.places[si, level, p][0] for p in those]
        for (copy, level), those in cell['words'].items():
            those.sort(key=lambda one: one[0])
            head['words'].append([copy, level, runs([p for p, _ in those])])
            parts += [data for _, data in those]
        for copy, face, *_ in cell['tiles']:
            faces.setdefault(copy, set()).add(face)
        for copy, ids in faces.items():
            head['faces'].append([copy, sorted(ids)])
            parts += [self.numbers[copy, face].tobytes() for face in sorted(ids)]
        laid, head['pages'] = shelves([one[5].shape[1::-1] for one in cell['tiles']], PAGE)
        sheets = np.zeros((head['pages'], PAGE, PAGE, 8), 'u1')
        for (*one, a), (page, left, top) in zip(cell['tiles'], laid):
            sheets[page, top:top + a.shape[0], left:left + a.shape[1]] = a
            head['tiles'].append([*one, page, left, top, -1, 0, 0])
        parts += [picture(half) for sheet in sheets for half in (sheet[..., :4], sheet[..., 4:])]
        return head, file_of(head, parts)
