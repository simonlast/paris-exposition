// How brightness and colour are packed in the light that was traced ahead: brightness in stops, and red and blue at
// a brightness of 1 (`tone` in tools/light/air/air.py).
const low = -9
export const brightStops = 12
export const litFrom = `
  vec3 litFrom(float bright,vec2 hue){
    hue*=2.5;
    return vec3(hue.r,(1.-dot(hue,vec2(.2126,.0722)))/.7152,hue.g)*exp2(bright*${brightStops.toFixed(1)}+${low.toFixed(1)});
  }`
