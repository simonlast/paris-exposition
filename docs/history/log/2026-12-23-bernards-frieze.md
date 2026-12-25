# Joseph Bernard's real dancers round the Collectionneur's salon, and the Sèvres garden in its true place

23 December 2026 · South esplanade · branch claude/project-thread-hawuqn

Simon, 23 December: "Joseph Bernard's dancers are partially cut off and not rendered."

## Worked
- The figures round the salon were ours, thin and far apart. Bernard's plaster of the same dance survives in Nantes. Both plates of 1925 were unrolled from the round wall with their solved cameras, and the plaster's figures laid over them: the dancer with the cloth on the left, the three dancers in the middle and the first two women on the right fall on his within about 5 cm.
- The frieze is 1.9 m high and starts at 6 m. Ours started 9 cm higher.
- `tools/rotunda_frieze.py` goes from the photograph of the plaster to three carved panels, bent to the wall with `panel.py --bend`.
- The Sèvres garden, its halls, the lily pool and ten cameras moved together, 0.28 m west and 1.23 m south. This ends the old contradiction between four photographs and the air photograph: each was right about something else.
- Roses round the lily pool flower where A45501S and A45520S show them, salmon beside the south-west arch and blush elsewhere, and the pool has slow, soft waves.
- The curtains behind the round salon's windows drew black: the room's own dim light took them in. Its oval in `src/renderer/bounce.ts` now ends at the wall.
- "Real 3D reliefs" and "nothing wet" (Simon, 23 December) are rules in `CLAUDE.md`, the statue craft, the ground page and the critic's brief.

### The faces, for release 35
- The figures had blank faces. All three panels were read again from three photographs of the plaster: Nantes from the front, Nantes from its left end, and the Paris cast of the middle, which is five times sharper. The Paris cast also gives the two standing women on the left panel.
- What makes the estimator read a relief: a figure that fills the crop from head to foot, no frame or white margin, 700 pixels, full contrast for a pale photograph, and trying four or five seeds. The rows that worked are in `reads` in `tools/rotunda_frieze.py`.
- In the Nantes photograph a face is seven pixels wide. Where nothing else shows it, the face is one of Bernard's own from the Paris cast, turned to fit (`faces`).
- The orange peel on the wall is gone. Heights are smoothed along steep edges, which ends the teeth seen from the side.
- Blind judges, old against new, 0 is real carving: left 4.5 to 2.5, middle 3.5 to 3, right 3.5 to 2.5. The right one lost twice first. It won with the gowns, the group behind and the seat from the first round, and only the dancer, her cloth, the fiddle and three faces new. After that judge the first dancer got her old profile back, which the judge had liked better.

## Did not work
- Marks on the bare ground, from even noise and then from facets with their own slant: both read as orange peel in raking sun. The plaster is worked all over with a fine tool, but no photograph shows it closely enough to copy. The ground now only swells a little.
- The galleries' carving after Bernard's marble of 1913, laid on the salon in place of ours. It has deeper shadows, richer cloth and more of the hair, but a blind judge who saw both chose the plaster's reading on all three panels (left 2.5 against 4, middle 2.5 against 3.5, right 2 against 3.5): faces like masks, notches at the waists, rippled cloth. The marble also differs from the fair's plaster: its couple wears skirts where the plaster has bare legs. A first look at the pictures side by side had favoured the marble.
- A borrowed face on a head whose own profile can be read: the judge found it smeared.
- The cloth over the children, read from the shading of A46723S: a smudge. It stays out.
- Reading the relief after the figures were laid out on an empty panel: the estimator took the panel for a sheet of paper and most figures came out flat. It has to read stretches of the plaster as they are, close up, and its answer changes with the seed.
- The musicians at the left end stayed flat from every crop and seed, and a version traced by hand looked traced. Their shape now comes from the galleries thread's panels of the same plaster for Bernard's court, laid over ours at 0.65 of the size.
- Critics of the first carving found a torn head on the left, a square edge round the middle group and pasted ground. The groups now have their own outlines, and their ground fades into the panel.
- The first stone colour was that of the free statues, and stood out a third paler than the wall round it. It is now cut to match the wall (`coated` in `src/sculptureSites.ts`).

## Inferred
- The slight swell of the bare ground.
- The features of most small faces. Which way each head turns is Bernard's, eyes and mouth come from other figures of his.
- The musicians at both outer ends. The plates hide or blur them. The plaster begins and ends with them.
- Which two women stand in the left panel. These come nearest in pose and outline.

## Left out
- One half-hidden head behind the women of the left panel. The other is in since the faces were read again.
- Something like a veil or a branch over the children in the middle panel. It can be seen in A46723S, but not read.

## Looked at from
Below in front, below on the east and the west, both plates' own places, the lily garden and the street side of the halls.

## Open
- Worst now, close up: flat chest of the standing woman (left), gouges in the cymbal player's face (middle), dark eye and mitten hand of the second dancer and melted children (right).
- The plaster's stippled ground, which needs a close photograph.
- A46723S shows "J. BERNARD" cut into the band under the frieze at the right. Not built.
- A47092S stood against the hall's west wall, which moved. Its camera went 25 cm west and 30 cm south, with its angle to match.
