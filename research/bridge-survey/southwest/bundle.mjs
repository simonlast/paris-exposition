import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
const root = 'research/bridge-survey/southwest/'
const res = await build({
  logLevel: 'error',
  build: {
    write: false,
    minify: true,
    lib: { entry: root + 'app.js', formats: ['iife'], name: 'Study' },
  },
})
const code = res[0].output
  .find((x) => x.type === 'chunk')
  .code.replace('SURVEY_DATA', () => readFileSync('.test/survey-sw.json', 'utf8').trim())
  .replace('SCULPTURE_DATA', () => readFileSync(root + 'pegasus36000.glb').toString('base64'))
writeFileSync(
  '.test/Paris-1925-Laser-Study.html',
  readFileSync(root + 'index.html', 'utf8').replace('/*APP*/', () =>
    code.replaceAll('</script', '<\\/script'),
  ),
)
