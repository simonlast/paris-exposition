// A finished page has asked before its scripts arrived (tools/startsWith.mjs).
declare global {
  var live: Promise<Response> | undefined
}
const asked: typeof fetch = (...request) => globalThis.live ?? fetch(...request)

// The host keeps this page for four hours, so an address someone has used
// before can open an old release. Ask which one is live, past every cache,
// and return the address of that release if this is not it.
export async function newerPage(
  mine = import.meta.env?.VITE_BUILD?.slice(0, 12),
  here = location.href,
  ask: typeof fetch = asked,
) {
  if (!mine) return
  const url = new URL(here)
  try {
    const response = await ask('./release.json?' + Date.now(), {
      cache: 'no-store',
      // Never hold up the walk for long. The next visit asks again.
      signal: AbortSignal.timeout(1500),
    })
    if (!response.ok) return
    const { build } = (await response.json()) as { build?: unknown }
    if (typeof build !== 'string' || !/^[0-9a-f]{12}$/.test(build) || build === mine) return
    // Already asked for that release and still got this one. Do not loop.
    if (url.searchParams.get('v') === build) return
    url.searchParams.set('v', build)
    return url.href
  } catch {
    return
  }
}
