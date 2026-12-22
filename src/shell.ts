import { button, icon } from './icons'
export const shell = `
<header>
 <button id="brand" aria-label="Paris 1925, return to the entrance">Paris 1925</button>
 <nav><button id="exploreBtn">Explore</button><button id="mapBtn">Map</button><button id="archiveBtn">Archive</button></nav>
</header>
<main id="explore">
 <h1 id="title"></h1>
 <button id="mini" aria-label="Fly to a place on the site"><img alt="" draggable="false"><i></i></button>
 <div id="stick" aria-label="Walk"><i></i></div>
</main>
<section id="pair" hidden>
 <div id="frame"><img id="original" alt="" draggable="false"></div>
 ${button('closePair', 'Close', 'X')}
 <footer>
  <div>${button('previousPlate', 'Previous photograph', 'ChevronLeft')}<h2 id="historical"></h2>${button('otherPlate', 'Next photograph', 'ChevronRight')}</div>
  <small id="pairCredit"></small>
  <button id="fromHere">Step inside ${icon('ArrowRight', 16)}</button>
 </footer>
</section>
<main id="archive" hidden></main>
<dialog id="lightbox"></dialog>
<div id="load" role="status"><span>1925</span></div>`
