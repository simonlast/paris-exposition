import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync } from 'node:fs'
import { departure, findMatch, thumbPath } from '../src/archive/matches.ts'
import { stops } from '../src/archive/tour/stops.ts'
import { british, sentences } from '../src/archive/tour/british.ts'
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

test('A browser reads with its best British voice, and in sentences', () => {
  const voices = (...names) => names.map((name) => ({ name, lang: 'en-GB' }))
  const pick = (...names) =>
    british([{ name: 'Samantha (Premium)', lang: 'en-US' }, ...voices(...names)])?.name
  assert.equal(
    pick('Grandma', 'Daniel', 'Google UK English Female', 'Google UK English Male'),
    'Google UK English Male',
  )
  assert.equal(pick('Eddy', 'Daniel'), 'Daniel')
  assert.equal(pick('Daniel', 'Serena (Premium)'), 'Serena (Premium)')
  assert.equal(
    pick('Microsoft George', 'Microsoft Sonia Online (Natural)'),
    'Microsoft Sonia Online (Natural)',
  )
  assert.equal(pick(), undefined)
  for (const s of stops) assert.equal(sentences(s.text).join(' '), s.text.join(' '), s.id)
})
