import { link } from './references'
import general from '../research/sources/general.json'
import { icon, button } from './icons'
export const shell = `
<header>
 <button id="brand" aria-label="Paris 1925, return to the bridge"><img src="./mark.svg" alt=""> Paris 1925</button>
 <nav><button id="exploreBtn">${icon('Compass')}Explore</button><button id="mapBtn">${icon('Plan')}Map</button><button id="archiveBtn">${icon('Images')}Archive</button><button id="comparisonsBtn">${icon('Columns2')}Comparisons</button></nav>
 <div class="tools">${button('share', 'Share viewpoint', 'Share2')}${button('fullscreen', 'Toggle fullscreen', 'Expand')}${button('guide', 'Controls and about', 'CircleHelp')}</div>
</header>
<main id="explore">
 <section id="pair" hidden>
   <img id="original" alt="">
   <span id="historical"></span><span id="rendered">Reconstruction · estimated camera</span>
   <footer><button id="otherPlate">Next photo ${icon('ChevronRight')}</button><button id="score" hidden>Scorecard</button><button id="pairSources">${icon('Library')} Sources</button><button id="fromHere" class="solid">Walk from here ${icon('Footprints')}</button></footer>
 </section>
 <div class="shade"></div>
 <div id="load"><img src="./mark.svg" alt="">Opening the exhibition…</div>
 <div id="destination">
  <div id="captions"></div>
  <div class="actions">${button('prev', 'Previous viewpoint', 'ChevronLeft')}<span id="counts"></span>${button('next', 'Next viewpoint', 'ChevronRight')}<b></b><button id="details">${icon('Library')} Sources <small id="sourceCount"></small></button></div>
 </div>
 <div class="mode"><button id="walk" class="solid"></button><span id="hint"></span></div>
 <button id="mini" title="Open map" aria-label="Open map"><canvas id="radar"></canvas><span>N</span>${icon('Maximize2', 15)}</button>
 <div id="pad" hidden><button data-key="w" aria-label="Walk forward">${icon('ArrowUp')}</button><button data-key="a" aria-label="Left">${icon('ArrowLeft')}</button><button data-key="s" aria-label="Back">${icon('ArrowDown')}</button><button data-key="d" aria-label="Right">${icon('ArrowRight')}</button></div>
 <div id="comparison" hidden><img id="plate" alt=""><div><label>Photo opacity <input type="range" id="opacity" min="5" max="100" value="55"></label>${button('closeCompare', 'Close comparison', 'X')}</div></div><aside id="notes" hidden></aside><span id="pointed" hidden></span>
</main>
<main id="map" hidden>
 <canvas id="plan" aria-label="Exhibition site map"></canvas>
 <aside id="directory"><div class="eyebrow">Site plan · 1925</div><h2>Exhibition map</h2><label class="search">${icon('Search')}<input id="find" type="search" placeholder="Find a pavilion or number" aria-label="Find a pavilion or number"></label>
 <div id="list"></div><div class="key"><span>Photo linked</span><span>Plan only</span></div></aside>
 <div id="mapTools">${button('zoomIn', 'Zoom in', 'Plus')}${button('zoomOut', 'Zoom out', 'Minus')}${button('here', 'Show current position', 'LocateFixed')}${button('fit', 'Show central grounds', 'RotateCcw')}</div>
 <div id="north">N${icon('Navigation')}</div>
 <section id="choice" hidden></section>
 <div class="attribution">${link(general['plan-plumet'].link, 'Plumet, pl. 1')} · ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')}</div>
</main>
<main id="comparisons" hidden></main>
<main id="archive" hidden>Loading the catalogue…</main>
<dialog id="lightbox"></dialog>
<dialog id="help">
 ${button('closeHelp', 'Close guide', 'X')}
 <div class="eyebrow">Paris · 1925</div><h2>Visitor’s guide</h2>
 <p>Explore a working reconstruction of the Exposition internationale des arts décoratifs et industriels modernes.</p>
 <dl><dt>Look around</dt><dd>Drag the scene</dd><dt>Move</dt><dd>W A S D or arrows</dd><dt>Move faster</dt><dd>Hold Shift</dd><dt>Rise or descend</dt><dd>Scroll or E / Q in flight</dd><dt>Walk or fly</dt><dd>Space</dd><dt>Hide or show controls</dt><dd>H</dd><dt>See the sources</dt><dd>Click a building or garden</dd><dt>Map</dt><dd>M</dd><dt>Return to bridge</dt><dd>Home</dd></dl>
 <p>On touchscreens, drag to look and use the arrows to move. Choose a location on the map to jump there. The share button copies your camera position.</p>
 <h3>What’s reconstructed?</h3>
 <p>Plumet’s plan guides the layout. Buildings are simplified exterior studies. Most heights, colors, street details and figures are estimates. In the archive, Match photo opens a benchmark view. Camera study opens a provisional view fitted to specific landmarks. The shop models follow the visible fittings. Depths, materials and placement are inferred. The archive includes views from multiple dates.</p>
 <div class="about">${link('https://github.com/simonlast/paris-exposition/blob/main/research/README.md', 'Research notes and credits')} <a id="feedback" target="_blank" rel="noopener noreferrer">Report an issue ↗</a></div>
</dialog>

<output id="toast" hidden></output>`
