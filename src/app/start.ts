import { newerPage } from './release.ts'
import { again } from '../loading/arrive.ts'

// Evidence inspection is an opt-in route. Its geometry measurements and
// review notes never load during a normal walk.
// The poster still hangs there, so it says it.
const lost = (error: unknown) => {
  console.error(error)
  const poster = document.querySelector<HTMLElement>('#poster')!
  poster.classList.add('ready')
  poster.querySelector('span')!.textContent = 'Try again'
  poster.setAttribute('aria-label', 'Loading failed. Try again')
  poster.onclick = () => location.reload()
}
void newerPage().then((address) => {
  if (address) location.replace(address)
  else if (new URLSearchParams(location.search).get('study') === 'ronde')
    void import('../archive/scoring/study')
  else void again(() => import('./main')).catch(lost)
})
