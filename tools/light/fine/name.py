"""Name the squares by what is in them, as their home wants it: python3 name.py FOLDER HOME OUT

Writes the files to OUT/light and the list that finds them there to OUT/fine.json. The same
light always gives the same names, so a visitor's stored files stay right for ever.
"""
import hashlib
import json
import os
import shutil
import sys


def main(folder, home, out):
    with open(f'{folder}/fine.json') as file:
        plan = json.load(file)
    os.makedirs(f'{out}/light', exist_ok=True)
    names = []
    for layer, x, z, *_ in plan['squares']:
        own = f'{folder}/{"air" if layer == 3 else layer}-{x}-{z}.fine'
        with open(own, 'rb') as file:
            names.append(hashlib.sha256(file.read()).hexdigest()[:20])
        shutil.copyfile(own, f'{out}/light/{names[-1]}.fine')
    if os.path.exists(f'{folder}/crowns.fine'):
        with open(f'{folder}/crowns.fine', 'rb') as file:
            plan['crowns'] = hashlib.sha256(file.read()).hexdigest()[:20]
        shutil.copyfile(f'{folder}/crowns.fine', f'{out}/light/{plan["crowns"]}.fine')
    with open(f'{out}/fine.json', 'w') as file:
        json.dump({**plan, 'home': home, 'names': names}, file, separators=(',', ':'))
    print(len(names), 'squares,', len(set(names)), 'files')


if __name__ == '__main__':
    main(*sys.argv[1:])
