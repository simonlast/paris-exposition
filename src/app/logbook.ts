// What the page did, second by second, kept in the browser so that it outlives a crash and a reload.
// Nothing is sent anywhere. `log.html` shows it, a page of its own that needs no card.
//
// The card is watched from outside, by what is asked of it, so the renderer knows nothing of this.
type Keeps = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Visit = { id: string; fell?: boolean; left?: boolean }

export const shelf = 'paris-log'
/** How many visits stay. Those that ended badly stay longest, or a row of reloads would push out the first. */
const visitsKept = 6
/** Events of the opening, and as many of the latest. */
const eventsKept = 80
/** Lines of seconds in a block, which is written as one, and how many blocks stay. */
const inBlock = 10,
  blocksKept = 12
const longest = 300

const read = (keeps: Keeps): Visit[] => {
  try {
    const list = JSON.parse(keeps.getItem(shelf) ?? '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}
const parts = [
  'start',
  'later',
  ...Array.from({ length: blocksKept }, (_, i) => String(i).padStart(2, '0')),
]

/** The lines of one visit. Whatever the browser refuses to keep is left out, never thrown. */
export function openVisit(keeps: Keeps, id: string) {
  let visits = read(keeps).filter((v) => v.id !== id)
  const before = visits.at(-1)
  const own: Visit = { id }
  const put = (name: string, text: string) => {
    try {
      keeps.setItem(name, text)
    } catch {
      // Full, or nothing may be kept here.
    }
  }
  visits.push(own)
  while (visits.length > visitsKept) {
    const calm = visits.findIndex((v) => v !== own && !v.fell)
    const [gone] = visits.splice(Math.max(0, calm), 1)
    for (const part of parts) keeps.removeItem(`${shelf} ${gone.id} ${part}`)
  }
  const list = () => put(shelf, JSON.stringify(visits))
  list()
  const start: string[] = [],
    later: string[] = [],
    lines: string[] = []
  let block = 0
  return {
    before,
    event(line: string) {
      const early = start.length < eventsKept
      const to = early ? start : later
      to.push(line.slice(0, longest))
      if (later.length > eventsKept) later.shift()
      put(`${shelf} ${id} ${early ? 'start' : 'later'}`, to.join('\n'))
    },
    second(line: string) {
      lines.push(line.slice(0, longest))
      put(`${shelf} ${id} ${parts[2 + block]}`, lines.join('\n'))
      if (lines.length < inBlock) return
      lines.length = 0
      block = (block + 1) % blocksKept
    },
    ended(how: 'fell' | 'left', is = true) {
      if (own[how] === is) return
      // Another tab may have opened since.
      visits = read(keeps).map((v) => (v.id === id ? own : v))
      own[how] = is
      list()
    },
  }
}

const bits = (format: string) =>
  ({ rgb9e5ufloat: 32, rg11b10ufloat: 32, rgb10a2unorm: 32, depth24plus: 32 })[format] ??
  (/^bc[14]|^etc2-rgb8unorm|^eac-r11/.test(format)
    ? 4
    : /^(bc|astc-4x4|etc2|eac)/.test(format)
      ? 8
      : (/^(rgba|bgra)/.test(format) ? 4 : /^rg/.test(format) ? 2 : 1) *
        Number(/8|16|32/.exec(format)?.[0] ?? 32))

/** Bytes of a picture on the card, with its smaller sizes and all samples. */
export function bytesOf(p: GPUTextureDescriptor) {
  const { size, format, mipLevelCount = 1, sampleCount = 1, dimension } = p
  const [w, h = 1, d = 1] =
    Symbol.iterator in size ? [...size] : [size.width, size.height, size.depthOrArrayLayers]
  let dots = 0
  for (let i = 0; i < mipLevelCount; i++)
    dots += Math.max(1, w >> i) * Math.max(1, h >> i) * (dimension === '3d' ? Math.max(1, d >> i) : d)
  return (dots * bits(format) * sampleCount) / 8
}

const MB = (bytes: number) => Math.round(bytes / 1048576)
const mapped = 3 // GPUBufferUsage.MAP_READ | MAP_WRITE

/** Notes what is asked of the card, from the moment somebody asks for one. */
export function watchCard(gpu: Pick<GPU, 'requestAdapter'>, tell: (text: string) => void) {
  const held = new Map<string, number>()
  let sizes = new WeakMap<object, { kind: string; bytes: number }>()
  const refused = new Set<string>()
  let all = 0,
    most = 0,
    noted = 0,
    sent = 0,
    made = 0,
    making = 0,
    queue: GPUQueue | undefined,
    asked: number | undefined,
    answer: number | undefined
  const largest = (n: number) =>
    [...held]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .filter(([, bytes]) => bytes > 1e6)
      .map(([kind, bytes]) => `${kind} ${MB(bytes)}`)
      .join(', ')
  const add = (kind: string, bytes: number) => {
    held.set(kind, (held.get(kind) ?? 0) + bytes)
    all += bytes
    if (all <= most) return
    most = all
    if (most < noted + 512 * 1048576) return
    noted = most
    tell(`card holds ${MB(all)} MB, more than ever: ${largest(8)}`)
  }
  const note = <A extends GPUBuffer | GPUTexture>(thing: A, kind: string, bytes: number) => {
    sizes.set(thing, { kind, bytes })
    add(kind, bytes)
    return thing
  }
  const givesBack = (kind: { prototype: { destroy(): void } } | undefined) => {
    if (!kind) return
    const { destroy } = kind.prototype
    kind.prototype.destroy = function (this: object) {
      const was = sizes.get(this)
      if (was) {
        sizes.delete(this)
        add(was.kind, -was.bytes)
      }
      return destroy.call(this)
    }
  }
  givesBack(globalThis.GPUBuffer)
  givesBack(globalThis.GPUTexture)
  const watch = (device: GPUDevice) => {
    // A second one starts with nothing.
    held.clear()
    sizes = new WeakMap()
    all = 0
    asked = answer = undefined
    queue = device.queue
    const { createBuffer, createTexture, createRenderPipelineAsync, createComputePipelineAsync } = device
    const { writeBuffer, writeTexture } = queue
    device.createBuffer = (b) => {
      if (b.mappedAtCreation) sent += b.size
      return note(createBuffer.call(device, b), b.usage & mapped ? 'hand-over' : 'buffers', b.size)
    }
    device.createTexture = (p) =>
      note(
        createTexture.call(device, p),
        p.format + ((p.sampleCount ?? 1) > 1 ? ` x${p.sampleCount}` : ''),
        bytesOf(p),
      )
    const counts = <T>(program: Promise<T>) => {
      making++
      return program.finally(() => {
        making--
        made++
      })
    }
    device.createRenderPipelineAsync = (p) => counts(createRenderPipelineAsync.call(device, p))
    device.createComputePipelineAsync = (p) => counts(createComputePipelineAsync.call(device, p))
    queue.writeBuffer = (...a: Parameters<typeof writeBuffer>) => {
      sent += a[4] === undefined ? a[2].byteLength : a[4] * ((a[2] as Uint8Array).BYTES_PER_ELEMENT ?? 1)
      return writeBuffer.apply(queue!, a)
    }
    queue.writeTexture = ((...a: [GPUTexelCopyTextureInfo, ArrayBufferView]) => {
      sent += a[1].byteLength
      return Reflect.apply(writeTexture, queue, a)
    }) as typeof writeTexture
    device.addEventListener('uncapturederror', (e) => {
      const { error } = e as GPUUncapturedErrorEvent
      const text = `card refused, ${error.constructor.name}: ${error.message}`
      // One fault is often told with every picture.
      if (refused.size < 20 && !refused.has(text)) tell(text)
      refused.add(text)
    })
    void device.lost.then(({ reason, message }) =>
      tell(
        `CARD LOST, reason "${reason}": ${message || 'no message'}. It held ${MB(all)} MB: ${largest(8)}`,
      ),
    )
  }
  let known = false
  const { requestAdapter } = gpu
  gpu.requestAdapter = async (...a) => {
    const adapter = await requestAdapter.apply(gpu, a).catch((e) => {
      tell(`asking for a card failed: ${e}`)
      throw e
    })
    if (!adapter) {
      tell('the browser gives no card')
      return adapter
    }
    if (!known) {
      known = true
      const { info = {} as GPUAdapterInfo, limits } = adapter
      tell(
        `card: ${[info.vendor, info.architecture, info.device, info.description].filter(Boolean).join(' ') || 'unnamed'}, ` +
          `buffers to ${MB(limits.maxBufferSize)} MB, lists to ${MB(limits.maxStorageBufferBindingSize)} MB, ` +
          `pictures to ${limits.maxTextureDimension2D}, ${limits.maxTextureArrayLayers} layers`,
      )
    }
    const { requestDevice } = adapter
    adapter.requestDevice = async (...b) => {
      try {
        const device = await requestDevice.apply(adapter, b)
        tell('card given')
        watch(device)
        return device
      } catch (e) {
        tell(`card refused at the start: ${e}`)
        throw e
      }
    }
    return adapter
  }
  return {
    /** What it holds and does now, on one line. To be asked once a second. */
    now(time = performance.now()) {
      if (!queue) return 'no card yet'
      const waits = asked === undefined ? undefined : time - asked
      const says =
        waits && waits > 900 ? `silent for ${Math.round(waits)}` : `answers in ${answer ?? '?'}`
      if (asked === undefined) {
        asked = time
        const mine = queue
        const done = () => {
          if (mine !== queue || asked === undefined) return
          answer = Math.round(performance.now() - asked)
          asked = undefined
        }
        mine.onSubmittedWorkDone().then(done, done)
      }
      const line = `card ${says} ms, holds ${MB(all)} MB (${largest(5)}), sent ${MB(sent)} MB, programs ${made} made ${making} waiting`
      sent = 0
      return line
    },
  }
}

const quiet = {
  event: (_: string) => {},
  picture: (_: number) => {},
  fell: (_: string) => {},
}
export type Logbook = typeof quiet

/** Begins the log of this visit. `where` tells the size of the picture and where the visitor stands. */
export function keepLog(where: () => string): Logbook {
  let keeps: Storage
  try {
    keeps = localStorage
    keeps.getItem(shelf)
  } catch {
    return quiet
  }
  const begun = new Date()
  const visit = openVisit(keeps, begun.toISOString())
  const since = (time = performance.now()) => (time / 1000).toFixed(1).padStart(7) + ' s  '
  const event = (text: string) => visit.event(since() + text.replaceAll('\n', ' '))
  const computer = navigator as Navigator & { deviceMemory?: number }
  const script = import.meta.url.split('/').at(-1)
  event(`published ${document.lastModified}, ${script}, address ${location.search}${location.hash}`)
  event(`browser: ${navigator.userAgent}`)
  event(
    `computer: ${computer.deviceMemory ?? '?'} GB told, ${navigator.hardwareConcurrency} cores, ` +
      `window ${innerWidth}x${innerHeight} at ${devicePixelRatio} dots, screen ${screen.width}x${screen.height}`,
  )
  const [way] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (way) event(`opened by: ${way.type}`)
  if (visit.before && !visit.before.left)
    event(
      `the visit of ${visit.before.id} ${visit.before.fell ? 'fell' : 'ended without a goodbye: it crashed, or is open in another tab'}`,
    )
  const card = navigator.gpu && watchCard(navigator.gpu, event)
  if (!card) event('this browser has no WebGPU')

  const told = new Set<string>()
  const once = (text: string) => {
    if (told.size < 40 && !told.has(text)) {
      told.add(text)
      event(text)
    }
  }
  const words = (e: unknown) =>
    e instanceof Error ? `${e.name}: ${e.message}${e.cause ? ` (${e.cause})` : ''}` : String(e)
  for (const kind of ['warn', 'error'] as const) {
    const say = console[kind]
    console[kind] = (...a: unknown[]) => {
      say.apply(console, a)
      once(`${kind}: ${a.map(words).join(' ')}`)
    }
  }
  addEventListener('error', (e) => once(`error: ${e.message} at ${e.filename}:${e.lineno}`))
  addEventListener('unhandledrejection', (e) => once(`error: ${words(e.reason)}`))
  addEventListener('hashchange', () => event(`goes to ${location.hash}`))
  addEventListener('resize', () =>
    once(`window ${innerWidth}x${innerHeight} at ${devicePixelRatio} dots`),
  )
  document.addEventListener('visibilitychange', () => event(document.hidden ? 'tab hidden' : 'tab seen'))
  addEventListener('pagehide', () => {
    event('left the page')
    visit.ended('left')
  })
  // Whoever comes back with the browser's button may find the page as it was.
  addEventListener('pageshow', (e) => {
    if (e.persisted) visit.ended('left', false)
  })

  let pictures = 0,
    longestGap = 0,
    last: number | undefined,
    pauses = 0,
    ticked = performance.now()
  setInterval(() => {
    const time = performance.now()
    const late = time - ticked - 1000
    ticked = time
    if (document.hidden) {
      last = undefined
      return
    }
    if (late > 500 && pauses++ < 60) event(`the page stood still for ${Math.round(late)} ms`)
    const { memory } = performance as Performance & { memory?: { usedJSHeapSize: number } }
    visit.second(
      `${since(time)}${pictures} pictures, longest wait ${Math.round(longestGap)} ms | ${card?.now(time) ?? 'no card'} | ` +
        `page ${memory ? MB(memory.usedJSHeapSize) : '?'} MB | ${where()}`,
    )
    pictures = longestGap = 0
  }, 1000)
  return {
    event,
    /** One turn of the page's own clock, whether it drew something or not. */
    picture(time) {
      pictures++
      if (last !== undefined) longestGap = Math.max(longestGap, time - last)
      last = time
    },
    fell(text) {
      event(text)
      visit.ended('fell')
    },
  }
}
