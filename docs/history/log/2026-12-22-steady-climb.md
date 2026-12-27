# A steady climb, spherical orbs and less on the screen

22 December 2026 · Interface

## Worked
- Scrolling rises and sinks on the spot. The heading never changes and the gaze dips with height alone.
- Most of the flicker came from depth. The near plane stayed at 12 cm at 620 m, so distant surfaces shared one depth step. It now moves forward with height. At 430 m the restless pixels fell from 1.5% to 0.4%.
- The crisp shadow map used to switch size at 16 m. It now fades into the fixed map of the whole site, so a flight never redraws shadows.
- The orbs lost their centring when the button styles were rewritten, which left a ring beside a dot. They are now shaded balls that grow as you approach.
- Going down over the river stops at the water. It used to jump back up to eye level.

## Did not work
- Gliding towards the pointer while sinking, and turning north while rising. Both felt like the view fighting the hand.
- Flying to open ground when a descent met a roof. Each further scroll restarted the flight, which jittered. The way down now slides aside as part of the scroll.

## Open
- Near leaves still shimmer at about 16 m, and flower beds and glazing bars from 60 to 90 m. The limit in the check allows for that.
- Pavilions beyond 190 m east or west of the axis have no sun shadow from the air.
