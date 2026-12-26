# The front of the Polish hall stands in the sun again

23 December 2026 · Poland, the Greek house, Berry's garden, Alsace

## Worked

- A45678S: the hall's front was grey while the gravel at its foot was sunlit. The leaded lantern lets a fifth of the sun into the hall, and that share was taken in the whole box of the room, which also holds the outer face of the wall. Now it stops at the wall's skin (`skins` in `src/renderer/bounce.ts`, `throughGlass` in `src/renderer/shadow.ts`). It was wrong on foot too.
- The hour of A45678S is about 9:10: before 9 the gravel lies in the shade of the court's wall.
- The Greek house, A45553, had the right hour and pattern of shade. Its shade was four times darker than in the plate, whose sky is veiled.
- A48013 keeps its hour. The shade of the lamp's head on the ground confirms it.
- Alsace's porch was nearly black in A48013 and pale in the plate. Its box of indoor light holds the open porch as well, so the porch missed the stronger sky of the photograph (`porches` in `src/renderer/bounce.ts`), and shade was still painted on its walls from the time before light was traced there. The passage of L'Art en Alsace now opens to the street. Brittany keeps its painted shade: it stands beyond the traced light.

## How to tell

Sun on the ground right up to the foot of a dark wall is never a shade. Shoot rays at the sun from the picture's camera: where they find nothing in the way and the wall is dark, a rule in the shader takes the light.

## Did not work

- Giving that porch the light of the street. Its points stand metres apart, and one in the dark house drew a black blotch on the porch wall.
