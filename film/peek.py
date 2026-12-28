"""Contact sheet of the cut with its titles. python film/peek.py <work dir> <out.png> <columns> <width> <frame numbers...>"""
import sys
from PIL import Image
S, out, c, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); ns = list(map(int, sys.argv[5:])); h = w * 16 // 9
o = Image.new('RGB', (c * w, -(-len(ns) // c) * h))
for i, n in enumerate(ns):
    a = Image.open(f'{S}/cut/{n:05d}.jpg').convert('RGB'); m = Image.open(f'{S}/titles/{n:05d}.png'); a.paste(m, (0, 0), m); o.paste(a.resize((w, h)), (i % c * w, i // c * h))
o.save(out)
