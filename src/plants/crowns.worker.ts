import {
  answer,
  crownWork,
  listsOf,
  type CrownAsk,
  type CrownWork,
  type FormFacts,
} from './crownWork.ts'
import { hides, openness } from './hiddenBoughs.ts'

// Works out beside the page what a walk asks of the trees (crownWork.ts). The first message tells
// of the trees, every other one asks.
let work: CrownWork | undefined
self.onmessage = ({ data }: MessageEvent<FormFacts[] | CrownAsk>) => {
  if (Array.isArray(data)) {
    work = crownWork(data)
    return void look(data)
  }
  const told = answer(work!, data)
  self.postMessage(told, { transfer: listsOf(told) })
}

/** Finds out what hides in each crown, a direction at a time, so that no answer waits for it. */
async function look(forms: FormFacts[]) {
  // The form that most trees have comes first.
  const turns = [...forms.entries()].sort(([, a], [, b]) => b.sites.length - a.sites.length)
  for (const [form, facts] of turns) {
    if (!hides(facts.form)) continue
    const steps = openness(facts.form, facts, facts.order, facts.far)
    let step = steps.next()
    while (!step.done) {
      await new Promise((next) => setTimeout(next))
      step = steps.next()
    }
    facts.open = step.value
    self.postMessage({ form, open: step.value })
  }
}
