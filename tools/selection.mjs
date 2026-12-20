import { matches } from '../src/matches.ts'

// A typo or an empty list must not silently succeed with zero inspections.
export function selection(ids = process.env.COMPARE_IDS, west = process.argv.includes('--west')) {
  if (ids !== undefined && west) throw Error('Use COMPARE_IDS or --west separately')
  const chosen = west ? ['751', 'A73764X'] : ids?.split(',').map((id) => id.trim())
  if (!chosen) return () => true
  for (const id of chosen) {
    if (!matches.some((m) => m.id === id)) throw Error('Unknown comparison ID ' + JSON.stringify(id))
  }
  return (id) => chosen.includes(id)
}
