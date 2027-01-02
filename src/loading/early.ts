declare global {
  var early: Record<string, Promise<Blob | undefined>> | undefined
}

/**
 * Has `use` read a file from where it lies. If the head of the page has asked for it (tools/startsWith.mjs),
 * that is in memory: a browser keeps no large file for a private window.
 */
export async function withEarly<R>(url: string, use: (url: string) => Promise<R>): Promise<R> {
  const { early } = globalThis
  const name = early && new URL(url, location.href).href
  const file = name && (await early[name])
  if (name) delete early[name]
  if (!file) return use(url)
  const here = URL.createObjectURL(file)
  try {
    return await use(here)
  } catch {
    return use(url)
  } finally {
    URL.revokeObjectURL(here)
  }
}
