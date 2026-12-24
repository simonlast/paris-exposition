# A comparison opens complete

24 December 2026 · Open the scene faster as detail grows

- **Asked.** Simon, 24 December: "loading a comparison looks very crazy right now. it progresses through multiple wild
  iterations before converging? why is that?" and "yeah show a loading spinner".
- **Why.** The camera leaps to a place where nothing is loaded, and the picture was drawn anew for each thing that came:
  shapes step by step, pictures from small to large, 64 squares of shadow for the photograph's own sun, mirrors in water
  and shop windows, and the light that was traced for it.
- **Now.** The photograph shows at once, with a ring turning beside it. The scene fades in once everything that shows in it
  is there, and rests from then on. After 25 seconds it shows in any case.

## Worked

- `shown()` in `world.ts` knows whether a photograph's view is whole: shapes, pictures, mirrors, shadows and light.
- While nobody sees it nothing has to be sent in small parts: whole pictures go to the card at once, and up to 64 MB of
  shapes with each drawing.
- The squares of shadow that show in the photograph are drawn before all others, and while they are all that is missing, the picture is
  not drawn again for each step of them.
- A pointer that rests on an orb or on a picture in the archive fetches the shapes for that place, and an open comparison
  those of the next one (`foresee`).

## Open

- The shadows of the city around the fair still get finer after the scene shows. Naming the squares to `step` in `shadow.ts`
  would be plainer, but a change there needs the shadow map drawn anew on a Mac.
- Pictures (paintings, stone, signs) are fetched ahead only while the scene is drawn, so not yet from the archive.
