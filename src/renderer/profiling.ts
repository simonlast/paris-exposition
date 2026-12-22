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
  // Send pieces that are out of view as well, to compare with lists of the view.
  loose?: boolean
  // How far off a piece may be, in pixels.
  error?: number
  // Cuts shapes somewhere else, such as in a server that keeps what it cut before.
  cut?: import('./refine.ts').Cutter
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
