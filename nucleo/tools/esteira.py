#!/usr/bin/env python3
"""Esteira de produção. Rode na raiz da fábrica. Guia: nucleo/ESTEIRA.md

  python3 nucleo/tools/esteira.py planejar <episodio> [--formato publicacao|previa] [--publicacao desligado|simulado]
  python3 nucleo/tools/esteira.py rodar     <episodio> [--gerar-voz] [--ate <etapa>]     para sozinha quando precisa de alguém
  python3 nucleo/tools/esteira.py situacao  [episodio] [--json]
  python3 nucleo/tools/esteira.py retomar   <episodio>                                    continua do que já ficou pronto
  python3 nucleo/tools/esteira.py cancelar  <episodio> [--motivo "..."]
  python3 nucleo/tools/esteira.py conferir  <episodio> [--json]                           refaz as conferências, sem gerar nada
  python3 nucleo/tools/esteira.py adotar    <episodio> <etapa> nome=arquivo [...] --prova "de onde veio"
  python3 nucleo/tools/esteira.py aprovar   video <episodio> --versao <12 letras do arquivo> --prova "frase do dono"
  python3 nucleo/tools/esteira.py aprovar   publicacao <episodio> --destino youtube --quando 2026-12-26T16:00-03:00 --prova "frase do dono"
  python3 nucleo/tools/esteira.py pacote    <episodio>                                    mostra e confere o pacote pronto
  python3 nucleo/tools/esteira.py despachar <episodio> --simular                          monta o pedido, sem rede; envio real não está ligado
  python3 nucleo/tools/esteira.py conciliar <episodio>                                    exige ligação com a plataforma (hoje: nenhuma)
  python3 nucleo/tools/esteira.py historico <episodio>
  python3 nucleo/tools/esteira.py fila | avisos [--visto] | painel <saida.html> [outra fábrica ...]
  python3 nucleo/tools/esteira.py portao    <video.mp4> <plataforma>                      0 = este arquivo exato foi autorizado; 1 = não foi

Em inglês também: plan run status resume cancel qa approve package dispatch reconcile history.
Saída: 0 pronto · 1 bloqueado ou recusado · 2 uso errado · 3 esperando você, cota ou arquivo · 4 falhou, dá para tentar de novo."""
import json, os, signal, sys
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, AQUI)
from esteira import contrato as C, envio as S, motor as M, agenda as A  # noqa: E402

INGLES = dict(plan='planejar', run='rodar', status='situacao', resume='retomar', cancel='cancelar', qa='conferir', approve='aprovar', package='pacote', dispatch='despachar', reconcile='conciliar', history='historico')
ESPERA = {'WAITING_HUMAN', 'WAITING_QUOTA', 'WAITING_ASSET', 'AWAITING_FINAL_APPROVAL', 'AWAITING_PUBLICATION_AUTHORIZATION', 'UNKNOWN_REMOTE_STATUS'}
RAIZ = os.environ.get('ESTEIRA_RAIZ') or os.getcwd()


def saida(j): e = j['state']; return 3 if e in ESPERA else 4 if e == 'FAILED_RETRYABLE' else 1 if e in ('BLOCKED', 'FAILED_FINAL') else 0


def linha(E, j):
    d = E.loja.dono(f"job:{j['episode_id']}"); viva = bool(d and d['viva']); e = C.PT[j['state']] + (' (rodando agora)' if viva else ' (parou no meio: use retomar)' if j['state'] in C.TRABALHO else ''); return f"{j['episode_id']}: {e}" + (f" [{j['error_code']}]" if j['error_code'] else '')


def mostrar(E, j):
    print(linha(E, j))
    for s in j['stages']: print(f"  {s['id']:<12} {s['status']}" + (f" em {s['seconds']} s" if s.get('seconds') is not None else '') + (' · arquivo importado' if s.get('origin') == 'importado' else ''))
    h = [x for x in E.loja.historico(j['job_id']) if x['para'] in C.PARADAS]
    if j['state'] in C.PARADAS and h:
        d = json.loads(h[-1]['dados'] or '{}'); print('  motivo:', h[-1]['motivo'])
        if d.get('dica'): print('  o que fazer:', d['dica'])
        if len(d.get('achados') or []) > 1: print('  tudo que barrou:', ', '.join(d['achados']))
    if j['state'] == 'AWAITING_FINAL_APPROVAL': m = S._master(E, j)[:12]; print(f"  assista: {os.path.join(E.raiz, j['artifact_paths']['master'])}\n  versão para aprovar: {m}")


def portoes(L, js=False):
    if js: print(json.dumps(L, ensure_ascii=False, indent=1)); return
    for x in L:
        if x['status'] != 'PASS' or x['severity'] == 'BLOCKER': print(f"[{'PASS' if x['status'] == 'PASS' else x['severity']}] {x['stage']}/{x['code']}: {x['evidence']}" + (f" → {x['fix_hint']}" if x['fix_hint'] else ''))


