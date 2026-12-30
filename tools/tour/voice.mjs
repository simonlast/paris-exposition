// Records the stories of the guided tour with ElevenLabs, into public/tour/<stop>.mp3.
//
//   ELEVEN_LABS_KEY=… node tools/tour/voice.mjs [stop]
//
// .github/workflows/voice.yml runs it, as only GitHub holds the key. A story whose words and voice have
// not changed since its recording is left alone: public/tour/recorded.json keeps a mark of each.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { how, mark, spoken, voice } from './mark.mjs'

const key = process.env.ELEVEN_LABS_KEY
if (!key) {
  console.log('::notice::There is no ELEVEN_LABS_KEY yet, so nothing was recorded.')
  process.exit()
}
const folder = 'public/tour'
const list = `${folder}/recorded.json`
const stops = JSON.parse(readFileSync('src/archive/tour/stops.json', 'utf8'))
const recorded = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}
mkdirSync(folder, { recursive: true })

for (const { id, text } of stops) {
  if (process.argv[2] && process.argv[2] !== id) continue
  if (recorded[id] === mark(text) && existsSync(`${folder}/${id}.mp3`)) continue
  const answer = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_96`,
    {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text: spoken(text), ...how }),
    },
  )
  if (!answer.ok) throw Error(`${id}: ${answer.status} ${(await answer.text()).slice(0, 300)}`)
  const sound = Buffer.from(await answer.arrayBuffer())
  writeFileSync(`${folder}/${id}.mp3`, sound)
  recorded[id] = mark(text)
  writeFileSync(list, JSON.stringify(recorded, null, 1) + '\n')
  console.log(id, Math.round(sound.length / 1024), 'KB')
}
