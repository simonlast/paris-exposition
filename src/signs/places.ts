import { group } from '../kit.ts'
import { form, site } from '../south/louvreSites.ts'
import { louvreBanner, louvreBannerName, louvreName } from './louvre.ts'
import { inscribe } from './relief.ts'

// Signs of pavilions that are built off the main thread. Only the main thread
// can hang signs, so their walls carry no letters of their own.
function louvre() {
  const k = site.scale
  group(site.x, 0, site.z, site.turn, () => {
    for (let side = 0; side < 8; side++)
      group(0, 0, 0, side * 45 + 180, () => {
        inscribe('louvre-banner', louvreBanner, 0, 7.15 * k, (form.wall - 0.12) * k)
        inscribe('louvre-banner-name', louvreBannerName, 0, 7.15 * k, (form.wall - 0.12) * k)
        if (side === 1)
          inscribe('louvre-name', louvreName, 0, 3.32 * k, (form.wall - 0.12) * k, 0xeadfb8)
      })
  })
}
export function placeSigns() {
  louvre()
}
