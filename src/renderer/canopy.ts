import * as T from 'three'

export function canopyFinish(base: T.MeshStandardMaterial) {
  const canvas = base.clone()
  canvas.side = T.DoubleSide
  // Canvas gets its own smooth folds. The stone grain and paving
  // joints below do not apply to these two-sided membranes.
  canvas.roughness = 0.94
  canvas.color.setScalar(0.73)
  // Projected fringe gaps in A73765X average about nine pixels across
  // an ~80 px lobe. Integrate the openings over the screen footprint.
  // The membrane remains one opaque, two-sided batch in the depth pass.
  canvas.alphaToCoverage = true
  canvas.onBeforeCompile = (shader) => {
    const header = 'varying vec4 trimSite;\n'
    shader.vertexShader =
      header +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntrimSite = vec4(uv,position.xz);',
      )
    shader.fragmentShader =
      header +
      `
      // The first primitive integrates a periodic gap over the footprint.
      float slitArea(float x, float width){
        return floor(x)*width + min(fract(x), width);
      }
      float slit(float u, float dx, float width){
        float a = u + .5 * width;
        return clamp((slitArea(a+.5*dx,width)-slitArea(a-.5*dx,width))/dx, 0., 1.);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      #include <normal_fragment_maps>
      {
        float u = trimSite.x, v = trimSite.y;
        // Vary the slope across the ten gore seams. The displacement
        // gradient dies away around the pole. Carry it over the rim.
        vec2 p = trimSite.zw;
        float angle = atan(p.y,p.x+.00001);
        float fold = dot(p,p)*(.125*sin(10.*angle)+.048*sin(20.*angle));
        vec3 tangent = cross(viewMatrix[1].xyz,normal);
        float sway = sin(.698132*u+12.*v);
        float phase = u + .085*sin(2.094395*u+7.*v) + .096*sway;
        float width = max(fwidth(phase), .001);
        float dy = max(fwidth(v), .002);
        float clear = 1.-smoothstep(.18,.63,width);
        float fine = 1.-smoothstep(.046,.106,width);
        float reach = .066 + .011*cos(1.396263*u);
        float fringe = 1.-smoothstep(.65*reach-dy,reach+dy,v);
        // The group spreads at the hanging end. Resolve the smaller
        // strands with normals instead of opening more holes.
        float open = (.098+.043*sway)*(1.-smoothstep(.003,.072,v));
        float gaps = slit(phase,width,open);
        float yarn = sin(31.41593*phase+1.47*sway);
        float loose = .009 + clear*(.004*sway + .004*cos(6.283185*phase)) + .003*fine*yarn;
        diffuseColor.a *= smoothstep(loose-dy,loose+dy,v) * (1.-gaps*fringe);
        if(diffuseColor.a < .115) discard;
        float strand = .39*sin(6.283185*phase)+.42*yarn*fine;
        normal = normalize(normal+tangent*(fold+strand*fringe*clear));
      }
    `,
      )
  }
  // Separate the caster by a slope-scaled shadow texel to avoid self-shadow bands.
  const depth = new T.MeshDepthMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  return { canvas, depth }
}
