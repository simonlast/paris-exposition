import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { departure, findMatch, thumbPath } from '../src/archive/matches.ts'
import { stops } from '../src/archive/tour/stops.ts'
import { mark } from '../tools/tour/mark.mjs'
import { walkable } from '../src/world/model.ts'

test('Every stop of the tour has a photograph, a source and a story of about a minute', () => {
  assert.equal(new Set(stops.map((s) => s.id)).size, stops.length)
  for (const s of stops) {
    assert(s.photos.length, s.id)
    for (const id of s.photos) {
      assert(findMatch(id), `${s.id}: ${id} has no camera`)
      assert(existsSync('public/' + thumbPath(findMatch(id)).slice(2)), id)
    }
    assert(s.sources.length && s.sources.every(([name, link]) => name && /^https:\/\//.test(link)), s.id)
    const words = s.text.join(' ').split(/\s+/).length
    assert(words > 90 && words < 160, `${s.id} has ${words} words`)
    // Digits are read aloud in ways nobody chose.
    assert(!/[2-9]|\d{5}/.test(s.text.join(' ').replace(/\b19\d\d\b/g, '')), `${s.id} has digits`)
  }
})

test('One can walk off from every stop', () => {
  for (const s of stops) {
    const { x, z } = s.view ?? departure(findMatch(s.photos[0]), 1.6).view
    assert(walkable(x, z), s.id)
  }
})

test('Every story is recorded in the words it has now', () => {
  const recorded = JSON.parse(readFileSync('public/tour/recorded.json', 'utf8'))
  for (const s of stops) {
    // .github/workflows/voice.yml records what changed and hands it back as an artifact.
    assert.equal(recorded[s.id], mark(s.text), s.id)
    assert(existsSync(`public/tour/${s.id}.mp3`), s.id)
  }
})
