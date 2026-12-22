set -e
cd /home/user/w/m; P=/home/user/ml/bin/python
$P group.py Dg.npz al-D.json Cs2.npz al-D.json G2.npz 3 -.1 | tail -1
$P arm.py -.056,.006,.052; $P skull.py|tail -1; $P asm.py $1 $2 -.429|tail -2
