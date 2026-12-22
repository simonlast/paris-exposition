import { newerPage } from './release.ts'

// Evidence inspection is an opt-in route. Its geometry measurements and
// review notes never load during a normal walk.
void newerPage().then((address) => {
  if (address) location.replace(address)
  else if (new URLSearchParams(location.search).get('study') === 'ronde') void import('./scoring/study')
  else void import('./main')
})
