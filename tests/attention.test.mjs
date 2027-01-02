import assert from 'node:assert/strict'
import test from 'node:test'
import { attention } from '../src/app/attention.ts'

const wait = (ms) => new Promise((done) => setTimeout(done, ms))
function windowOf() {
  const on = {}
  const state = { hidden: false, active: true }
  const listen = (name, f) => (on[name] = f)
  return {
    state,
    tell: (name) => on[name]?.(),
    page: {
      get hidden() {
        return state.hidden
      },
      hasFocus: () => state.active,
      addEventListener: listen,
    },
    frame: { addEventListener: listen },
  }
}

test('a page is looked at while its tab is seen and its window is the active one', async () => {
  const { state, tell, page, frame } = windowOf()
  const told = []
  const looked = attention((on) => told.push(on), { page, frame })
  assert.ok(looked())
  // Another app beside it.
  state.active = false
  tell('blur')
  await wait(5)
  assert.deepEqual(told, [false])
  state.active = true
  tell('focus')
  assert.deepEqual(told, [false, true])
  // Another tab. The window stays the active one.
  state.hidden = true
  tell('visibilitychange')
  assert.deepEqual(told, [false, true, false])
  // A hidden tab isn't seen, whatever else happens.
  tell('resize')
  assert.ok(!looked())
  state.hidden = false
  tell('visibilitychange')
  assert.ok(looked())
})

test('the focus may move within the page', async () => {
  const { tell, page, frame } = windowOf()
  const told = []
  attention((on) => told.push(on), { page, frame })
  tell('blur')
  await wait(5)
  assert.deepEqual(told, [])
})

test('whoever resizes or scrolls a window that is not the active one gets pictures meanwhile', async () => {
  const { state, tell, page, frame } = windowOf()
  const told = []
  state.active = false
  const looked = attention((on) => told.push(on), { page, frame })
  assert.ok(!looked(), 'a page may open behind another one')
  tell('resize')
  assert.ok(looked())
  await wait(600)
  tell('wheel')
  await wait(600)
  assert.ok(looked(), 'it goes on as long as somebody does so')
  await wait(500)
  assert.deepEqual(told, [true, false])
})

test('tests and measurements go on whoever looks', async () => {
  const { state, tell, page, frame } = windowOf()
  const told = []
  const looked = attention((on) => told.push(on), { page, frame, always: true })
  Object.assign(state, { hidden: true, active: false })
  tell('blur')
  tell('visibilitychange')
  await wait(5)
  assert.ok(looked())
  assert.deepEqual(told, [])
})
