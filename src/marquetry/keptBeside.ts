import type { Ways } from './ahead.ts'
import type { Answer, Ask } from './kept.worker.ts'
import { learn } from './told.ts'

/**
 * Adds the shaders of a file to those that are known, while the page is in use. The file has tens
 * of megabytes, and to read it and put its texts together takes a quarter of a second in one go,
 * so a worker does it. Answers with the ways of drawing that the file names.
 */
export function readBeside(url: string, known: Map<string, string>) {
  const worker = new Worker(new URL('./kept.worker.ts', import.meta.url), { type: 'module' })
  return new Promise<Ways | undefined>((done, fail) => {
    worker.onerror = (event) => fail(Error(event.message || 'Cannot read the shaders'))
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if ('failed' in data) fail(Error(data.failed))
      else if ('answers' in data) learn(data.answers)
      else if ('name' in data) {
        if (!known.has(data.name)) known.set(data.name, data.text)
      } else done(data.ahead)
    }
    const whole = new URL(url, document.baseURI).href
    worker.postMessage({ url: whole, has: [...known.keys()] } satisfies Ask)
  }).finally(() => worker.terminate())
}
