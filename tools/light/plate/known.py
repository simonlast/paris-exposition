"""Writes src/archive/surveys/lightPlates.json: which photographs have light of their own, and where it lies.

    python3 tools/light/plate/known.py          those in public/light/plates
    python3 tools/light/plate/known.py --home   moves them to .test/plates-home/plates, each
                                                named by what is in it, for the bucket beside
                                                the shapes (tools/publish)

All photographs take about 170 MB, too much for the repository and the site.
"""
import hashlib, json, os, shutil, sys

FOLDER, HOME, LIST = 'public/light/plates', '.test/plates-home/plates', 'src/archive/surveys/lightPlates.json'
told = json.load(open(LIST))
parts = {}
for name in os.listdir(FOLDER) if os.path.isdir(FOLDER) else []:
    if name.endswith('.webp'):
        photo, part = name[:-5].rsplit('-', 1)
        parts.setdefault(photo, set()).add(part)
here = sorted(p for p, has in parts.items() if has == {'sky', 'sun', 'depth'})
# An empty mark means public/light/plates, which only holds what is there now.
photos = {p: mark for p, mark in told['photos'].items() if mark}
for photo in here:
    photos[photo] = ''
    if '--home' in sys.argv:
        files = {part: f'{FOLDER}/{photo}-{part}.webp' for part in ('sky', 'sun', 'depth')}
        mark = hashlib.sha256(b''.join(open(f, 'rb').read() for f in files.values())).hexdigest()[:10]
        os.makedirs(HOME, exist_ok=True)
        for part, f in files.items():
            shutil.move(f, f'{HOME}/{photo}-{mark}-{part}.webp')
        photos[photo] = mark
told['photos'] = dict(sorted(photos.items()))
with open(LIST, 'w') as f:
    f.write(json.dumps(told, indent=2) + '\n')
print(len(here), 'photographs here,', len(photos), 'in all')
