import * as T from 'three'
import { groundPars, hexTiling, layer } from '../ground/tiling.ts'
import { dustRoad } from '../ground/dust.ts'
import { looseStones, pebbles } from './pebbles.ts'
import { settStones } from '../ground/settStones.ts'
import { porchFloors } from '../ground/porch.ts'
import {
  flagCourt,
  gravelCourt,
  looseGravel,
  sandCourt,
  slabCourt,
  villageCourt,
} from '../ground/layout.ts'
import { wornGLSL } from './worn.ts'
import { nearLine, stretchGLSL } from '../geometry/nearLine.ts'
import { provenceSite, provenceStrip } from '../world/provenceSite.ts'
import { walks } from '../places/outer/clubPlan.ts'
import { origin, parterre } from '../places/outer/villePlan.ts'
import type { GroundTextures } from '../ground/textures.ts'
import { site as limoges, turn as limogesDegrees } from '../world/limogesSite.ts'
import { basin, fit, garden } from '../places/south/sevresSites.ts'

// The middle of the loose gravel in the bird garden, and the turn that lays its walls along x.
const birdTurn = (origin.bearing * Math.PI) / 180
const [birdCos, birdSin] = [Math.cos(birdTurn), Math.sin(birdTurn)]
const birdSide = `mat2(${birdCos.toFixed(5)},-${birdSin.toFixed(5)},${birdSin.toFixed(5)},${birdCos.toFixed(5)})`
const [birdX, birdZ] = [(parterre.left + parterre.right) / 2, parterre.z + 4.5]
const birdGarden = [
  origin.x + birdCos * birdX - birdSin * birdZ,
  origin.z + birdSin * birdX + birdCos * birdZ,
]
  .map((v) => v.toFixed(2))
  .join(',')

// The middle of the gravel in the garden of Limoges.
const limogesTurn = (limogesDegrees * Math.PI) / 180
const limogesPaths = [limoges.x + 9.4 * Math.cos(limogesTurn), limoges.z - 9.4 * Math.sin(limogesTurn)]
  .map((v) => v.toFixed(2))
  .join(',')

// The edge of the grass along the house of Provence, towards the drive, on the site.
const provenceTurn = (5.71 * Math.PI) / 180
// Into the metres of that house.
const intoProvence = `mat2(${Math.cos(provenceTurn).toFixed(5)},${Math.sin(provenceTurn).toFixed(5)},${(-Math.sin(provenceTurn)).toFixed(5)},${Math.cos(provenceTurn).toFixed(5)})`
const provenceGrass = provenceStrip
  .slice(1, 9)
  .map(([u, v]) => [
    provenceSite.x + u * Math.cos(provenceTurn) + v * Math.sin(provenceTurn),
    provenceSite.z - u * Math.sin(provenceTurn) + v * Math.cos(provenceTurn),
  ])

// Flagstones in uneven courses, laid by hand: no two of a length, each with
// its own tone, worn edges and dirt packed in the joints (A47096S).
const flags = `
            float row=floor(p.y/.56+.06*sin(p.x*.9)),up=fract(p.y/.56+.06*sin(p.x*.9));
            float slip=fract(sin(row*127.1)*437.58);
            // Neighbouring joints move apart, so the lengths vary.
            float slot=p.x/.84+slip*3.;
            float n0=floor(slot),part=slot-n0;
            #define JOINT(n) (.34*fract(sin(dot(vec2(n,row),vec2(12.99,78.23)))*437.58))
            float left=JOINT(n0);
            if(part<left){ n0-=1.; part+=1.; left=JOINT(n0); }
            float right=1.+JOINT(n0+1.);
            vec2 gap=vec2(min(part-left,right-part)*.84,min(up,1.-up)*.56);
            float which=fract(sin(dot(vec2(n0,row),vec2(39.35,11.13)))*753.55);
            float px=length(fwidth(p)),near_=min(gap.x,gap.y)+.012*(midWear.b-.5)+.009*(texture2D(wearMap,p*1.7).g-.5);
            float joint=(1.-smoothstep(.005,.013+px,near_))*min(1.,.02/px);
            // The stone was cut from different beds, so shift the scan for each.
            g=hexGround(p+which*7.,dx,dy,GRANITE);
            g.colour=mix(vec3(.4,.382,.34),g.colour,.55)*(.72+.42*which);
            float rub=texture2D(wearMap,p*.47+which).b;
            g.colour*=(.8+.4*rub)*(1.-.22*(1.-smoothstep(.0,.1,near_)));
            g.colour=mix(g.colour,vec3(.13,.12,.095),.8*joint);
            g.tilt=g.tilt*.7+(vec2(which,fract(which*17.))-.5)*.05;
            g.height=mix(g.height,0.,joint);
            groundRough=.84;`

