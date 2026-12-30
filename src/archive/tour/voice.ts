import { file } from '../../loading/files.ts'

/** Tells a story aloud, from the recordings that tools/tour/voice.mjs makes in public/tour. */
export function voice({ changed, ended }: { changed: () => void; ended: () => void }) {
  const audio = new Audio()
  audio.preload = 'none'
  let on = false
  const set = (to: boolean) => {
    if (on === to) return
    on = to
    changed()
  }
  audio.onended = () => {
    set(false)
    ended()
  }
  audio.onerror = () => set(false)
  return {
    on: () => on,
    /** Another story, from its beginning. */
    about(id: string) {
      audio.pause()
      set(false)
      audio.src = file(`./tour/${id}.mp3`)
    },
    /** To be called while a press is handled. Some browsers only let that begin what is heard later. */
    allow() {
      audio.muted = true
      audio.play().then(
        () => {
          if (on) return
          audio.pause()
          audio.currentTime = 0
        },
        () => {},
      )
    },
    play() {
      set(true)
      audio.muted = false
      audio.play().catch((error: DOMException) => {
        // Another story in between is no failure.
        if (error.name === 'NotAllowedError') set(false)
      })
    },
    pause() {
      set(false)
      audio.pause()
    },
  }
}
