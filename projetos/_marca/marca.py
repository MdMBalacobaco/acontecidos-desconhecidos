"""Compõe o banner do canal (2560x1440) sobre o fundo renderizado: nome em Luckiest Guy branco/amarelo com contorno
preto grosso (igual às legendas) + frase de apoio, tudo dentro da faixa segura do YouTube (1546x423 no centro).
Uso: python3 marca.py  → out/banner_acontecidos_desconhecidos.png (+ prévias de TV/desktop/celular)"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, '..', '..', 'kit', 'fonts', 'LuckiestGuy.ttf')
bg = Image.open(os.path.join(HERE, 'out', 'banner_fundo.png')).convert('RGB'); W, H = bg.size
SAFE = ((W - 1546) // 2, (H - 423) // 2, (W + 1546) // 2, (H + 423) // 2)
# leve escurecimento oval atrás do texto (legibilidade sem caixa dura)
sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).ellipse((W // 2 - 640, H // 2 - 250, W // 2 + 640, H // 2 + 250), fill=150)
sh = sh.filter(ImageFilter.GaussianBlur(90)); dark = Image.new('RGB', (W, H), (14, 10, 30)); bg = Image.composite(dark, bg, sh)
d = ImageDraw.Draw(bg)
def fit(text, size, maxw):
    while True:
        f = ImageFont.truetype(FONT, size)
        if d.textlength(text, font=f) <= maxw or size < 20: return f
        size -= 4
def line(text, y, size, fill, maxw=1130, stroke=None):
    f = fit(text, size, maxw); stroke = stroke or max(6, int(f.size * 0.09))
    d.text((W // 2 + 6, y + 8), text, font=f, fill=(10, 8, 20), anchor='mm', stroke_width=stroke, stroke_fill=(10, 8, 20))   # sombra
    d.text((W // 2, y), text, font=f, fill=fill, anchor='mm', stroke_width=stroke, stroke_fill=(0, 0, 0))
cy = H // 2
line('ACONTECIDOS', cy - 105, 150, (255, 255, 255))
line('DESCONHECIDOS', cy + 45, 150, (255, 216, 74))
line('HISTÓRIAS REAIS QUE PARECEM INVENTADAS', cy + 160, 50, (255, 255, 255), maxw=1000)
out = os.path.join(HERE, 'out', 'banner_acontecidos_desconhecidos.png'); bg.save(out)
# prévias: TV (inteiro), desktop (2560x423), celular (1546x423)
pv = bg.copy(); g = ImageDraw.Draw(pv)
g.rectangle(SAFE, outline=(255, 60, 60), width=5); g.rectangle((0, (H - 423) // 2, W, (H + 423) // 2), outline=(60, 200, 255), width=5)
pv.resize((1280, 720)).save(os.path.join(HERE, 'out', 'banner_preview.png'))
bg.crop(SAFE).save(os.path.join(HERE, 'out', 'banner_preview_celular.png'))
print(out, bg.size)
