import {
  answer,
  crownWork,
  listsOf,
  type CrownAsk,
  type CrownWork,
  type FormFacts,
} from './crownWork.ts'

// Works out beside the page what a walk asks of the trees (crownWork.ts). The first message tells
// of the trees, every other one asks.
let work: CrownWork | undefined
self.onmessage = ({ data }: MessageEvent<FormFacts[] | CrownAsk>) => {
  if (Array.isArray(data)) return void (work = crownWork(data))
  const told = answer(work!, data)
  self.postMessage(told, { transfer: listsOf(told) })
}
