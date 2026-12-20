# M40 · Sustained movement and display checks

## Eight laps through the shopping street

After building, run `node tests/motion.mjs --soak` on the reference machine. Set `QA_DIR` to keep the results for a separate run. One headless Chrome document, the shipping 2.4 MP walking limit, eight continuous nine-second laps. Hold W with real keyboard input and turn through the same pointer handler as the short routes. The test keeps dragging beyond the canvas using synthetic pointer coordinates, 360° per lap. At 4 m/s the planned path has a 5.73 m radius and runs 288 m about the origin. No camera resets, teleports or collision overrides.

Before starting the browser, replay one ideal lap through the actual collision code at 30, 60 and 120 Hz. On a real run the previous display callback sets the next heading, movement uses variable frame deltas capped at 70 ms and a late frame can cause a small integration error. We check every measured pose against the continuous trajectory (0.5 m maximum error), refuse any stopped or overlong step and require every lap to close to within 0.40 m and 5°. Each lap must travel 36 ± 0.45 m. This keeps friction against a wall, slow dragging and dropped input from appearing as successful turns.

Inspect `orbit-laps.json` for the first lap, last lap and the worst interval in each. A gap spanning two laps belongs to the later frame. Its reported location is that frame's actual x, z and yaw. The elapsed time points to the start of the interval. A caption change within the interval is a clue and cannot demonstrate a cause. `orbit-shipping.json` includes the complete input, poses, draw counts, CPU samples, GPU timings and animation timestamps. The pose field exists only when requested by this test.

Apply the M5 pacing and GPU limits per lap and to the whole run, prorating at most four late animation callbacks per nine seconds. Each lap reports render starts per second. A single fence after W is released checks completed frames over the whole run. No intermediate waits interrupt the walking trace. Compare repeated starts from cold and warm conditions. A short orbit alone cannot establish thermal steady state, monitor presentation or input latency.

## The first change near z = 0

M39 dist on an Apple M5, Chrome 159.0.8154.108, 1440 × 932 CSS px and 1925 × 1246 physical samples, keyboard S held from A45530 departure pose. This is a diagnostic using CDP tracing. Keep the official timing gate and its full input path separate. During these isolated runs only the diagnostic harness changes labels and pointer input. No region or shader code was changed for these tests.

### Observed

In the older M39 trace, a 33.111 ms WebFrameWidgetImpl::BeginMainFrame contained 3.958 ms of renderer thread CPU. Its first 29.689 ms fell before Blink.Animate.UpdateTime. The preceding title change took place 11.1 ms before that widget call, followed by a 557 µs lifecycle update. The following JS call took 3.364 ms with a 49 µs GPU query poll. There were 526 draw calls on both sides of the change.

Both the title and first orb A47195 reach their change near the same spatial location, often during the same frame. The table uses independent, freshly opened pages. The pointer was moved to (740,490) then held down on the canvas except for keyboard-only control F. B intercepts just the three caption setters after the UI starts. C still projects the photo buttons but prevents their display with CSS. D combines both suppressions. E was an exploratory transitional run not used here.

| Run | Caption | Orbs | Pointer | Widget start to Animate | Longest interval at renderer entry |
| --- | --- | --- | --- | ---: | ---: |
| A | yes | yes | down |18.955 ms|35.1 ms|
| B | frozen | yes | down |20.925 ms|37.2 ms|
| C | yes | suppressed | down |21.151 ms|37.4 ms|
| D | frozen | suppressed | down |.003 ms|24.4 ms|
| F | yes | yes | absent |.005 ms|17.7 ms|

The pre-animation gap ends at EventHandler::handleMouseMoveEvent in A, B and C. That call lasts only tens of microseconds. The event is absent from the corresponding D and F frames. In F the GPU waits for scheduled commands for nearly 10 ms on another thread without blocking JS. In run A, the GPU scheduling wait occupies less than 1 ms near the start of the slow interval. No matching long graphics, submit or parse work was observed. The first dispatched pointer capture notification coincides with the synth move in A/B/C but is not necessary. Further controls with hover alone or a mouse move after down still show the issue.

