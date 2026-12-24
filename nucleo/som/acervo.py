"""Acervo: fichas dos sons (som/acervo.json), leitura em 48 kHz e medidas (ataque, cauda, pico, energia)."""
import hashlib, json, os, subprocess
from pathlib import Path
import numpy as np
from .tempo import SR

LICENCAS_OK = {'CC0-1.0', 'proprio', 'Mixkit-SFX-Free', 'Mixkit-Music-Free'}
FICHA = ('asset_id', 'arquivo', 'sha256', 'familia', 'acoes', 'licenca', 'origem', 'uso_comercial', 'redistribuivel', 'ataque_s', 'duracao_s')


def sha(f):
    h = hashlib.sha256()
    with open(f, 'rb') as a:
        for b in iter(lambda: a.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


def abrir(f, sr=SR):
    """Qualquer áudio → float32 estéreo a 48 kHz (o original não é tocado)."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-map', '0:a:0', '-c:a', 'pcm_f32le', '-ar', str(sr), '-f', 'wav', '-'], capture_output=True); b = r.stdout
    if r.returncode or len(b) < 60: raise ValueError(f'não consegui ler o som {f}: {r.stderr.decode()[-200:]}')
    n = int.from_bytes(b[22:24], 'little'); k = b.index(b'data', 36) + 8; x = np.frombuffer(b[k:k + (len(b) - k) // (4 * n) * 4 * n], np.float32).reshape(-1, n)
    return np.repeat(x, 2, 1) if n == 1 else x[:, :2].copy()        # mono vira dois lados iguais SEM perder 3 dB (o -ac 2 do ffmpeg perderia)


def envelope(x, ms=3):
    m = (x.astype(np.float64) ** 2).mean(1) if x.ndim > 1 else x.astype(np.float64) ** 2
    n = max(1, int(SR * ms / 1000)); c = np.cumsum(np.concatenate([[0], m]))
    i = np.arange(len(m)); return np.sqrt(np.maximum(0, (c[np.minimum(i + n, len(m))] - c[i]) / n))


def medir(x):
    """ataque = 1º ponto a -12 dB do máximo (é ele que se prende ao contato); inicio = 1º ponto a -40 dB; cauda = até -40 dB."""
    e = envelope(x); mx = e.max() if len(e) else 0
    if mx < 1e-5: return None
    acima = np.flatnonzero(e >= mx * .01); w = envelope(x, 80)
    return dict(ataque_s=round(float(np.argmax(e >= mx * .25)) / SR, 4), inicio_s=round(float(acima[0]) / SR, 4), fim_s=round(float(acima[-1]) / SR, 4), duracao_s=round(len(x) / SR, 4),
                pico_db=round(float(20 * np.log10(np.abs(x).max() + 1e-12)), 2), energia_db=round(float(20 * np.log10(w.max() + 1e-12)), 2))


def problemas(a):
    """Por que esta ficha não pode ser usada (vazio = pode)."""
    er = [f'falta {k}' for k in FICHA if k not in a]
    if a.get('licenca') not in LICENCAS_OK: er.append(f'licença "{a.get("licenca")}" não verificada')
    if a.get('uso_comercial') is not True: er.append('uso comercial não confirmado')
    if a.get('licenca') != 'proprio' and not (a.get('licenca_url') and a.get('pagina')): er.append('sem prova de origem (licenca_url e pagina)')
    return er


class Acervo:
    def __init__(self, raiz, publico=False):
        self.raiz = raiz; f = os.path.join(raiz, 'som', 'acervo.json')
        if not os.path.exists(f): raise FileNotFoundError(f'{f} não existe: rode acervo/catalogo.py --fabrica <canal> no sfx-central')
        try: self.fichas = json.loads(Path(f).read_text(encoding='utf-8'))['sons']
        except (json.JSONDecodeError, KeyError, TypeError) as e: raise ValueError(f'{f} está quebrado ({type(e).__name__}): gere de novo com acervo/catalogo.py --fabrica <canal>')
        self.recusados = {}; self.ok = []; ids = set()
        for a in self.fichas:
            er = problemas(a)
            if a.get('asset_id') in ids: er.append('asset_id repetido')
            if publico and not a.get('redistribuivel'): er.append('arquivo bruto não pode ficar em repositório público')
            ids.add(a.get('asset_id')); (self.recusados.__setitem__(a.get('asset_id'), er) if er else self.ok.append(a))
        self.por_id = {a['asset_id']: a for a in self.ok}; self._m = {}

    def caminho(self, a): return os.path.join(self.raiz, a['arquivo'])

    def onda(self, a):
        k = a['asset_id']
        if k not in self._m:
            f = self.caminho(a)
            if not os.path.exists(f): raise FileNotFoundError(f'som {k} sem arquivo: {f}')
            if sha(f) != a['sha256']: raise ValueError(f'som {k}: o arquivo mudou desde a ficha ({f}). Gere o acervo de novo antes de mixar')
            self._m[k] = abrir(f)
        return self._m[k]
