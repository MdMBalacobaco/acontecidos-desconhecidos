"""Capa do YouTube (2560×1440) sobre out/fundo.png: nome em Luckiest Guy branco/amarelo, igual às legendas, dentro da faixa segura (1546×423).
Uso: python3 capa.py → out/capa_youtube.jpg (< 6 MB), out/perfil_800.png e as prévias."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
os.chdir(os.path.dirname(os.path.abspath(__file__))); FONT = '../../kit/fonts/LuckiestGuy.ttf'
bg = Image.open('out/fundo.png').convert('RGB'); W, H = bg.size; SAFE = ((W - 1546) // 2, (H - 423) // 2, (W + 1546) // 2, (H + 423) // 2)
sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).ellipse((W // 2 - 560, H // 2 - 230, W // 2 + 560, H // 2 + 230), fill=135); bg = Image.composite(Image.new('RGB', (W, H), (10, 10, 36)), bg, sh.filter(ImageFilter.GaussianBlur(80)))
d = ImageDraw.Draw(bg)
def linha(t, y, larg, cor, maxi=220):
    n = maxi
    while d.textlength(t, font=ImageFont.truetype(FONT, n)) > larg: n -= 2
    f = ImageFont.truetype(FONT, n); s = max(6, round(n * .085)); d.text((W // 2 + 5, y + 9), t, font=f, fill=(8, 6, 20), anchor='mm', stroke_width=s, stroke_fill=(8, 6, 20)); d.text((W // 2, y), t, font=f, fill=cor, anchor='mm', stroke_width=s, stroke_fill=(0, 0, 0)); return n
c = H // 2; print(linha('ACONTECIDOS', c - 104, 800, (255, 255, 255)), linha('DESCONHECIDOS', c + 36, 900, (255, 216, 74)), linha('HISTÓRIAS QUE PARECEM INVENTADAS', c + 150, 830, (255, 255, 255), 58))
bg.save('out/capa_youtube.jpg', quality=93, subsampling=0); print(round(os.path.getsize('out/capa_youtube.jpg') / 1e6, 2), 'MB', bg.size)
p = Image.open('out/perfil_1600.png').convert('RGB'); p.resize((800, 800), 1).save('out/perfil_800.png')
def bola(n): m = Image.new('L', (n * 4, n * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill=255); return p.resize((n, n), 1), m.resize((n, n), 1)
# prévia: computador (faixa 2560×423), celular (1546×423) e o círculo em vários tamanhos
V = Image.new('RGB', (1600, 1010), (250, 250, 250)); V.paste(bg.crop((0, (H - 423) // 2, W, (H + 423) // 2)).resize((1560, 258), 1), (20, 20)); V.paste(bg.crop(SAFE).resize((900, 246), 1), (20, 300)); x = 20
for n in (420, 176, 98, 48, 32): V.paste(*(lambda b: (b[0], (x, 570), b[1]))(bola(n))); x += n + 40
V.save('out/previa.png')
