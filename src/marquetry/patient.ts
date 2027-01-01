// A card works through what it is handed in one go, and shows nothing meanwhile. Where that takes longer than
// the screen shows a picture, some of it has to wait for the next turn, though the page has written all of it
// down already. So the way to the card can be held: whatever goes there from then on keeps its order, and goes
// once it is let go. Whoever asks for an answer hears it later, and what is given up stays until it was read.

type Waits = () => void
/** Where one part ends. */
const end: Waits = () => {}

export type Patient = {
  /** From now on nothing reaches the card. */
  hold(): void
  /** The work so far is one part, and what comes from here on another. Without a hold it means nothing. */
  part(): void
  /** How many parts wait. */
  parts(): number
  /** What waited goes, in its order, until so many parts are left. With none left the way is free again. */
  release(left?: number): void
  held(): boolean
  /** Once all is with the card that was handed over until now, or at once. */
  then(go: () => void): void
  /** For what must not wait, such as the picture that is shown meanwhile. */
  now: Pick<GPUQueue, 'submit' | 'writeBuffer' | 'onSubmittedWorkDone'>
}

/** Makes the way to a card one that can be held. To be asked before anything is made on it. */
export function patient(device: GPUDevice): Patient {
  const { queue } = device
  let line: Waits[] | undefined
  // The page may write over what it handed out as soon as it is back.
  const copyOf = (data: AllowSharedBufferSource, from = 0, size?: number) => {
    const whole = ArrayBuffer.isView(data)
    const each = whole ? ((data as Uint8Array).BYTES_PER_ELEMENT ?? 1) : 1
    const bytes = whole
      ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      : new Uint8Array(data as ArrayBuffer)
    return bytes.slice(from * each, size === undefined ? undefined : (from + size) * each)
  }
  const now = {
    submit: queue.submit.bind(queue),
    writeBuffer: queue.writeBuffer.bind(queue),
    onSubmittedWorkDone: queue.onSubmittedWorkDone.bind(queue),
  }
  const writeTexture = queue.writeTexture.bind(queue),
    copyImage = queue.copyExternalImageToTexture.bind(queue)
  const parts = () => (line ? 1 + line.filter((go) => go === end).length : 0)
  const release = (left = 0) => {
    let more = parts() - left
    while (line && more > 0) {
      const go = line.shift()
      if (go === end) more--
      else if (go) go()
      else line = undefined
    }
  }
  /** After what waits, or at once. */
  const after = <R>(go: () => Promise<R>) => {
    const list = line
    return list ? new Promise<R>((ok, no) => list.push(() => void go().then(ok, no))) : go()
  }
  Object.assign(queue, {
    submit(list: Iterable<GPUCommandBuffer>) {
      if (!line) return now.submit(list)
      const all = [...list]
      line.push(() => now.submit(all))
    },
    writeBuffer(to: GPUBuffer, at: number, data: AllowSharedBufferSource, from?: number, size?: number) {
      if (!line) return now.writeBuffer(to, at, data, from, size)
      const own = copyOf(data, from, size)
      line.push(() => now.writeBuffer(to, at, own))
    },
    writeTexture(
      to: GPUTexelCopyTextureInfo,
      data: AllowSharedBufferSource,
      layout: GPUTexelCopyBufferLayout,
      size: GPUExtent3D,
    ) {
      if (!line) return writeTexture(to, data, layout, size)
      const own = copyOf(data)
      line.push(() => writeTexture(to, own, layout, size))
    },
    copyExternalImageToTexture(
      from: GPUCopyExternalImageSourceInfo,
      to: GPUCopyExternalImageDestInfo,
      size: GPUExtent3D,
    ) {
      if (!line) return copyImage(from, to, size)
      // Nobody can say how long such a picture lasts. So the card gets it at once, into a room of its own, and
      // it goes on from there when its turn comes. Letting all go that waits would be a hitch.
      const { origin, mipLevel, aspect, texture: into, ...how } = to
      const room = texture({
        size,
        format: into.format,
        usage: GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
      })
      copyImage(from, { texture: room, ...how }, size)
      const steps = device.createCommandEncoder()
      steps.copyTextureToTexture({ texture: room }, { texture: into, origin, mipLevel, aspect }, size)
      const all = [steps.finish()]
      line.push(() => {
        now.submit(all)
        room.destroy()
      })
    },
    onSubmittedWorkDone: () => after(now.onSubmittedWorkDone),
  } satisfies Partial<Record<keyof GPUQueue, unknown>>)
  /** What waits may still read it. */
  const stays = <T extends { destroy(): void }>(thing: T) => {
    const gone = thing.destroy.bind(thing)
    thing.destroy = () => void (line ? line.push(gone) : gone())
    return thing
  }
  const buffer = device.createBuffer.bind(device),
    texture = device.createTexture.bind(device),
    set = device.createQuerySet.bind(device)
  device.createBuffer = (about) => {
    const one = stays(buffer(about))
    if (about.usage & GPUBufferUsage.MAP_READ) {
      const map = one.mapAsync.bind(one)
      one.mapAsync = (...how) => after(() => map(...how))
    }
    return one
  }
  device.createTexture = (about) => stays(texture(about))
  device.createQuerySet = (about) => stays(set(about))
  return {
    hold: () => void (line ??= []),
    part: () => void line?.push(end),
    parts,
    release,
    held: () => !!line,
    then: (go) => void (line ? line.push(go) : go()),
    now,
  }
}
