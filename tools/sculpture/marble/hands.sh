cd /home/user/w/f;P=/home/user/ml/bin/python;export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
F='grep -v -i -E warp|cuda|devices|"cpu|kernel|cache'
for k in ${1:-R L}; do $P hands.py $k 2>&1 | $F & done; wait
$P -c "
import numpy as np
a=np.load('h/handR.npz');b=np.load('h/handL.npz');v=a['v'].copy();m=b['m']>.5;v[m]=b['v'][m];np.savez('h/hands.npz',v=v,f=a['f'])"
$P cam.py /tmp/q1.jpg 620,660,800,840 5 h/hands.npz h/child.npz & $P cam.py /tmp/q2.jpg 880,680,1060,880 5 h/hands.npz h/child.npz;wait;$P -c "
import cv2,numpy as np
a=cv2.imread('/tmp/q1.jpg');b=cv2.imread('/tmp/q2.jpg');b=b[:a.shape[0]];cv2.imwrite('/tmp/q.jpg',cv2.resize(np.vstack([a,b]),None,fx=.7,fy=.7))"

cd ../pr; $P shot.py ../f/h/hands.npz /tmp/qs1.jpg -.255,-.18,.36,60,10,.24 -.255,-.18,.36,-30,5,.24 -.255,-.18,.36,-100,10,.24 >/dev/null & cd /home/user/w/pr; $P -c "
import numpy as np
a=np.load('../f/h/hands.npz');b=np.load('../f/h/child.npz');np.savez('/tmp/hc.npz',v=np.vstack([a['v'],b['v']]),f=np.vstack([a['f'],b['f']+len(a['v'])]))";$P shot.py /tmp/hc.npz /tmp/qs2.jpg .13,-.22,.38,60,5,.24 .13,-.22,.38,-60,5,.24 .13,-.22,.38,150,10,.24 -.255,-.2,.4,60,10,.24 -.255,-.2,.4,-60,15,.24 -.255,-.2,.4,-120,10,.24 >/dev/null;wait
