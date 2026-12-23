// How the checks that draw the scene start Chrome. With CARD=1 it draws on the
// machine's graphics card, otherwise in software. On a hosted machine the second flag
// matters: without it Chrome takes half a minute for each frame, with it a few seconds.
export const chrome = {
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: process.env.CARD ? [] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
}
