import { createHash } from 'node:crypto'

// George, a warm British storyteller, one of the voices that every ElevenLabs account has.
export const voice = 'JBFqnCBsd6RMkjVDRZzb'
export const how = {
  model_id: 'eleven_v4',
  voice_settings: { stability: 0.5, similarity_boost: 0.75 },
}
export const spoken = (text) => text.join('\n\n')
/** Changes with the words and the voice of a story, so a recording that no longer fits is found. */
export const mark = (text) =>
  createHash('sha256')
    .update(JSON.stringify([voice, how, spoken(text)]))
    .digest('hex')
    .slice(0, 12)
