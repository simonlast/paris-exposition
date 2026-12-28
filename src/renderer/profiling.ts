import type { Switches } from '../marquetry/switches.ts'

// A test driver may install this observer before the renderer starts.
// Normal sessions don't allocate queries, store timings or synchronise with the GPU.
export interface RenderProbe extends Switches {
  begin(stage: string, context?: WebGL2RenderingContext): void
  end(): void
  mark?(part: string): void
  // An isolated resolution sweep sets a fixed density before the first draw.
  walkPixels?: number
  // While one moves, so many dots of the scene to one of the picture (dots.ts). Can change any time.
  drawn?: number
  // For tools/makeOutlook.mjs. Draws how far away everything is in place of the picture, or how far
  // the eye has opened and how much of the sun it sees.
  tells?: 'metres' | 'light'
  // Holds both, as pictures that lie side by side must agree on them.
  light?: { iris: number; glare: number }
  // Draw every part by itself, to compare with joined drawing.
  apart?: boolean
  // Cuts shapes somewhere else, such as in a server that keeps what it cut before.
  cut?: import('../marquetry/shape.ts').Cutter
  // Takes the place of the shapes that were cut when the site was built.
  find?: import('./joined.ts').Find
  // Hears of every shape that was not cut when the site was built.
  missing?: (job: import('../marquetry/shape.ts').Job) => void
  // Takes every finished shape with all its numbers, to compare.
  full?: boolean
  // Hears of the shapes of every job, before anything is built of them.
  unpacked?: (
    from: import('../loading/workshop/result.ts').From,
    result: import('../loading/workshop/result.ts').Result,
    shapes: import('three').BufferGeometry[],
  ) => void
  // Hears of a list that was written in other numbers.
  turned?: (from: { array: ArrayLike<number> }, to: import('three').BufferAttribute) => void
  // Reads numbers for something that the page finds out without them.
  aside?: <R>(read: () => R) => R
  // Hears of the large faces of a shape, as three corners each. See cover.ts.
  walls?: (
    position: import('three').BufferAttribute,
    index: import('three').BufferAttribute | null,
    corners: Float32Array,
  ) => void
  // With ?gpu, don't put the picture on the page, which software cannot always do.
  unseen?: boolean
  // Is waited for just before the scene is first shown, and may draw it again meanwhile.
  door?: (draw: () => void) => Promise<void>
  // Leaves the pictures on the card as they came, see packAway.ts.
  spread?: boolean
  // Lets the light around the visitor come as on a visit, a few blocks in a picture. Otherwise a test has
  // all of it at once, which makes the first pictures after a jump long.
  asVisited?: boolean
  // Tiles of the crisp shadow map to take from files (nearShade.ts), and what reads them.
  nearShade?: import('./nearShade.ts').NearFiles
  readNear?: () => ReturnType<ReturnType<typeof import('./shadow.ts').streetShadows>['readNear']>
  // The drawing of what stands still, once it is joined.
  joined?: ReturnType<typeof import('./joined.ts').joinParts>
  // Leaves the pictures that were taken ahead for pools and windows, and draws them on the way.
  drawMirrors?: boolean
  // Draws none at all, for a visitor who only looks round so that shapes come.
  withoutMirrors?: boolean
  // Takes those pictures, for tools/makeMirrors.mjs.
  mirrors?: {
    pools: import('./around.ts').Water[]
    windows: ReturnType<typeof import('./opposite.ts').oppositePictures>['spots']
    /** The left half of window n is 2 n, the right one 2 n + 1. */
    takeWindow(
      half: number,
    ): ReturnType<ReturnType<typeof import('./opposite.ts').oppositePictures>['place']>
    takePool(
      pool: import('./around.ts').Water,
      rest?: () => Promise<void>,
    ): ReturnType<ReturnType<typeof import('./around.ts').poolPictures>['take']>
    renderer: import('three').WebGLRenderer
  }
  // What draws with WebGPU, and reads its picture back.
  over?: Awaited<ReturnType<typeof import('../marquetry/webgpu.ts').openWebGPU>>
  frame(view: { x: number; z: number; yaw: number }): void
  present(calls: number, triangles: number): void
}

declare global {
  interface Window {
    renderProbe?: RenderProbe
  }
}
// Builders also run in workers, which have no window.
export const probe = typeof window === 'undefined' ? undefined : window.renderProbe
