import { aroundGLSL, aroundUniforms } from './around.ts'

// The look of every still pool: what it mirrors, how strongly, and what shows below.
// Seen from low down water is a mirror. Looking down at your feet you see the bottom.
export const waterUniforms = { ...aroundUniforms, breeze: { value: 0 } }

export const waterGLSL = `${aroundGLSL}
  uniform float breeze;
  float waterDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float waterNoise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(waterDice(i),waterDice(i+vec2(1,0)),f.x),mix(waterDice(i+vec2(0,1)),waterDice(i+1.),f.x),f.y);
  }
  // The way the surface faces. Sheltered water lies so flat that columns stay straight in
  // it. Now and then a breath of air runs over a part of it.
  vec3 waterFace(vec2 p){
    vec2 q=p+vec2(.31,-.12)*breeze;
    float breath=smoothstep(.62,.95,waterNoise(p*.23+vec2(.11,.04)*breeze)*.7+.3*waterNoise(p*.9-vec2(.2,.1)*breeze));
    float e=.02;
    vec2 k=q*vec2(5.,6.3)+1.7*waterNoise(q*1.7);
    float n=waterNoise(k);
    vec2 slope=vec2(waterNoise(k+vec2(e,0.)),waterNoise(k+vec2(0.,e)))-n;
    return normalize(vec3(slope/e*(.00035+.004*breath),1.).xzy);
  }
  // Beyond the reach of the pictures, and until the first one is there: the sky given, over
  // trees whose soft crowns reach about as high as \`crowns\`. An even green up to the middle of
  // the sky looked like paint.
  vec3 waterPlain(vec3 ray,vec3 sky,float crowns){
    float turn=atan(ray.x,ray.z),rise=ray.y/max(.001,length(ray.xz));
    vec2 p=vec2(turn*14.,rise*34.);
    float leaves=.55*waterNoise(p)+.3*waterNoise(p*2.3+3.)+.15*waterNoise(p*6.);
    return mix(.1*sky+vec3(.022,.028,.014),sky,smoothstep(-.08,.1,rise-2.*crowns*leaves));
  }
  // \`look\` runs from the eye to the water, \`lit\` is what a white floor would send back
  // and \`murk\` the color of deep water here.
  vec3 waterSeen(vec3 at,vec3 look,vec3 up,vec3 mirror,vec3 lit,vec3 murk){
    float down=clamp(-dot(look,up),0.,1.);
    // A little more than the law gives, because film shows less of a dark bottom than of
    // what lies on it.
    float back=min(1.,1.3*(.02+.98*pow(1.-down,5.)));
    vec3 under=refract(look,up,.75);
    float path=.42/max(.3,-under.y);
    vec2 spot=at.xz+under.xz*path;
    // Silt lies in soft drifts over the stone.
    float drift=waterNoise(spot*2.3)*.55+waterNoise(spot*6.1+4.)*.3+waterNoise(spot*17.)*.15;
    vec3 ground=mix(vec3(.58,.51,.35),vec3(.2,.19,.12),smoothstep(.3,.68,drift));
    ground*=.86+.28*waterNoise(spot*43.);
    vec3 body=mix(murk,ground,exp(-path*vec3(6.4,6.1,7.2)))*lit;
    vec3 c=mix(body,mirror,back);
    // Dust, pollen and a few petals drift on top in loose trails.
    float trail=smoothstep(.55,.8,waterNoise(at.xz*vec2(.8,1.3)+3.)*.65+.35*waterNoise(at.xz*3.7));
    vec2 cell=at.xz*26.,own=floor(cell);
    float dice=waterDice(own+7.);
    vec2 rest=fract(cell)-.5-.55*(vec2(waterDice(own+1.),waterDice(own+2.))-.5);
    float speck=step(.985-.05*trail,dice)*smoothstep(.2,.1,length(rest*vec2(1.,1.+waterDice(own+3.)*1.4)));
    float close=smoothstep(14.,4.,distance(at,cameraPosition));
    return mix(c,vec3(.24,.21,.13)*lit,speck*close*.8+trail*.012);
  }`
