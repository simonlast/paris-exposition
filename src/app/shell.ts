import { button, icon } from '../archive/icons'
export const shell = `
<header>
 <button id="brand" aria-label="Paris 1925, return to the entrance">Paris 1925</button>
 <nav><button id="exploreBtn">Explore</button><button id="tourBtn">Tour</button><button id="archiveBtn">Archive</button><button id="soundBtn"></button></nav>
</header>
<main id="explore">
 <h1 id="title"></h1>
 <div id="stick" aria-label="Walk"><i></i></div>
</main>
<section id="pair" hidden>
 <div id="frame"><img id="original" alt="" decoding="sync" draggable="false"></div>
 <div id="held" aria-hidden="true"></div>
 <div id="wait" role="status" aria-label="Loading"></div>
 <button id="openNotes" aria-controls="notes" hidden>Notes</button>
 ${button('closePair', 'Close', 'X')}
 <footer>
  <div>${button('previousPlate', 'Previous photograph', 'ChevronLeft')}<h2 id="historical"></h2>${button('otherPlate', 'Next photograph', 'ChevronRight')}</div>
  <small id="pairCredit"></small>
  <button id="fromHere">Go here ${icon('ArrowRight', 16)}</button>
 </footer>
 <aside id="notes" aria-label="Notes" tabindex="-1" hidden></aside>
</section>
<main id="archive" hidden></main>
<dialog id="lightbox"></dialog>
<div id="load" role="status">Loading</div>`
