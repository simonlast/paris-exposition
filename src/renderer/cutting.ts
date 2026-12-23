/** Whether shapes are drawn in pieces that follow the distance (marquetry), so none needs simpler versions of its own. */
export const cutting =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('core')
