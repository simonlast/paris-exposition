// The calm fair, opened with `?calm` in the address or as the page calm.html: a picture that is a function of the place alone. Whether one
// moves or stands it has the same dots, shapes, light and mirrors, so nothing changes as one sets off or stops.
// It may show less than the other, and every number of it stands here. Never ask in it whether one moves.
const usual = {
  /** So many dots at most, and so many to one of the page. */
  dots: 1.6e6,
  ratio: 1.5,
  /** How far off a shape may be, in dots of the picture: for the eye, and for what mirrors and sun see. */
  error: 2,
  /** How dark the sky's light gets in corners, from 0 to 1. At 0 nobody works it out. */
  corners: 1,
  /** Whether a picture takes in what the ones before have shown, 1 or 0. */
  keeps: 1,
  /** How much the last step sharpens, always. */
  crisp: 0.35,
}

/** For trials other numbers can stand in the address, as in `?calm=dots:1.2e6,corners:0`. */
export function calmFrom(search: string, path = ''): typeof usual | undefined {
  const asked = new URLSearchParams(search).get('calm') ?? (path.endsWith('/calm.html') ? '' : null)
  if (asked === null) return
  const found = { ...usual }
  for (const part of asked.split(',')) {
    const [name, value] = part.split(':')
    if (name in usual && value && Number.isFinite(+value)) found[name as keyof typeof usual] = +value
  }
  return found
}
export const calm =
  typeof location === 'undefined' ? undefined : calmFrom(location.search, location.pathname)
