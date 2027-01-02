# A shadow that found too little room is chosen again

28 December 2026 · Keep nearby detail loaded while turning

## Found

- On GitHub's Macs, and in software, the small scene "pieces near by" lacked shadows: 0.5 to 3.3 % of the dots were off, "round the corner" up to 7.9, other ones in each run.
- A list that is too short for what was chosen tells so once, and the shadow is asked for again with a longer list. But a view that looks the same as before, with nothing new on the card, isn't chosen again for 30 pictures. So the second drawing used the short list once more, and nobody asked a third time: 2,032 pieces were chosen, 1,024 had room, and half of the triangles threw no shadow until something else changed.

## Worked

- Whoever has too little room is chosen again at once ([chooser.ts](../../../src/marquetry/chooser.ts), `grows`). "Pieces near by" is 0.04 % off in three runs of three, the other three views 0.04 to 0.05.

## Open

- How often this happened in the fair isn't known. The sun's map there has room for far more, and grows while the scene opens.
