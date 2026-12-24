// How uneven and used the surfaces are, for the realism study: 0 is the scene as it was,
// 1 subtle, 2 clear, 3 strong, 4 clearly too much. ?worn=2 in the address, or
// globalThis.__worn before the page loads. It touches no light, sky or film.
const asked =
  (globalThis as { __worn?: number }).__worn ??
  new URLSearchParams(globalThis.location?.search ?? '').get('worn') ??
  0
export const level = Math.min(4, Math.max(0, Math.round(Number(asked) || 0)))
export const worn = [0, 0.4, 1, 2, 4][level]
export const wornGLSL = `const float WORN=${worn.toFixed(2)};\n`

// Kerbs, steps and low walls are not set to a string. Moves a vertex by its place in the
// world, so that parts which touch stay together. High walls keep their line. The short
// waves are the length of a brick, so that each one sits a little askew.
export const crookedPars = `${wornGLSL}
vec3 askew(vec3 p){
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec3 sum=vec3(0.);
  for(int k=0;k<8;k++){
    vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1),h=i+c;
    vec3 w=mix(1.-f,f,c);
    sum+=w.x*w.y*w.z*(fract(sin(vec3(dot(h,vec3(127.1,311.7,74.7)),dot(h,vec3(269.5,183.3,246.1)),dot(h,vec3(113.5,271.9,124.6))))*43758.5453)-.5);
  }
  return sum;
}
`
export const crooked = (at: string) =>
  worn
    ? `{
      mat3 place_=mat3(modelMatrix);
#ifdef USE_INSTANCING
      place_=place_*mat3(instanceMatrix);
#endif
      float low_=1.-smoothstep(.25,.7,${at}.y);
      // Shapes are stored in units of their own, so the metres are turned back into those.
      if(low_>0.) transformed+=inverse(place_)*(WORN*low_*(.011*askew(${at}*6.1)+.003*askew(${at}*1.3+5.))*vec3(1.,.8,1.));
    }`
    : ''
