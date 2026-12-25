// Ferronnerie Paul Kiss, plot 15 on the river. Metres in the shop's own frame:
// x to the right, y up from the deck, z towards the parapet. The front was read
// on A45530 after straightening it at the plane of the glass, which leaves about
// 6 cm across and 1 cm up. Shared by the shell, the bake and the tests.
export const smithy = {
  left: -2.54,
  right: 1.46,
  ground: 0.21,
  // Kick panels, the transom and the head of the glass.
  apron: 0.5,
  transom: 2.355,
  top: 3.675,
  glass: 0.511,
  // A tall middle light between two wide ones. The right one holds the door.
  posts: [-1.14, 0.06],
  door: 1.12,
  back: -1.5,
  // The display floor carries on from the plinth of the grille.
  stage: 0.44,
  stageEnd: 0.0,
  // The grille: middle, foot and plane. Its scale is inferred.
  grille: { x: -0.54, y: 0.441, z: -0.98, scale: 0.00136 },
}