// Open ground beside the roads, shared by the bank and the kerb verge.
const soil = `
          if(all(greaterThan(surfacePoint.xz,vec2(${flagCourt[0].toFixed(2)},${flagCourt[2].toFixed(2)})))&&all(lessThan(surfacePoint.xz,vec2(${flagCourt[1].toFixed(2)},${flagCourt[3].toFixed(2)})))){
${flags}
          } else {
            float smoothed=footway(surfacePoint.xz,zone.x,midWear.b);
            vec2 yard=mat2(.995,.0995,-.0995,.995)*(surfacePoint.xz-vec2(${gravelCourt.x.toFixed(2)},${gravelCourt.z.toFixed(2)}));
            bool raked=all(lessThan(abs(yard),vec2(${gravelCourt.long.toFixed(2)},${gravelCourt.wide.toFixed(2)})));
            ${walks('surfacePoint.xz')}
            // The garden of the birds has a looser gravel of its own, see aviary_.
            if(clubWalk>.5&&aviary_<.5) raked=true;
            if(raked) smoothed=0.;
            float patio=${sandCourt.reach.toFixed(2)}-distance(surfacePoint.xz,vec2(${sandCourt.x.toFixed(2)},clamp(surfacePoint.z,${sandCourt.from.toFixed(2)},${sandCourt.to.toFixed(2)})))+.3*(midWear.b-.5);
            patio=smoothstep(-.12,.12,patio);
            smoothed*=1.-patio;
            // Shoes carry grit onto the paving, more in some places than others.
            smoothed*=1.-.34*smoothstep(.42,.72,.6*drift+.4*midWear.b);
            Ground cement,earth;
            float fine_=texture2D(wearMap,p*1.3).g;
            if(smoothed>0.){
            // Cement and fine sand, trodden, patched and cracked.
            g=hexGround(p*1.4,dx*1.4,dy*1.4,GRANITE);
            Ground fine=plainGround(p,dx,dy,ASPHALT);
            float grain=dot(fine.colour,vec3(.33))*20.;
            float speck=dot(g.colour,vec3(.33))/.36;
            g.colour=vec3(.4,.372,.318)*(.74+.26*min(grain,2.))*mix(1.,clamp(speck,.6,1.5),.5)*(.84+.3*drift);
            // Bays were laid one after another, each a little different.
            vec2 bay=vec2(p.x,p.y/3.4+.012*(midWear.b-.5)),tile=vec2(floor(p.x/60.),floor(bay.y));
            float seam=min(fract(bay.y),1.-fract(bay.y))*3.4,fw=length(fwidth(p));
            g.colour*=.93+.14*fract(sin(dot(tile,vec2(12.99,78.23)))*437.58);
            vec4 quakes=texture2D(wearMap,p*.17);
            // A few long cracks wander along level lines of the blurred wear.
            float vein=textureLod(wearMap,p*.021+.2+.02*(quakes.rg-.5)+.005*(texture2D(wearMap,p*.9).rg-.5),3.5).b;
            float line=abs(vein-.5)/max(length(vec2(dFdx(vein),dFdy(vein))),1e-5)*fw;
            float crack=(1.-smoothstep(.002,.005+fw,line+.012*(midWear.b-.5)))*smoothstep(.45,.6,slowWear.g)*min(1.,.01/fw);
            float mark=max(crack,step(0.,p.y)*(1.-smoothstep(.003,.007+fw,seam))*min(1.,.012/fw)*.7);
            g.colour*=1.-.45*mark;
            // Drips and trodden dirt.
            g.colour*=1.07-.16*smoothstep(.3,.9,texture2D(wearMap,p*.31+.6).b);
            g.tilt=g.tilt*.4+fine.tilt*.4; g.height=mix(1.,.3,mark);
            cement=g;
            }
            if(smoothed<1.){
            // Walks are the same dust and stones as the road, sieved finer and
            // trodden a little darker (A45446S, A45594S, A45595S, A45557S).
            if(!raked&&patio<1.){
              earth.colour=laid.colour*vec3(.885,.862,.832)*(.93+.14*drift); earth.tilt=laid.tilt; earth.height=.4+.6*laid.loose;
              float scuff=smoothstep(.56,.76,.7*texture2D(wearMap,p*vec2(.19,.43)+.37).g+.3*midWear.b);
              earth.colour*=1.-packed*(1.-.8*yard_)*(.17*scuff+.07*smoothstep(.45,.75,slowWear.b));
              // So did the verge of the southern avenue, as pale as its kerb.
              float sandy=max(packed*(1.-yard_),verge(p,zone.x,midWear.b));
              earth.colour*=mix(vec3(1.),vec3(1.12,1.08,1.02),sandy);
              // Before the French gallery it was worn darkest along the kerb (A45557S).
              float pathway_=p.x-37.2-.5*sin(p.y*.21)-.9*(slowWear.b-.5);
              float worn_=exp(-pathway_*pathway_/3.2)*(.7+.5*midWear.b);
              earth.colour*=mix(1.,1.08-.2*worn_,(1.-sandy)*gallery_*step(0.,p.x));
              // A strip of paler, finer ground crossed the path there, 2.4 m wide with
              // straight edges that stood a little proud.
              vec2 strip_=vec2(p.y-362.25,364.65-p.y)-.02*(p.x-36.)*vec2(1.,-1.)+.08*(midWear.g-.5)+.1*(texture2D(wearMap,p*.9).b-.5)+.07*(texture2D(wearMap,p.yx*4.1).b-.5);
              float across_=min(strip_.x,strip_.y), soften_=.05+max(length(dx),length(dy));
              // The plate shows it from x 33 on. Before that it runs out, walked into the gravel.
              float shown_=smoothstep(30.5,35.5,p.x+2.4*(midWear.b-.5)+1.2*(slowWear.g-.5));
              if(shown_>0.&&across_>-.3){
                float on_=shown_*smoothstep(-soften_,soften_,across_);
                earth.colour=mix(earth.colour*(1.-.14*shown_*smoothstep(-.14,-.02,across_)),mix(earth.colour,vec3(.43,.41,.37),.45)*1.12,on_);
                earth.tilt*=1.-.45*on_;
              }
              // Heels and chair legs kicked short dark hollows in it, a hand wide, thick in some
              // places and rare in others, and two wheels left thin lines (A45557S).
              if(gallery_>.9&&p.y>300.&&p.y<490.){
                float kicked=0., thin=max(length(dx),length(dy)); vec2 push_=vec2(0.);
                float often=.04+.8*smoothstep(.42,.68,.4*slowWear.r+.6*midWear.b);
                for(int k=0;k<2;k++){
                  vec2 q=(k==0?mat2(.94,.34,-.34,.94):mat2(.81,-.59,.59,.81))*p/(k==0?.31:.19), c=floor(q);
                  vec3 d=fract(sin(vec3(dot(c,vec2(12.99,78.23)),dot(c,vec2(39.35,11.14)),dot(c,vec2(73.16,52.24))))*43758.5+float(k)*.37);
                  vec2 e=(q-c-.5-.36*(d.xy-.5))/vec2(.3,.13+.08*d.z)+.9*(texture2D(wearMap,p*1.7+d.xy).rb-.5);
                  float pit=(1.-smoothstep(.35,1.05,length(e)))*step(fract(d.z*7.3+d.x),often);
                  kicked=max(kicked,pit*(.55+.45*d.y)); push_+=e*pit;
                }
                float side_=abs(p.x-36.9-.012*(p.y-368.)-.06*sin(p.y*.31));
                float lines_=(1.-smoothstep(.008,.03+thin,abs(side_-.29)))*min(1.,.03/max(thin,.03))*smoothstep(.42,.62,texture2D(wearMap,p.yy*vec2(.37,.11)+.4).b)*(1.-smoothstep(374.,378.,p.y))*smoothstep(365.,368.,p.y);
                float show_=(1.-smoothstep(.03,.09,thin))*(1.-.8*sandy)*(1.-shown_*smoothstep(-.05,.05,across_));
                // Close up the slope shows them, and a dark patch would look damp.
                earth.colour*=1.-show_*(mix(.2,.42,smoothstep(.002,.008,thin))*kicked+.2*lines_);
                earth.tilt+=.22*show_*push_;
              }
              groundSun=laid.sun;
              // Fine dust banks up against the kerbs of the galleries in an uneven strip, over a
              // thin dark joint. No plate is sharp enough there: inferred.
              float gap_=min(abs(p.x-38.697),abs(p.x+41.187));
              if(gap_<.5&&gallery_>.9&&p.y>306.&&p.y<490.){
                vec4 bank_=texture2D(wearMap,p.yy*vec2(.27,.11)+.2);
                float drift_=1.-smoothstep(.02,.07+.3*smoothstep(.3,.75,bank_.b),gap_+.05*(midWear.g-.5)+.03*(laid.loose-.5));
                earth.colour=mix(earth.colour,dustTone*(.86+.25*laid.colour.g/.4)*.62,.6*drift_);
                earth.tilt.x+=(p.x>0.?-1.:1.)*.16*drift_; earth.tilt*=1.-.35*drift_;
                earth.colour*=1.-.5*(1.-smoothstep(.004,.018,gap_));
              }
            }
            // Raked gravel, and the sand of the Dutch court.
            if(raked||patio>0.){
            float loose=smoothstep(.4,1.,drift+.22*smoothstep(3.,8.,zone.x)-.06);
            if(raked) loose=1.;
            loose*=1.-patio;
            int depthLayer=loose>.5?GRAVEL:SAND;
            float depth=(loose>.5?.013:.006)*close;
            vec2 q=p;
            // Packed sand is too flat for its depth to show.
            bool deep=close>0.&&loose>.3;
            if(deep){
              q=p+lean*(1.-hexHeight(p,dx,dy,depthLayer))*depth;
            }
            if(loose<.02) g=hexGround(q,dx,dy,SAND);
            else if(loose>.98) g=hexGround(q,dx,dy,GRAVEL);
            else{
              Ground a=hexGround(q,dx,dy,SAND),b=hexGround(q,dx,dy,GRAVEL);
              // Stones stand out of the sand before they cover it.
              float t=smoothstep(-.3,.3,b.height-(1.-loose)*1.1+.05);
              g.colour=mix(a.colour,b.colour,t);
              g.tilt=mix(a.tilt,b.tilt,t);
              g.height=mix(a.height,b.height,t);
            }
            if(deep)
              groundSun=1.-.8*close*smoothstep(.1,.45,hexHeight(q+sunLean*.004,dx,dy,depthLayer)-g.height-.1);
            // Feet and rakes darken and level the sand unevenly.
            g.colour*=.86+.28*drift;
            g.colour*=mix(.8,1.,smoothstep(0.,.9,zone.z+.3*midWear.g));
            // One dust lies over all of it, so only the grain changes.
            g.colour=mix(g.colour,vec3(.4,.366,.306)*dot(g.colour,vec3(.33))/.375,.75)*.93;
            if(raked){
              float speck=dot(g.colour,vec3(.33))/.35;
              g.colour=vec3(.5,.455,.385)*clamp(1.+1.7*(speck-1.),.3,1.7);
              // The walk before the club lay in fine gravel, and city.ts carries it on.
              if(clubWalk>.5){
                // Same stones, same tones, so that the two grounds meet without a seam.
                g=hexGround(p,dx,dy,GRAVEL);
                g.colour*=vec3(.5,.44,.35)*(1.04+.12*drift)/vec3(.385,.347,.285);
              }
            }
            g.colour*=mix(vec3(1.),vec3(.93,.76,.6),patio);
            if(raked||patio>=1.) earth=g;
            else { earth.colour=mix(earth.colour,g.colour,patio); earth.tilt=mix(earth.tilt,g.tilt,patio); earth.height=mix(earth.height,g.height,patio); }
            }
            }
            if(smoothed<=0.) g=earth;
            else if(smoothed>=1.) g=cement;
            else {
              // Stray grains lie on the smooth ground before they cover it.
              // Feet carry the dirt over the edge, so the two tones meet halfway.
              float t=smoothstep(-.42,.42,earth.height*.9-smoothed*1.4+.35+.35*(fine_-.5));
              float meet=1.-smoothstep(.35,1.,smoothed);
              cement.colour=mix(cement.colour,earth.colour*dot(cement.colour,vec3(.33))/max(dot(earth.colour,vec3(.33)),.05),.6*meet)*(.96-.16*meet);
              g.colour=mix(cement.colour,earth.colour,t); g.tilt=mix(cement.tilt,earth.tilt,t); g.height=mix(cement.height,earth.height,t);
            }
            groundRough=.94;
          }`

