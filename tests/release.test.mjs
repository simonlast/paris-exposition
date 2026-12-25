import test from 'node:test'
import assert from 'node:assert/strict'
import { newerPage } from '../src/app/release.ts'

const old = '111111111111',
  live = '222222222222'
const answer =
  (body, ok = true) =>
  async () => ({ ok, json: async () => body })
const site = 'https://example.org/paris/'

test('A stale page moves to the live release and keeps its place', async () => {
  const next = await newerPage(
    old,
    site + 'index.html?study=ronde&v=' + old + '#1,0,55',
    answer({ build: live }),
  )
  assert.equal(next, site + 'index.html?study=ronde&v=' + live + '#1,0,55')
  assert.equal(await newerPage(old, site, answer({ build: live })), site + '?v=' + live)
})
test('A current page, a local build and a failed check all stay put', async () => {
  assert.equal(await newerPage(live, site, answer({ build: live })), undefined)
  assert.equal(await newerPage(undefined, site, answer({ build: live })), undefined)
  assert.equal(await newerPage(old, site, answer({}, false)), undefined)
  assert.equal(await newerPage(old, site, answer({ build: '<p>' })), undefined)
  assert.equal(
    await newerPage(old, site, async () => {
      throw Error('offline')
    }),
    undefined,
  )
})
test('A page that already asked for the live release does not loop', async () => {
  assert.equal(await newerPage(old, site + '?v=' + live, answer({ build: live })), undefined)
})
