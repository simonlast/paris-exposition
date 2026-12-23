# Lighter photographs, the same to the eye

23 December 2026 · Photographs · all of `public/photos`

## Worked
- 25 scans had been opened and saved again at JPEG quality 100, which triples their size and adds nothing. `tools/shrinkPhotos.py` tries 90 to 95 and takes the quality closest to the file. It lands on the quality the scan had before, so the change is a tenth of a grey level of 255, and at most 0.4 in any patch of 32 pixels. 97 MB became 35 MB at the same size in pixels.
- Looked at four scans at eight times their size, old beside new: stone grain, petals, brick and a relief. No difference to be seen.
- Eight files that the site never opens went from `public` to `research/photographs`: 32 MB.

## Kept
- The files as the museums published them are in the project's shared folder, `photos-originals/scans-as-published.tar`, and in the history of this repository. Their sizes and checksums are in `research/photographs/originals.json`.

## Next time
- Run the script on a folder for the originals after adding large scans.