// The village lies off the chart: open ground, a few metres from any road. Its buff street fades into the
// quay's gravel to the east and towards the river, where no photograph shows an edge.
const [cosine, sine] = [Math.cos, Math.sin].map((f) =>
  f((villageCourt.bearing * Math.PI) / 180).toFixed(5),
)
const village = `
        float village=0.;
        if(surfacePoint.x<-288.){
          vec2 from=surfacePoint.xz-vec2(${villageCourt.x.toFixed(2)},${villageCourt.z.toFixed(2)});
          vec2 plan=vec2(dot(from,vec2(${cosine},${sine})),dot(from,vec2(${(-Number(sine)).toFixed(5)},${cosine})));
          if((surfacePoint.y>-1.||max(plan.x-68.,plan.y-27.)<0.)&&all(greaterThan(plan,vec2(${villageCourt.from.map((v) => v.toFixed(1))})))&&all(lessThan(plan,vec2(${villageCourt.to.map((v) => v.toFixed(1))})))) { zone=vec3(3.2,8.,3.); village=1.-max(smoothstep(76.,89.,plan.x),smoothstep(33.,39.,plan.y)); }
        }`

// Tiles of 21 cm in the Clichy court, measured on A45499S, A45568S and A45572S
// laid flat. The joints that run north to south are long and crisp. Those across
// are faint, and dark only where dirt has gathered. A strip of smooth cement
// lies between the lawns and the first row, and rough stones lie by the bank.
const slabs = `
            g=hexGround(p,dx,dy,GRANITE);
            vec4 near_=texture2D(wearMap,p*.31+.17), far_=texture2D(wearMap,p.yx*.093+.53), fleck=texture2D(wearMap,p*1.7);
            float dust=smoothstep(.42,.68,far_.b*.6+near_.g*.3+fleck.b*.12);
            // The first row is not quite straight: cement was smeared over it.
            float first=p.x-38.58-.05*(near_.r-.5)-.02*(fleck.r-.5);
            // Between the two lawns the tiles run on to the west (A45499S laid flat).
            float pass=min(p.y-187.4,196.5-p.y)-.16*(near_.b-.5)-.03*(fleck.r-.5);
            float tiled=smoothstep(-.012,.012,max(first,pass));
            vec2 cell=(p-vec2(38.58,0.))/.21,part=fract(cell),fw=max(fwidth(cell),vec2(1e-4));
            vec2 gap=min(part,1.-part), row=floor(cell);
            // Hair joints of 3 to 6 mm. Laid flat, A45499S shows them a sixth darker
            // than the tiles at most, coming and going along each row.
            vec2 wide=vec2(.007)+.007*vec2(near_.r,near_.b);
            vec2 open=(1.-smoothstep(wide,wide*1.7+.8*fw,gap))*min(vec2(1.),3.2*wide/fw);
            vec4 lot=textureLod(wearMap,floor(cell+.5)*.21*.27+.4,1.);
            float grime=smoothstep(.58,.7,lot.b*.7+lot.g*.3);
            float comes=smoothstep(.35,.65,.6*near_.g+.4*far_.r);
            float joint=max(open.x*mix(.65,1.,comes)*(1.-.25*dust),open.y*mix(.65,1.,1.-comes)*(1.-.3*dust))*tiled;
            float tint=fract(sin(dot(row,vec2(12.99,78.23)))*437.58), seen=1.-smoothstep(.2,.8,max(fw.x,fw.y));
            // Rough cement: the grain of the stone, dust in the hollows, feet over it.
            float trod=smoothstep(.4,.62,.5*far_.g+.35*near_.b+.15*fleck.g);
            vec3 cement=mix(vec3(.55,.52,.455),g.colour*1.22,.5)*(.8+.2*trod+.12*near_.g)*(.94+.12*fleck.r);
            vec3 tile=mix(vec3(.475,.455,.41),g.colour,.33)*(.86+.22*tint*seen+.05*(1.-seen));
            // Dirt lies along the joints it has filled, in soft halos.
            tile*=1.-.06*grime*seen*(1.-smoothstep(.02,.32,min(gap.x,gap.y)));
            tile=mix(tile,vec3(.56,.525,.455)*(.95+.1*fleck.g),.42*dust);
            g.colour=mix(cement,tile,tiled)*(1.-.66*joint);
            g.tilt*=mix(.7,.42,tiled);
            g.height=mix(g.height,0.,joint);
            // Grit from the garden walks gathers on the cement.
            float grit_=(1.-tiled)*smoothstep(.5,.72,.55*near_.r+.45*far_.r);
            if(grit_>.02){
              Ground loose_=hexGround(p,dx,dy,STONES);
              float lies_=smoothstep(-.1,.12,loose_.height-1.+.62*grit_);
              g.colour=mix(g.colour,vec3(.5,.468,.405)*(.5+.5*loose_.colour/.4),.8*lies_);
              g.tilt=mix(g.tilt,loose_.tilt*.8,lies_);
            }
            // At the garden walks the paving goes under their gravel, without a line (the air
            // photograph of 24 May 1925 shows none).
            float ends_=min(${slabCourt[3].toFixed(2)}-p.y,p.y<161.?9.:p.x-${slabCourt[0].toFixed(2)});
            float covered_=smoothstep(-.55,.55,1.-ends_/1.3+.7*(near_.b-.5)+.3*(fleck.b-.5)-.3*tiled*joint);
            if(covered_>0.){
              g.colour=mix(g.colour,laid.colour*vec3(.885,.862,.832)*(.93+.14*drift),covered_);
              g.tilt=mix(g.tilt,laid.tilt,covered_); groundSun=mix(1.,laid.sun,covered_);
            }
            groundRough=.84;`

// Footway slabs of the streets beside the esplanade, a little under a metre
// square. The courses run along the esplanade, their joints staggered (A47114).
const footwaySlabs = `
            vec2 bed=vec2(p.x/.9,p.y/.86), row=vec2(floor(bed.x),0.);
            bed.y+=.5*row.x+.22*sin(row.x*2.7); row.y=floor(bed.y);
            vec2 part=fract(bed), gap=min(part,1.-part)*vec2(.9,.86);
            vec2 turn=vec2(kerbDice(row.x*7.1+row.y*3.7),kerbDice(row.x*1.9+row.y*11.3));
            vec2 q=p+turn*3.;
            g=hexGround(q,dx,dy,GRANITE);
            float fw=max(length(vec2(length(dx),length(dy)))*.7,.0005), seen=1.-smoothstep(.15,.6,fw);
            float worn_=.005*midWear.r+.001;
            float joint=(1.-smoothstep(worn_,worn_+.004+fw,min(gap.x,gap.y)))*min(1.,.022/max(fw,.022));
            // Behind the kerb runs one open joint.
            joint=max(joint,(1.-smoothstep(10.308,10.314+fw,out_))*min(1.,.024/max(fw,.012)));
            // Corners are knocked off here and there.
            joint=max(joint,step(.72,turn.y)*(1.-smoothstep(.02,.05,length(gap)+.05*(midWear.g-.5)))*seen);
            g.colour=mix(vec3(.37,.355,.325),g.colour,.4)*mix(1.,.9+.18*turn.x,seen);
            // Rain leaves the slabs a little darker along their joints, and feet pale in the middle.
            g.colour*=1.-.12*seen*(1.-smoothstep(.0,.16,min(gap.x,gap.y)))*(.5+midWear.b);
            // Spills, soot and trodden dust, darkest by the wall and the kerb.
            vec4 spill=texture2D(wearMap,p*.21+.61);
            g.colour*=.8+.24*slowWear.b+.14*midWear.g;
            g.colour*=1.-.24*smoothstep(.56,.82,spill.b*.7+spill.r*.3)-.16*smoothstep(.56,.7,midWear.r);
            g.colour*=1.-.2*(1.-smoothstep(10.3,10.75,out_+.3*(spill.g-.5)));
            g.colour*=1.-.76*joint;
            // Each slab has settled by itself.
            g.tilt=g.tilt*.45+.018*(turn-.5)*seen;
            groundRough=.88;`

