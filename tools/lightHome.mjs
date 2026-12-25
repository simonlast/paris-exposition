import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// The home of the stored light answers only to pages of the site's own address. A site that
// is tried out at localhost asks for ./light/home/NAME.fine instead (src/renderer/fine.ts),
// and this hands the file on. A file is named by what is in it, so a kept one stays right.
// The same goes for the pictures of pools, ./pools/home/NAME.webp (src/renderer/mirrorFiles.ts). What
// tools/makeMirrors.mjs has just made lies there too, before it has been sent.
export function lightHome(home = 'https://paris-exhibition-shapes.simonlast.org/') {
  const use = (root, middlewares) => {
    const kept = join(root, '.test/light-home')
    middlewares.use(async (ask, answer, next) => {
      const [, folder, name] =
        /\/(light|pools)\/home\/([0-9a-f]{20}\.(?:fine|webp))$/.exec(ask.url ?? '') ?? []
      if (!name) return next()
      let file
      try {
        file = readFileSync(join(kept, name))
      } catch {
        try {
          const got = await fetch(`${home}${folder}/${name}`)
          if (!got.ok) throw Error(got.status)
          file = Buffer.from(await got.arrayBuffer())
          mkdirSync(kept, { recursive: true })
          writeFileSync(join(kept, name), file)
        } catch (e) {
          answer.statusCode = 502
          return answer.end(String(e))
        }
      }
      answer.setHeader('Content-Type', 'application/octet-stream')
      answer.end(file)
    })
  }
  return {
    name: 'light-home',
    configureServer: ({ config, middlewares }) => use(config.root, middlewares),
    configurePreviewServer: ({ config, middlewares }) => use(config.root, middlewares),
  }
}
