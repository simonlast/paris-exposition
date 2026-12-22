/// <reference types="vite/client" />

// Files of finished shapes, and the numbers of the jobs in each. Empty while
// developing. See tools/shapes.mjs.
declare module 'virtual:shapes' {
  const files: { url: string; jobs: number[] }[]
  export default files
}

// The light versions of all statues, from tools/statues.mjs. Empty while developing.
declare module 'virtual:statues' {
  const url: string
  export default url
}
