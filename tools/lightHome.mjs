// The home of the stored light answers only to pages of the site's own address. A site that
// is tried out at localhost asks here, and this hands the file on.
// The light of the surfaces, ./surfaces/home/NAME.light (src/light/name.ts), comes in pieces of large files.
// Those are handed through and not kept.
export function lightHome(home = 'https://paris-exhibition-shapes.simonlast.org/') {
  const use = (middlewares) => {
    middlewares.use(async (ask, answer, next) => {
      const [, light] = /\/surfaces\/home\/([0-9a-f]{20}\.light)$/.exec(ask.url ?? '') ?? []
      if (light)
        try {
          const { range } = ask.headers
          const got = await fetch(`${home}surfaces/${light}`, { headers: range ? { range } : {} })
          answer.statusCode = got.status
          for (const name of ['content-type', 'content-range', 'cache-control'])
            if (got.headers.has(name)) answer.setHeader(name, got.headers.get(name))
          return answer.end(Buffer.from(await got.arrayBuffer()))
        } catch (e) {
          answer.statusCode = 502
          return answer.end(String(e))
        }
      next()
    })
  }
  return {
    name: 'light-home',
    configureServer: ({ middlewares }) => use(middlewares),
    configurePreviewServer: ({ middlewares }) => use(middlewares),
  }
}
