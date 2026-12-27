# Slanted shop panes mirror the right thing

22 December 2026 · Materials, bridge shops

> the reflection in the right side of the ecker window is wrong, it stretches weirdly
>
> Simon, on release 25.1

## Worked

- Both panes of Becker fils smeared the walls opposite into flat bands at their edges. The bay is squeezed along one side to fit between its piers. The mirror picture was drawn for the way a slanted pane really faces, but the shader took its normal from the squeezed matrix, a few degrees off, and looked past the edge of that picture. The shader now takes the true normal.
- The picture also reaches a little further, by the most that a pane may lean, measured in degrees and not as a share of the screen. Before, a hair-thin smear could show with a long lens and at the edge of the screen.
- Checked standing still and in steps of 20 cm past the window, on release 25.1 and on the new Becker window, and at Siégel and L'Acropole.
