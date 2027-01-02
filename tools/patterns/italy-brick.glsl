// size 2.88 2.848
// Italy's side: Flemish bond, 4.45 cm to a course. The spectrum of A47919S repeats every 36 cm, one stretcher and
// one header, and a single tone runs 22 cm. Cream, straw and rose, they stand proud of raked joints, with some set
// back. At 2000 pixels the attic shows single bricks of straw, rose and slate grey, parted by upright joints a
// centimetre wide and paler than they are.
vec4 pattern(vec2 p){
  const vec2 size=vec2(.36,.0445);
  vec2 bed=p/size;
  // 8 repeats by 64 courses, then it begins again.
  float row=mod(floor(bed.y),64.);
  bed.x+=.5*mod(row,2.)+.06*(hash21(vec2(row,3.))-.5);
  // The header fills the last third of each repeat.
  float u=fract(bed.x),head=step(.66,u);
  vec2 part=vec2(head>.5?(u-.66)/.34:u/.66,fract(bed.y));
  vec2 id=vec2(2.*mod(floor(bed.x),8.)+head,row);
  // The darkest are never set back too, and of all ways to deal them out this one has the mildest dark patch. One that
  // the eye finds again every 2.9 m made the bricks look twice as large from the street.
  float pick=hash21(id+40.),tone=hash21(id+5.),back=step(hash21(id+18.),.28)*step(pick,.86);
  vec2 near=min(part,1.-part)*vec2(size.x*(head>.5?.34:.66),size.y),cut=step(vec2(.0055,.0045),near);
  float body=cut.x*cut.y;
  vec3 straw=vec3(.5,.425,.32),cream=vec3(.56,.505,.43),rose=vec3(.46,.352,.29),umber=vec3(.31,.27,.245);
  vec3 fired=(pick<.45?cream:pick<.68?straw:pick<.86?rose:umber)*(.76+.5*tone);
  // From the square front the bricks run together, warm and greyish.
  fired=mix(fired,vec3(.43,.377,.315),.06);
  return vec4(mix(vec3(.55,.515,.455),fired,body),body*(1.-back));
}
