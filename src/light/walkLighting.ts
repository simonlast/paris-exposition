import type { WebGLRenderer } from 'three'
import type { Finishes } from '../kit/streetMaterials'
import { probeAtlas } from '../renderer/probeAtlas'
import { walkProbes } from './walkProbes.ts'

const files = import.meta.glob<string>('./*-probe.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

// The walk and the baker provide different sources for the same scene.
// Install once before shader compilation and rebind on each walk relight.
export type InstallLighting = (
  renderer: WebGLRenderer,
  probes: Finishes['probes'],
) => (() => void) | undefined

export async function loadWalkLighting(
  sites: readonly (typeof walkProbes)[number][] = walkProbes,
): Promise<InstallLighting> {
  const lights = await Promise.all(
    sites.map(async ({ id, layout }) => {
      const url = files['./' + id + '-probe.webp']
      if (!url) throw Error('Missing walk probe: ' + id)
      return { id, layout, cube: await probeAtlas(url) }
    }),
  )
  return (renderer, probes) => {
    for (const { cube } of lights) renderer.initTexture(cube)
    return () => {
      for (const { id, layout, cube } of lights) probes[id].walking(cube, layout)
    }
  }
}
