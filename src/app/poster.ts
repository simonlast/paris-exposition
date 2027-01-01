/**
 * Hangs the poster in front again, with what went wrong and a way to try again. It is there before any
 * script runs, so whatever falls, nobody is left with an empty page.
 */
export function askAgain(text = '', doc = document) {
  const poster = doc.querySelector<HTMLElement>('#poster')!,
    line = poster.querySelector('span')!
  const said = doc.createElement('b')
  said.textContent = 'Try again'
  line.replaceChildren(...(text ? [text, ' '] : []), said)
  line.removeAttribute('aria-hidden')
  poster.setAttribute('aria-label', `${text || 'Loading failed.'} Try again`)
  poster.setAttribute('role', 'alert')
  poster.classList.remove('gone')
  poster.classList.add('ready', 'fell')
  poster.onclick = () => location.reload()
}
