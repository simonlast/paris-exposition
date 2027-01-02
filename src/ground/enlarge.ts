export type Enlarged = ImageBitmap | undefined
export async function enlarged(image: ImageBitmap, width: number, height: number) {
  const large = await createImageBitmap(image, {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: 'high',
  })
  image.close()
  return large
}

/** The same beside the page: the browser takes a tenth of a second for each large picture, on whichever thread asks. */
export async function enlargedAside(...ask: Parameters<typeof enlarged>) {
  const worker = new Worker(new URL('./enlarge.worker.ts', import.meta.url), { type: 'module' })
  try {
    const large = await new Promise<Enlarged>((done) => {
      worker.onmessage = ({ data }: MessageEvent<Enlarged>) => done(data)
      worker.onerror = () => done(undefined)
      worker.postMessage(ask, { transfer: [ask[0]] })
    })
    if (!large) throw Error('Cannot enlarge a picture of the ground')
    return large
  } finally {
    worker.terminate()
  }
}
