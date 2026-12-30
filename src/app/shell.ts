import { button, icon } from '../archive/icons'
export const shell = `
<header>
 <button id="brand" aria-label="Paris 1925, return to the entrance">Paris 1925</button>
 <nav><button id="exploreBtn">Explore</button><button id="archiveBtn">Archive</button></nav>
</header>
<main id="explore">
 <h1 id="title"></h1>
 <button id="tourBtn">${icon('Play', 16)} Guided tour</button>
 <div id="stick" aria-label="Walk"><i></i></div>
</main>
<section id="pair" hidden>
 <div id="frame"><img id="original" alt="" decoding="sync" draggable="false"></div>
 <div id="held" aria-hidden="true"></div>
 <div id="wait" role="status" aria-label="Loading"></div>
 <button id="openNotes" aria-controls="notes" hidden>Notes</button>
 ${button('closePair', 'Close', 'X')}
 <footer>
  <h2 id="historical"></h2>
  <small id="pairCredit"></small>
 </footer>
 <aside id="notes" aria-label="Notes" tabindex="-1" hidden></aside>
</section>
<main id="archive" hidden></main>
<dialog id="lightbox"></dialog>
<div id="load" role="status">Loading</div>`
