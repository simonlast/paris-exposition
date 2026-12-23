declare const __PIECES__: boolean

// Which way the page draws. A site that is built with its shapes in pieces (MARQUETRY=1, see
// tools/publish/build.sh) draws with Marquetry. `?core=old` still shows the way before it.
// Pages under development draw the old way unless they are asked for `?gpu&core=new`.
// While the old way is still there, a browser without WebGPU gets it too.
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search)
const usual =
  typeof document !== 'undefined' &&
  typeof __PIECES__ !== 'undefined' &&
  __PIECES__ &&
  !!navigator.gpu

/** "new" cuts what the site lacks while people walk, "ready" before the first view. */
export const core =
  asked?.get('core') === 'old' ? undefined : (asked?.get('core') ?? (usual ? 'new' : undefined))
/** Whether shapes are drawn in pieces that follow the distance (marquetry), so none needs simpler versions of its own. */
export const cutting = !!core
/** Whether the card is spoken to with WebGPU. */
export const byWebGPU = !!asked?.has('gpu') || (usual && cutting && !asked?.has('core'))
/** Go on in the old way, for a browser that has WebGPU but gets no card. False if a way was asked for. */
export function goOld() {
  if (!byWebGPU || asked?.has('core')) return false
  const to = new URL(location.href)
  to.searchParams.set('core', 'old')
  location.replace(to)
  return true
}
