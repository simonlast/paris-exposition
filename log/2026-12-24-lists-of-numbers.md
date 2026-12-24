# Lists of numbers were copied for every dot

**Found.** In a dark passage of the Pavillon du Vitrail a frame took 187 to 213 ms on the Mac, even
standing still. Its walls and floor mirror the lit windows (`src/vitrail/gallery.ts`), and for that
they run through 12 windows and 46 panels at every dot. Without the finish of the walls the card
needed 72 ms instead of 197, without the floor's 133.

**Cause.** The lists are fixed numbers in the shader. The translator to WGSL writes a whole list
into a variable each time one entry is read, so every step of the loop copied all 46 panels.

## Worked

**Mended** in the renderer, not in the passage: `lists` in `src/marquetry/glsl.ts` puts every list
of fixed numbers once at the top of the shader. The numbers are the same, so the picture should be
too. It also reaches the ground's tiles, the lanterns in the bounced light and any later list.

The passage takes 6.4 ms on the Mac's card instead of 175 and 202, and the picture is the same. Elsewhere
nothing changed, as no such lists were in view.

Shaders kept with the site have to be made anew (`tools/keepShade.mjs`).
