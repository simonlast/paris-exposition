// Every text of a shader in the source, wherever it stands. The shaders of the whole fair are made
// ahead (makeShade.mjs), and one changed line in any of these makes them out of date.
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseSync } from 'vite'

// A declaration, a call of the preprocessor or a sentence of WGSL: no other text here has them.
const shader =
  /\b(?:[iu]?vec[234]|mat[234]|float|int|bool|void|sampler\w+|usampler\w+)\s+\w+\s*[(=;,)]|#(?:if|ifdef|ifndef|define|include)\b|\b(?:fn|var|let)\s+\w+\s*[(:=]|\bgl_\w+|=\s*texture\w*\(/m

/** The texts of shaders in one file, with what is written into their gaps, but no comments of the code around them. */
export function textsIn(code, name = 'some.ts') {
  if (!shader.test(code)) return []
  const texts = []
  const look = (node) => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'TemplateLiteral' || (node.type === 'Literal' && typeof node.value === 'string')) {
      const text = code.slice(node.start, node.end)
      // What stands in the gaps of a text is in it already.
      if (shader.test(text)) return texts.push(text)
    }
    for (const part of Object.values(node)) look(part)
  }
  look(parseSync(name, code).program)
  return texts
}

/** What hands its programs to the card itself, so that none of them is among the translated ones. */
export const ownWay = new Set(['src/marquetry/between.ts'])

/**
 * The same for all of src, file by file. The archive is left out: its cards are drawn on a sheet of their
 * own, straight in WebGL, and nothing of that is ever translated for the card. So is `ownWay`.
 */
export const shaderTexts = (root) =>
  globSync('src/**/*.ts', { cwd: root })
    .filter((name) => !name.startsWith('src/archive/') && !ownWay.has(name))
    .sort()
    .map((name) => [name, textsIn(readFileSync(join(root, name), 'utf8'), name)])
    .filter(([, texts]) => texts.length)
