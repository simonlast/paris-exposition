# A river mirror serves twice as long

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "focus on big rocks that get us fundamental wins in perf". In flight half the dots made a picture hardly shorter. So I counted what the page does for each picture there, on the live version.

## Found

- The river's mirror took nearly a third of the page's work: 30 of 103 ms in a container. Since it is drawn in parts for the way ahead, the next one was begun as soon as the last one was there, whether or not that still served. And a part takes the page nearly as long as a whole mirror, as it goes through the scene again.

## Changed

- `riverMirrorAhead` begins a mirror only when the last one is about to stop serving, and draws it in two parts instead of up to six.
- It is drawn for a place farther ahead, so that it serves on the way there and on the way from there. The eye is never farther from its mirror than was allowed before (`stepLeft`).

On 190 m of flight, 0.9 m a picture, it goes through the scene 81 times instead of 210, and draws 41 mirrors instead of 57.

## Checked

`tests/riverCamera.test.mjs`, and a flight in the live page with this rule put in. Not seen in motion on a card yet. To look for there: a step in the reflection when two mirrors change places, as they are farther apart than before.
