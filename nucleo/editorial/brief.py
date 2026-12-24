"""Brief editorial (ideias/briefs/<id>.json): o que prometemos, por quais caminhos e o que não podemos inventar. Vem antes do roteiro e é curto."""
import json, os
from . import memoria as M, texto as T

ABERTURAS = {'acao', 'contraste', 'pergunta', 'resultado_parcial', 'demonstracao', 'estranheza_visual', 'situacao_reconhecivel', 'regra'}
TEXTO = dict(promessa=20, premissa=40, angulo=20, tom=10, sabe_antes=10, sabe_depois=20, revelacao=15, payoff=20)
CTA = {'nenhuma', 'pergunta', 'identificacao', 'envio', 'silencio'}


def caminho(raiz, i): return os.path.join(raiz, 'ideias', 'briefs', i + '.json')


def ler(raiz, i):
    with open(caminho(raiz, i), encoding='utf-8') as f: return json.load(f)


def modelo(ideia, perfil):
    return dict(ideia=ideia['id'], formato=ideia.get('formato'), promessa=ideia.get('promessa', ''), premissa=ideia.get('premissa', ''), angulo=ideia.get('angulo', ''), tom='', atalhos_proibidos=[], sabe_antes='', sabe_depois='',
                aberturas=[dict(texto='', tipo='', imagem='')] * 3, abertura_escolhida=0, por_que_esta_abertura='', estruturas=[dict(id=perfil['estruturas'][k]['id'], como='') for k in (0, 1)], estrutura_escolhida='', por_que_esta_estrutura='',
                cadeia=[], revelacao='', payoff=ideia.get('payoff_texto', ''), cta='', duracao_s=[38, 50], evidencias=[], nao_inventar=[], reuso=[], limites_de_producao=[])


def conferir(b, perfil):
    o = []; add = lambda s, c, m: o.append((s, c, m)); ab = b.get('aberturas') or []; es = b.get('estruturas') or []; ids = {e['id'] for e in perfil['estruturas']}
    for k, m in TEXTO.items():
        if len((b.get(k) or '').strip()) < m: add('blocker' if k in ('promessa', 'payoff') else 'warning', k, f'"{k}" vazio ou curto (mínimo {m} letras)')
    if len(ab) < 3: add('blocker', 'aberturas', 'proponha 3 aberturas')
    else:
        if any(a.get('tipo') not in ABERTURAS for a in ab): add('blocker', 'aberturas', f'tipo de abertura: {sorted(ABERTURAS)}')
        if len({a.get('tipo') for a in ab}) < 3: add('blocker', 'aberturas', 'as 3 aberturas precisam ser de tipos diferentes; paráfrase não conta')
        for i in range(3):
            for j in range(i + 1, 3):
                s = M.jaccard(set(M.normal(ab[i].get('texto', ''))), set(M.normal(ab[j].get('texto', ''))))
                if s > .6: add('warning', 'aberturas', f'aberturas {i + 1} e {j + 1} são quase a mesma frase ({s:.0%} das palavras)')
        if not isinstance(b.get('abertura_escolhida'), int) or not 1 <= b['abertura_escolhida'] <= len(ab): add('blocker', 'aberturas', '"abertura_escolhida" = 1, 2 ou 3')
        if len(b.get('por_que_esta_abertura') or '') < 25: add('warning', 'aberturas', 'diga por que esta abertura')
    if len({e.get('id') for e in es}) < 2 or any(e.get('id') not in ids or len(e.get('como') or '') < 20 for e in es): add('blocker', 'estruturas', f'compare 2 estruturas diferentes do perfil ({", ".join(sorted(ids))}), dizendo como cada uma ficaria')
    if b.get('estrutura_escolhida') not in {e.get('id') for e in es}: add('blocker', 'estruturas', '"estrutura_escolhida" deve ser uma das duas comparadas')
    c = b.get('cadeia') or []
    if len(c) < 4: add('blocker', 'cadeia', 'escreva a cadeia causal em 4 passos ou mais')
    solto = [i for i, x in enumerate(c, 1) if i > 1 and T.norm(x).split()[:2] == ['e', 'depois']]
    if solto: add('warning', 'cadeia', f'passos {solto} são "e depois", não consequência')
    if b.get('cta') not in CTA: add('warning', 'cta', f'cta: {sorted(CTA)}')
    d = b.get('duracao_s') or []
    if len(d) != 2 or not 20 <= d[0] <= d[1]: add('blocker', 'duracao_s', 'duração é um intervalo [mínimo, máximo]')
    if not b.get('nao_inventar'): add('warning', 'nao_inventar', 'o que não podemos inventar aqui?')
    return o
