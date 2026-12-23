// Where a vertex stands in the world, for a finish that marks its surface by place.
// A finish that is anywhere drawn in copies is drawn in copies everywhere, and each
// copy then carries its place in instanceMatrix. Without it the marks follow the
// frame of the pavilion: mud half way up a wall, grain drawn out into stripes.
export const siteOf = (name: string) => `
#ifdef USE_INSTANCING
${name}=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
#else
${name}=(modelMatrix*vec4(position,1.)).xyz;
#endif
`
