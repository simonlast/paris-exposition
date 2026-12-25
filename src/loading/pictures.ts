// A photograph that did not arrive is asked for again, a little later each time. Without
// this one lost answer leaves its frame empty for the rest of the visit.
const pauses = [400, 1500, 5000]
const mark = /[?&]again=(\d+)$/

/** The address to try next and how long to wait, or nothing once all tries are spent. */
export function nextTry(src: string) {
  const tried = Number(mark.exec(src)?.[1] ?? 0)
  if (tried >= pauses.length || /^(https?|data|blob):/.test(src)) return
  const plain = src.replace(mark, '')
  // A new address, so that no cache answers with the failure.
  return { src: `${plain}${plain.includes('?') ? '&' : '?'}again=${tried + 1}`, wait: pauses[tried] }
}

/** Watch every picture of the page, also those that are added later. */
export function keepAsking() {
  document.addEventListener(
    'error',
    ({ target }) => {
      if (!(target instanceof HTMLImageElement)) return
      const was = target.getAttribute('src') ?? '',
        next = nextTry(was)
      if (next)
        setTimeout(() => {
          // It may show another photograph by now.
          if (target.getAttribute('src') === was) target.src = next.src
        }, next.wait)
    },
    true,
  )
}
