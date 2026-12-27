# her body after touch.py (o/f7-her.npz) and his (o/f6-him.npz) -> the whole bronze, about a minute
cd "$(dirname "$0")"; P=${PY:-/home/user/ml/bin/python}; A=${ANNY:-/tmp/af}
[ -z "$SKIP" ] && { $P seat.py o/f7-her.npz $A/seat.npz o/f8-seat.npz thighs && $P touch.py o/f8-seat.npz o/f8-t.npz last; } | tail -1
$P chest.py o/f8-t.npz $A/chest.npz o/f9-c.npz | tail -1 && $P face.py o/f9-c.npz $A/head.npz o/f9-f.npz | tail -1 && $P hair.py o/f9-f.npz o/f9-h.npz .0036 | tail -1
$P hand.py o/f9-h.npz o/f8-him.npz $A/hand.npz o/f9-0.npz | tail -1 && $P touch.py o/f9-0.npz o/f9-her.npz hand | tail -1
$P himarm.py o/f8-him.npz $A/hand.npz o/f9-him.npz o/f9-her.npz | tail -1 && $P lhand.py o/f9-her.npz $A/hand.npz o/f10-her.npz | tail -1
$P ground.py o/f10-her.npz o/f9-him.npz o/g10.npz | tail -2
