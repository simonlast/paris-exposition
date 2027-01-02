# Fine things have their shade again

2 January 2027. Since the page has one way of drawing, slanting shadows were missing on the fluted fields of Lalique's column, and a trellis near Moser stood in plain sun. Two causes, both in the one look at the sun (`plainSun`):

- **Blur.** A shadow from more than two metres off was spread over some 12 cm. The sun spreads it by 5 mm for each metre, so a bar 5 cm wide was gone 3 m below. Four looks now tell whether what casts it stands over 3 or over 7 m off, and the blur follows the sun.
- **Looked up too far out.** On a face that the sun only grazes, the shade was asked 12 cm before the face, past the ledge that casts it. That much is needed while the shapes in the sun's map may be 9 cm off. So it now follows that number, and gets smaller as the dial goes up. At the usual place of the dial it is what it was: the column has its slanting shadows from `shade:2` on, in full at `shade:1`.
- A small scene holds both (`npm run test:mirrors`). With the old numbers the bar leaves .6 of the sun and the ledge all of it.
- Drawn before and after: Lalique's fountain, the trellis near Moser.
- **Not mended here:** the bricks of Italy's side turn flat brown from 15 m on. A formula draws them, which gives up where a course is thinner than two dots of the picture. A picture of bricks with coarser copies would keep their mottling.
- **Still open:** sun through a roof light (`npm run test:renderer -- roofGlass`) is over its limit at the pier, .038 of the sun along an edge where .025 is allowed. Before this it was .096, and a thousand dots in the shade were lit. More looks or a wider blur hardly helped.
