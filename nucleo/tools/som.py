#!/usr/bin/env python3
"""Direção sonora: eventos da cena → plano → pistas → mixagem → conferência no vídeo final. Guia: nucleo/SOM.md

  python3 nucleo/tools/som.py planejar --eventos E.json --voz V.wav [--relogio R.json] --pasta P
  python3 nucleo/tools/som.py mixar    --eventos E.json --voz V.wav [--trilha T.wav] [--video MUDO.mp4 --saida FINAL.mp4] --pasta P [--sem-efeitos] [--sem-musica]
  python3 nucleo/tools/som.py conferir --eventos E.json --video FINAL.mp4 --pasta P
  python3 nucleo/tools/som.py acervo                    fichas liberadas e recusadas desta fábrica

Só roda sozinho na produção com "modo": "eventos" em som/perfil.json; em "legado" o mixador antigo segue valendo (use --forcar para testar).
Saída: 0 = pronto; 1 = erro que bloqueia a entrega; 3 = fábrica em modo legado. Precisa de numpy e ffmpeg."""
import argparse, json, math, os, resource, subprocess, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(AQUI))
from som import acervo as A, contrato, mesa, perfil as Pf, plano as Pl

ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['planejar', 'mixar', 'conferir', 'acervo']); a_ = ap.add_argument
for k in ('eventos', 'voz', 'trilha', 'relogio', 'video', 'saida', 'pasta'): a_('--' + k)
a_('--raiz', default=os.path.dirname(os.path.dirname(AQUI))); a_('--forcar', action='store_true'); a_('--sem-efeitos', action='store_true'); a_('--sem-musica', action='store_true'); a_('--publico', action='store_true')


def falhar(m): print('✗ ' + m, file=sys.stderr); sys.exit(1)


def voz_do_tamanho(f, n):
    import numpy as np
    x = A.abrir(f); return x[:n] if len(x) >= n else np.concatenate([x, np.zeros((n - len(x), 2), np.float32)])


