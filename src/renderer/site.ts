/**
 * GLSL that puts where a vertex stands in the world into `name`. Joined drawing
 * (joined.ts) may draw any finish as copies as soon as one of its users is a copy,
 * and then the place is in instanceMatrix. With modelMatrix alone a pattern sits in
 * the shape's own frame: mud halfway up a wall, stripes across it.
 */
export const siteOf = (name: string, at = 'position') => `
#ifdef USE_INSTANCING
  ${name}=(modelMatrix*instanceMatrix*vec4(${at},1.)).xyz;
#else
  ${name}=(modelMatrix*vec4(${at},1.)).xyz;
#endif
`
