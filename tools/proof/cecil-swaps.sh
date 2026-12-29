# The Cecil letters and the bridge windows with a mend tried in the live script (blank surfaces, 29 December).
node tools/proof/sideways.mjs --only=cecil,windows --out=.test/sideways-swap1 \
  '--swap=float thick=1.5*abs(last.z-first.z)/many,before=0.=>float thick=.1*abs(last.z-first.z)/many,before=0.' \
  '--swap=if(p.z-deep(p.xy)<thick)=>if(p.z-deep(p.xy)<thick+.05*abs(last.z-p.z))' "$@"
