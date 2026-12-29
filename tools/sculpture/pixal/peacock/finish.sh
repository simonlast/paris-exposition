P=/home/user/ml/bin/python
$P calm.py o/q3.npz o/r0.npz && $P stone.py o/r0.npz o/s0.npz && $P plumes.py o/s0.npz o/s4.npz
$P look.py o/s4.npz /tmp/a1.jpg a 100 610 360 960 -.5 .9 .3; ASP=.6 $P round.py o/s4.npz /tmp/b.jpg 1.5 1.7 135 225 270
