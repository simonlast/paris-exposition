import layers from './layers.json' with { type: 'json' }
import { quaySettsGLSL, crossingGLSL, squareRailsGLSL, chart, footwayGLSL } from './layout.ts'

// Mean albedo of each surface in linear light. The scans supply grain and
// stone-to-stone variation. The plates supply the overall tone. Dust and
// stones stay neutral here, because dust.ts tones them together.
const albedo = {
  asphalt: [0.328, 0.314, 0.286],
  gravel: [0.44, 0.396, 0.326],
  sand: [0.44, 0.389, 0.308],
  setts: [0.29, 0.268, 0.236],
  granite: [0.45, 0.436, 0.402],
  dust: [0.4, 0.4, 0.4],
  stones: [0.4, 0.4, 0.4],
}
type Layer = keyof typeof albedo
const vec = (v: number[]) => `vec3(${v.map((n) => n.toFixed(4)).join(',')})`
const names = Object.keys(layers) as Layer[]
export const layer = (name: Layer) => names.indexOf(name)

// The scans on their own, for ground beyond the site.
export const scanPars = `
uniform highp sampler2DArray groundColour, groundRelief;
const float tileMetres[${names.length}]=float[${names.length}](${names.map((n) => layers[n].metres.toFixed(2)).join(',')});
const vec3 tileTint[${names.length}]=vec3[${names.length}](${names.map((n) => vec(albedo[n].map((v) => v / 0.4))).join(',')});
`

export const groundPars = `
${scanPars}
uniform sampler2D wearMap, zoneMap;

// Signed road distance, signed sett distance and distance to a footprint.
${quaySettsGLSL}
vec3 zoneAt(vec2 p){
  vec2 uv=(p-vec2(${chart.x.toFixed(1)},${chart.z.toFixed(1)}))/vec2(${(chart.width * chart.cell).toFixed(1)},${(chart.height * chart.cell).toFixed(1)});
  vec3 z=textureLod(zoneMap,uv,0.).rgb*${chart.range.toFixed(1)};
  z.xy=z.xy*2.-${chart.range.toFixed(1)};
  // Past the chart its last column runs on. North of the river the road ends
  // before the pay desks of the Porte de la Concorde.
  z.x=mix(z.x,8.,smoothstep(326.,327.7,p.x)*step(p.y,0.));
  // West of it lies open ground, without the walls that stand at its edge.
  z.z=mix(8.,z.z,smoothstep(${(chart.x - 2).toFixed(1)},${(chart.x + 1).toFixed(1)},p.x));
  return vec3(z.x,min(z.y,quaySetts(p)),z.z);
}
${footwayGLSL}
${crossingGLSL}
${squareRailsGLSL}
// Wheel lines beside the kerbs, dark and close together, as the air photograph
// of 24 May 1925 shows them along the avenue and round the basin. 'out_' is the
// distance from the kerb in metres, 'along' any slow noise that breaks them,
// and 'px' the size of a pixel. Lines too fine to see leave their mean shade.
float wheelLines(float out_,vec4 along,float px){
  float x=out_+1.3*(along.r-.5)+.5*(along.b-.5);
  float band=smoothstep(.5,1.9,x)*(1.-smoothstep(3.2,6.4,x+1.6*(along.g-.5)));
  float fine=0.;
  // Tyres of unlike width and weight, some missing, so that no even comb appears.
  float a=x/.43+.31*sin(x*2.3), b=x/1.13+.2+.23*sin(x*1.1);
  float heavyA=fract(sin(floor(a)*12.99)*437.5), heavyB=fract(sin(floor(b)*7.13+2.)*437.5);
  fine+=heavyA*(1.-smoothstep(.02,.09+px,abs(fract(a)-.5)*.43))*(1.-smoothstep(.1,.3,px));
  fine+=heavyB*(1.-smoothstep(.03,.24+px,abs(fract(b)-.5)*1.13))*(1.-smoothstep(.3,.8,px));
  float mean_=.2*(smoothstep(.1,.3,px)+smoothstep(.3,.8,px));
  return band*min(1.,fine*.7+mean_)*smoothstep(.15,.85,along.g+.5*(along.b-.5));
}
`

