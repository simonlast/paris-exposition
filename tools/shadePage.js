// Opens the fair as a visitor would, high above it, and hands its large shadow map over.
export async function handOver() {
  const none = () => {}
  window.renderProbe = { begin: none, end: none, frame: none, present: none, unseen: true }
  const { world } = await import('/src/world.ts')
  const draw = await world(document.querySelector('#view'))
  console.info('shade: the page is open')
  await draw.settled()
  // The first picture sets the light and casts the first, rough shadows.
  draw({ x: 0, z: 0, y: 5000, yaw: 0, pitch: 89 }, 0)
  console.info('shade: first picture')
  await draw.shade(async (i, depths) => {
    const answer = await fetch(`/shade/${i}`, { method: 'POST', body: depths })
    if (!answer.ok) throw Error(await answer.text())
  })
}
