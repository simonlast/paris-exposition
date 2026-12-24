// From afar one dot covers many slopes of a normal map. Their mean is shorter than any one
// of them, and how much shorter tells how far they spread. A flat mean alone shines like
// polished metal, takes too much light, and lights up and goes out as one walks. So the
// highlight widens by the spread, and the light falls on the mean slope as it is.
// Toksvig, "Mipmapping normal maps", 2005.

/** For a shader that has a normal map. `slope` is a value of the map, spread out to -1 to 1, before it is made as long as 1. */
export function meanSlopes(
  fragmentShader: string,
  slope = 'texture2D(normalMap,vNormalMapUv).xyz*2.-1.',
) {
  return fragmentShader.replace(
    '#include <lights_physical_fragment>',
    `float slopeMean=clamp(length(${slope}),.3,1.);
    // The map itself is rounded to a hundredth.
    roughnessFactor=sqrt(sqrt(min(1.,pow(roughnessFactor,4.)+2.*max(0.,.99-slopeMean)/slopeMean)));
    #include <lights_physical_fragment>
    material.diffuseColor*=slopeMean;
    material.diffuseContribution*=slopeMean;`,
  )
}
