import sys, glob
from PIL import Image
fs = sorted(glob.glob(sys.argv[1] + '/*.jpg')); c = int(sys.argv[3]); w = 1800 // c; h = w * 16 // 9
o = Image.new('RGB', (c * w, -(-len(fs) // c) * h))
for i, f in enumerate(fs): o.paste(Image.open(f).resize((w, h)), ((i % c) * w, (i // c) * h))
o.save(sys.argv[2])
