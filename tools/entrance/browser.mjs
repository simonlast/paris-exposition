// A browser that shows a canvas of WebGPU: on the card of a Mac, in software elsewhere.
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
export const how = {
  ...(existsSync(path) ? { executablePath: path } : { channel: 'chromium' }),
  args: [
    ...['--enable-unsafe-webgpu', '--ignore-gpu-blocklist'],
    ...(process.platform === 'darwin'
      ? ['--use-angle=metal']
      : [
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
          '--use-webgpu-adapter=swiftshader',
          '--enable-features=Vulkan',
          '--use-vulkan=swiftshader',
        ]),
  ],
}
export const openBrowser = () => chromium.launch(how)
/** On a Mac it now and then never answers when it is closed. */
export const closed = (one) => Promise.race([one.close(), new Promise((done) => setTimeout(done, 5000))])
