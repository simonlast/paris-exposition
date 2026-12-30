// Opens the fair as for a visitor and hands over its large shadow map and its shaders.
export async function handOver() {
  const none = () => {}
  // Nobody waits for a picture here, so nothing is spread over many for the sake of time.
  window.renderProbe = { begin: none, end: none, frame: none, present: none, unseen: true, untimed: true }
  const { world } = await import('/src/app/world.ts')
  const draw = await world(document.querySelector('#view'))
  console.info('shade: the page is open')
  await draw.settled()
  await draw.shade(async (i, depths) => {
    const answer = await fetch(`/shade/${i}`, { method: 'POST', body: depths })
    if (!answer.ok) throw Error(await answer.text())
  })
  // Every shader of the fair was translated on the way, so no visitor has to do it again.
  const { over } = window.renderProbe
  // A map that lacks what the card refused looks whole, so nobody would find out.
  await over.idle()
  if (over.wrong.size)
    throw Error('The card refused something: ' + [...over.wrong].slice(0, 3).join('\n'))
  console.info(`shade: ${over.shaders.size} shaders`)
  return JSON.stringify(over.keep())
}
