/**
 * Who stands close to a place, without asking everybody. `all` go into squares as wide as `far`
 * metres. What comes back holds everyone who is no further off along either way, and a few more.
 */
export function closeBy<P>(all: readonly P[], far: number, at: (one: P) => [x: number, z: number]) {
  const squares = new Map<string, P[]>()
  const square = (v: number) => Math.floor(v / far)
  for (const one of all) {
    const [x, z] = at(one)
    const name = `${square(x)},${square(z)}`
    const some = squares.get(name)
    if (some) some.push(one)
    else squares.set(name, [one])
  }
  const steps = [-1, 0, 1]
  return (x: number, z: number) =>
    steps.flatMap((i) => steps.flatMap((k) => squares.get(`${square(x) + i},${square(z) + k}`) ?? []))
}
