"""Folha de contato: python3 sheet.py <pasta_quadros> <saida.jpg> [colunas]"""
import sys, os, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob(os.path.join(sys.argv[1], 'f*.jpg'))); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
th_w = 270; ims = [Image.open(f) for f in fs]; th_h = int(th_w * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (cols * th_w, rows * (th_h + 22)), (20, 20, 24)); d = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * th_w, (i // cols) * (th_h + 22); S.paste(im.resize((th_w, th_h)), (x, y + 22)); d.text((x + 6, y + 4), os.path.basename(f)[1:-4], fill=(255, 255, 255))
S.save(sys.argv[2], quality=88); print(sys.argv[2], len(ims), 'quadros')
