// The calm fair, opened with `?calm` in the address or as the page calm.html: a picture that is a function of the
// place alone. Whether one moves or stands it has the same dots, shapes, light and mirrors, so nothing changes as
// one sets off or stops.
// It may show less than the other, and every number of it stands here. Never ask in it whether one moves.
const usual = {
  /** So many dots at most, and so many to one of the page. */
  dots: 1.2e6,
  ratio: 1.5,
  /**
   * How far off a shape may be, in dots of a picture of 1,300 lines. Four times what the full fair allows, which is
   * what the first part of a place's file has: so that part is all that is fetched for a place, and nothing after it.
   */
  error: 3,
  /** What is less than so many of those dots wide is left out. */
  least: 0.4,
  /** No picture is longer than so many dots, from the start and for good. */
  picture: 1024,
  /** So many bytes on the card for shapes, and for pictures before those far away get smaller. */
  shapes: 2 ** 30,
  pictures: 7e8,
  /** Whether all surfaces are lit in the short way (plainLight.ts), 1 or 0. */
  plain: 1,
  /** Whether corners take light of the sky from what stands close, 1 or 0. */
  corners: 0,
  /**
   * Whether a picture takes in what the ones before have shown, 1 or 0. Without that the last one in motion is the one
   * at rest, to a hundredth of a per cent of the dots, and it is sharper and no less steady in motion.
   */
  keeps: 0,
  /** How much the last step sharpens, always. */
  crisp: 0,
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
