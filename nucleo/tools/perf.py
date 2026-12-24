#!/usr/bin/env python3
"""Inteligência de desempenho (guia: nucleo/DESEMPENHO.md). Só lê exportações e a coleta oficial; não publica, não aprova roteiro, não muda perfil.

  perf.py importar <arquivo|pasta> --plataforma youtube|instagram|tiktok|facebook --canal <canal> [--dry-run] [--sintetico] [--conta-conferida "como"] [--aba X --coletado AAAA-MM-DD]
  perf.py cobertura [--csv]
  perf.py diagnosticar --canal <canal> --plataforma youtube --janela 24h|72h|7d|vida
  perf.py padroes --canal <canal>                      o que se repete nas curvas de retenção
  perf.py episodio <canal/id interno | id da publicação>
  perf.py experimento planejar <plano.json> | avaliar <id> | listar
  perf.py painel <arquivo.html>
  perf.py pendencias
  perf.py votos <raiz da fábrica>                      copia as decisões do dono para a base, separadas dos números
  perf.py dicionario | modelo                          definição de cada métrica (Markdown) | CSV de importação com exemplo SINTÉTICO
Dados: FABRICA_DADOS ou <sfx-central>/privado/desempenho. Saída: 0 ok, 1 recusado, 2 uso."""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from desempenho import base as B, definicoes as D, importar as I, metricas as M, retencao as R, experimento as X, painel as P  # noqa: E402


def main(a):
    o = lambda n, d=None: a[a.index(n) + 1] if n in a and a.index(n) + 1 < len(a) else d
    if not a or a[0] in ('-h', '--help'): print(__doc__); return 0 if a else 2
    if a[0] == 'dicionario': print(D.dicionario()); return 0
    if a[0] == 'modelo': print(I.modelo_csv(), end=''); return 0
    try:
        pasta = o('--dados') or B.pasta_padrao(); con = B.abrir(pasta); c = a[0]
        if c == 'importar':
            if len(a) < 2 or not o('--plataforma') or not o('--canal'): print(__doc__); return 2
            r = I.importar(con, pasta, a[1], o('--plataforma'), o('--canal'), '--dry-run' in a, '--sintetico' in a, o('--conta-conferida'), o('--aba'), o('--coletado'))
            print(('[SIMULADO, nada gravado] ' if '--dry-run' in a else '') + f'{r["publicacoes"]} publicações novas, {r["novos"]} medidas novas, {r["iguais"]} iguais, {r["corrigidos"]} corrigidas (a antiga fica), {r["nulos"]} não informadas, {r["pontos"]} pontos de curva, {r["pendentes"]} pendências' + (f', {r["ligados"]} publicações ligadas a episódios' if r.get('ligados') else ''))
            for x in r['avisos'][:20]: print('  aviso: ' + x)
        elif c == 'cobertura': print(M.cobertura_csv(con) if '--csv' in a else M.cobertura_texto(con))
        elif c == 'diagnosticar': print(M.diagnostico_texto(con, o('--canal'), o('--plataforma', 'youtube'), o('--janela', '72h')))
        elif c == 'padroes': print(R.padroes_texto(con, o('--canal')))
        elif c == 'episodio': print(R.episodio_texto(con, a[1]))
        elif c == 'experimento' and len(a) > 1:
            if a[1] == 'listar': print(X.listar(con))
            elif a[1] == 'planejar': print(X.planejar(con, json.load(open(a[2], encoding='utf-8')))); con.commit()
            elif a[1] == 'avaliar': print(json.dumps(X.avaliar(con, a[2]), ensure_ascii=False, indent=1))
        elif c == 'painel': P.gravar(con, a[1]); print(f'painel gravado em {a[1]}: contém dado privado, não coloque em repositório público')
        elif c == 'votos': print(I.votos(con, a[1]))
        elif c == 'pendencias':
            for x in B.linhas(con, 'SELECT * FROM Unresolved WHERE resolved IS NULL'): print(f'{x["code"]:28s} {x["reason"][:90]} | {x["data"][:110]}')
        else: print(__doc__); return 2
        return 0
    except B.Recusado as e: print(f'[RECUSADO] {e.code}: {e}'); return 1


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
