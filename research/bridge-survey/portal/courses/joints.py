"""Light and dark behaviour of the vertical joints. Pass the full 751 or 751-stone.png."""
import sys
import numpy as np
from PIL import Image

# Lower and upper outlier courses are reported separately. Each record
# has k increasing from the lowest boss, then two x,y pairs at 10/14
# and 4/14 of the model course. Samples stay frozen on the native image.
PICKS = [
    (10, 6789,3245, 6791,3285),
    (10, 6978,3253, 6980,3294),
    ( 9, 6896,3350, 6898,3399),
    ( 8, 6809,3458, 6810,3507),
    ( 8, 7000,3472, 7002,3522),
    ( 7, 6906,3580, 6908,3630),
    ( 6, 6817,3686, 6819,3734),
    ( 6, 7011,3706, 7013,3756),
    ( 5, 6916,3811, 6918,3860),
    ( 4, 6825,3912, 6827,3961),
    ( 4, 7016,3939, 7018,3989),
    ( 3, 6933,4042, 6935,4092),
    ( 2, 6830,4139, 6832,4187),
    ( 2, 7024,4173, 7026,4223),
    ( 1, 6935,4271, 6937,4321),
    ( 0, 6839,4365, 6841,4414),
    ( 0, 7015,4402, 7017,4452),
]

def measure(file):
    src = Image.open(file)
    if src.size == (8470,6167):
        src = src.crop((6520,2960,8470,5000))
    if src.size == (1950,2040):
        src = src.resize((975,1020),Image.Resampling.LANCZOS)
    if src.size != (975,1020):
        raise ValueError(f'Expected full plate or matching 751-stone crop. Got {src.size}.')
    a = np.array(src.convert('L'),float)

    def contrast(x,y):
        i,j = (x-6520)//2,(y-2960)//2
        band = a[j-3:j+4,i-9:i+10]
        centre = band[:,8:11].mean(axis=1)
        edges = (band[:,:4]+band[:,-4:]).mean(axis=1)/2
        return np.median(centre-edges)
    return np.array([(contrast(x,y),contrast(u,v)) for _,x,y,u,v in PICKS])

def main(args):
    ref = measure(args[0])[2:-2]
    for file in args:
        samples = measure(file)
        central = samples[2:-2]
        print(file)
        print('median upper and lower',np.median(central,axis=0).round(1),
              'MAE vs first', np.round(np.abs(central-ref).mean(axis=0),1))
        print('course 10 then course 0', samples[[0,1,-2,-1]].round(1).tolist())
        print('course 9 to 1',central.round(1).tolist())

if __name__ == '__main__':
    main(sys.argv[1:])
