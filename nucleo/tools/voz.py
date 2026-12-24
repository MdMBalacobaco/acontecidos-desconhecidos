#!/usr/bin/env python3
"""Direção vocal. Rode na raiz da fábrica. Guia: nucleo/VOZ.md

  python3 nucleo/tools/voz.py modo                               experimental, ativa ou anterior; perfis e cota de hoje
  python3 nucleo/tools/voz.py simular  <plano.json> [--perfil P]  valida, mostra a fala normalizada e o pedido; NÃO chama serviço
  python3 nucleo/tools/voz.py gerar    <plano.json> [--perfil P]  usa o cache; se não houver, gasta 1 requisição gratuita
  python3 nucleo/tools/voz.py conferir <plano.json> <voz.wav>     fidelidade, medidas e tempo de cada palavra
  python3 nucleo/tools/voz.py montar   <plano.json> <voz.wav> <pasta>   voz final + relogio.json (com os beats só de imagem)
  python3 nucleo/tools/voz.py exportar <plano.json>               texto e direções para colar no AI Studio (sem API)
  python3 nucleo/tools/voz.py importar <plano.json> <voz.wav>     guarda no cache um áudio feito à mão, depois de conferir
  python3 nucleo/tools/voz.py mostrar  <plano.json> [--antes <plano.json>]   fala × cena; com --antes, o que mudou no texto
  python3 nucleo/tools/voz.py situacao <plano.json>               pode mixar e publicar? (3 = parado ou sem voz; rode antes de montar o vídeo)
  python3 nucleo/tools/voz.py pendentes                          episódios parados, motivo e quando tentar de novo
  python3 nucleo/tools/voz.py juntar   <saida.wav> <bloco1.wav> <bloco2.wav> ...   narração longa: mesmo volume entre blocos e aviso de deriva
  python3 nucleo/tools/voz.py aprovar|rejeitar <plano.json> [motivo]   separa o áudio; rejeitado nunca volta do cache
"""
import json, os, sys

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, AQUI)
from voz import motores, oficina as O  # noqa: E402

RAIZ = os.environ.get('VOZ_RAIZ') or os.path.dirname(AQUI)


