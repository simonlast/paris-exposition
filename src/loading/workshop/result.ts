import type { Made } from './made.ts'
import type { Pack } from './pack.ts'

// What comes back from a job, and where it came from. Kept apart from the jobs themselves,
// so that the renderer can speak of it without knowing any place.
export type From = { url: string; at: number } | { job: number }
export type Relief = { key: string; shape: number; size?: number[]; tiers: number[] }
export type Result =
  | { kind: 'esplanade'; pack: Pack; reliefs: Relief[] }
  | { kind: 'lambert'; pack: Pack; reliefs: Relief[] }
  // The full version of a shape that came light. See src/renderer/later.ts.
  | { kind: 'late'; pack: Pack }
  // What only a build makes: see made.ts.
  | {
      kind: 'made'
      pack: Pack
      reliefs: Relief[]
      made: { key: string; shapes: number[]; rest?: Made['rest'] }[]
      // For large shapes from a file of their own (`tiersReady` in src/renderer/tiers.ts).
      tiers?: { name: string; tiers: number[] }[]
    }
  | { kind: 'cours'; name: string; pack: Pack; castings: { finish: string; matrix: number[] }[] }
  | { kind: 'monuments'; pack: Pack }
  | { kind: 'plants'; share: number; fine: boolean; pack: Pack }
  | { kind: 'italy'; pack: Pack; castings: { part: string; finish: string; matrix: number[] }[] }
