declare const __FILES__: Record<string, string>
// Marks from vite.config.mjs. Tests and tools that skip Vite have none.
const marks = typeof __FILES__ === 'undefined' ? {} : __FILES__

// The address of a file in public/, which changes when its contents do. A
// new release then never pairs its code with pictures from an older one.
export function file(path: string) {
  const mark = marks[path.replace(/^\.\//, '')]
  return mark ? path + '?' + mark : path
}
