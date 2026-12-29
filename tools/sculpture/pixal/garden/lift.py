"""lift.py name... : the narrow gap between body and cloth reads as shaded stone in A47983, not as a black line. Lifts the darkest of the packed shade maps (run once after packing)"""
import sys,cv2,numpy as np
for n in sys.argv[1:]:
    p=f'public/sculpture/{n}-shade.webp';s=cv2.imread(p,-1).astype(float)/255
    if s.min()>.3:print(n,'lifted already');continue
    cv2.imwrite(p,((.40+.60*s)*255).round().astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,92]);print(n,round(s.min(),2))
