import { file } from '../../loading/files.ts'

/**
 * Tells a story aloud. The recordings in public/tour are made by tools/tour/voice.mjs. Until a story
 * has one, the device reads it with its own British voice.
 */
export function voice({ changed, ended }: { changed: () => void; ended: () => void }) {
  const audio = new Audio()
  audio.preload = 'none'
  let on = false,
    story = { id: '', text: [] as string[] },
    spoken = false
  const set = (to: boolean) => {
    if (on === to) return
    on = to
    changed()
  }
  const over = () => {
    set(false)
    ended()
  }
  function read() {
    spoken = true
    if (typeof speechSynthesis === 'undefined') return set(false)
    speechSynthesis.cancel()
    const { id } = story
    const own = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-') === 'en-GB')
    for (const [i, text] of story.text.entries()) {
      const words = new SpeechSynthesisUtterance(text)
      words.lang = 'en-GB'
      if (own) words.voice = own
      if (i === story.text.length - 1) words.onend = () => on && story.id === id && over()
      speechSynthesis.speak(words)
    }
  }
  audio.onended = over
  audio.onerror = () => on && read()
  return {
    on: () => on,
    /** Another story. It begins at once if one was being told. */
    about(id: string, text: string[]) {
      const goesOn = on
      this.stop()
      story = { id, text }
      spoken = false
      audio.src = file(`./tour/${id}.mp3`)
      if (goesOn) this.play()
    },
    play() {
      set(true)
      if (spoken) {
        if (speechSynthesis.paused && speechSynthesis.speaking) speechSynthesis.resume()
        else read()
      } else
        audio.play().catch((error: DOMException) => {
          // A file that isn't there has told `onerror`. Another story in between is no failure.
          if (error.name === 'NotAllowedError') set(false)
        })
    },
    pause() {
      set(false)
      if (spoken) speechSynthesis.pause()
      else audio.pause()
    },
    stop() {
      set(false)
      audio.pause()
      if (spoken) speechSynthesis.cancel()
    },
  }
}