def main():
    o = ap.parse_args(); t0 = time.time()
    try: P = Pf.ler(o.raiz)
    except Pf.ErroPerfil as e: falhar(str(e))
    if P is None: print('esta fábrica não tem som/perfil.json: segue o mixador antigo'); sys.exit(3)
    if P['modo'] == 'legado' and not o.forcar and o.cmd in ('mixar',): print('modo legado (som/perfil.json): segue o mixador antigo. Para testar, use --forcar'); sys.exit(3)
    try: ac = A.Acervo(o.raiz, o.publico or os.path.exists(os.path.join(o.raiz, 'som', 'PUBLICO')))
    except (FileNotFoundError, ValueError) as e: falhar(str(e))
    if o.cmd == 'acervo':
        print(f'{len(ac.ok)} sons liberados, {len(ac.recusados)} recusados'); [print('  recusado', k, '; '.join(v)) for k, v in ac.recusados.items()]; return
    if not o.eventos or not os.path.exists(o.eventos): falhar(f'não achei os eventos da cena ({o.eventos}). A cena declarou a direção sonora? Exporte antes de mixar.')
    try: ev = contrato.exigir(json.load(open(o.eventos, encoding='utf-8')))
    except json.JSONDecodeError as e: falhar(f'{o.eventos} não é um JSON válido: {e}')
    except contrato.ErroContrato as e: falhar(str(e))
    if o.sem_musica: ev.pop('musica', None)
    os.makedirs(o.pasta, exist_ok=True); fp = os.path.join(o.pasta, 'plano.json'); N = Pl.tempo.segundos(ev['duracao_s'])
    if o.cmd in ('planejar', 'mixar'):
        if not o.voz or not os.path.exists(o.voz): falhar(f'não achei a voz: {o.voz}')
        voz = voz_do_tamanho(o.voz, N); g_voz = 1.
        if P['folga_voz_dbtp'] is not None:                          # tudo desce junto: a relação entre voz e sons não muda, e nenhuma pista encosta no teto
            pv = mesa.medir(o.voz)['pico_dbtp']; g_voz = float(min(1, 10 ** ((P['folga_voz_dbtp'] - pv) / 20))); voz = voz * g_voz
        pal = json.load(open(o.relogio, encoding='utf-8'))['palavras'] if o.relogio else None
        try: pl = Pl.planejar(ev, P, ac, voz, pal)
        except ValueError as e: falhar(str(e))
        if o.sem_efeitos: pl['itens'] = []
        pl['cobertura'] = cb = Pl.cobertura(pl, P); pl['ganho_interno_db'] = round(20 * math.log10(g_voz), 2)
        cr = [f for f in pl['faltas'] if f['critico']]; print(f'sons essenciais atendidos: {cb["atendidos"]} de {cb["essenciais"]} | faltando: {", ".join(cb["faltando"]) or "nenhum"} | aproximados: {", ".join(cb["aproximados"]) or "nenhum"}')
        print(f'{len(pl["itens"])} sons, {len(pl["omitidos"])} omitidos, {len(pl["faltas"])} faltas ({len(cr)} críticas)')
        if P.get('paridade'): pl['paridade'] = Pl.paridade(pl); print('equilíbrio entre os lados:', json.dumps(pl['paridade'], ensure_ascii=False))
        json.dump(pl, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        if cr: falhar('falta som essencial:\n  - ' + '\n  - '.join(f'{f["event_id"]}: {f["motivo"]}' for f in cr))
        if o.cmd == 'planejar': return
        if o.trilha and ev.get('musica'): falhar('--trilha e "musica" na mesma mixagem: escolha uma')
        try: trilha = voz_do_tamanho(o.trilha, N) * g_voz if o.trilha else mesa.musica(ev, pl, P, ac, voz) if ev.get('musica') else None
        except ValueError as e: falhar(str(e))
        amb = P
        if o.sem_efeitos: amb = dict(P, ambientes={})
        try: feitos = mesa.pistas(ev, pl, amb, ac, voz, trilha, os.path.join(o.pasta, 'pistas'))
        except (FileNotFoundError, ValueError) as e: falhar(str(e))
        wav = os.path.join(o.pasta, 'mix.wav'); m = mesa.master(os.path.join(o.pasta, 'pistas'), N, P, wav); json.dump(pl, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        rel = dict(master=m, pistas_refeitas=feitos, tempo_s=round(time.time() - t0, 1), memoria_mb=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024), sons=len(pl['itens']))
        if o.video:
            if not o.saida: falhar('--video precisa de --saida')
            tmp = o.saida + '.parte.mp4'; mesa.juntar_video(o.video, wav, tmp); folga = 0.
            while (pk := mesa.medir(tmp)['pico_dbtp']) is not None and pk > -1 and folga < 2.5:   # o AAC pode subir o pico: refaz o master com o teto mais baixo, sem tocar nas pistas
                folga += pk + 1.3; rel['master'] = m = mesa.master(os.path.join(o.pasta, 'pistas'), N, P, wav, folga=folga); m['folga_aac_db'] = round(folga, 2); mesa.juntar_video(o.video, wav, tmp)
            os.replace(tmp, o.saida)
            from som import conferir as C
            e = C.entrega(o.saida, ev, pl, P, o.video); rel['entrega'] = e; rel['tempo_s'] = round(time.time() - t0, 1)
            if e['erros']: json.dump(rel, open(os.path.join(o.pasta, 'relatorio_mix.json'), 'w'), ensure_ascii=False, indent=1); os.replace(o.saida, o.saida + '.reprovado.mp4'); falhar('mixagem reprovada:\n  - ' + '\n  - '.join(e['erros']))
        json.dump(rel, open(os.path.join(o.pasta, 'relatorio_mix.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(json.dumps(rel['master']['depois']), f'ganho {m["ganho_db"]} dB, {rel["tempo_s"]} s, {rel["memoria_mb"]} MB, refeitas: {", ".join(feitos) or "nenhuma"}')
        return
    from som import conferir as C
    import numpy as np
    pl = json.load(open(fp, encoding='utf-8')); rel = json.load(open(os.path.join(o.pasta, 'relatorio_mix.json'))); pp = os.path.join(o.pasta, 'pistas'); co = C.contatos(o.video, pl, P, ac, pp, rel['master']['ganho_db']); y = C.ler(o.video)
    out = dict(contatos=co, vaos=C.vaos(y, ev, P['vao_vazio_s']), pausas=C.sem_evento(pl, np.load(os.path.join(pp, 'VOZ.npy'), mmap_mode='r'), ev, P['vao_vazio_s']), mono_db=C.mono(y), entrega=C.entrega(o.video, ev, pl, P))
    if o.relogio: out['voz_acima_do_resto'] = C.inteligivel(pp, json.load(open(o.relogio, encoding='utf-8'))['palavras'], pl['duracao_amostras'])
    json.dump(out, open(os.path.join(o.pasta, 'conferencia.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    ruim = [c for c in co if not c['ok']]; print(f'contatos essenciais: {len(co) - len(ruim)}/{len(co)} no ponto; maior erro {max((abs(c["erro_ms"] or 0) for c in co if c["ok"]), default=0)} ms'); [print('  rever', c) for c in ruim]
    print('vãos acidentais:', [v for v in out['vaos'] if v['tipo'] == 'acidental'] or 'nenhum', '| mono', out['mono_db'], 'dB |', out['entrega']['medidas'], '| voz acima do resto', (out.get('voz_acima_do_resto') or {}).get('mediana_db'), (out.get('voz_acima_do_resto') or {}).get('minimo'))
    if out['entrega']['erros'] or any(v['tipo'] == 'acidental' for v in out['vaos']): sys.exit(1)


if __name__ == '__main__': main()
