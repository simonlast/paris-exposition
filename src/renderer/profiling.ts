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
  // Bytes on the card for shapes in pieces.
  room?: number
  // Cuts shapes somewhere else, such as in a server that keeps what it cut before.
  cut?: import('../marquetry/shape.ts').Cutter
  // With ?gpu, don't put the picture on the page, which software cannot always do.
  unseen?: boolean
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