def main(a):
    op = lambda n: a[a.index(n) + 1] if n in a else None
    if not a or a[0] not in ('modo', 'simular', 'gerar', 'conferir', 'montar', 'mostrar', 'exportar', 'importar', 'aprovar', 'rejeitar', 'situacao', 'pendentes', 'juntar'): print(__doc__); return 2
    if a[0] == 'mostrar':
        from voz import contrato, mostrar as M
        ler = lambda f: json.load(open(f, encoding='utf-8')); p = ler(a[1]); err = contrato.validar(p); r = [('FAIL', '-', x) for x in err] or M.conferir(p) + (M.risco(ler(op('--antes')), p) if op('--antes') else [])
        for n, i, t in r: print(f'[{n}] {i}: {t}')
        if op('--antes') and not err:
            c = M.comparar(ler(op('--antes')), p); print(f"palavras: {c['palavras'][0]} → {c['palavras'][1]}")
            for q, i, x, y in c['linhas']: print(f'  {q:>24} | {i} | {x}' + (f' → {y}' if y and y != x else ''))
        L = M.leituras(p); print('\nSÓ ÁUDIO: ' + ' '.join(L['so_audio'])); print('SÓ IMAGEM: ' + ' → '.join(L['so_imagem']))
        f = sum(1 for x in r if x[0] == 'FAIL'); print(f'[{"BLOQUEADO" if f else "PASS"}] {f} falha(s), {len(r) - f} aviso(s)'); return 1 if f else 0
    if a[0] == 'juntar':
        from voz import longa
        r = longa.juntar(a[2:], a[1]); O._json(a[1][:-4] + '.json', r); print(f"{a[1]}: {r['duracao_s']} s, emendas em {r['emendas']}, ganhos {r['ganhos_db']} dB")
        for x in r['avisos']: print('[OUVIR]', x)
        return 0
    cfg, lex = O.carregar(RAIZ)
    if not cfg: print('esta fábrica não tem editorial/voz.json: narração anterior'); return 0 if a[0] == 'modo' else 1
    if cfg.get('modo') == 'anterior' and a[0] in ('gerar', 'importar', 'montar', 'aprovar'): print('direção vocal desligada (editorial/voz.json, modo "anterior"): use a narração de sempre da fábrica'); return 1
    orc = O.Orcamento(os.path.join(RAIZ, cfg.get('registro_cota', 'logs/cota_voz.json')), cfg.get('teto_diario', {}))
    par = os.path.join(RAIZ, cfg.get('registro_parada', 'logs/voz_parada.json'))
    if a[0] == 'pendentes':
        d = json.load(open(par, encoding='utf-8')) if os.path.exists(par) else {}
        for k, s in d.items(): print(f"[PARADO] {k}: {s['tipo']} · {s['motivo']}" + (f" · tentar depois de {s['tentar_depois_de']}" if s.get('tentar_depois_de') else ''))
        print(f'{len(d)} episódio(s) parado(s)'); return 3 if d else 0
    if a[0] == 'modo':
        print(f"direção vocal: {cfg['modo']} (produção: {cfg['producao']}; voltar: modo = \"anterior\")")
        for k, p in cfg['perfis'].items(): print(f"  {k}: {p['motor']} · {p.get('modelo', '')} · voz {p.get('voz')} · {'aprovado' if p.get('aprovado') else 'aguarda aprovação de quem é dono do canal'}")
        for m in orc.tetos: print(f'  cota de hoje {m}: {orc.usado(m)}/{orc.tetos[m]}')
        return 0
    plano = json.load(open(a[1], encoding='utf-8')); nome = op('--perfil') or plano['voice_profile_id']; perfil = cfg['perfis'][nome]; cache = os.path.join(RAIZ, cfg.get('cache', 'vozes_cache'))
    if a[0] == 'situacao':
        ok, rec = O.situacao(plano, cfg, lex, RAIZ); print(('[PASS] ' if ok else '[BLOQUEADO] ') + rec); return 0 if ok else 3
    if a[0] in ('simular', 'exportar'):
        r = O.gerar(plano, perfil, lex, cache, simular=True)
        for b in O.preparar(plano, lex)['beats']: print(f"{b['id']:>8} {'[só imagem ' + str(b['duration_s']) + ' s]' if b.get('visual_only') else b['falado']}" + (f"\n         trocas: {b['trocas']}" if b.get('trocas') else ''))
        for x in r['avisos']: print('[WARN]', x)
        if a[0] == 'exportar':
            print('\nAI Studio › Generate speech › modelo', perfil.get('modelo'), '› voz', perfil['voz'], '\nCada linha é um trecho; a direção vai no campo de estilo, nunca no texto:')
            for x in r['pedido'].get('contents', [{}])[0].get('parts', []): print(f"  [{x.get('speech_metadata', {}).get('style', 'sem estilo')}] {x['text'].strip()}")
        print(f"[INFO] {r['letras']} letras · em cache: {'sim' if r['em_cache'] else 'não'} · nenhuma chamada feita"); return 0
    if a[0] == 'gerar':
        try: r = O.gerar(plano, perfil, lex, cache, orc)
        except (motores.SemCota, motores.Bloqueado, motores.Definitivo, motores.Passageiro) as e:
            tipo = 'cota' if isinstance(e, motores.SemCota) else 'bloqueio comercial' if isinstance(e, motores.Bloqueado) else 'instabilidade do serviço' if isinstance(e, motores.Passageiro) else 'erro que não se resolve repetindo'
            s = O.parar(par, plano, perfil, str(e), tipo); print(f"[PARADO] {plano['script_id']}: {tipo} ({e})\nA voz do canal ({perfil.get('voz')}) não foi trocada e o episódio está bloqueado para mixagem e publicação." + (f"\nTentar de novo depois de {s['tentar_depois_de']} (horário de Brasília)." if s['tentar_depois_de'] else '') + f"\nRetomar: python3 nucleo/tools/voz.py gerar {a[1]}   (o que já está no cache não gasta cota)"); return 3
        O.retomar(par, plano['script_id'])
        for x in r['avisos']: print('[WARN]', x)
        print(f"{r['wav']} ({'cache, custo zero' if r['cache'] else '1 geração'})"); return _conf(plano, lex, r['wav'], perfil)
    if a[0] == 'conferir': return _conf(plano, lex, a[2], perfil)
    if a[0] == 'montar':
        from voz import relogio
        W, r = O.conferir(plano, lex, a[2]); os.makedirs(a[3], exist_ok=True); m = relogio.montar(plano, a[2], W, os.path.join(a[3], 'voz.wav')); m['fidelidade'] = {k: r[k] for k in ('wer', 'cer', 'conf_alta_pct', 'nao_ouvidas', 'a_mais')}
        O._json(os.path.join(a[3], 'relogio.json'), m); print(f"{a[3]}: {m['duracao']} s, {len(m['palavras'])} palavras, {r['conf_alta_pct']}% com tempo de alta confiança"); return 0
    r = O.gerar(plano, perfil, lex, cache, simular=True); wav = os.path.join(cache, r['chave'] + '.wav')
    if a[0] == 'importar':
        W, c = O.conferir(plano, lex, a[2])
        if c['wer'] > .15: print(f"[FAIL] o áudio não bate com o roteiro (WER {c['wer']}): {c['nao_ouvidas']} {c['a_mais'][:12]}"); return 1
        import hashlib; b = open(a[2], 'rb').read(); os.makedirs(cache, exist_ok=True); open(wav, 'wb').write(b)
        O._json(wav[:-4] + '.json', dict(chave=r['chave'], perfil=perfil, script_id=plano['script_id'], canal=plano['channel_id'], origem='importado à mão', bytes=len(b), sha256=hashlib.sha256(b).hexdigest(), conferencia={k: c[k] for k in ('wer', 'cer')})); print('importado:', wav); return 0
    print(O.separar(dict(wav=wav), cache, a[0] == 'aprovar', ' '.join(a[2:]))); return 0


