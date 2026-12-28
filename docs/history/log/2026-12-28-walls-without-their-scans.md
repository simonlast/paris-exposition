# Walls are built before their scans are there

28 December 2026 · Open the scene faster as detail grows

- **Read:** the finishes waited for the scans of plaster and stone, four pictures of 4.4 MB, and for the page to sort their dots. Nothing reads those before the first picture is drawn, seconds later, but nothing could be built before them.
- **So** the finishes get empty textures of the same size, which are filled when the pictures have come (`src/renderer/facadeLater.ts`). The page waits for that before it looks at any picture, and the head of the page asks for them as less urgent.
- By calculation building begins another 0.4 s sooner at 100 Mbit/s. What is drawn is the same.
