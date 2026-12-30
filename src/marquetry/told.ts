// Much of what a page works out while it opens hangs on words alone: which finishes can share
// a shader, or what a program asks for. The words are the same at every visit, so the answer
// is found when the site is built and kept beside the shaders. A page that has other words
// works it out itself.
import { nameOf } from './kept.ts'

const known = new Map<string, string[]>()
/** What was asked here, how much of that was in a file, and how many of those there were. */
export const asked = { made: 0, read: 0, files: 0 }

/** `words` must hold everything that the answer hangs on. */
export function once(words: string, make: () => string[]): string[] {
  const name = nameOf(words, 'told')
  let answer = known.get(name)
  if (answer) asked.read++
  else {
    asked.made++
    known.set(name, (answer = make()))
  }
  return answer
}
/** Whether that needs no working out. */
export const isTold = (words: string) => known.has(nameOf(words, 'told'))
/** Takes what a file knows. */
export function learn(answers: Iterable<[name: string, answer: string[]]>) {
  asked.files++
  for (const [name, answer] of answers) known.set(name, answer)
}
export const learned = (): Iterable<[name: string, answer: string[]]> => known
