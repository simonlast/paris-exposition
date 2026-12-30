import { file } from '../../loading/files.ts'
import { british, sentences } from './british.ts'

/**
 * Tells a story aloud. The recordings in public/tour are made by tools/tour/voice.mjs. Until a story
 * has one, the device reads it with the best British voice it has.
 */
export function voice({ changed, ended }: { changed: () => void; ended: () => void }) {
  const audio = new Audio()
  audio.preload = 'none'
  const speech = typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis
  // Some browsers list their voices only a moment after they were first asked.
  speech?.getVoices()
  let on = false,
    lines: string[] = [],
    // Without a recording, the sentence that comes next.
    line = 0,
    missing = false,
    turn = 0
  const set = (to: boolean) => {
    if (on === to) return
    on = to
    changed()
  }
  const over = () => {
    line = 0
    set(false)
    ended()
  }
  function read() {
    if (!speech) return set(false)
    const mine = ++turn
    speech.cancel()
    const next = () => {
      if (mine !== turn || !on) return
      if (line >= lines.length) return over()
      const words = new SpeechSynthesisUtterance(lines[line])
      words.lang = 'en-GB'
      words.rate = 0.96
      const own = british(speech.getVoices())
      if (own) words.voice = own
      words.onend = () => {
        if (mine !== turn) return
        line++
        next()
      }
      words.onerror = () => mine === turn && set(false)
      speech.speak(words)
    }
    next()
  }
  function hush() {
    turn++
    audio.pause()
    if (missing) speech?.cancel()
  }
  audio.onended = over
  audio.onerror = () => {
    missing = true
    if (on) read()
  }
  return {
    on: () => on,
    /** Another story, from its beginning. */
    about(id: string, text: string[]) {
      hush()
      set(false)
      lines = sentences(text)
      line = 0
      const path = `./tour/${id}.mp3`,
        address = file(path)
      // Only a file that is there has a mark of its contents.
      missing = address === path
      if (missing) audio.removeAttribute('src')
      else audio.src = address
    },
    /** To be called while a press is handled. Some browsers only let that begin what is heard later. */
    allow() {
      if (audio.src) {
        audio.muted = true
        audio.play().then(
          () => on || audio.pause(),
          () => {},
        )
      }
      if (speech && !speech.speaking) speech.speak(new SpeechSynthesisUtterance(''))
    },
    play() {
      set(true)
      audio.muted = false
      if (missing) return read()
      audio.play().catch((error: DOMException) => {
        // A file that isn't there has told `onerror`. Another story in between is no failure.
        if (error.name === 'NotAllowedError') set(false)
      })
    },
    pause() {
      set(false)
      hush()
    },
  }
}
