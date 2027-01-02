import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTry } from '../src/loading/pictures.ts'
import { frameBegins, sendBeside, takeRoom } from '../src/renderer/pictures.ts'

test('a lost photograph is asked for three times more, each time at a new address', () => {
  const asked = []
  for (let next = nextTry('./photos/a.webp'); next; next = nextTry(next.src)) asked.push(next)
  assert.deepEqual(
    asked.map((a) => a.src),
    [1, 2, 3].map((n) => './photos/a.webp?again=' + n),
  )
  assert.ok(asked.every((a, i) => !i || a.wait > asked[i - 1].wait))
  assert.equal(nextTry('./photos/a.webp?0f3a').src, './photos/a.webp?0f3a&again=1')
})
test('pictures of other hosts are left alone', () => {
  assert.equal(nextTry('https://example.org/a.jpg'), undefined)
})

test('What nobody sees yet goes to the card beside what somebody does, many small ones a frame', async (t) => {
  let frame = 0
  // Until this frame a picture in view takes all the room.
  let busy = 5
  globalThis.requestAnimationFrame = (call) =>
    setTimeout(() => {
      call(frame++)
      // The page draws after it, and what is in view asks then.
      frameBegins()
      if (frame <= busy) takeRoom(Infinity)
    }, 2)
  globalThis.document = {
    timeline: {
      get currentTime() {
        return frame
      },
    },
  }
  t.after(() => {
    delete globalThis.requestAnimationFrame
    delete globalThis.document
  })
  const sent = []
  const small = Array.from({ length: 200 }, (_, i) => i)
  await sendBeside(
    small,
    () => 4 * 256 * 256,
    (i) => sent.push([i, frame]),
    50,
  )
  assert.deepEqual(
    sent.map(([i]) => i),
    small,
  )
  assert.ok(sent[0][1] > busy, 'what is in view goes first')
  const counts = Map.groupBy(sent, ([, at]) => at)
  for (const [, list] of counts) assert.ok(list.length <= 32, 'a frame sends no more than it may')
  assert.ok(frame < 40, `${frame} frames for 200`)
  // Even when a view never stops asking, they come in the end.
  busy = Infinity
  await sendBeside(
    [1],
    () => 1000,
    () => sent.push('late'),
  )
  assert.equal(sent.at(-1), 'late')
})
