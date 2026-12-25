# M47 movement diagnosis and narrow follow-up

The M47 orbit on the Apple M5 completed 288.06 m in eight laps. Only the first lap missed its limits. That lap started 58.11 frames/s with a 21.2 ms p95 and 17 late animation timestamps. Laps two through eight started 60 frames/s with no late timestamps and very similar per-sector geometry. There was no new program link or shader compile in motion. Keep the initial lap in any rerun.

The only orbit draw-start interval over 25 ms was 43.5 ms at 1.972 s. The preceding frame took 2.4 ms to submit and 10.8 ms in the whole-frame GPU query. The next starts were 3 ms apart. The camera was looking across the avenue from approximately (−1.12,−5.68) at yaw 78.44°. The deck change leaves this view untouched. The remaining late timestamps mostly show arrival lag building up and resetting. In 13 of 17 cases the gap between requestAnimationFrame's timestamp and the sampled draw start drops from over 12 ms to under 8 ms. This also holds for all ten late timestamps on the diagonal route and all five at the crossing. Fence drains on those two routes were 77.9 and 65.1 ms despite whole-frame GPU p95 values under 15 ms. These measurements are compatible with queued work. No single scene event explains all delays. Browser animation timestamps and draw starts do not establish screen presentation time.

## River trial

The original central deck test avoided the entire width between the shop panes. In the current implementation, `src/app/world.ts` sets the indirect uniform before preparing street and secondary glass and restores it for the main view. The indirect branch in `src/renderer/river.ts` samples the horizon directly. Neither planar radiance nor the arch return is called there. Only the main view can sample the planar river texture. The deck and rail proofs need only bound the main camera and retain all existing height, lateral, near and lens guards. Removing the obsolete exclusion does not hide any water from the shop-camera renders.

Replay an earlier 55° orbit using `node tools/riverReplay.mjs .test/m47/soak/orbit-shipping.json`. On the M47 capture the new test would skip 1,171 of the 4,234 submitted river views. These accounted for 594 ms of CPU submission across 72 seconds. Keep that estimate separate from completed frame time. Verify against two freshly initialized worlds using `node tests/riverTransitions.mjs`. All 28 cameras returned identical pixel hashes with or without rejection, including the four added orbit poses.

## Walking at eye height

* On foot, held WASD, arrow keys or touch reach 1.45 m/s over 240 ms. Integrating the cubic smoothstep analytically gives 1.276 m after one second at 15, 30, 60, 90, 120, 144 and 240 Hz, or mixed intervals from 7 to 62 ms. Acceleration is time-based. Diagonal movement and yaw use a unit-length heading. Releasing movement or cancelling the keys stops immediately. Only scalar speed is smoothed, so a turn does not retain lateral motion. Reversal starts over. There is no head bob or camera tilt.
* Starting with Shift held retains immediate 4 m/s. This preserves the timed routes and avoids changing the orbit radius or initial phase. Changing Shift mid-walk takes 240 ms from the current speed, even if the preceding ramp is incomplete. Flight retains its existing height-dependent velocity, vertical controls and Shift multiplier.
* A hidden tab clears held inputs and the frame clock. A visible stall longer than 250 ms restarts a walking stride, preserving the existing 70 ms per-frame safety cap. Discarded time never appears as catch-up movement. Input is still sampled once per animation frame. Brief subframe taps may go unobserved, and sustained rates below 14.3 Hz still advance more slowly than wall time. No time smoothing changes measured frame pacing.
* The movement basis, ground, camera elevation and collision solver are untouched. A Pomone ascent or descent follows the existing continuous ramp across all five treads. The camera moves by up to about 11 mm vertically per 60 Hz frame at ordinary full pace.

The existing movement checks use Shift to preserve their 4 m/s route lengths. Both touch and keyboard browser checks still exercise the ordinary start. Test each separately with `node --test tests/stride.test.mjs`, `npm run test:e2e` and the six-route `npm run perf:m5` followed by `node tests/motion.mjs --soak`. Run performance captures one at a time.

## M48 on the M5

Tested the production build d0de5d258e6c on the same six fast paths. Original sample density and gates. Waited for other local GPU trials to stop. The time to drain queued work is included in completed fps. Desktop Chrome over Metal, automated viewport.

| Route | M47 completed fps | M48 completed fps | M47 late callbacks | M48 late callbacks | M48 GPU p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Back from DELZA | 59.27 | 57.92 | 2 | 8 | 16.42 |
| Diagonal | 56.59 | 52.80 | 10 | 25 | 15.11 |
| Avenue | 59.12 | 51.68 | 3 | 32 | 16.71 |
| Crossing | 57.90 | 59.75 | 5 | 0 | 15.46 |
| River | 59.12 | 59.42 | 3 | 1 | 14.84 |
| Garden | 59.46 | 59.48 | 0 | 0 | 13.69 |

The eight laps submitted river images on 3,004/4,241 frames, down from 4,234/4,304. Completion fell from 59.75 to 58.89 fps. Late callbacks went from 17 to 79. Counts by lap were 37, 7, 12, 0, 0, 7, 13 and 3. The 14.67 ms GPU p95 is insufficient to infer a pass. This is a work reduction with no consistent speedup demonstrated. Multiple code changes and variable pacing between fresh launches limit attribution. The untimed comparison is stronger evidence of correctness. Review the two directions through DELZA separately from the avenue, which already rejects the river.
