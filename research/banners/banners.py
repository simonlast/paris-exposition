from pathlib import Path
import pymupdf
from PIL import Image
data = Path(__file__).with_name('banners.svg').read_bytes()
with pymupdf.open(stream=data, filetype='svg') as doc:
    pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(3,3))
    image = Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
image.resize((832,320), Image.Resampling.LANCZOS).save(Path(__file__).resolve().parents[2] / 'src' / 'banner.webp',quality=95)
