import { Form } from '../cours/form.ts'
import { front } from './pharmacieFront.ts'
import { tallHouse } from './pharmacieHouse.ts'
import { houseRoof, shopRoof } from './pharmacieRoof.ts'

// The pharmacy of the French village (120c), from A45698S, A45651S and A45652XS, in the frame
// of plate IX.
export function pharmacie() {
  const f = new Form(1207)
  front(f)
  shopRoof(f)
  tallHouse(f)
  houseRoof(f)
  return f
}
