# What one is about to see is asked for now

27 December 2026 · Open the scene faster as detail grows

Simon, 27 December 2026: "smoother higher fps, and also less obvious loading". A step from one detail to the next doesn't show while walking (the note of the same day by "Keep nearby detail loaded while turning"), and light
and surface pictures come in softly. So what shows is shapes that come late.

- **Read:** the page looks ahead in two ways. All that stands around the place where one will be in a second is asked for eight times rougher than in view. The same at full sharpness is asked for only when nothing in view
  is missing, unless that place is more than 2 m away. A walk has 1.45 m a second, and on a walk something is nearly always missing.
- **Now** the view one will have in a second, in the same direction, is asked for ten times a second, as sharp as it has to be then. It counts half of what the present picture lacks. Nobody asks while a leap is unfinished, while
  the room is full or when one stands. Switch: `renderProbe.noForward`.
- **Read:** a picture in motion could spend up to 14 ms on sending shapes to the card after an arrival, beside 8 ms for all else. On the avenue that made 26 to 29 pictures in the first second with 27 ms of the page's work
  (mini, 01:57 UTC). **Now** in motion it stops 10 ms after the picture began, with at least 5 ms for shapes. Twice as many pictures bring as much. At rest nothing changes, as an uneven picture doesn't show then. Switch:
  `renderProbe.untimed`.
- **Tried** in software: a straight flight at 30 m a second, "straight on into what is new" in `motion.mjs`. With files that take 0.5 to 4 s, 7 % fewer wrong dots
  after the first half second (989,000 for 1,068,000). At half the speed with files that take 0.2 to 0.75 s, no gain: hardly anything is wrong there either way. The small park is quickly whole, so whether it helps
  where the line is full can only be seen in the fair.
- `tools/proof/going.js` writes down what is still too rough ten times a second on any walk or flight.
- **Not seen** in the fair itself and not timed on a card.
- **Failed:** choosing shapes for the whole fair in software. After five minutes the door had not opened.
