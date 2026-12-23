declare const __PIECES__: boolean

// Which way the page draws. A site that is built with its shapes in pieces (MARQUETRY=1, see
// tools/publish/build.sh) draws with Marquetry. `?core=old` still shows the way before it.
// Pages under development draw the old way unless they are asked for `?gpu&core=new`.
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search)
const usual = typeof document !== 'undefined' && typeof __PIECES__ !== 'undefined' && __PIECES__

/** "new" cuts what the site lacks while people walk, "ready" before the first view. */
export const core =
  asked?.get('core') === 'old' ? undefined : (asked?.get('core') ?? (usual ? 'new' : undefined))
/** Whether shapes are drawn in pieces that follow the distance (marquetry), so none needs simpler versions of its own. */
export const cutting = !!core
/** Whether the card is spoken to with WebGPU. */
export const byWebGPU = !!asked?.has('gpu') || (usual && cutting && !asked?.has('core'))
