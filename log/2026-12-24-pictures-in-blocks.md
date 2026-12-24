# Pictures in blocks

24 December 2026 · Renderer

## Worked

- **Found.** Of the 6.6 GB that the page makes on the card, 5.0 GB are pictures, and 2.2 GB of those are surfaces with all
  their smaller sizes at four bytes a dot. Nothing was packed, as files in a packed format would be five to ten times
  larger to download than ours.
- **Now** the card packs them itself once they lie there (BC7, one byte a dot, `src/marquetry/blocks.ts`). The download
  stays as it is.

## How it works

- Each block of 4 by 4 dots is tried in up to five ways of the format. The shader knows what each way would show, so it
  adds up how far the packed picture is off. A picture is only exchanged if it is off by a step of 255 or less on average
  (46 dB) and at most one block in 200 by more than eight steps. Any other stays as it was.
- `packSome` in `src/marquetry/gl.ts` takes the largest picture that nobody has changed for a while. Whoever writes to a
  packed one finds it unpacked first, so three.js and the fair need not know of any of this. A picture that keeps
  changing is left alone after three tries.
- `src/renderer/packAway.ts` lets the card pack at full speed while nobody looks, and for about a millisecond beside
  each frame while somebody does.

## Tried on the 79 largest pictures from files

| What                                                           | Off (dB, more is better)   |
| -------------------------------------------------------------- | -------------------------- |
| Sky, shop displays, wear, metals                               | 49 to 66                   |
| Bark, oak, stucco, Dumas' sheet, shade of reliefs              | 46 to 49                   |
| Slopes of reliefs (normal maps), gilding, foliage, ground plan | 37 to 45: stay as they are |
| Turf, far outskirts                                            | 33 to 34: stay as they are |

## Good to know

- A container's software card reads packed pictures only where something is drawn, not in a compute shader. There it gives
  zeros, without a word.
- A picture can only be packed if both sides divide by four.
- `check:webgpu` handed all its pictures to Node as lists of numbers. Four more of them, and the browser gave up with
  "Execution context was destroyed". They go as text now.

## Open

- Slopes of reliefs: two channels in a format of their own, with the third worked out in the shader.
- The first visit still needs the room for all pictures once before they shrink.
