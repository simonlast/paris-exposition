import { again } from '../loading/arrive.ts'
import { file } from '../loading/files.ts'
import type { View } from '../world/model.ts'
import { beds, calls, mix, type Around, type Bed, type Call } from './soundMap.ts'

type Kind = { loud: number; inside?: boolean; slow?: boolean; file?: string }
const steady = Object.keys(beds) as Bed[],
  single = Object.keys(calls) as Call[]
// A recording takes some 15 MB once it is unpacked. What was not heard for so many seconds is let go.
const rests = 45

/**
 * Plays what the map of sounds says. Each recording is fetched where it is first heard. From then on it plays,
 * and only its loudness changes. A browser plays nothing before the first press. The way to the loudspeaker is
 * made at once all the same, silent: making it holds the page for some 150 ms, so it belongs behind the poster.
 */
export function sounds(now: () => Around & { view: View; share: number }) {
  const { context, turn } = build()
  let wanted = false
  // Some browsers would let it run before anybody came in.
  void context.suspend()

  function build() {
    const context = new AudioContext()
    const all = context.createGain(),
      outside = context.createGain(),
      walls = context.createBiquadFilter()
    all.gain.value = 0
    walls.type = 'lowpass'
    walls.frequency.value = 20000
    walls.connect(outside).connect(all).connect(context.destination)

    const fetched = (name: string) =>
      again(async () => {
        const answer = await fetch(file(`./sounds/${name}.mp3`))
        if (!answer.ok) throw Error(`${answer.status} for ${name}`)
        return context.decodeAudioData(await answer.arrayBuffer())
      })
    const missing = (error: unknown) => console.warn('A sound is missing', error)

    const playing: Partial<Record<Bed, ReturnType<typeof begin>>> = {}
    function begin(name: Bed) {
      const bed: Kind = beds[name]
      const gain = context.createGain(),
        pan = context.createStereoPanner()
      gain.gain.value = 0
      gain.connect(pan).connect(bed.inside ? all : walls)
      let source: AudioBufferSourceNode | undefined,
        gone = false
      fetched(bed.file ?? name).then((buffer) => {
        if (gone) return
        source = context.createBufferSource()
        source.buffer = buffer
        source.loop = true
        // Half a second at both ends repeats the other end, as coders add silence there.
        source.loopStart = 0.5
        source.loopEnd = buffer.duration - 0.5
        source.connect(gain)
        source.start(0, 0.5 + Math.random() * (buffer.duration - 1))
      }, missing)
      return {
        gain: gain.gain,
        pan: pan.pan,
        last: context.currentTime,
        end() {
          gone = true
          source?.stop()
          pan.disconnect()
        },
      }
    }

    const next = Object.fromEntries(
      single.map((name) => [name, context.currentTime + calls[name].first * (1 + 1.5 * Math.random())]),
    ) as Record<Call, number>
    const recordings: Partial<Record<Call, AudioBuffer | 'coming'>> = {}
    /** One bird or one bell, somewhere around and at its own distance. */
    function call(name: Call, loud: number) {
      const { many, each } = calls[name],
        buffer = recordings[name]
      if (!buffer) {
        recordings[name] = 'coming'
        fetched(name).then((buffer) => (recordings[name] = buffer), missing)
      }
      if (!buffer || buffer === 'coming') return false
      const source = context.createBufferSource(),
        far = context.createGain(),
        place = context.createStereoPanner()
      source.buffer = buffer
      far.gain.value = loud * (0.4 + 0.6 * Math.random())
      place.pan.value = 1.6 * Math.random() - 0.8
      source.connect(far).connect(place).connect(walls)
      source.start(0, each * Math.floor(Math.random() * many), each)
      return true
    }

    function turn() {
      const { view, share, ...around } = now()
      const heard = mix(view, around),
        at = context.currentTime
      for (const name of steady) {
        const loud = heard[name]
        let bed = playing[name]
        if (!bed) {
          if (!share || loud < 0.02) continue
          bed = playing[name] = begin(name)
        }
        const { loud: most, slow }: Kind = beds[name]
        bed.gain.setTargetAtTime(loud * most, at, slow ? 1 : 0.5)
        bed.pan.setTargetAtTime(heard.sides[name] ?? 0, at, 0.35)
        if (share && loud >= 0.02) bed.last = at
        else if (at > bed.last + rests) {
          bed.end()
          delete playing[name]
        }
      }
      for (const name of single) {
        if (at < next[name]) continue
        // Where it is faint it calls as rarely.
        const called = share && Math.random() < heard[name] && call(name, calls[name].loud)
        next[name] = at + (called ? calls[name].pause(Math.random()) : 10)
      }
      walls.frequency.setTargetAtTime(20000 * 0.03 ** heard.indoors, at, 0.35)
      outside.gain.setTargetAtTime(1 - 0.65 * heard.indoors, at, 0.35)
      all.gain.setTargetAtTime(share, at, 0.6)
    }
    setInterval(() => wanted && context.state === 'running' && turn(), 200)
    return { context, turn }
  }
  function play() {
    wanted = true
    if (document.hidden) return
    void context.resume().then(turn, () => {})
  }
  // Without anybody to hear them they stop.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void context.suspend()
    else if (wanted) play()
  })
  return {
    /** To be called while a press is handled, or the browser refuses. */
    play,
  }
}