def main(a):
    op = lambda n, d=None: a[a.index(n) + 1] if n in a and a.index(n) + 1 < len(a) else d
    if not a: print(__doc__); return 2
    c = INGLES.get(a[0], a[0]); p = [x for i, x in enumerate(a[1:], 1) if not x.startswith('--') and not (a[i - 1].startswith('--') and a[i - 1] not in ('--gerar-voz', '--json', '--simular', '--visto', '--fixture'))]
    if c not in ('planejar', 'rodar', 'situacao', 'retomar', 'cancelar', 'conferir', 'adotar', 'aprovar', 'pacote', 'despachar', 'conciliar', 'historico', 'fila', 'avisos', 'painel', 'portao') or (c not in ('situacao', 'fila', 'avisos') and not p): print(__doc__); return 2
    if c not in ('rodar', 'retomar') and hasattr(signal, 'SIGPIPE'): signal.signal(signal.SIGPIPE, signal.SIG_DFL)      # '| head' não é erro
    fx = '--fixture' in a and os.environ.get('ESTEIRA_TESTE') == '1'                       # aprovação de mentira só existe em ambiente de teste e nunca publica
    if '--fixture' in a and not fx: print('✗ --fixture só vale com ESTEIRA_TESTE=1'); return 2
    try:
        E = M.Esteira(RAIZ)
        if c == 'planejar':
            m = op('--publicacao', 'desligado'); C.exigir(m in ('desligado', 'simulado'), 'ENVIO_DESLIGADO', 'por aqui só existe desligado ou simulado'); j = E.planejar(p[0], op('--formato', 'publicacao'), m); print('planejado:', j['job_id']); [print(f'  {n:<12} {t}') for n, t in E.previsao(j)]; return 0
        if c in ('rodar', 'retomar'): j = E.rodar(p[0], '--gerar-voz' in a, op('--ate')); mostrar(E, j); return saida(j)
        if c == 'situacao':
            if p: j = E.loja.ler(p[0]); print(json.dumps(j, ensure_ascii=False, indent=1)) if '--json' in a else mostrar(E, j); return saida(j)
            J = E.loja.todos(); print(json.dumps(J, ensure_ascii=False, indent=1) if '--json' in a else '\n'.join(linha(E, j) for j in J) or 'nenhum episódio na esteira'); return 0
        if c == 'cancelar': print(linha(E, E.cancelar(p[0], op('--motivo', 'pedido do dono')))); return 0
        if c == 'conferir': L = E.qa(p[0]); portoes(L, '--json' in a); b = [x for x in L if x['severity'] == 'BLOCKER' and x['status'] != 'PASS']; '--json' in a or print(f"{len(b)} problema(s) que barram, {sum(1 for x in L if x['status'] != 'PASS') - len(b)} aviso(s), {sum(1 for x in L if x['status'] == 'PASS')} certos"); return 1 if b else 0
        if c == 'adotar': E.gerar_voz = False; E.adotar(p[0], p[1], dict(x.split('=', 1) for x in p[2:]), op('--prova', '')); print('importado:', p[1]); return 0
        if c == 'aprovar':
            if p[0] == 'video': j = S.aprovar_video(E, p[1], op('--versao', ''), op('--prova', ''), fixture=fx); print('pacote pronto:', os.path.join(E.raiz, j['artifact_paths']['pacote']), '\nIsto não autoriza publicar.'); return 0
            if p[0] == 'publicacao': j = S.autorizar(E, p[1], op('--destino', ''), op('--quando', ''), op('--prova', ''), fixture=fx); print(linha(E, j)); return 0
            print(__doc__); return 2
        if c == 'pacote': j = E.loja.ler(p[0]); C.exigir(j['artifact_paths'].get('pacote'), 'SEM_PACOTE', 'o pacote nasce quando você aprova o vídeo'); k = S.abrir_pacote(E, j); print(k['pasta'], '· confere com o aprovado'); [print('  ', x) for x in sorted(os.listdir(k['pasta']))]; return 0
        if c == 'despachar': j, r = S.despachar(E, p[0], simular='--simular' in a); print(json.dumps(r, ensure_ascii=False, indent=1)); return saida(j)
        if c == 'conciliar': j, r = S.conciliar(E, p[0], {}); print(json.dumps(r, ensure_ascii=False)); return saida(j)
        if c == 'historico': [print(f"{h['em']} {h['de'] or '':>24} → {h['para']:<34} {h['quem']}: {h['motivo']}") for h in E.loja.historico(E.loja.ler(p[0])['job_id'])]; return 0
        if c == 'portao': ok, m = S.liberado_para_o_publicador(E, p[0], p[1]); print(('[PASS] ' if ok else '[BLOQUEADO] ') + m); return 0 if ok else 1
        if c == 'avisos':
            for x in E.loja.avisos(): print(f"{x['em']} {x['texto']}")
            if '--visto' in a: E.loja.ver_avisos()
            return 0
        if c == 'fila':
            from datetime import datetime
            g = E.cfg.get('agenda') or {}; T = E.loja.todos(); J = [j['episode_id'] for j in T if j['state'] == 'AWAITING_PUBLICATION_AUTHORIZATION']; ocup = []
            for j in T:
                if j['state'] != 'DISPATCH_READY': continue
                for x in {x['preso_a']['plataforma']: x['preso_a'] for x in E.loja.aprovacoes(j['job_id']) if x['tipo'] == 'publicacao' and x['valida']}.values(): h = datetime.fromisoformat(x['a_partir_de']); ocup.append(h); print(f"{j['episode_id']}: autorizado para {x['plataforma']} a partir de {h.astimezone(A.SP).isoformat()} em Brasília")
            for x in A.fila({E.cfg['canal']: dict(horas=g.get('horas', ['16:00']), por_dia=g.get('por_dia', 1), prontos=J, ocupadas=ocup)})[E.cfg['canal']]: print(f"{x['episodio']}: sugestão {x['local']} em Brasília ({x['utc']} UTC)")
            print(f'{len(J)} pacote(s) esperando autorização. Nada foi agendado.'); return 0
        if c == 'painel':
            from esteira import painel; n = painel.gerar([RAIZ] + p[1:], p[0]); print(f'{p[0]}: {n} fábrica(s). Abre sem internet; não publica nem produz.'); return 0
    except IndexError: print('faltou dizer o episódio ou o arquivo\n\n' + __doc__); return 2
    except C.Erro as e: print(f'✗ {e.codigo}: {e}' + (f'\n  o que fazer: {e.dica}' if e.dica else ''), file=sys.stderr); return saida(dict(state=e.estado))


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
