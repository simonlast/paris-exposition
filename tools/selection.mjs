import { matches } from '../src/archive/matches.ts'

// A typo or an empty list must not silently succeed with zero inspections.
export function selectedPlates(ids = process.env.COMPARE_IDS, west = process.argv.includes('--west')) {
  if (ids !== undefined && west) throw Error('Use COMPARE_IDS or --west separately')
  const chosen = west ? ['751', 'A73764X'] : ids?.split(',').map((id) => id.trim())
  if (!chosen) return matches
  return chosen.map((id) => {
    const plate = matches.find((m) => m.id === id)
    if (!plate) throw Error('Unknown comparison ID ' + JSON.stringify(id))
    return plate
  })
}

export function selection(ids, west) {
  const chosen = new Set(selectedPlates(ids, west).map((m) => m.id))
  return (id) => chosen.has(id)
}
