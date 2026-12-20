// Evidence inspection is an opt-in route. Its geometry measurements and
// review notes never load during a normal walk.
if (new URLSearchParams(location.search).get('study') === 'ronde') void import('./scoring/study')
else void import('./main')
