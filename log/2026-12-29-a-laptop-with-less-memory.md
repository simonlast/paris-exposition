# A laptop with less memory, 29 December

Simon's laptop stuck and flickered on a first visit, and after a reload the page said that it couldn't start. One tab of the live site takes 9 to 10 GB for the card and 4 to 5 GB for the page on a Mac mini with 64 GB, and did so on 27 December already.

- Only after the card has stopped does the page ask for less of it for an hour: 1 GB for shapes for 2, and only the pictures that it needs. Given to every computer with 16 GB, that was seen at once: at Moser's garden the bushes came back coarse for one to two seconds after a turn aside. It saved about 1.5 GB while walking, and nothing at the peak.
- Right after a crash the browser has no card for a moment. The page took that for a browser without WebGPU, went to the old way of drawing and stayed there, also when loaded again. It now waits up to eight seconds for the card (`cardThere`), and a page that was sent to the old way asks for the card again on the next load.
- A lost card or a start that failed ended in a black page with a line to click. The page now starts again by itself, once within two minutes (`src/app/fallen.ts`). If that fails too, the line names the first fault and asks for the reload button of the browser: Chrome refuses a page the card for a while after two stops, also when the page reloads itself.
