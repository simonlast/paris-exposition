# Directions of surfaces are no longer sent twice

28 December 2026 · Open the scene faster as detail grows

- The recording of 55.48 shows 19 MB of finished shapes before the first picture, 9 MB before that release. One file of 12.7 MB held the directions of about 460 shapes, mostly flower beds, though they also lie in the pieces that are drawn.
- `packScene` rounds the directions of every shape to two bytes. The build took that for reading and sent them along. It now rounds them without being counted, and on the page it passes over lists whose numbers stayed behind.
- The build stops when the finished shapes take more than 15 MB. It was 30.
