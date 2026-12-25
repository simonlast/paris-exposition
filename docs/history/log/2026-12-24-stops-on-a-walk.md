# What holds a walk up for a moment

On the Mac some pictures of a walk took 170 to 500 ms, always at the same places. In a container
the fair opens with a pretend card (`tools/pretend.js`), and a walk through all of it takes two
minutes there. So everything that a picture makes anew can be counted, with who asked for it.

## Worked

- **Ways of drawing that nobody asked for ahead.** The build went only to the places of the
  benchmark. It walks through the whole fair now and found 15 more, seven of them at once at
  (98, 67), where the Mac stood still for 300 ms. They come with those of the photographs, once the
  visitor walks (`tools/waysPage.js`). The build takes two minutes longer.
- **Made and thrown away again.** On one walk (11.8 km) the page made 11.7 GB of pictures for
  mirrors, which change their size as one passes, and 8.3 GB of buffers to read the card's answers
  from. What is given back now waits ten seconds for the next one who needs the same
  (`src/marquetry/stock.ts`): of 6,516 things, 5,752 were handed out again.

What it saves on the Mac is not measured yet.

## Open

- The longest stop, at (94.4, 62), is none of these. The page waits there while it writes the lists
  for choosing.
- Single pictures make up to 202 MB of lists for things drawn one by one (`alone` in shows.ts), and
  a pool nearby some 100 MB.
