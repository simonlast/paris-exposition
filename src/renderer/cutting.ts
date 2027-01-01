declare const __PIECES__: boolean

// The site draws with Marquetry, on WebGPU: it is built with its shapes in pieces (MARQUETRY=1, see
// tools/publish/build.sh). Pages under development, and a site built without pieces, draw everything whole
// with three.js alone, so that machines without a graphics card can test and draw pictures. They are asked
// for the visitor's way with `?gpu&core=new`.
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search)
const site = typeof document !== 'undefined' && typeof __PIECES__ !== 'undefined' && __PIECES__

/** "new" cuts what the site lacks while people walk, "ready" before the first view. */
export const core = asked?.get('core') ?? (site ? 'new' : undefined)
/** Whether shapes are drawn in pieces that follow the distance (marquetry). */
export const cutting = !!core
/** Whether the card is spoken to with WebGPU. */
export const byWebGPU = !!asked?.has('gpu') || (site && !asked?.has('core'))