const wheelMarks = `
// Metres to the nearest kerb, below nought on the road. The round step of the
// Sèvres basin stands in the road too, with a half disc before each arch.
float kerbFoot(vec2 at,float kerb){
  vec2 q=abs(at-vec2(${(fit.x + basin.aside).toFixed(2)},${(fit.z + fit.scale * (basin.z - garden.z)).toFixed(2)}));
  return max(kerb,-min(length(q)-${(fit.scale * basin.kerb).toFixed(3)},length(q-${(fit.scale * basin.ring * Math.SQRT1_2).toFixed(3)})-${(fit.scale * basin.disc).toFixed(3)}));
}
vec3 dice3(vec2 c){
  vec3 q=fract(c.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
// Pale lines left by tyres on dry dust, a hand or two wide and in pairs. Measured
// on A45486 and A45522S laid flat: they run nearly along the road, wander, and
// cross at a few degrees. 'at' is metres across and along, dx and dy its slopes
// on the screen. Lines finer than a pixel keep their mean shade.
float tyreTracks(vec2 at,vec2 dx,vec2 dy){
  const vec4 lean_=vec4(-.075,.031,.108,-.013), wide=vec4(2.9,3.7,4.7,5.9), wave=vec4(.071,.047,.033,.093);
  float sum=0.;
  for(int k=0;k<4;k++){
    float phase=at.y*wave[k]+float(k)*2.1;
    float q=at.x+lean_[k]*at.y+.6*sin(phase), slope=lean_[k]+.6*wave[k]*cos(phase);
    float w=abs(dx.x+slope*dx.y)+abs(dy.x+slope*dy.y);
    float cell=floor(q/wide[k]); vec3 roll=dice3(vec2(cell,float(k)*17.3+5.));
    float r=.03+.045*roll.y, e=abs(abs(q-(cell+.5+.45*(roll.x-.5))*wide[k])-.7);
    float line=(1.-smoothstep(r,r+.03+w,e))*min(1.,(2.*r+.03)/max(w,2.*r+.03));
    float seen=smoothstep(-.9,.9,sin(at.y*(.05+.07*roll.z)+40.*roll.x));
    sum+=line*seen*mix(.3,1.,roll.z)*(roll.y>.8?-.8:1.);
  }
  return sum;
}
`

// What the dust on the banks and on the bridge is like, for the one reading in `mineral`.
const bankDust = `
        float sett=smoothstep(.05,-.05,zone.y+(midWear.b-.5)*.12);
        paved=smoothstep(.06,-.06,zone.x);
        // The pavements before the main gate were plain and worn, not laid in street stones (A47920).
        // Street stones reach from kerb to kerb. Behind it they met the walk in a torn edge.
        if(zone.x>0.&&abs(surfacePoint.x)<66.&&surfacePoint.z<-80.&&surfacePoint.z>-166.) sett=0.;
        vec2 porch_=upright?vec2(0.):porchFloor(surfacePoint);
        bool slabbed=all(greaterThan(p,vec2(${slabCourt[0].toFixed(2)},${slabCourt[2].toFixed(2)})))&&all(lessThan(p,vec2(${slabCourt[1].toFixed(2)},${slabCourt[3].toFixed(2)})));
        bool gate=abs(surfacePoint.x)<63.&&abs(surfacePoint.z+123.)<40.;
        bool court=surfacePoint.z>470.&&abs(surfacePoint.x)<90.;
        // No photograph shows the stones of this square end. Towards the bridge ever more dust
        // lay on them (A45523S, A46151S, A45534), and from the air the tone climbs evenly with no line
        // in it. Before Italy they still lay bare, .36 to .39 as bright as its sunlit wall in June and in
        // November (A45523S, A47919S). 'veil' is that film, 'rim' the dust deep enough to hide stones.
        float south_y=surfacePoint.z+9.*(slowWear.b-.5)+5.*(midWear.b-.5), aside_=abs(surfacePoint.x-3.)+6.*(slowWear.g-.5);
        float veil=gate?max(smoothstep(-130.,-98.,south_y),smoothstep(26.,44.,aside_)):0.;
        float rim=gate?max(max(smoothstep(-114.,-90.,south_y),smoothstep(34.,54.,aside_)),smoothstep(-2.,.2,zone.y)):court?1.-smoothstep(13.3,17.,abs(surfacePoint.x)+2.*(midWear.b-.5)):0.;
        // Dry roads were as pale as the pavements (A45486, A47154, A47967S). Loose
        // stone gathers against the kerb.
        float verge_=smoothstep(-.7,-.06,kerbFoot(surfacePoint.xz,zone.x));
        // Tar behind the main gate kept no drifts of dust: an even, fine surface with
        // a few long wheel lines (A46137S).
        float tar_=(1.-smoothstep(-170.,-162.,surfacePoint.z))*step(-60.,surfacePoint.x)*step(surfacePoint.x,60.);
        if(!slabbed&&(sett>.5||paved>.5)){
          size_=1.; along_=lane; more_=0.; uneven_=.5;
          if(sett<=.5){ along_.y*=tar_>0.?7.:1.; more_=.3*verge_-.2*tar_; uneven_=.5-.2*tar_; }
          else strewn=rim>.02;
        }
        if(upright||porch_.x>0.) strewn=false;`
const deckDust = `
        size_=1.; along_=walk?p.yx:lane; more_=walk?-.22:-.1; uneven_=walk?.5:.25;
        const bool gate=false, court=false;
        const float rim=0., veil=0., south_y=0.;`

type Kind = 'road' | 'walk' | 'edge' | 'bank' | 'border'

