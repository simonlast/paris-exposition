import { buildCity } from './paris.ts'
import { arrive } from '../../loading/arrive.ts'

async function build(url: string) {
  const answer = await arrive(url)
  if (!answer.ok || !answer.body) throw Error('Cannot load the city')
  const plain = new Response(answer.body.pipeThrough(new DecompressionStream('deflate')))
  const city = buildCity(await plain.arrayBuffer())
  const shapes = [
    ...city.fronts.flatMap((f) => [f.wall, f.iron]),
    ...city.houses.map((h) => h.shape),
    city.ground,
    city.walls,
    city.river,
  ]
  const buffers = shapes.flatMap((s) => [
    s.index.buffer,
    ...Object.values(s.attributes).map(([array]) => array.buffer),
  ])
  postMessage(city, { transfer: [...buffers, city.trees.buffer] as Transferable[] })
}

// Rethrow outside the promise so the page hears of a failure.
onmessage = ({ data }: MessageEvent<string>) =>
  void build(data).catch((e) =>
    setTimeout(() => {
      throw e
    }),
  )
