/**
 * Has something done that only helps later, a few at a time, and only while nobody would notice. What is under
 * way when somebody comes in between is brought to its end.
 */
export async function aside<A>(
  all: readonly A[],
  atOnce: number,
  doThem: (some: A[]) => Promise<unknown>,
  busy: () => boolean,
  look = 100,
) {
  for (let i = 0; i < all.length; i += atOnce) {
    while (busy()) await new Promise((done) => setTimeout(done, look))
    await doThem(all.slice(i, i + atOnce))
  }
}
