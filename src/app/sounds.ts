import { roomEye } from '../light/roomEyes.ts'
import { again } from '../loading/arrive.ts'
import { file } from '../loading/files.ts'
import { banks, eyeLevel, type View } from '../world/model.ts'

/** Running water, with its flow against that of the largest fountain. */
export type Water = { x: number; y: number; z: number; flow: number }
const names = ['birds', 'wind', 'river', 'fountain', 'city'] as const
type Name = (typeof names)[number]
/** How loud each sound is, from 0 to 1, how far to the right the fountain lies, and how far indoors one is. */
export type Mix = Record<Name, number> & { side: number; indoors: number }

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const ease = (v: number, from: number, to: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** What one hears at a place. Everything fades with distance, so nothing ever begins or ends at a line. */
export function mix(v: View, water: Water[] = []): Mix {
  const eye = eyeLevel(v)
  const indoors = roomEye({ x: v.x, y: eye, z: v.z }).share
  // Whoever rises leaves the sounds of the ground below, and over the roofs hears the city from afar.
  const ground = 1 - ease(v.y, 5, 35)
  // The Seine runs some 9 m below the street, 50 m to either side of its middle.
  const bank = Math.max(0, Math.abs(v.z - banks(v.x)) - 50)
  const river = 1 / (1 + (Math.hypot(bank, eye + 8) / 14) ** 2)
  let near = 0,
    side = 0
  for (const w of water) {
    const dx = w.x - v.x,
      dz = w.z - v.z
    const loud = w.flow ** 0.35 / (1 + (Math.hypot(dx, dz, w.y - eye) / 7) ** 2)
    const a = Math.atan2(dx, -dz) - (v.yaw * Math.PI) / 180
    near += loud
    side += loud * Math.sin(a) * Math.min(1, Math.hypot(dx, dz) / 4)
  }
  const wet = Math.max(river, Math.min(1, near))
  return {
    // The trees end at the bridge. One sound leads at a place and at most one stays behind it: beside
    // water there is little wind and seldom a bird, and beside a fountain no river.
    birds: ground * (0.35 + 0.65 * clamp(bank / 40)) * (1 - 0.8 * wet),
    wind: ground * (1 - 0.7 * wet),
    river: ground * river * (1 - 0.8 * Math.min(1, near)),
    fountain: ground * Math.min(1, near),
    city: ease(v.y, 12, 60),
    side: near ? clamp(side / near, -1) * 0.7 : 0,
    indoors,
  }
}

/** The recording of the birds holds this many single calls, each in a stretch of so many seconds. */
export const calls = { many: 12, each: 5 }
/**
 * Seconds until a bird calls again, for a random number from 0 to 1. Simon wants it peaceful, and found
 * birds that sing all the time too busy: one calls about once a minute, and never two at once.
 */
export const pause = (random: number) => 30 + 70 * random ** 1.5

// Nobody can turn them off, so they stay in the background everywhere, also right beside a fountain. The
// recordings are all about equally loud.
export const loudness: Record<Name, number> = {
  birds: 0.03,
  wind: 0.03,
  river: 0.05,
  fountain: 0.06,
  city: 0.045,
}
/**
 * The sounds of the fair: soft wind, the river, its fountains, the city from above, and now and then a
 * single bird. Each
 * recording is fetched where it is first heard. From then on it plays, and only its loudness changes. A
 * browser plays nothing before the first press.
 */
export function sounds(now: () => { view: View; water?: Water[]; share: number }) {
  let live: { context: AudioContext; turn: () => void } | undefined

  function build() {
    const context = new AudioContext()
    const all = context.createGain(),
      walls = context.createBiquadFilter(),
      pan = context.createStereoPanner()
    all.gain.value = 0
    walls.type = 'lowpass'
    walls.frequency.value = 20000
    walls.connect(all).connect(context.destination)
    pan.connect(walls)
    const gains: Partial<Record<Name, GainNode>> = {}
    let bird: AudioBuffer | undefined,
      next = context.currentTime + 8 + 12 * Math.random()
    /** One bird, somewhere in the trees and at its own distance. */
    function call(at: number) {
      next = at + pause(Math.random())
      if (!bird || !gains.birds) return
      const source = context.createBufferSource(),
        far = context.createGain(),
        place = context.createStereoPanner()
      source.buffer = bird
      far.gain.value = 0.4 + 0.6 * Math.random()
      place.pan.value = 1.6 * Math.random() - 0.8
      source.connect(far).connect(place).connect(gains.birds)
      source.start(at, calls.each * Math.floor(Math.random() * calls.many), calls.each)
    }
    function begin(name: Name) {
      const gain = context.createGain()
      gain.gain.value = 0
      gain.connect(name === 'fountain' ? pan : walls)
      again(async () => {
        const answer = await fetch(file(`./sounds/${name}.mp3`))
        if (!answer.ok) throw Error(`${answer.status} for ${name}`)
        return context.decodeAudioData(await answer.arrayBuffer())
      })
        .then((buffer) => {
          if (name === 'birds') return void (bird = buffer)
          const source = context.createBufferSource()
          source.buffer = buffer
          source.loop = true
          // Half a second at both ends repeats the other end, as coders add silence there.
          source.loopStart = 0.5
          source.loopEnd = buffer.duration - 0.5
          source.connect(gain)
          source.start(0, 0.5 + Math.random() * (buffer.duration - 1))
        })
        .catch((error) => console.warn('A sound is missing', error))
      return gain
    }
    function turn() {
      const { view, water, share } = now()
      const heard = mix(view, water),
        at = context.currentTime
      for (const name of names) {
        if (!gains[name] && (!share || heard[name] < 0.02)) continue
        const { gain } = (gains[name] ??= begin(name))
        gain.setTargetAtTime(
          heard[name] * loudness[name],
          at,
          name === 'birds' || name === 'city' ? 1 : 0.35,
        )
      }
      // Beside water they call as rarely as they are faint there.
      if (at > next) {
        if (share && Math.random() < heard.birds) call(at)
        else next = at + 10
      }
      pan.pan.setTargetAtTime(heard.side, at, 0.35)
      walls.frequency.setTargetAtTime(20000 * 0.035 ** heard.indoors, at, 0.35)
      all.gain.setTargetAtTime(share * (1 - 0.55 * heard.indoors), at, 0.6)
    }
    setInterval(() => context.state === 'running' && turn(), 200)
    return { context, turn }
  }
  function play() {
    if (document.hidden) return
    live ??= build()
    void live.context.resume().then(live.turn, () => {})
  }
  // Without anybody to hear them they stop.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void live?.context.suspend()
    else play()
  })
  return {
    /** To be called while a press is handled, or the browser refuses. */
    play,
  }
}
