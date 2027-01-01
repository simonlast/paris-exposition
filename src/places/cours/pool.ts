import * as T from 'three'
import { waterGLSL, waterUniforms } from '../../renderer/water.ts'
import { settled } from '../../renderer/settle.ts'

function surface(w: number, d: number, step: number) {
  if (!step) return new T.PlaneGeometry(w, d)
  const [a, b, c, e] = [w / 2, d / 2, w / 2 - step, d / 2 - step]
  const ring = [
    [a, e],
    [c, e],
    [c, b],
    [-c, b],
    [-c, e],
    [-a, e],
    [-a, -e],
    [-c, -e],
    [-c, -b],
    [c, -b],
    [c, -e],
    [a, -e],
  ]
  return new T.ShapeGeometry(new T.Shape(ring.map(([x, y]) => new T.Vector2(x, y))))
}
// A still pool of any outline, at height 0.
export function stillSheet(outline: (readonly [x: number, z: number])[], looks = {}) {
  const water = stillWater(1, 1, looks)
  water.geometry.dispose()
  water.geometry = new T.ShapeGeometry(
    new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z))),
  ).rotateX(-Math.PI / 2)
  return water
}
// `corner` is the side of a square step cut out of every corner. `sunk` puts the water
// that far below the rim. The ground has no hole there, so the walls of the basin are
// found along the line of sight, as if the surface were a window into it. `tiles` lays small
// blue-green tiles of that size on the floor, seen through a hand of clear water.
// `open` says that nothing stands in the middle, so that its surroundings are seen from there.
export function stillWater(
  width: number,
  depth: number,
  { corner: step = 0, sunk = 0, tiles = 0, open = false } = {},
) {
  const material = new T.ShaderMaterial({
    uniforms: {
      ...waterUniforms,
      basin: { value: new T.Vector3(width / 2, sunk, depth / 2) },
      tiles: { value: tiles },
    },
    // The bank below is one slab 3 km long, and its interpolated depth can
    // rise through a film of water only centimetres above it.
    vertexShader: `varying vec3 site,spot,from;void main(){
      spot=position;from=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
      vec4 p=modelMatrix*vec4(position,1.);site=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;${settled(0.002)}}`,
    fragmentShader: `uniform vec3 basin;uniform float tiles;varying vec3 site,spot,from;
    ${waterGLSL}
    // How far a line runs before it meets a wall of the basin.
    float edge(vec2 p,vec2 d){vec2 t=(sign(d)*basin.xz-p)/(d+step(abs(d),vec2(1e-5))*1e-5);return max(0.,min(t.x,t.y));}
    float speck(vec2 p){return fract(sin(dot(floor(p),vec2(12.99,78.23)))*43758.5);}
    float stain(vec2 p){vec2 f=fract(p);f*=f*(3.-2.*f);p=floor(p);
      return mix(mix(speck(p),speck(p+vec2(1.,0.)),f.x),mix(speck(p+vec2(0.,1.)),speck(p+1.),f.x),f.y);}
    // Stone stained a dull grey brown (A45691), darkest and greenest where the water has stood.
    vec3 wall(vec2 p,float deep){
      float along=p.x+p.y,n=stain(vec2(along*9.,deep*22.))*.6+stain(vec2(along*20.,deep*26.))*.4;
      float wet=smoothstep(.35,.95,deep/basin.y+.45*(n-.5));
      return mix(vec3(.12,.1,.068),vec3(.03,.028,.016),wet)*(.72+.5*n);}
    void main(){
      vec3 eye=cameraPosition-site;float reach=length(eye);vec3 v=eye/reach,at=site;
      vec3 ray=normalize(spot-from);
      // Worked out for every basin, sunk or not, because a pixel's neighbours are compared.
      float sunk=max(basin.y,1e-4);
      float fall=sunk/max(-ray.y,1e-4),far=edge(spot.xz,ray.xz);
      // Crossed smoothly over a pixel, so the waterline never crawls.
      float deep=far*-ray.y,soft=max(fwidth(deep),1e-5);
      vec2 hit=clamp(spot.xz+ray.xz*fall,-basin.xz,basin.xz);
      // The same walls stand in the water upside down.
      float up=edge(hit,ray.xz)*-ray.y,wide=max(fwidth(up),1e-5);
      vec3 side=vec3(0.);float bank=0.,twin=0.;
      if(basin.y>0.){
        bank=1.-smoothstep(-soft,soft,deep-sunk);
        twin=1.-smoothstep(-wide,wide,up-sunk);
        side=wall(spot.xz+ray.xz*far,min(deep,sunk));
        at-=v*fall*reach/length(from-spot);
      }
      vec3 face=waterFace(at.xz),look=-v,back=reflect(look,face);
      back=normalize(vec3(back.x+1e-5,max(back.y,.002),back.z));
      vec3 seen;
      float known=poolAround(at,back,8,seen);
      if(known<1.) seen=mix(waterPlain(back,mix(vec3(.18,.2,.21),vec3(.11,.135,.165),v.y),.2),seen,known);
      if(twin>0.) seen=mix(seen,wall(hit+ray.xz*edge(hit,ray.xz),sunk-min(up,sunk)),twin);
      // The tiled floor, bent up by the water. Its pixel size is taken whether it is there or not.
      vec2 cell=(at.xz-v.xz/max(v.y,.15)*.12+face.xz*.6)/max(tiles,.01),off=abs(fract(cell)-.5);
      float blur=fwidth(cell.x)+fwidth(cell.y);
      vec3 water=waterSeen(at,look,face,seen,vec3(.5,.48,.43),vec3(.08,.086,.056));
      if(tiles>0.){
        float joint=smoothstep(.4-blur,.46+blur,max(off.x,off.y))/(1.+2.*blur);
        vec3 bed=mix(vec3(.05,.078,.082)*(.75+.5*speck(cell)),vec3(.105,.12,.112),joint);
        water=mix(bed,seen,min(1.,1.3*(.02+.98*pow(1.-max(v.y,0.),5.))));
      }
      gl_FragColor=vec4(mix(water,side,bank),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const water = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(
    surface(width, depth, step).rotateX(-Math.PI / 2),
    material,
  )
  // By this name poolPictures finds it.
  water.name = 'Still water'
  water.userData.open = open
  // From below it shows nothing, as in the mirror of the river.
  water.userData.facesUp = true
  return water
}
