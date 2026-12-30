import * as T from 'three'

/**
 * What a dot shows was somewhere else in the last picture, and steady.ts has to find it there, or each picture smears
 * the one before. For most things that hangs on where they stand. Water is different.
 *
 * What still water shows isn't painted on it. Its image stands as far behind the surface as the thing itself stands
 * in front, so while one walks it moves across the picture like something at that place and not like the surface. So it is
 * looked up by the image's distance. Waves break the image up, and what one sees of rough water are the waves. They run
 * by themselves in all directions, so the last picture tells less of them, the farther they get from one to the next.
 *
 * So every water says here which it is. Each piece is laid over the picture of distances (`calming` in contact.ts), in the
 * same go as that, and writes only its last channel: one over the distance of the image, as the eye sees it, or below 0
 * the least that is taken from the new picture. 0 is everything else.
 */
export const images = new T.Group()
images.matrixWorldAutoUpdate = false

type Water = {
  uniforms: Record<string, T.IUniform>
  /**
   * GLSL with `float imageShare(vec3 at)`: which part of the way from the eye to the image lies before the surface, at
   * this place of it. 1 for something on the surface, next to 0 for the sky, 0 where nothing is mirrored, and below 0
   * how much the new picture counts at least.
   */
  glsl: string
}
/**
 * Wide water whose waves run by themselves, about a metre a second or 17 mm a picture. Not for a basin that jets fall
 * into: its glints are finer than a dot and broke into hard black and white ones (Lalique's, water-4m).
 */
export const stirring: Water = {
  uniforms: {},
  glsl: `float imageShare(vec3 at){
    // How many dots that is, along the way that shows it best.
    vec2 across=dFdx(at.xz),up=dFdy(at.xz);
    return -min(.9,.25+.017*inversesqrt(max(1e-8,min(dot(across,across),dot(up,up)))));
  }`,
}

const shared = { zBuffer: { value: null as T.Texture | null }, depth: { value: new T.Vector2() } }

/** Tells of a piece of water, in world space. */
export function tellImages(shape: T.BufferGeometry, place: T.Matrix4, { uniforms, glsl }: Water) {
  // A shape of its own, with nothing but where it lies. The scene's lets go of its numbers once it is joined
  // (`forget` in marquetry/joined.ts), and the built site never had those of lists that only its pieces need. Three
  // sends every list, also one that nobody reads.
  const bare = new T.BufferGeometry()
  bare.setAttribute('position', shape.attributes.position.clone())
  bare.setIndex(shape.index && shape.index.clone())
  const mesh = new T.Mesh(
    bare,
    new T.ShaderMaterial({
      name: 'what water shows',
      uniforms: { ...uniforms, ...shared },
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendSrc: T.ZeroFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.ZeroFactor,
      vertexShader: `varying vec3 imageAt;void main(){
        vec4 p=modelMatrix*vec4(position,1.);imageAt=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 imageAt;uniform highp sampler2D zBuffer;uniform vec2 depth;
        ${glsl}
        void main(){
          // One over the distance along the line of sight, of this surface and of what shows here and around. An edge
          // of something in front moves with that, as it does everywhere.
          float own=gl_FragCoord.w,most=own*1.004+2.*fwidth(own),share=imageShare(imageAt),near=0.;
          ivec2 last=textureSize(zBuffer,0)-1,at=ivec2(gl_FragCoord.xy);
          // Most water of the fair lies behind something.
          if(depth.x*texelFetch(zBuffer,at,0).x+depth.y>most) discard;
          #ifdef MARQUETRY
          for(int k=0;k<4;k++){
            vec4 four=textureGather(zBuffer,vec2(at+ivec2(k&1,k>>1))/vec2(last+1),0);
            four.xy=min(four.xy,four.zw);near=max(near,depth.x*min(four.x,four.y)+depth.y);
          }
          #else
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
            near=max(near,depth.x*texelFetch(zBuffer,clamp(at+ivec2(i,j),ivec2(0),last),0).x+depth.y);
          #endif
          gl_FragColor=vec4(0.,0.,0.,near>most?0.:share>0.?own*share:share);
        }`,
    }),
  )
  mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
  mesh.matrix.copy(place)
  mesh.matrixWorld.copy(place)
  images.add(mesh)
  return mesh
}

/** The distances of the picture that they are laid over, before they are drawn. */
export function imagesOver(zBuffer: T.Texture | null, depth: T.Vector2) {
  shared.zBuffer.value = zBuffer
  shared.depth.value.copy(depth)
}
