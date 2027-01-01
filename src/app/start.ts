import { newerPage } from './release.ts'
import { askAgain } from './poster.ts'
import { again } from '../loading/arrive.ts'

// Evidence inspection is an opt-in route. Its geometry measurements and
// review notes never load during a normal walk.
const lost = (error: unknown) => {
  console.error(error)
  askAgain()
}
void newerPage().then((address) => {
  if (address) location.replace(address)
  else if (new URLSearchParams(location.search).get('study') === 'ronde')
    void import('../archive/scoring/study')
  else void again(() => import('./main')).catch(lost)
})
