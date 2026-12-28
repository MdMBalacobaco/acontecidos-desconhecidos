"""Relógio provisório: tempos estimados de cada palavra antes de existir a voz, para montar cena, legenda e som.
Uso: python3 tools/relogio_provisorio.py projetos/<ep> [--silaba 0.158]
Lê o voz.json do projeto (fala + pause_after + pausa_s) e escreve work/words.json e work/phrases.json no mesmo formato da voz real, com "provisorio": true.
Ritmo medido nas vozes do EP29 ao EP32 (0,19 a 0,21 s por sílaba, já com as pausas). NÃO serve para o vídeo final: quando a voz chega, relogio_para_timing.py substitui os dois arquivos."""
import json, os, re, sys
V = 'aeiouáéíóúâêôãõàü'; FPS = 30
PAUSA = {',': .10, ':': .22, ';': .16, '.': .26, '?': .30, '!': .28, '…': .35}
silabas = lambda w: max(1, len(re.findall(f'[{V}]+', w.lower())))
def main():
    pr = sys.argv[1]; s = float(sys.argv[sys.argv.index('--silaba') + 1]) if '--silaba' in sys.argv else .158
    d = json.load(open(os.path.join(pr, 'voz.json'), encoding='utf-8')); t = .06; W = []; F = []
    for b in d['beats']:
        i0 = len(W); a = t
        for w in b['spoken_text'].split():
            dur = .05 + s * silabas(w) * (1 + .012 * max(0, len(w) - 2 * silabas(w))); W.append({'w': w, 'start': round(t, 3), 'end': round(t + dur, 3), 'f': round(t * FPS)}); t += dur + PAUSA.get(w[-1], 0)
        t += {'curta': .22, 'longa': .5}.get(b.get('pause_after'), 0); F.append({'text': b['spoken_text'], 'start': round(a, 3), 'end': W[-1]['end'], 'f0': round(a * FPS), 'f1': round(W[-1]['end'] * FPS), 'stop': round(t, 3)})
    n = round((W[-1]['end'] + .5) * FPS); os.makedirs(os.path.join(pr, 'work'), exist_ok=True)
    json.dump(W, open(os.path.join(pr, 'work', 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump({'provisorio': True, 'phrases': F, 'frames': n, 'duration': round(n / FPS, 3)}, open(os.path.join(pr, 'work', 'phrases.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(f'{pr}: PROVISÓRIO, {len(W)} palavras, {n} quadros, {n / FPS:.1f} s')
main()