// Every mineral surface reads the same scans in world metres, so the deck,
// the banks and the kerbs agree where they meet. The main variants:
// road and walk   bridge deck, with ambient visibility in the vertex colour
// edge            separate bridge kerbstones
// bank            open ground on both banks, zoned by the baked road plan
// border          kerb and verge swept along the roads
export function mineral(maps: GroundTextures, gutterX: number, kind: Kind) {
  const bank = kind === 'bank',
    border = kind === 'border',
    edge = kind === 'edge',
    deck = kind === 'road' || kind === 'walk',
    instanced = bank || edge
  const mat = new T.MeshStandardMaterial({ roughness: 1 })
  // The shader sets the colour. The light bake reads this mean instead.
  mat.userData.albedo =
    edge || border ? [0.36, 0.345, 0.31] : bank ? [0.36, 0.325, 0.265] : [0.37, 0.345, 0.303]
  mat.vertexColors = deck
  mat.customProgramCacheKey = () => 'ground-' + (deck ? 'deck' : kind)
  mat.onBeforeCompile = (s) => {
    for (const [name, value] of Object.entries(maps)) s.uniforms[name] = { value }
    s.uniforms.walk = { value: kind === 'walk' }
    s.vertexShader =
      `varying vec3 surfacePoint;
      ${border ? 'attribute vec4 strip; varying vec4 course;' : ''}\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        surfacePoint=(modelMatrix*${instanced ? 'instanceMatrix*' : ''}vec4(position,1.)).xyz;
        ${edge ? 'surfacePoint.y=position.y;' : ''}
        ${border ? 'course=strip*vec4(1./16.,.001,1./16384.,1./16384.);' : ''}`,
      )
    s.fragmentShader =
      `varying vec3 surfacePoint;
      ${border ? 'varying vec4 course;float kerbDice(float n){return fract(sin(n*78.233)*437.58);}' : ''}
      ${deck ? 'uniform bool walk;' : ''}
      ${groundPars}${wornGLSL}${hexTiling}${dustRoad}${edge ? '' : pebbles + looseStones}${settStones}${stretchGLSL('toGrass')}${wheelMarks}${bank ? porchFloors : ''}
      // Filled before the material stages below read it.
      vec3 groundTilt; float groundRough, groundSun, groundCavity;
      const int ASPHALT=${layer('asphalt')},GRAVEL=${layer('gravel')},SAND=${layer('sand')},GRANITE=${layer('granite')};
      ` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 toEye=(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float range=length(toEye);
        vec3 facing=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
        vec2 p=surfacePoint.xz;
        // Kerbs unfold their profile, so the face and the top share a grain.
        ${edge ? 'p=vec2(surfacePoint.z,abs(surfacePoint.x)+surfacePoint.y);' : ''}
        bool upright=${bank ? 'facing.y<.5' : 'false'};
        if(upright) p=vec2(surfacePoint.x+surfacePoint.z,surfacePoint.y);
        vec2 dx=dFdx(p),dy=dFdy(p);
        vec3 zone=zoneAt(surfacePoint.xz);
${village}
        float wide_=min(length(dx),length(dy));
        // Far off, one round footprint costs less than a long one.
        // Setts keep theirs, or their courses blur away.
        if(range>12.&&zone.y>.1){
          float reach=.6*max(length(dx),length(dy));
          dx=vec2(reach,0.); dy=vec2(0.,reach);
        }
        groundSun=1.; groundCavity=1.;
        float close=1.-smoothstep(3.5,6.,range);
        // Eye ray across a one-metre drop, limited at grazing angles.
        vec2 lean=-toEye.xz/max(toEye.y,.24*range);
        vec2 sunLean=vec2(0.);
        #if NUM_DIR_LIGHTS > 0
          vec3 toSun=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
          sunLean=toSun.xz/max(toSun.y,.2);
        #endif

        vec4 slowWear=texture2D(wearMap,surfacePoint.xz*.0171+.37);
        vec4 midWear=texture2D(wearMap,surfacePoint.zx*.083);
        float drift=slowWear.b*.6+midWear.b*.4;
        // Traffic runs along the avenue, and along the river on the quay road.
        bool quayside=${bank ? 'abs(surfacePoint.x)>14.' : 'false'};
        vec2 lane=quayside
          ? vec2(surfacePoint.z+.1*surfacePoint.x,surfacePoint.x)
          : surfacePoint.xz;
        // Two layers of unlike length, so that no stain comes round again.
        vec4 traffic=mix(texture2D(wearMap,lane*vec2(.0625,.0218)),texture2D(wearMap,lane.yx*vec2(.0137,.0531)+.43).grba,.5*smoothstep(.3,.7,slowWear.r));
        Ground g;
        float paved=0.;
        // One reading of the dust serves every kind of ground, and what kind it is gets chosen
        // here: see dust.ts for the cost of reading it in each branch.
        Dusty laid=Dusty(vec3(0.),vec2(0.),1.,0.);
        ${
          edge
            ? ''
            : `
        // North of the river it was packed sand, scuffed dark in short
        // patches (A46151S), with fewer loose stones.
        float packed=1.-smoothstep(-72.,-62.,p.y);
        // Along the galleries lay loose gravel (A45557S, A45594S, A45595S).
        float gallery_=smoothstep(24.,29.,abs(p.x))*smoothstep(244.,256.,p.y);
        // So did some courts, and the street of the village in July.
        float chips_=max(gallery_,.75*village),toned_=1.,court_=village;
        ${looseGravel
          .map(
            ([x, z, w, d, tone]) =>
              `{ vec2 in_=vec2(${w.toFixed(1)},${d.toFixed(1)})-abs(p-vec2(${x.toFixed(1)},${z.toFixed(1)})); float here_=smoothstep(-1.5,1.5,min(in_.x,in_.y)); chips_=max(chips_,here_); court_=max(court_,here_); toned_*=mix(1.,${tone.toFixed(2)},here_); }`,
          )
          .join('\n        ')}
        // The drive east of the house of Provence was trodden sand, grey and fine, with a band of dark
        // earth along the grass by the house (A45671S).
        vec2 mas_=vec2(31.,23.)-abs(p-vec2(315.,-174.))+2.*(midWear.rb-.5);
        float drive_=smoothstep(-1.,1.,min(mas_.x,mas_.y)),earth_=0.;
        if(drive_>0.){
          earth_=drive_*(1.-smoothstep(.7,2.1,${nearLine('toGrass', 'p', provenceGrass)}+1.4*(midWear.b-.5)+.7*(slowWear.g-.5)));
          toned_*=mix(1.,.46*(1.-.55*earth_),drive_);
        }
        // The house of Provence, in its own metres. Its court had fine buff gravel with dark grit (A46145S).
        // Before the front, under the trees, lay coarser grey-brown gravel, and 4.5 m out a trodden walk
        // with a clear edge (A46192S and A46128S agree on it to 30 cm).
        vec2 home_=${intoProvence}*(p-vec2(${provenceSite.x.toFixed(2)},${provenceSite.z.toFixed(2)}));
        float buff_=step(max(abs(home_.x+11.8)-7.,abs(home_.y+4.8)-4.6),0.);
        float under_=smoothstep(-23.,-21.,home_.x)*(1.-smoothstep(43.,46.,home_.x))*step(-.2,home_.y)*(1.-buff_);
        float path_=under_*smoothstep(4.35,4.6,home_.y+.35*(midWear.b-.5)+.12*(slowWear.r-.5))*(1.-smoothstep(9.,14.,home_.y+4.*(slowWear.g-.5)));
        under_*=1.-smoothstep(4.35,4.6,home_.y+.35*(midWear.b-.5)+.12*(slowWear.r-.5));
        court_=max(court_,max(buff_,under_)); chips_=max(chips_,max(buff_,under_));
        toned_*=mix(1.,.5,buff_)*mix(1.,.37,under_)*mix(1.,.7,path_);
        // Walks and open ground first: the same dust and stones as the road, sieved finer.
        // Under the chestnuts by the Alpes-Maritimes lay brown pebbly gravel (A45538).
        vec2 grove_=abs(p-vec2(88.,-164.))-vec2(22.,14.)+8.*(slowWear.rb-.5)+3.*(midWear.rb-.5);
        float brown_=(1.-smoothstep(-5.,3.,max(grove_.x,grove_.y)))*${border ? 'smoothstep(.27,.33,course.y)' : 'smoothstep(0.,.1,zone.x)'}*step(p.y,-154.6-.08*(p.x-67.));
        // Loose brownish gravel with dark grit lay before the beds of the bird garden (A45409S).
        // Behind them, along the portico of Saint-Pons, the walk was pale and even (A45606S).
        vec2 birds_=abs(${birdSide}*(p-vec2(${birdGarden})))-vec2(14.,5.5)+2.*(midWear.rb-.5);
        float aviary_=1.-smoothstep(-1.5,1.5,max(birds_.x,birds_.y));
        // The paths of the Limoges garden: loose grit, pale and clean in June (A45563S), grey in October (A47895S).
        float nivet_=1.-smoothstep(7.3,7.7,length(p-vec2(${limogesPaths})));
        float yard_=max(aviary_,nivet_);
        float size_=1.3+.6*village, more_=.12*(drift-.5)-.06-.13*packed*(1.-max(brown_,yard_))+.2*chips_-.1*village+.16*max(brown_,yard_), uneven_=.7+.8*max(chips_,yard_);
        vec2 along_=p.yx*1.3;
        // Carts went along the drive of Provence, from the house to the street, and packed it hard.
        if(drive_>.5) along_=1.3*vec2(dot(p,vec2(.91,.41)),dot(p,vec2(-.41,.91)));
        if(path_>.5) along_=1.3*home_.yx;
        more_-=.1*max(drive_,path_);
        bool strewn=${border ? 'course.y>=.3&&course.y<=10.' : 'true'};
        ${bank ? bankDust : deck ? deckDust : ''}
        if(strewn){
          // The stones are drawn one by one there, and the street of the village is trodden flatter.
          // So are those of the walks south of the river, trodden flatter still (A45504S).
          float walk_=(1.-max(max(packed,gallery_),max(brown_,yard_)))*${border ? 'smoothstep(.27,.33,course.y)' : 'smoothstep(0.,.1,zone.x)'};
          if(!upright&&max(court_,walk_*(1.-path_))>.5+.4*(midWear.b-.5)*(1.-max(buff_,under_))){
            // Their stones are smaller, and nearly as pale and grey as the road.
            float fine_=court_>.5?1.+.35*buff_:1.5;
            laid=gravelled(p*fine_,dx*fine_,dy*fine_,wide_*fine_,-normalize(toEye),sunLean,fine_>1.4?.75:1.-.2*village);
            if(fine_>1.4) laid.colour=.97*mix(laid.colour,vec3(dot(laid.colour,vec3(.3,.6,.1))),.6);
          }
          else {
          laid=dusty(p*size_,along_,dx*size_,dy*size_,sunLean,more_,uneven_);
          if(!upright&&max(drive_,path_)<.5) strew(laid,p*size_,-normalize(toEye),sunLean,size_*min(length(dFdx(p)),length(dFdy(p))),max(chips_,yard_));
          }
          laid.colour*=toned_*mix(vec3(1.),vec3(1.06,1.,.9),max(buff_,max(under_,.7*path_)));
          // Dark bits of leaf and bark between the stones there.
          if(max(buff_,under_)>.5){
            vec2 bit_=p*8.,of_=floor(bit_); vec4 roll_=pebbleRoll(of_);
            vec2 off_=fract(bit_)-.3-.4*roll_.xy; float lie_=6.283*roll_.z;
            off_=vec2(cos(lie_)*off_.x+sin(lie_)*off_.y,(cos(lie_)*off_.y-sin(lie_)*off_.x)*2.6);
            float blur_=8.*wide_,big_=.05+.09*fract(roll_.w*7.3);
            laid.colour*=1.-.62*step(.62,roll_.w+.35*(midWear.g-.5))*(1.-smoothstep(big_-.02,big_+.02+blur_,length(off_)))*min(1.,big_/(blur_+.02));
          }
        }`
        }

        ${
          edge
            ? `
          g=hexGround(p,dx,dy,GRANITE);
          // A47154: the top is darker than the pavement, the edge a thin dark line, and
          // dirt creeps up the face from the gutter with a ragged rim.
          float inward_=abs(surfacePoint.x)-${gutterX.toFixed(4)}, face_=1.-smoothstep(.0,.03,inward_);
          vec4 creep=texture2D(wearMap,vec2(surfacePoint.z*.083,.3)), nibble=texture2D(wearMap,vec2(surfacePoint.z*.53,.6+surfacePoint.y*.8));
          float to_=.012+.105*smoothstep(.38,.8,creep.b)+.03*(nibble.b-.5);
          float grime=face_*(1.-smoothstep(to_-.03,to_+.03,surfacePoint.y));
          g.colour=mix(g.colour,vec3(.36,.337,.292),.5);
          g.colour*=mix(.86,1.04,face_)*(.9+.2*midWear.b);
          g.colour=mix(g.colour,vec3(.2,.182,.15)*(.8+.4*nibble.g),(.35+.4*creep.g)*grime);
          g.colour*=1.-.3*(1.-smoothstep(.0,.012,abs(surfacePoint.y-.168)))*face_;
          groundRough=.8;`
            : border
              ? `
          // course: metres along, metres out from the road edge, direction.
          float out_=course.y;
          if(out_<.30){
            vec2 q=vec2(course.x,out_+surfacePoint.y);
            g=hexGround(q,dFdx(q),dFdy(q),GRANITE);
            // Stones of 0.9 to 2.1 m, as the uneven joints in A45551 show.
            float cell=floor(course.x/1.5),at=course.x-1.5*(cell+.3+.4*kerbDice(cell));
            float stone=cell-step(at,0.),fw=fwidth(course.x);
            // Joints show as dark ticks (A45551). At one in two a corner is knocked
            // off, and carts have bitten flakes out of the edge between them.
            float edgeNear=1.-smoothstep(.0,.035,abs(out_-.03));
            float chip=.035*edgeNear*step(.5,kerbDice(cell+31.))*(.4+midWear.r);
            float flake=smoothstep(.6,.68,texture2D(wearMap,vec2(course.x*.83,kerbDice(stone))).g)*(1.-smoothstep(.012,.05,abs(out_-.015)+.03*midWear.b));
            float gap=abs(at)-chip;
            float joint=(1.-smoothstep(.003,.007+fw,gap))*min(1.,.011/max(fw,.011));
            float tone=.8+.34*kerbDice(stone);
            // Dressed stone is far smoother than the walk behind it. Sand
            // packs into the back joint.
            g.colour=mix(vec3(.37,.364,.345),g.colour,.42)*(1.-.3*flake);
            g.tilt*=.5;
            float back=smoothstep(.262,.292,out_+.012*(midWear.g-.5));
            // Hubs and boots rub the edge pale. Dirt stays on the face.
            float face=1.-smoothstep(.095,.112,surfacePoint.y);
            g.colour*=tone*(1.-.62*joint)*(1.-.42*back)*(1.+.1*edgeNear)*(1.-face*(.1+.22*midWear.b));
            // Road sand lies against the foot in low drifts, with a dark crack
            // where it has fallen away (A45551).
            // South of the basin it was dark dirt instead, in an uneven line (A45504S, A46213S).
            float dirty_=smoothstep(205.,225.,surfacePoint.z)*(1.-.8*smoothstep(470.,480.,surfacePoint.z));
            float drift=(.05*smoothstep(.35,.8,midWear.g)+.018*midWear.r)*(1.-.35*dirty_);
            float sand=1.-smoothstep(drift,drift+.012,surfacePoint.y);
            float crack=(1.-smoothstep(.012,.035,surfacePoint.y))*(1.-smoothstep(.42,.62,midWear.g));
            g.colour=mix(g.colour,mix(vec3(.47,.44,.385),vec3(.235,.215,.178),dirty_)*(.85+.3*midWear.b),sand*face*(1.-.25*dirty_));
            g.colour*=1.-.62*crack;
            g.tilt=course.zw*g.tilt.x*.6;
            // Dust and grit from the road lie on the top in thin uneven drifts,
            // thickest at the back joint, where the walk spills over it.
            float top=smoothstep(.1,.115,surfacePoint.y)+step(surfacePoint.y,.03)*step(.02,out_);
            float spill=(.35*smoothstep(.12,.3,out_)+.75*smoothstep(.5,.8,.6*midWear.g+.4*texture2D(wearMap,surfacePoint.xz*.61).b))*min(top,1.);
            if(spill>.02){
              Ground grit=hexGround(p,dx,dy,STONES);
              float lies=smoothstep(-.12,.12,grit.height-1.+.8*spill);
              g.colour=mix(g.colour,dustTone*(.45+.55*grit.colour/.4),.8*lies);
              g.tilt=mix(g.tilt,grit.tilt*.8,lies);
            }
            groundRough=.8;
          } else if(out_>10.) {
${footwaySlabs}
          } else {
${soil}
          }`
              : `
          ${
            bank
              ? `
          if(porch_.x>0.){
            g=porchSlabs(p,dx,dy,porch_,midWear);
            groundRough=.86; paved=0.;
          } else if(upright){
            g=hexGround(p,dx,dy,GRANITE);
            groundRough=.92; paved=0.;
          } else if(slabbed){
${slabs}
          } else if(sett>.5){`
              : `paved=1.;
          if(false){`
          }
            // Rows run across the traffic. At the Porte d'Orsay the road runs east, so
            // its rows run north (A45693S).
            bool orsay=surfacePoint.x>104.&&abs(surfacePoint.z-75.)<20.;
            // The lanes of the court run out at a slant.
            float side_=surfacePoint.x<0.?-1.:1.;
            // Past the bend the rows lie square to the straight kerbs.
            bool straight=surfacePoint.z+.35*abs(surfacePoint.x)>549.;
            mat2 turn=court&&!straight?mat2(-.643,side_*.766,.766*side_,.643):orsay?mat2(0.,1.,1.,0.):mat2(1.);
            vec2 at=turn*p, atX=turn*dx, atY=turn*dy;
            vec3 way=vec3(0.);
            if(gate||orsay) way=crossing(at,length(fwidth(p)),texture2D(wearMap,at*vec2(.061,.083)+.3),texture2D(wearMap,at*vec2(.31,.43)));
            // Dust lay thick before the main gate, thinner on the swept stones (A46338S,
            // A45523S). It is dry, so the two differ little in tone. On the lanes of the court the
            // stones are nearly square, with wide dark joints between rows (A45561S). Streets in use were swept darker (A48046S, A45693S).
            float dusted=gate?mix(.56+.34*way.z,1.,.6*veil):orsay?.3*way.z:court?.12+.2*drift:.1+.45*drift;
            // Towards the gate it was nearly one grey, with pale freckles (A46338S), and only before
            // Italy do bare and dusted patches lie side by side (A45523S).
            float even_=.5+.5*smoothstep(-142.,-129.,south_y);
            g=settBed(at,atX,atY,clamp(dusted+.7*rim,0.,1.),court?vec3(.155,.022,0.):vec3(.215,0.,gate?1.-.8*veil:0.),gate?even_:0.);
            g.tilt=g.tilt*turn;
            // Where no dust has blown over it, the granite is a dark, even grey: beside the stone of
            // Italy in the sun it has .37 of its light in A47919S and .4 to .55 in A45523S, and
            // beside the towers of the gate .27 in A47920.
            if(gate) g.colour*=mix(.42,.75,max(.7*veil,rim));
            if(court) g.colour*=mix(1.,1.45,smoothstep(.25,.6,g.height));
            // The avenue by the Pont des Invalides was a dark town street, trodden
            // paler beside the kerbs (air photographs of 24 May 1925).
            if(p.x<-200.&&p.y<80.) g.colour*=vec3(.66,.67,.68)*(.92+.14*midWear.g+.2*smoothstep(-2.5,-.2,zone.x));
            // The tracks of the place at the Pont des Invalides, in the same worn steel.
            if(surfacePoint.x<-220.&&surfacePoint.z<80.) way.xy=squareRails(surfacePoint.xz,length(fwidth(surfacePoint.xz)));
            // Gravel dust creeps in over the last stones, low places first.
            if(rim>.02){
              float blur_=(gate?.3:.07)+(gate?7.:3.)*length(fwidth(p));
              // Wind and brooms leave it in runs along the rows (A45523S).
              float runs=gate?.55*(texture2D(wearMap,p*vec2(.11,.47)+.2).b-.5):0.;
              float deep_=rim*(gate?2.1:1.7)-(gate?.36:.12)-(gate?.45:.7)*(midWear.g-.5)-runs;
              float buried=smoothstep(-blur_,blur_,deep_-1.05*g.height);
              // Where the stones stand clear of it, what lies between them is in their shade.
              // From the air no joint can be told apart, and the shade would draw a band.
              float open_=mix(gate?.5:.72,1.,max(smoothstep(.45,1.15,deep_),gate?smoothstep(.012,.045,length(fwidth(p))):0.));
              // A little dust lies low in the joints, in their own shade. Only a sheet of it is pale.
              g.colour=mix(g.colour,laid.colour*open_*vec3(1.1,1.045,.955)*(gate?mix(vec3(.5,.52,.55),vec3(.94+.12*slowWear.g),smoothstep(0.,.95,veil)):vec3(1.)),buried); g.tilt=mix(g.tilt,laid.tilt,buried); groundSun=mix(1.,laid.sun,buried);
            }
            // Rails worn bright on top, and the dark slot beside them.
            g.colour=mix(g.colour,vec3(.128,.129,.13)*(gate?2.1:1.)*(.7+.6*midWear.g),way.x);
            g.colour=mix(g.colour,vec3(.07,.065,.058),way.y);
            g.tilt*=1.-way.x; groundRough=mix(.96,.72,way.x); paved=1.;
          } else if(paved>.5){
            ${deck ? 'if(walk) g=hexGround(p,dx,dy,ASPHALT);' : ''}
            ${
              deck
                ? `if(walk){
            g.colour=mix(vec3(.335,.316,.284),g.colour,.55)*1.12; g.tilt*=.6;
            g.colour=mix(g.colour,vec3(.36,.327,.276),.34*smoothstep(.45,.95,drift));
            groundRough=.86;
            // Shoes bring dust and grit from the roads at both ends. It lies in
            // patches, thickest along the edges (A45530).
            float strewn_=.75*smoothstep(.46,.74,.55*drift+.45*midWear.b);
            if(strewn_>.02){
              float lies_=strewn_*smoothstep(.1,.75,laid.loose+.5*midWear.r);
              g.colour=mix(g.colour,laid.colour*vec3(1.04,1.01,.97),lies_); g.tilt=mix(g.tilt,laid.tilt,lies_); groundSun=mix(1.,laid.sun,lies_);
            }
            } else {`
                : '{'
            }
            // Roads lay a shade darker than the walks beside them: 0.92 of
            // their tone in the vertical air photograph of 24 May 1925. North of the river the
            // square is as pale as its walks (A45534).
            g.colour=laid.colour*(1.-.07*smoothstep(70.,110.,surfacePoint.z))*(.94+.12*slowWear.g); g.tilt=laid.tilt; g.height=1.; groundSun=laid.sun;
            // The north square was rolled gravel, pale and speckled (A45534).
            ${
              bank
                ? `float rolled=(1.-smoothstep(-92.,-74.,surfacePoint.z+7.*(midWear.b-.5)))*smoothstep(-163.,-149.,surfacePoint.z+7.*(midWear.b-.5));
            // The warm, pale stone of the square lies in the same dust.
            g.colour*=mix(vec3(1.),vec3(1.1,1.045,.955),rolled);`
                : ''
            }
            ${
              bank
                ? `// Only roads have them, not the promenades south of the basin.
            // The noise is as long as it is wide: stretched north to south, it cut
            // the lines round the basin into short combs. They wander in long
            // waves: fine noise made them wriggle like the veins of marble.
            vec4 along=texture2D(wearMap,mat2(.82,.57,-.57,.82)*surfacePoint.xz*.021+.17);
            along.rb=.5+.5*sin(surfacePoint.xz*mat2(.113,.071,-.093,.157)+.8*sin(surfacePoint.zx*.049));
            // A line that runs away from the eye stays as wide as it is across, so only that counts.
            float wheels=wheelLines(-zone.x,along,min(length(fwidth(surfacePoint.xz)),.01+1.5*fwidth(zone.x)));
            float south_=smoothstep(70.,110.,surfacePoint.z);
            g.colour*=1.-(.14+.06*south_)*wheels*(.4+1.2*laid.loose);
            // Round the southern garden traffic runs north to south on every side.
            bool east=abs(surfacePoint.x)>14.&&surfacePoint.z<200.;
            float turn_=surfacePoint.z<200.?smoothstep(.3,2.5,abs(abs(surfacePoint.x)-14.)):1.;
            vec2 sx=dFdx(surfacePoint.xz), sy=dFdy(surfacePoint.xz);
            if(east){ sx=vec2(sx.y+.1*sx.x,sx.x); sy=vec2(sy.y+.1*sy.x,sy.x); }
            float tracks=turn_*tyreTracks(east?vec2(surfacePoint.z+.1*surfacePoint.x,surfacePoint.x):surfacePoint.xz,sx,sy);
            g.colour*=1.+.21*(1.3-laid.loose)*tracks;
            // Tyres press a few millimetres into the dust, so one lip of a track
            // is lit and the other shaded (753).
            float rut=wheels+.8*tracks, det=dx.x*dy.y-dx.y*dy.x;
            vec2 across=vec2(dFdx(rut),dFdy(rut));
            vec2 slope=vec2(across.x*dy.y-across.y*dx.y,across.y*dx.x-across.x*dy.x)/(abs(det)<1e-9?1e-9:det);
            g.tilt+=clamp(.007*slope,-.35,.35)*(1.-smoothstep(.012,.05,length(dx)+length(dy)));
            // Behind the main gate the road was tarred, half as pale as the
            // pavements (A46137S, A-144_0025).
            g.colour*=mix(vec3(1.),vec3(.61,.625,.65),tar_);`
                : ''
            }
            ${
              deck
                ? `// Dark, dusty streaks along the traffic on the bridge: close together beside
            // the gutter, single ones farther out (A47154).
            vec2 run_=vec2(surfacePoint.x*.41,surfacePoint.z*.034);
            float streak=.62*texture2D(wearMap,run_+.11).b+.38*texture2D(wearMap,run_*vec2(.37,.61)+.47).b;
            float beside=(1.-smoothstep(.15,1.7,${gutterX.toFixed(4)}-abs(surfacePoint.x)));
            g.colour*=1.05-.17*beside*smoothstep(.4,.72,streak)-.1*smoothstep(.5,.8,streak)+.05*(1.-smoothstep(.25,.5,streak));
            // Wheels ground the stones to dust in the lanes. In the air photograph of 24 May 1925 the
            // road here is less than half as bright as the southern avenue. We go part of the way.
            g.colour*=vec3(.86,.865,.87);`
                : ''
            }
            groundRough=.94;
            }
          } else {
${soil}
          }`
        }
        ${
          bank || deck
            ? `
          float kerbside=${bank ? 'kerbFoot(surfacePoint.xz,zone.x)' : `abs(surfacePoint.x)-${gutterX.toFixed(4)}`};
          float channel=paved*smoothstep(-.75,-.1,kerbside);
          ${deck ? 'if(walk) channel=0.;' : ''}
          // Dust and dirt gather against the kerb, in a line of uneven width with
          // loose grit in it.
          if(channel>0.){
            vec4 swept=texture2D(wearMap,surfacePoint.xz*.43+.31), grit=texture2D(wearMap,surfacePoint.xz*3.7);
            // Along the southern avenue the strip is broader (A45504S, A46213S).
            float wide=${deck ? '.14+.34*swept.b' : '.08+.26*swept.b'}${bank ? '+smoothstep(205.,225.,surfacePoint.z)*(.1+.42*swept.g)' : ''};
            float dirt=1.-smoothstep(.3*wide,wide,-kerbside+.12*(grit.b-.5));
            g.colour*=1.-.12*channel;
            g.colour=mix(g.colour,vec3(.25,.225,.185)*(.7+.6*grit.g),dirt*(.35+.4*swept.g${bank ? '+.15*smoothstep(205.,225.,surfacePoint.z)' : '+.12'})*paved);
          }`
            : ''
        }
        // It has not rained for days (Simon, 22 December), so nothing is damp.
        // Fine relief fades with the filtered normal. Retain its mean shade.
        groundCavity=mix(1.,.62+.38*smoothstep(0.,.5,g.height),${edge || border ? '.4' : 'close'});
        // Tyre-width variation is lost far away. Broad tone holds the ground together.
        g.colour*=.9+.2*slowWear.b;
        groundTilt=vec3(g.tilt.x,0.,g.tilt.y);
        if(upright) groundTilt=vec3(g.tilt.x*.7,g.tilt.y,g.tilt.x*.7);
        diffuseColor.rgb=g.colour;
        if(WORN>0.&&!upright&&zone.y>.05&&paved<.5){
          // A garden path is raked once and then trodden: brown earth where the stones were
          // kicked away, pale drifts of them beside it, crumbs, twigs and bits of leaf (A45409S).
          vec2 q=surfacePoint.xz;
          float w1=texture2D(wearMap,q*.31+.17).b,w2=texture2D(wearMap,q.yx*.93+.53).b,w3=texture2D(wearMap,q*.071+.3).b,w4=texture2D(wearMap,q*3.9).g;
          float lie=.38*w1+.30*w2+.32*w3-.5+.10*(w4-.5);
          float bare=smoothstep(-.16,.30,lie+.34*(w4-.5)+.16*(texture2D(wearMap,q.yx*1.9+.2).g-.5)),drift1=smoothstep(.03,.15,-lie);
          float lum=dot(diffuseColor.rgb,vec3(.33));
          diffuseColor.rgb*=clamp(1.+WORN*.4*(lum/.5-1.),.4,1.12);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.545,.485),clamp(WORN*.55*bare,0.,1.));
          diffuseColor.rgb*=(1.+.05*min(WORN,2.)*drift1)*mix(vec3(1.),vec3(.84,.83,.84),min(WORN,2.)*.5);
          // Soil washed and swept from the bed lies along its kerb.
          vec2 bed_=mat2(${Math.cos((origin.bearing * Math.PI) / 180).toFixed(5)},-${Math.sin((origin.bearing * Math.PI) / 180).toFixed(5)},${Math.sin((origin.bearing * Math.PI) / 180).toFixed(5)},${Math.cos((origin.bearing * Math.PI) / 180).toFixed(5)})*(q-vec2(${origin.x},${origin.z}));
          vec2 past_=max(max(vec2(${parterre.left},${parterre.back})-bed_,bed_-vec2(${parterre.right},${parterre.front})),0.);
          float rim_=1.-smoothstep(.0,.10+.7*w2*w2+.25*(w4-.5),length(past_)-.03);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.135,.095)*(.7+.6*w4),clamp(WORN*.45*rim_,0.,.92));
          float seen_=1.-smoothstep(.006,.03,length(fwidth(q)));
          for(int k=0;k<2;k++){
            vec2 g_=q*(k==0?5.3:9.7)+float(k)*7.3,id_=floor(g_),in_=fract(g_)-.5;
            vec4 roll=fract(sin(vec4(dot(id_,vec2(127.1,311.7)),dot(id_,vec2(269.5,183.3)),dot(id_,vec2(419.2,371.9)),dot(id_,vec2(71.7,157.3))))*43758.5453);
            vec2 way=vec2(cos(roll.x*6.3),sin(roll.x*6.3));in_-=.5*(roll.yz-.5);
            vec2 o_=vec2(dot(in_,way),dot(in_,vec2(-way.y,way.x)));
            float bit=(1.-smoothstep(.7,1.,length(o_/vec2(.12+.14*roll.y,.035+.05*roll.z))))*step(1.-.11*min(WORN,3.)*(.5+bare),roll.w);
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.075,.05),vec3(.24,.17,.09),roll.y),.8*bit*seen_);
          }
        }
        // The street of the village was a dry, warm grey, like its walls, with broad soft stains. Fresh in
        // July it was as light as gravel elsewhere and darker than any wall (A45617), by September
        // trodden to half of that (A47987S, A47996S).
        diffuseColor.rgb*=mix(vec3(1.),vec3(.63,.6,.545)*(1.06-.24*smoothstep(.42,.72,.6*slowWear.g+.4*midWear.b)),village);
        // Past the inn two wheels had pressed a cart's track into it, pale and firm, 1.5 m apart, with darker
        // loose gravel beside them (A45441, its lines sent through the camera).
        if(village>0.&&p.x>-426.&&p.x<-390.){
          float bend_=min(p.x+401.,0.),mid_=p.y+62.9+.0028*bend_*bend_+.12*(slowWear.r-.5),near_=smoothstep(-426.,-418.,p.x)*(1.-smoothstep(-397.,-390.,p.x));
          float wheel_=(1.-smoothstep(.03,.1,abs(abs(mid_)-.74)+.09*(midWear.b-.5)))*smoothstep(.25,.6,midWear.r+.3*slowWear.g);
          diffuseColor.rgb*=1.+near_*(.42*wheel_-.2*(1.-wheel_)*(1.-smoothstep(1.1,2.6,abs(mid_)+1.6*(midWear.g-.5))));
        }
        // The walks round the court were paler than its stones, and greyer than the paths (A45561S).
        ${bank ? 'if(!upright&&sett<=.5&&paved<.5&&surfacePoint.z>470.&&abs(surfacePoint.x)<90.) diffuseColor.rgb*=vec3(1.04,1.07,1.12);' : ''}
        ${edge ? '' : 'diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.715,.59)*(.88+.24*midWear.g),max(brown_,.4*aviary_))*mix(vec3(1.),vec3(1.12,1.18,1.2),nivet_);'}
        ${bank ? 'if(upright) diffuseColor.rgb*=vec3(1.25,1.2,1.1);' : ''}
        // Soil under the trees on the low quay west of the bridge, browner than gravel and
        // worn paler where feet and carts went (westPlatform in landscape.ts).
        vec3 soil_=mix(vec3(.5,.39,.27),vec3(.74,.62,.47),smoothstep(.3,.7,.6*slowWear.b+.4*midWear.g));
        if(!upright&&surfacePoint.y<-5.5&&surfacePoint.x<-66.&&surfacePoint.x>-222.&&surfacePoint.z<0.)
          diffuseColor.rgb*=soil_;
        // Across the river the path is pale. The earth thrown up along the poster fence and the slope
        // behind it, up to the wall of the street, are browner (A45420S).
        if(!upright&&surfacePoint.y<-4.&&surfacePoint.x<-40.&&surfacePoint.x>-178.&&surfacePoint.z>56.){
          vec2 shore_=vec2(surfacePoint.x-.1*(surfacePoint.z-56.),surfacePoint.z-56.+.1*surfacePoint.x)*.99504;
          float planted_=smoothstep(-104.,-102.,shore_.x)*(1.-smoothstep(-67.,-65.,shore_.x));
          diffuseColor.rgb*=mix(vec3(1.),soil_,smoothstep(-.35,.35,shore_.y-mix(12.8,7.3,planted_)+1.2*(midWear.g-.5)));
        }
      `,
        )
        .replace('#include <color_fragment>', bank ? '' : '#include <color_fragment>')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(groundRough,.05,1.);')
        .replace(
          '#include <normal_fragment_maps>',
          `
        {
          vec3 up=normalize((vec4(normal,0.)*viewMatrix).xyz);
          normal=normalize((viewMatrix*vec4(up+groundTilt*${edge ? '.7' : '.95'},0.)).xyz);
        }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        reflectedLight.directDiffuse*=groundSun;
        reflectedLight.directSpecular*=groundSun;
        reflectedLight.indirectDiffuse*=groundCavity;
        reflectedLight.indirectSpecular*=groundCavity;`,
        )
  }
  return mat
}
