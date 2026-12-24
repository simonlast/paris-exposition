// The texts of programs. Once a program is linked its text is hardly ever read again, only when
// it is first drawn in another way. A large scene has hundreds, most of them the same thousands
// of lines over and over. So after a while each line is kept once, and a text as a list of lines.
export type Text = { read(): string }

// Milliseconds until a text is put away, how often some are, and how long that may take at once.
const [rest, pause, most] = [8000, 100, 4]

export function shelfOfTexts() {
  const numbers = new Map<string, number>()
  const lines: string[] = []
  const waiting: { since: number; fold: () => void }[] = []
  let turn: ReturnType<typeof setTimeout> | undefined
  const [write, read] = [new TextEncoder(), new TextDecoder()]
  const numberOf = (line: string) => {
    let n = numbers.get(line)
    if (n === undefined) {
      // A piece of a text keeps the whole text alive. So the line is written anew.
      const own = read.decode(write.encode(line))
      numbers.set(own, (n = lines.push(own) - 1))
    }
    return n
  }
  const tidy = () => {
    const from = performance.now()
    while (waiting.length && from - waiting[0].since >= rest && performance.now() - from < most)
      waiting.shift()!.fold()
    turn = waiting.length ? setTimeout(tidy, pause) : undefined
  }
  return {
    keep(text: string): Text {
      let whole: string | undefined = text
      let list: Uint32Array | undefined
      const fold = () => {
        list ??= Uint32Array.from(text.split('\n'), numberOf)
        whole = undefined
        text = ''
      }
      waiting.push({ since: performance.now(), fold })
      turn ??= setTimeout(tidy, rest)
      return { read: () => whole ?? Array.from(list!, (n) => lines[n]).join('\n') }
    },
    /** How many texts still lie there whole. */
    waits: () => waiting.length,
  }
}
