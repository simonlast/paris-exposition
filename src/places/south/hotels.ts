import type { Place } from '../../world/model.ts'
import { collectionneur } from './collectionneur.ts'

// Returns false while a plot still uses its generic form.
export function hotels(p: Place): boolean {
  if (p.ref !== '19') return false
  collectionneur(p)
  return true
}
