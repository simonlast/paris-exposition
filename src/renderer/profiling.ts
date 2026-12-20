// A test driver may install this observer before the renderer starts.
// Normal sessions don't allocate queries, store timings or synchronise with the GPU.
export interface RenderProbe {
  begin(stage: string, context?: WebGL2RenderingContext): void
  end(): void
  mark?(part: string): void
  frame(): void
  present(calls: number, triangles: number): void
}

declare global {
  interface Window {
    renderProbe?: RenderProbe
  }
}
export const probe = window.renderProbe
