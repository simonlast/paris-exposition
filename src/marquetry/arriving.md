# How detail arrives

What must hold, how it works, and where it does not hold yet. Whoever changes `store.ts`, `chooser.ts`, the arrival in `joined.ts`, or anything that swaps one shape for another changes this page with it.

## What must always hold

1. **Nothing goes before its replacement can be drawn.** That holds when the line is slow, a file fails, the page is slow or the card is full. With too little room all gets coarser together.
2. **The parts of a thing go together.** Trunk, leaves, shadow and reflection never show different states of the same tree.
3. **What stands in has the outline, volume, tone and shadow of the finished thing.** Only fine detail may be missing. Loading looks like something soft becoming sharp, never like a change of shape, shadow or light.
4. **Nothing that was asked for and is still missed is thrown away.** Waiting is counted in seconds, never in pictures: a slow page draws few.

`node tools/proof/flashes.mjs` measures the third on a real visit, and with it what breaks the first two. See [proof.md](../../docs/proof.md#whether-loading-shows).

## How it works

- **A shape is cut into steps.** Each step replaces a few coarse pieces by finer ones and knows how far off the shape is without it, in metres (`error`). The simplest pieces come with the shape and never leave.
- **The card chooses** in every picture (`chooser.ts`). It goes down the steps until what is left to gain is less than a dot. If a step is not there it draws the coarser pieces, and says which step it missed and by how many times.
- **The store fetches** (`store.ts`): what is missed most comes first. A step is only taken in once all it stands on is there, so pieces never overlap or leave a hole. A step goes only when nothing stands on it and no view uses it.
- **A place has a file of its own** (`drawn.ts`) with just the pieces that are drawn there. What it leaves out is always covered by finer pieces that came with it, and those may not go before the gap is filled (`lean`).
- **What stands everywhere** says which steps come early and stay (`Everywhere`): down to `outline` before all else, down to `later` once all outlines are there.
- **An error in metres doesn't tell that a thing is another thing.** Without its later steps a lawn is a few huge blades, and off by a centimetre only. So whatever `Everywhere` names counts as missed by as much as the thing is wide (`plainer` in `store.ts`): it comes before all that only makes others finer. On a leap it comes right after the outlines, if it shows more than 32 dots wide there.
- **Shapes that nobody sees from the first view** come after it (`fillIn`). A set that is filled again while one walks is never among them.

So within one shape the first rule holds by itself: what is on screen stays until the finer step can be drawn. It breaks where the page changes to **another shape**, because the card then starts from the simplest pieces of that one.

## What comes late dissolves in

A finer step replaces the coarser pieces in one picture, and that would show as a flash. So the picture before passes over into the new one, evenly, within a third of a second. Nothing is drawn twice.

- The chooser tells which steps have come since the last choice and how rough each copy was without them (`arrived`). What was off by less than two dots, or is out of view, isn't told.
- `arrivals.ts` lays their balls over the picture in 64 x 40 tiles, each with the time it has left.
- `steady.ts` holds what each dot showed before, followed back through the depth, and normally throws away what no longer fits. In those tiles it lets it fade. What still stands elsewhere, such as a post that one walks past, is told by its depth and thrown away as ever.
- Light and shadow have no place of their own. They fade the same way over the whole picture, but only while the eye rests.

It hides that a thing changes, never that it is missing: the four rules hold without it.

## Another shape for another distance

Avoid it. A shape in pieces gets simpler by itself, and `hasVersions` draws only its finest version for that reason. Where it can't be avoided, the old shape stays until the new one can be drawn to within about 3 dots, and the new one is asked for some metres ahead.

| Who swaps                                       | State on 29 December 2026                                                                      |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Wood of trees (`crownLevels` in `treeCrown.ts`) | Holds since `standIns.ts`. Before, a trunk was gone for up to 8 s                              |
| Leaves of trees (`treeCrown.ts`)                | They wait for their own lists, not for the shapes of their leaves                              |
| Lawns and meadow (`lawns.ts`, `meadow.ts`)      | Hold. A tile without its steps is bare, so all of its few shapes are always there (`looks.ts`) |
| Beds (`bedding.ts`)                             | Hold. The new core gets one version of each plant                                              |
| `T.LOD`                                         | Holds. `finest.ts` keeps the finest version, which gets simpler by itself                      |

## Shadows

A shadow map draws the same shapes with its own, larger limit of error, so a tree whose steps have not come throws the shadow of a few large triangles. Until the shapes close by have what their shade needs, the large map made from the finished fair has the shade, and the crisp shadows stay shut (`sunCircle.ts`, `shapeless` in `store.ts`). What a shape needs for that is its outline. A shrub has its outline and still throws only 11 to 67 % of its shade, as few of its leaves are left, so such shapes say `shade` and wait for their `later` steps as well.

The wanted state: each thing throws its shadow from one fixed version that is there from the start, and only the edge of the shadow ever gets finer.
