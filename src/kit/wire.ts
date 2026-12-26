import * as T from 'three'

// Opposite half-widths, and a tangent along the wire. Endpoints remain in
// physical coordinates. A sloping gangway is a shear of the same mesh.
export function wireEdges(shape: T.BufferGeometry) {
  const p = shape.attributes.position
  if (shape.index || p.count % 6 !== 0) throw Error('Expected non-indexed wire strips')
  const out = new Float32Array(p.count * 4)
  // Each strip consists of two triangles sharing the diagonal.
  const corners = [0, 1, 2, 0, 2, 3]
  for (let j = 0; j < p.count; j += 6) {
    const a = new T.Vector2(p.getX(j), p.getY(j))
    const b = new T.Vector2(p.getX(j + 1), p.getY(j + 1))
    const c = new T.Vector2(p.getX(j + 2), p.getY(j + 2))
    const ab = b.clone().sub(a),
      bc = c.clone().sub(b)
    const upright = ab.lengthSq() < bc.lengthSq()
    const width = (upright ? ab : bc).multiplyScalar(0.5)
    const tangent = upright ? bc : ab
    for (const [i, k] of corners.entries()) {
      const s = (upright ? k === 1 || k === 2 : k > 1) ? 1 : -1
      out.set([s * width.x, s * width.y, tangent.x, tangent.y], (j + i) * 4)
    }
  }
  return shape.setAttribute('wire', new T.BufferAttribute(out, 4))
}

// Separate optical coverage from physical shadow and collision geometry.
// Preserve integrated area by averaging each unresolved width over a wider
// projected strip. Resolved wires retain an opaque centre.
export function wireMaterial() {
  const mat = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.8 })
  // A physical strand has one optical depth from either face. Let the
  // rasterizer handle both windings without duplicating geometry or passes.
  mat.side = T.DoubleSide
  mat.forceSinglePass = true
  mat.color.setScalar(0.73)
  const viewport = new T.Vector4()
  mat.onBeforeRender = (renderer) => {
    renderer.getCurrentViewport(viewport)
  }
  mat.onBeforeCompile = (s) => {
    s.uniforms.wireViewport = { value: viewport }
    s.vertexShader =
      'attribute vec4 wire;uniform vec4 wireViewport;varying vec3 coverageWire;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      mat4 localClip=projectionMatrix*modelViewMatrix*instanceMatrix;
      vec4 edge=localClip*vec4(wire.xy,0.,0.);
      vec4 along=localClip*vec4(wire.zw,0.,0.);
      vec4 center=gl_Position-edge;
      vec2 screen=wireViewport.zw*.5;
      vec2 axis=(along.xy*center.w-center.xy*along.w)*screen;
      vec2 norm=vec2(-axis.y,axis.x)*inversesqrt(max(1e-16,dot(axis,axis)));
      vec2 delta=(edge.xy*center.w-center.xy*edge.w)*screen/max(.0001,center.w*center.w);
      float extent=dot(delta,norm);
      float halfWidth=abs(extent);
      float radius=.80+.20*(1.-smoothstep(.125,.20,halfWidth));
      float filterWidth=halfWidth+radius;
      gl_Position.xy+=norm*(sign(extent)*radius*gl_Position.w)/screen;
      // These are screen distances. Cancel perspective interpolation
      // across long strips before dividing by the filter radius.
      coverageWire=vec3(sign(extent)*filterWidth,halfWidth,radius)*gl_Position.w;
    `,
      )
    s.fragmentShader =
      'varying vec3 coverageWire;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Integrate a unit tent between the actual wire edges.
      vec2 d=(abs(coverageWire.x)+vec2(-1.,1.)*coverageWire.y)/max(1e-5, coverageWire.z);
      vec2 q=max(vec2(0.),1.-abs(d));
      vec2 mass=sign(d)*(.5-.5*q*q);
      diffuseColor.a*=mass.y-mass.x;
      #include <opaque_fragment>
    `,
      )
  }
  return mat
}
