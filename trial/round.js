// What everything near takes on the card, all round.
// In the page, opened with window.renderProbe = {} set before anything else: paste this, then
//   await roundTold()          (about 10 s for each of the three places)
// and copy(JSON.stringify(lastRound)). All sizes in MB.
window.roundTold = async (places = {
  entrance: '#0,-0.9,-84,1.62,180,2,1,-1,explore', bridge: '#0,0,14,1.72,0,4,1,-1,explore', moser: '#0,183.6,-182.9,1.62,268,-6,1,-1,explore',
}) => {
  const { joined } = window.renderProbe
  const store = joined.store(), MB = (n) => Math.round(n / 1e6)
  const wait = (ms) => new Promise((done) => setTimeout(done, ms))
  const out = {}
  for (const [name, hash] of Object.entries(places)) {
    location.hash = hash
    await wait(9000)
    const of = () => {
      const { above, around, passes } = store.reader.wants()
      const { rough, missed, seen, plain } = joined.told() ?? {}
      return {
        // What the views need as fine as it should be, and what one would need besides on turning.
        views: MB(above.reduce((a, b) => a + b, 0)), round: MB(around.reduce((a, b) => a + b, 0)),
        roundPlain: MB(around.slice(Math.ceil(around.length / 4)).reduce((a, b) => a + b, 0)),
        passes: MB(passes ?? 0), used: MB(store.used), wide: +store.wide.toFixed(2),
        strain: +store.strain.toFixed(2), full: store.full(), rough, missed, seen, plain,
      }
    }
    const rest = of()
    out[name] = rest
  }
  window.lastRound = out
  return out
}
