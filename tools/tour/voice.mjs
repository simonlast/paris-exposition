// Records the stories of the guided tour with ElevenLabs, into public/tour/<stop>.mp3.
//
//   ELEVENLABS_API_KEY=… node tools/tour/voice.mjs [stop]
//
// .github/workflows/voice.yml runs it, as only GitHub holds the key. A story whose words and voice have
// not changed since its recording is left alone: public/tour/recorded.json keeps a mark of each.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const key = process.env.ELEVENLABS_API_KEY
if (!key) {
  console.log('::notice::There is no ELEVENLABS_API_KEY yet, so nothing was recorded.')
  process.exit()
}
// George, a warm British storyteller, one of the voices that every account has.
const voice = 'JBFqnCBsd6RMkjVDRZzb'
const how = {
  model_id: 'eleven_v4',
  voice_settings: { stability: 0.5, similarity_boost: 0.75 },
}
const folder = 'public/tour'
const list = `${folder}/recorded.json`
const stops = JSON.parse(readFileSync('src/archive/tour/stops.json', 'utf8'))
const recorded = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}
mkdirSync(folder, { recursive: true })

for (const { id, text } of stops) {
  if (process.argv[2] && process.argv[2] !== id) continue
  const words = text.join('\n\n')
  const mark = createHash('sha256')
    .update(JSON.stringify([voice, how, words]))
    .digest('hex')
    .slice(0, 12)
  if (recorded[id] === mark && existsSync(`${folder}/${id}.mp3`)) continue
  const answer = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_96`,
    {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text: words, ...how }),
    },
  )
  if (!answer.ok) throw Error(`${id}: ${answer.status} ${(await answer.text()).slice(0, 300)}`)
  const sound = Buffer.from(await answer.arrayBuffer())
  writeFileSync(`${folder}/${id}.mp3`, sound)
  recorded[id] = mark
  console.log(id, Math.round(sound.length / 1024), 'KB')
}
writeFileSync(list, JSON.stringify(recorded, null, 1) + '\n')
