/**
 * Whether somebody looks at the page: its tab is seen and its window is the active one. While nobody
 * does, the page draws, fetches and works out nothing, and its last picture stays.
 *
 * Whoever resizes the window or scrolls over it while another one is active still gets pictures, for
 * as long as that takes and `lasting` milliseconds more.
 */
const lasting = 1000

type Page = Pick<Document, 'hidden' | 'hasFocus' | 'addEventListener'>
type Frame = Pick<Window, 'addEventListener'>

export function attention(
  /** Hears of every change. */
  changed: (looked: boolean) => void,
  /** `always`: goes on whoever looks, for tests and measurements. */
  {
    page = document,
    frame = window,
    always = false,
  }: { page?: Page; frame?: Frame; always?: boolean } = {},
) {
  let until = -Infinity,
    ends: ReturnType<typeof setTimeout> | undefined
  const now = () => always || (!page.hidden && (page.hasFocus() || performance.now() < until))
  let looked = now()
  const look = () => {
    if (looked === now()) return
    looked = !looked
    changed(looked)
  }
  const stir = () => {
    until = performance.now() + lasting
    clearTimeout(ends)
    ends = setTimeout(look, lasting + 1)
    look()
  }
  page.addEventListener('visibilitychange', look)
  frame.addEventListener('focus', look)
  // Asked a moment later, as the focus may only have moved within the page.
  frame.addEventListener('blur', () => setTimeout(look))
  frame.addEventListener('resize', stir)
  frame.addEventListener('wheel', stir, { passive: true })
  return () => looked
}

/** Tests drive windows that are not the active one, and `?awake` keeps any other page going too. */
export const staysAwake = () => navigator.webdriver || new URLSearchParams(location.search).has('awake')