// Hex tiling after Heitz and Neyret 2018 and Mikkelsen 2022. Three rotated
// copies of a scan meet in each triangle. Higher grains win the blend, so
// stones stay whole and the scan never repeats. A rotated sample carries its
// slope back into world axes.
export const hexTiling = `
struct Ground{vec3 colour;float height;vec2 tilt;};
struct Hex{vec3 w;vec2 a,b,c;};
vec2 hexHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xx+q.yz)*q.zy);
}
Hex hexAt(vec2 uv){
  vec2 st=mat2(1.,0.,-.57735027,1.15470054)*(uv*2.7);
  vec2 cell=floor(st),f=fract(st);
  float z=1.-f.x-f.y;
  Hex h;
  if(z>0.){h.w=vec3(z,f.y,f.x);h.a=cell;h.b=cell+vec2(0.,1.);h.c=cell+vec2(1.,0.);}
  else{h.w=vec3(-z,1.-f.y,1.-f.x);h.a=cell+1.;h.b=cell+vec2(1.,0.);h.c=cell+vec2(0.,1.);}
  // Most of a cell belongs to one copy. Drop the faint ones before sampling.
  vec3 w=h.w*h.w; w*=w*h.w;
  w/=w.x+w.y+w.z;
  h.w=w*step(vec3(.08),w);
  return h;
}
mat2 hexTurn(vec2 cell){
  float a=6.2831853*hexHash(cell+17.).x;
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
void hexTap(vec2 uv,vec2 dx,vec2 dy,float index,vec2 cell,out vec3 c,out vec3 r){
  mat2 m=hexTurn(cell);
  vec3 at=vec3(m*uv+hexHash(cell),index);
  c=textureGrad(groundColour,at,m*dx,m*dy).rgb;
  r=textureGrad(groundRelief,at,m*dx,m*dy).rgb;
  vec2 n=(r.xy*2.-1.)*vec2(1.,-1.);
  r.xy=(n/max(.25,sqrt(max(0.,1.-dot(n,n)))))*m;
}
// Courses of setts must stay aligned. Tile them plainly.
Ground plainGround(vec2 p,vec2 dx,vec2 dy,int index){
  float scale=1./tileMetres[index];
  vec3 at=vec3(p*scale,float(index));
  vec3 r=textureGrad(groundRelief,at,dx*scale,dy*scale).rgb;
  vec2 n=(r.xy*2.-1.)*vec2(1.,-1.);
  Ground g;
  g.colour=textureGrad(groundColour,at,dx*scale,dy*scale).rgb*tileTint[index];
  g.tilt=n/max(.25,sqrt(max(0.,1.-dot(n,n))));
  g.height=r.z;
  return g;
}
Ground hexGround(vec2 p,vec2 dx,vec2 dy,int index){
  float scale=1./tileMetres[index];
  // Past about 12 m a pixel spans many stones and the repeat no longer shows.
  if(max(dot(dx,dx),dot(dy,dy))*scale*scale>.003) return plainGround(p,dx,dy,index);
  vec2 uv=p*scale; dx*=scale; dy*=scale;
  Hex h=hexAt(uv);
  vec3 c1=vec3(0.),c2=c1,c3=c1,r1=c1,r2=c1,r3=c1;
  float i=float(index);
  if(h.w.x>0.) hexTap(uv,dx,dy,i,h.a,c1,r1);
  if(h.w.y>0.) hexTap(uv,dx,dy,i,h.b,c2,r2);
  if(h.w.z>0.) hexTap(uv,dx,dy,i,h.c,c3,r3);
  vec3 w=h.w*(.12+vec3(r1.z,r2.z,r3.z));
  w/=w.x+w.y+w.z;
  Ground g;
  g.colour=(c1*w.x+c2*w.y+c3*w.z)*tileTint[index];
  vec3 r=r1*w.x+r2*w.y+r3*w.z;
  g.tilt=r.xy; g.height=r.z;
  return g;
}
float heightTap(vec2 uv,vec2 dx,vec2 dy,float index,vec2 cell){
  mat2 m=hexTurn(cell);
  return textureGrad(groundRelief,vec3(m*uv+hexHash(cell),index),m*dx,m*dy).z;
}
float hexHeight(vec2 p,vec2 dx,vec2 dy,int index){
  float scale=1./tileMetres[index];
  vec2 uv=p*scale; dx*=scale; dy*=scale;
  Hex h=hexAt(uv);
  float i=float(index);
  vec3 z=vec3(0.);
  if(h.w.x>0.) z.x=heightTap(uv,dx,dy,i,h.a);
  if(h.w.y>0.) z.y=heightTap(uv,dx,dy,i,h.b);
  if(h.w.z>0.) z.z=heightTap(uv,dx,dy,i,h.c);
  vec3 w=h.w*(.12+z);
  return dot(z,w)/(w.x+w.y+w.z);
}
float plainHeight(vec2 p,vec2 dx,vec2 dy,int index){
  float scale=1./tileMetres[index];
  return textureGrad(groundRelief,vec3(p*scale,float(index)),dx*scale,dy*scale).z;
}
`
