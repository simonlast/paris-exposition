// A test driver may install this observer before the renderer starts.
// Normal sessions don't allocate queries, store timings or synchronise with the GPU.
export interface RenderProbe {
  begin(stage: string, context?: WebGL2RenderingContext): void
  end(): void
  mark?(part: string): void
  // An isolated resolution sweep sets a fixed density before the first draw.
  walkPixels?: number
  // Draw every part by itself, to compare with joined drawing.
  apart?: boolean
  // How far off a piece may be, in pixels.
  error?: number
  // Draw the frame as without pieces. Set to true or false before the scene opens,
  // so that whole shapes stay beside them (?core=new).
  plain?: boolean
  // With ?gpu, still choose the pieces on the processor.
  lists?: boolean
  // With ?gpu, also draw what stands behind something else.
  unhidden?: boolean
  // With ?gpu, leave out objects on the processor too, before the card chooses.
  sorted?: boolean
  // With ?gpu, first find out which triangles show, and draw only those (marquetry/shows.ts).
  bare?: boolean
  // With ?gpu, also draw triangles that make no dot in the picture.
  uncut?: boolean
  // With ?gpu, how far off shapes in the sun's shadow may be, as a share of its texel (0.2).
  flat?: number
  // With ?gpu, make every draw anew instead of repeating those that were written down.
  anew?: boolean
  // Bytes on the card for shapes in pieces.
  room?: number
  // With ?gpu, how many corners a view may have at first.
  corners?: number
  // Cuts shapes somewhere else, such as in a server that keeps what it cut before.
  cut?: import('../marquetry/shape.ts').Cutter
  // For timing: which things not to draw at all, to see what the rest costs.
  leaveOut?: (object: import('three').Object3D) => boolean
  // Takes the place of the shapes that were cut when the site was built.
  find?: import('./joined.ts').Find
  // Hears of every shape that was not cut when the site was built.
  missing?: (job: import('../marquetry/shape.ts').Job) => void
  // With ?gpu, don't put the picture on the page, which software cannot always do.
  unseen?: boolean
  // The drawing of what stands still, once it is joined.
  joined?: ReturnType<typeof import('./joined.ts').joinParts>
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
