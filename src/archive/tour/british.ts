type Voice = Pick<SpeechSynthesisVoice, 'name' | 'lang'>

// Apple files its joke voices under British English as well.
const jokes = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i
const best = [
  /natural|neural|premium|siri/i,
  /enhanced/i,
  /google uk english male/i,
  /google uk english/i,
  /^(daniel|serena|jamie|kate|oliver|arthur|stephanie|martha)\b/i,
]
/** The most human of the British voices that a browser has, by what their makers call them. */
export function british<V extends Voice>(voices: V[]): V | undefined {
  const rank = ({ name }: V) => {
    const at = best.findIndex((kind) => kind.test(name))
    return jokes.test(name) ? best.length + 1 : at < 0 ? best.length : at
  }
  return voices
    .filter((v) => /^en[-_]gb/i.test(v.lang))
    .sort((a, b) => rank(a) - rank(b))
    .at(0)
}

/** Sentence by sentence, as some browsers fall silent in the middle of a longer text. */
export const sentences = (text: string[]) =>
  text.flatMap((p) => p.match(/[^.!?]+[.!?]+['’”)]*(?=\s|$)|[^.!?]+$/g) ?? []).map((s) => s.trim())
