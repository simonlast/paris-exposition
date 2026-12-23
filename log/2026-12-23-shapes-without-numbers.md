# Shapes that are drawn in pieces come without their numbers

23 December 2026 · Marquetry, `?gpu&core=new`, builds with `MARQUETRY=1`

## Worked

- The page made or loaded every whole shape, looked for its pieces and threw the numbers away. Now the build opens the fair once, watches every list of numbers through a proxy, and writes the finished shapes again without the lists that nobody read ([how](../docs/loading.md)). All finished shapes, statues included, are 20 MB to load instead of about 290.
- In a container without a graphics card, the same build with and without the numbers: 250 instead of 565 MB arrive before the first picture, the page takes at most 3.7 instead of 5.1 GB, and drawing starts after 48 instead of 59 s.
- 11 of those seconds were plants within arm's reach. The old way to draw leaves them for later, Marquetry needs them at once, and the page grew them on its main thread. They come from files now.
- To find what still kept numbers, the build noted who read each list first. Three causes held 530 MB: a box that was measured again though the shape knew it, white that is added to shapes without a colour (such a list is now known by what it comes to), and versions of plants that Marquetry never draws.
- Nothing looks different: after joining, 24,000 entries (place, finish, copies, colours, box and the head of the pieces) are the same to the last bit both ways. Only the close-up versions of statues differ. They used to wait for their numbers and were drawn whole. Now only their pictures are waited for, and they are drawn in pieces.
- Steps of a shape that nobody can come near enough to see are no longer left out: that saved 0.3 of 1,116 MB and was wrong for things that move.

## Did not work

- Cutting ran out of memory again and again as the fair grew. The ready-made shapes were made twice at the same time, because the root of the site was written in two ways. The page also held 2.3 GB of pictures that cutting never looks at, now closed. It takes about 5 GB for the page and 4 GB beside it.
- Noting the lists of a shape at the end of building: by then builders had given it more of them. They are noted as they arrive.
- The first view and the comparison of all shapes were right, and still the picture went black on going to a statue from the entrance. Joining takes a mesh out of the scene. When the pictures of a statue arrived, `addLevel` put its close-up shape back, and it was drawn with empty lists. The set now only chooses it. Go somewhere before you trust a change here. If an empty list is ever drawn, the console says how long it was, which told this one apart from the meadow we first suspected.
- Leaving out every list that was neither read, cut nor drawn while the build looked. Meadow grass joins the scene only when somebody comes near, and says so in `scene.userData.later`. The build listens to that now.

With two of the six files refused, 319 shapes and the statues, the page made those shapes itself and joined them. Joining then began at 53 instead of 24 seconds.

## Open

- The times on the Mac mini.
- Of the 24 s until joining, building the scene on the main thread is still most. Joining takes 13 s more, much of it comparing the text of shaders.
