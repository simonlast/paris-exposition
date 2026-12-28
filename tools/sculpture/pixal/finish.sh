# her body after touch.py (o/f7-her.npz) and his (o/f6-him.npz) -> the whole bronze, about six minutes
cd "$(dirname "$0")"; P=${PY:-/home/user/ml/bin/python}; A=${ANNY:-/tmp/af}; set -e -o pipefail
[ -z "$SKIP" ] && { $P seat.py o/f7-her.npz $A/seat.npz o/f8-seat.npz thighs | tail -1; $P touch.py o/f8-seat.npz o/f8-t.npz last | tail -1; }
$P torso.py o/f8-t.npz $A/chest0.npz o/f9-c.npz | tail -1; $P face.py o/f9-c.npz $A/head.npz o/f9-f.npz | tail -1; cp o/f9-f.npz o/f9-h.npz
$P himarm.py o/f8-him.npz $A/hand.npz o/f9-him.npz o/f9-h.npz | tail -1; $P himleg.py o/f9-him.npz $A/leg.npz o/f9-him2.npz | tail -1
$P hand.py o/f9-h.npz o/f9-him2.npz $A/hand.npz o/f9-0.npz | tail -1; $P wrist.py o/f9-h.npz o/handonly.npz o/f9-0.npz o/f9-w.npz | tail -1
$P lhand.py o/f9-w.npz $A/hand.npz o/f10-her.npz | tail -1
$P shins.py o/f10-her.npz o/f11-her.npz | tail -1; $P frontfoot.py o/f11-her.npz $A/legA.npz o/f11b-her.npz | tail -1
$P pits.py o/f9-him2.npz o/f9-him4.npz | tail -1; $P pits.py o/f11b-her.npz o/f12-her.npz | tail -1; $P even.py o/f12-her.npz o/f12b-her.npz | tail -1
$P fair.py o/f12b-her.npz o/f13a-her.npz her | tail -1; $P hair.py o/f13a-her.npz o/f13-her.npz .0032 | tail -1; # her strands are cut last, into the calm skin
 $P fair.py o/f9-him4.npz o/f13-him.npz him | tail -1
$P ground.py o/f13-her.npz o/f13-him.npz ${OUT:-o/g13.npz} | tail -2
