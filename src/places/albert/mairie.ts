import { Form } from '../cours/form.ts'
import { backFront } from './mairieBack.ts'
import { insideOf } from './mairieRooms.ts'
import { roofs } from './mairieRoof.ts'
import { bellTower, clock, front, gate, hoodForm, steps } from './mairieShell.ts'

// The town hall of the French village by Hector Guimard. Outside from A47996S, A45617 and
// A47117S, measured against the plan with its dimensions and square views of front and back.
export function mairie() {
  const f = new Form(1925)
  front(f)
  steps(f)
  gate(f)
  hoodForm(f)
  clock(f)
  bellTower(f)
  roofs(f)
  backFront(f)
  return f
}
export function mairieInside() {
  const f = new Form(1867)
  insideOf(f)
  return f
}
