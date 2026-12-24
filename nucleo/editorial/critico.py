"""Crítica separada da autoria.

O autor escreve; o crítico recebe um PACOTE: só as falas, sob código aleatório, mais a rubrica. Não vai no pacote quem é a versão
antiga, nota do autor, justificativa, conceito nem causalidade. A chave fica em outro arquivo. O crítico pode preferir a versão antiga e
pode reprovar todas. As notas dele não mudam as do autor: as duas ficam lado a lado, e a diferença é informação.

Limite: se autor e crítico são o mesmo modelo, eles compartilham gosto e pontos cegos. Isto reduz a defesa do próprio texto; não
substitui a pessoa que aprova.
"""
import random

CRITERIOS = {
 'clareza': 'Entende na primeira escuta, sem voltar?',
 'densidade': 'Cada fala entrega algo (informação, avanço, graça, expectativa)? Tem gordura?',
 'humor': 'Tem graça dita em voz alta, ou só descreve algo que deveria ter graça?',
 'originalidade': 'Já vi este vídeo com outro bicho no lugar?',
 'hook': 'A primeira frase faz ficar? Promete algo que o vídeo cumpre?',
 'payoff': 'O fim nasce do que veio antes e é melhor do que o meio?',
 'identidade': 'Tirando o nome, dá para saber de que canal é?',
 'fundamentacao': 'Física: a conta e a explicação estão lá e certas? História: afirma só o que se sabe? Demais canais: a regra do vídeo é respeitada?',
 'visual': 'Dá para ver cada fala com o elenco e os cenários do canal?'}


def pacote(temas, contexto, semente):
    """temas = [{tema, canal, versoes: {'A': [falas], ...}}] → (pacote sem identificação, chave)."""
    rnd = random.Random(semente); temas = list(temas); rnd.shuffle(temas); pac, chave = [], {}
    cod = [f'{a}{b}' for a in 'BCDFGHJKLMNPRSTVZ' for b in range(2, 10)]; rnd.shuffle(cod)
    for t in temas:
        vs = list(t['versoes'].items()); rnd.shuffle(vs); it = []
        for nome, falas in vs:
            c = cod.pop(); chave[c] = dict(tema=t['tema'], versao=nome); it.append(dict(codigo=c, falas=[f'{i}. {f}' for i, f in enumerate(falas, 1)]))
        pac.append(dict(canal=t['canal'], versoes=it))
    return dict(instrucao='Leia cada versão em voz alta. Dê de 0 a 5 por critério, usando a escala inteira (3 = publicável sem orgulho). Diga em "cortaveis" as linhas que sairiam sem falta. '
                          'Escolha a preferida do tema, qualquer uma; se nenhuma presta, "nenhuma". Uma versão mais curta ou mais longa não é melhor por isso.',
                criterios=CRITERIOS, canais={t['canal']: contexto[t['canal']] for t in temas},
                formato=dict(temas=[dict(notas={'<codigo>': {c: 0 for c in CRITERIOS}}, cortaveis={'<codigo>': [0]}, preferida='<codigo> ou nenhuma', motivo='', melhor_piada='<codigo>: frase', problema={'<codigo>': 'o defeito principal'})]), temas=pac), chave


def consolidar(pareceres):
    """{critico: (parecer, chave)} → por tema: notas médias por versão, votos e motivos."""
    out = {}
    for nome, (par, ch) in pareceres.items():
        for t in par['temas']:
            cods = list(t['notas']); tema = ch[cods[0]]['tema']; o = out.setdefault(tema, dict(notas={}, cortaveis={}, votos=[], problemas={}))
            for c in cods:
                if ch[c]['tema'] != tema: raise ValueError(f'{nome}: código {c} não é do tema {tema}')
                v = ch[c]['versao']; o['notas'].setdefault(v, {})[nome] = t['notas'][c]; o['cortaveis'].setdefault(v, {})[nome] = t.get('cortaveis', {}).get(c, [])
                o['problemas'].setdefault(v, {})[nome] = t.get('problema', {}).get(c, '')
            p = t.get('preferida'); o['votos'].append(dict(critico=nome, versao=ch[p]['versao'] if p in ch else 'nenhuma', motivo=t.get('motivo', ''), melhor_piada=t.get('melhor_piada', '')))
    return out


def media(notas):
    """notas = {critico: {criterio: n}} → média geral."""
    v = [n for d in notas.values() for n in d.values()]
    return round(sum(v) / len(v), 2) if v else None
