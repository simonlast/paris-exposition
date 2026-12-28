P=/home/user/ml/bin/python
$P feathers.py o/q3.npz o/q5.npz
$P deep.py o/q5.npz o/q4.npz a 2.5 130 690 296 900 2 7; for a in "5 185 895 345 1040 1.5 7" "5 292 745 330 895 2.2 9" "4 262 655 348 700 2.4 9"; do $P deep.py o/q4.npz o/q4.npz a $a; done
$P look.py o/q4.npz /tmp/a1.jpg a 100 610 360 960 -.5 .9 .3; ASP=.6 $P round.py o/q4.npz /tmp/b.jpg 1.5 1.7 135 225 270
$P -c "
import cv2,numpy as np
a=cv2.imread('/tmp/a1.jpg');b=cv2.imread('/tmp/b.jpg');s=a.shape[0]/b.shape[0];cv2.imwrite('/tmp/s.jpg',np.hstack([a,cv2.resize(b,None,fx=s,fy=s)]))"
