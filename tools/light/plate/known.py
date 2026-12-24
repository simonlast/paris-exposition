"""Writes src/lightPlates.json: the photographs whose light lies in public/light/plates."""
import json, os

FOLDER = 'public/light/plates'
parts = {}
for name in os.listdir(FOLDER):
    if name.endswith('.webp'):
        photo, part = name[:-5].rsplit('-', 1)
        parts.setdefault(photo, set()).add(part)
known = sorted(p for p, has in parts.items() if has == {'sky', 'sun', 'depth'})
with open('src/lightPlates.json', 'w') as f:
    f.write(json.dumps(known) + '\n')
print(len(known), 'photographs')