### Interpretation and limits

Installed Chrome tag 159.0.8154.108 gives the following order.

1. [Post-layout work](https://github.com/chromium/chromium/blob/159.0.8154.108/third_party/blink/renderer/core/frame/local_frame_view.cc#L2179-L2185) dirties hover state on the root.
2. [The next main frame](https://github.com/chromium/chromium/blob/159.0.8154.108/third_party/blink/renderer/core/frame/web_frame_widget_impl.cc#L3188-L3208) handles that state before page animation.
3. [The hover path](https://github.com/chromium/chromium/blob/159.0.8154.108/third_party/blink/renderer/core/input/mouse_event_manager.cc#L381-L434) returns early if the mouse position is unknown. Otherwise it checks focus and cursor, lock and drag state, queries modifiers and constructs a synthetic mouse event.
4. [Modifier state on macOS](https://github.com/chromium/chromium/blob/159.0.8154.108/third_party/blink/renderer/core/input/keyboard_event_manager.cc#L681-L699) calls GetCurrentKeyModifiers. It is a plausible first-use native wait on the observed path, but attributing the stall to this exact OS call would require a native sampling trace. [The event marker](https://github.com/chromium/chromium/blob/159.0.8154.108/third_party/blink/renderer/core/input/event_handler.cc#L1033-L1041) occurs on entry after this path.

The evidence supports a layout-triggered hover refresh. It does not establish universal overhead on all Macs or browsers. Do not replace a visible label with frozen content, suppress real controls, hide the pointer, request pointer lock, omit interval zero or weaken scene quality as a remedy. Separately test keeping absolutely positioned orb buttons laid out while hidden and switching pre-laid-out captions without replacing text nodes. A CSS compositor layer alone previously failed.

### Second diagnostic

Pre-layout both large bridge labels and the two possible counters as overlapping grid cells. Hide inactive captions with visibility and keep controls unchanged. Keep orbs in the layout, making them invisible and non-interactive when hidden. The G control still showed a 48 µs layout at the A47195 orb event, followed by an 18.81 ms gap. The title update itself no longer caused layout. In H and I, isolating either change produced the expected remaining layout in the other component. Adding a base translate3d alone (K) still triggered an orb layout and 16.86 ms pre-animation gap. With normal changes restored in M the gap was 19.80 ms.

The orb marker comprises two translucent pseudo-elements. Their opacity had no valid value until the first `--light` assignment. The first transition away from unit opacity can change stacking. O supplied `--light: .99`, an initial transform, size/layout/style containment and a default offset, with visibility-based hiding and caption slots. P kept just the initial light and transform and the same hiding and caption slots. Neither showed layout at the first marker or title change. Both measured 4 µs at the affected pre-animation interval. Worst full-motion frame gaps were 18.6 and 27.3 ms respectively under simultaneous unrelated image checks. I, J and L missed one or more test gates in that shared window. These experiments show where the browser wait was and what can prevent it under test. They do not replace isolated release testing.

### Candidate tested with actual application code

Q supplied the ten fixed headings and a slot for map destinations, without any setter instrumentation. Each occupies the same CSS grid cell, aligned with the existing buttons. Displaying an HTML hidden caption with a CSS display override still dirtied layout on this build. That variant incurred a 95 µs layout, followed by 15.463 ms before Animate. R uses visibility alone for the inactive caption and number. Active label elements take the original IDs, and the movement diagnostic tracks the stable ancestor. Place names and references remain dynamic when a user visits a map entry. The mode button, hint and field notes retain their original behavior. The marker buttons retain their actual HTML hidden state, CSS visibility, initial positioning transform and an initial opacity variable of zero, so neither pseudo-element needs to create an opacity group on first reveal.

| Real application trial | Pre-RAF | Longest callback gap | Worst renderer interval | Missed |
| --- | ---: | ---: | ---: | ---: |
| R · down, keyboard S | .003 ms | 17.995 ms | 18.8 ms | 0 |
| S · hover, keyboard S | .004 ms | 16.723 ms | 18.5 ms | 0 |

Both trials retained the controls. With the pointer pressed the isolated route reached a worst interval of 18.8 ms. A hover-only trial measured 18.5 ms. Repeat the normal input path via `node tests/motion.mjs --m5 backwards` after building. The variable map destination can still cause a layout on first use.

## Native display control

Run `M5_HEADED=1 QA_DIR=.test/m5-headed node tests/motion.mjs --soak` on an idle Mac, or use `--m5 diagonal` for a short check. Leave the test in the foreground and avoid touching mouse or keyboard. The test starts Chrome maximized, requests fullscreen using the app's button and disables [Playwright viewport emulation](https://playwright.dev/docs/api/class-browser#browser-new-page-option-viewport). Read `display.begin`, `display.end` and `display.panel` in the raw trace. The OS report identifies the main display. If more than one is connected, verify that the test actually occupied that display. Report the real content size and [device pixel ratio](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio) separately from the panel resolution and drawing buffer. macOS scaling and browser zoom can change their relationship.

The native foreground application, system thermal and power states are sampled before and after. The viewer must remain visible, focused and fullscreen with unchanged dimensions during input. This catches common background errors, though a test tab can still be obscured by another window. Like the headless trace, the headed fence demonstrates GPU completion only.

On this machine the hardware parser reported a 2880 × 1864 native LCD, 3420 × 2214 macOS backing and a 1710 × 1107 logical desktop at 60 Hz. The same 2.4 MP buffer can therefore map to different display coverage in the earlier 1440 × 932 emulation and in the actual maximized window. [Playwright can report HTML fullscreen inside a smaller window](https://github.com/microsoft/playwright/issues/19720). The initial 1200 × 942 control did exactly that. Require the full available desktop width and window height, log the actual content dimensions and never infer physical coverage from the HTML attribute alone.
## DELZA grazing mirror

The upper DELZA glass has one private camera. On a grazing view, the nearer fluted jamb and its opaque backing can cover the entire transom. The check uses the main camera only. No other camera sees the transparent layer 3.

The 3.18 m opening has a 1.16 m return on each side. In front of the glass the outer face covers 161–371 mm. Shallower rays hit the solid backing reaching 166 mm, fully beyond its 6 mm bevel 12 mm inside. Deeper rays still cross the continuous carved surface when they pass behind the first 435 mm crest 360 mm into the return. Allow 10 mm at that crest. Projection from the opposite edge gives the largest offset. Bound height over the full 1.16 m width and keep the complete segment beyond the near plane. Recheck if these masonry dimensions, material opacity or layer assignments change. Preserve the 20/24 px hysteresis while hidden. Reuse only an actually rendered target on re-entry.

CPU replay of M39 completed/river-shipping.json used the recorded animation times, 16.7 ms initial step and the previous event's yaw. It reproduces the final pose (−57.7823, 11.0731, 7, 106.5718°, −8°). From 1.141 through 2.908 s the rule suppresses 90 of 164 in-frustum captures over 225 frames, covering 17 of 27 intervals above 25 ms. The district CPU submission estimate is 84–87 calls and 297,236–302,516 triangles per omitted capture. This is a workload estimate. The whole windows stage consumed 72.7 ms on those frames including other windows, so this is an upper bound for CPU savings in that trace.

Run node tools/geometry.mjs for 84 first-hit checks against the two carved stones and backing alone, high and clipped cameras, in/out threshold and hidden zoom returns. Run node tests/visibility.mjs for full-frame parity, including both sides ±20 mm from the cutoff and x=−81, z=.75 m on the river. Then run node tests/motion.mjs --m5 river on a fresh build, keeping machine, render area and route fixed. Compare frame intervals, completed rate, drain and submission counts over the same time range.

## Foreground study

M40 development build with the caption and return changes, P30, original M39 ceiling paint. Maximized Chrome 159 on the M5, one internal display. Checked the actual automation process ID against the native foreground app at both ends. 1710 × 1073 window, **1710 × 986** visible page at DPR 2, 2040 × 1176 HDR render target. No focus changes recorded on these six short paths. No observed shader compilation or program log calls. macOS power saving off. Reported thermal state 0 at both ends. It does not describe individual clock rates.

| Route | Completed fps | GPU p95 ms | Longest render interval ms | Animation intervals over 25 ms |
|---|---:|---:|---:|---:|
| Backwards | 58.42 | 13.79 | 20.9 | 6 |
| Diagonal | 54.26 | 15.36 | 23.1 | 19 |
| Avenue | 50.97 | 15.35 | 26.1 | 33 |
| Crossing | 58.44 | 13.58 | 20.4 | 1 |
| River | 58.83 | 14.81 | 25.3 | 4 |
| Garden | 59.78 | 11.06 | 22.4 | 0 |

Only the crossing and garden cleared every threshold. The camera crosses the section change without the original gap. The river timing is encouraging but the M39 control was headless, so these two runs cannot give the size of the improvement. The API can finish tightly spaced frames while missing intended display ticks. Keep both measures.

A second 72 second run started in front but lost pointer capture at 16.45 s. The renderer continued submitting as the view left the planned orbit. Rejected. Monitor focus over the entire interval and never reassert it during a timed run. Keep the headless and windowed measurements separate.

### Repeat the same avenue

In eight fresh, maximized foreground documents, walk the same route in both orders. Keep the original raster except in the explicit 2.0 MP control. The clear UI control uses the H shortcut. The blur control replaces the blurred backdrop with more opaque glass.

| Trial | Completed fps, first and last | Late callbacks |
|---|---:|---:|
| Full scene and UI | 59.55, 59.80 | 1, 0 |
| Hide UI | 59.78, 59.90 | 0, 0 |
| Remove blur only | 59.78, 59.78 | 0, 0 |
| 2.0 MP | 59.29, 59.53 | 2, 1 |

The unmodified run varied far more across sessions than these changes did within one session. No compelling evidence to remove blur or lower image quality. The earlier 50.97 fps result remains a failure.

### Exploratory pacing check

Run `node tools/pacing.mjs WALK.json [OTHER.json]` on raw motion traces. Each quarter by frame count compares GPU time for frame i with the interval from render start i to i+1 and, separately, i+3 to i+4. The table shows Pearson r and the median and median absolute deviation of interval minus GPU time in ms. In quarters 2 and 4 of the 50.97 fps avenue run, lag 3 gave r .959 and .961 and median differences 6.395 and 6.518 ms. Lag 0 gave .611 and −.022. The unmodified 59.80 fps repeat gave .096 and −.075 at lag 3. This pattern is consistent with delayed pressure on frame submission. We chose the lag after inspecting the data. It cannot establish queue depth, clock frequency or time spent compositing. The 60 Hz display also limits cadence in faster runs. Keep the existing acceptance checks unchanged.

## Release 0a57d5756ba2

The 1925 × 1246 M5 headless soak completed 288.06 m at 59.96 fps. GPU p95 was 13.83 ms. Two animation intervals were over 25 ms. No new shaders, link checks or shadow compiles. A completed frame measures browser and GPU work, not display scanout.

| Route | Completed fps | GPU p95 ms | Animation intervals over 25 ms |
| --- | ---: | ---: | ---: |
| Backwards | 59.11 | 14.38 | 3 |
| Diagonal | 58.62 | 15.19 | 5 |
| Avenue | 55.13 | 15.70 | 18 |
| Crossing | 58.40 | 15.64 | 4 |
| River | 59.55 | 14.48 | 1 |
| Garden | 59.56 | 11.95 | 0 |

The separate short routes still fail. The 1.6 MP control also missed interval p95, median GPU contact cost and diagonal motion budgets. Keep the failures, including the weaker avenue despite its GPU p95 being under one 60 Hz interval. The visible Chrome measurements above predate the final ridge and reflections.