def _conf(plano, lex, wav, perfil):
    W, r = O.conferir(plano, lex, wav); m = r['medidas']; r['rever'] = O.rever(r); O.anotar_alinhamento(wav, r)
    print(f"[INFO] {m['duracao']} s · {m['palavras_s']} palavras/s · tom {m['tom_hz']} Hz, entonação {m['entonacao_st']} st · {m['lufs']} LUFS, pico {m['pico_dbtp']} dBTP · maior pausa {m['maior_pausa']} s")
    print(f"[INFO] texto: WER {r['wer']} · CER {r['cer']} · {r['conf_alta_pct']}% das palavras com tempo de alta confiança (reconhecedor local; ouça antes de aprovar)")
    if r['trocadas']: print('[INFO] ouvidas diferente:', r['trocadas'])
    fx = perfil.get('identidade', {}).get('tom_hz')
    if fx and m['tom_hz'] and not fx[0] * .97 <= m['tom_hz'] <= fx[1] * 1.03: print(f"[WARN] identidade: tom {m['tom_hz']} Hz fora da faixa do canal ({fx[0]} a {fx[1]}); a direção pode ter mudado a pessoa que fala")
    ruim = ([f"palavras não ouvidas: {r['nao_ouvidas']}"] if r['nao_ouvidas'] else []) + ([f"palavras a mais: {r['a_mais']}"] if r['a_mais'] else []) + r['erros_relogio'] + (['clipping'] if m['clipping'] else [])
    for x in ruim: print('[WARN]', x)
    for x in r['rever']: print('[OUVIR]', x)
    grave = r['wer'] > .15 or r['erros_relogio']; print('[REFAZER]' if grave else '[PASS] pode ouvir'); return 1 if grave else 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
