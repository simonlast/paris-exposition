import { Form } from '../cours/form.ts'
import { front } from './tousFront.ts'
import { yard } from './tousGarden.ts'
import { riverSide } from './tousRiver.ts'
import { shell } from './tousShell.ts'

// La Maison de Tous of the French village, from A47987S, A47995, A45438, A45617, A47996S and
// A47106S,
// in the frame of plate IX.
export function tous() {
  const f = new Form(1205)
  shell(f)
  front(f)
  riverSide(f)
  yard(f)
  return f
}
