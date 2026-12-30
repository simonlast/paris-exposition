import { roomEye } from '../light/roomEyes.ts'
import { again } from '../loading/arrive.ts'
import { file } from '../loading/files.ts'
import { banks, eyeLevel, type View } from '../world/model.ts'

/** Running water, with its flow against that of the largest fountain. */
export type Water = { x: number; y: number; z: number; flow: number }
const names = ['birds', 'wind', 'river', 'fountain'] as const
type Name = (typeof names)[number]
/** How loud each sound is, from 0 to 1, how far to the right the fountain lies, and how far indoors one is. */
export type Mix = Record<Name, number> & { side: number; indoors: number }

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))

/** What one hears at a place. Everything fades with distance, so nothing ever begins or ends at a line. */
export function mix(v: View, water: Water[] = []): Mix {
  const eye = eyeLevel(v)
  const indoors = roomEye({ x: v.x, y: eye, z: v.z }).share
  const up = clamp(Math.log(Math.max(1, v.y / 6)) / Math.log(40))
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
  return {
    // The trees end at the bridge, and few birds sing high above the roofs.
    birds: (0.35 + 0.65 * clamp(bank / 40)) * (1 - 0.9 * up),
    wind: 0.4 + 0.6 * up,
    river,
    fountain: Math.min(1, near),
    side: near ? clamp(side / near, -1) * 0.7 : 0,
    indoors,
  }
}

// Quiet on purpose. The recordings are all equally loud.
const loudness: Record<Name, number> = { birds: 0.2, wind: 0.13, river: 0.5, fountain: 0.75 }
/**
 * The sounds of the fair: birds, wind, the river and its fountains. Each recording plays all the time and
 * only its loudness changes. A browser plays nothing before the first press, so nothing is fetched before.
 */
export function sounds(now: () => { view: View; water?: Water[]; share: number }) {
  let quiet = false
  let live: { context: AudioContext; turn: () => void; all: GainNode } | undefined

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
    const gains = {} as Record<Name, GainNode>
    for (const name of names) {
      const gain = (gains[name] = context.createGain())
      gain.gain.value = 0
      gain.connect(name === 'fountain' ? pan : walls)
      again(async () => {
        const answer = await fetch(file(`./sounds/${name}.mp3`))
        if (!answer.ok) throw Error(`${answer.status} for ${name}`)
        return context.decodeAudioData(await answer.arrayBuffer())
      })
        .then((buffer) => {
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
    }
    function turn() {
      const { view, water, share } = now()
      const heard = mix(view, water),
        at = context.currentTime
      for (const name of names) gains[name].gain.setTargetAtTime(heard[name] * loudness[name], at, 0.35)
      pan.pan.setTargetAtTime(heard.side, at, 0.35)
      walls.frequency.setTargetAtTime(20000 * 0.035 ** heard.indoors, at, 0.35)
      all.gain.setTargetAtTime(quiet ? 0 : share * (1 - 0.55 * heard.indoors), at, 0.6)
    }
    setInterval(() => context.state === 'running' && turn(), 200)
    return { context, turn, all }
  }
  function play() {
    quiet = false
    if (document.hidden) return
    live ??= build()
    void live.context.resume().then(live.turn, () => {})
  }
  // Without anybody to hear them they stop.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void live?.context.suspend()
    else if (!quiet) play()
  })
  return {
    /** To be called while a press is handled, or the browser refuses. */
    play,
    hush() {
      quiet = true
      live?.turn()
      // Once it has faded out nothing needs to be worked out any more.
      setTimeout(() => quiet && void live?.context.suspend(), 2500)
    },
  }
}
