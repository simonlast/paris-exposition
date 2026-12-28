/**
 * Where the shape of a mark lies in `library`, also when it stands there in another size. A mark begins
 * with the size at which the first of all copies stands, so one more rose in another bed is enough for a
 * list of marks to lose a rose that is still the same.
 */
export function alike(library) {
  const byName = new Map()
  for (const [{ name, numbers }, where] of library.named())
    byName.set(name, [...(byName.get(name) ?? []), { numbers, where }])
  return (mark) => {
    const where = library.where(mark)
    if (where) return where
    const [size, ...others] = mark.numbers
    // The library keeps as many numbers as it takes to tell its own shapes apart. One alone is too few.
    const found = (byName.get(mark.name) ?? []).filter(
      ({ numbers }) => numbers.length > 3 && same(numbers.slice(1), others),
    )
    const off = ({ numbers }) => Math.abs(Math.log(numbers[0] / size))
    return found.sort((a, b) => off(a) - off(b))[0]?.where
  }
}
// Machines differ in the last digits, and whole numbers may be rounded the other way.
const same = (a, b) =>
  a.every((v, i) => {
    if (i >= b.length) return true
    const whole = Number.isInteger(v) && Number.isInteger(b[i])
    return Math.abs(v - b[i]) <= (whole ? 1 : 2e-5 * Math.max(1, Math.abs(v)))
  })
