"""Decisões do dono (editorial/decisoes.json): registro que só cresce, com o alvo, a versão exata (hash), a decisão e a prova.

Cinco coisas diferentes, que nunca viram uma à outra:
  ideia    quero | nao_quero | testar | sem_voto     interesse de planejamento; não aprova texto
  roteiro  aprovar | rejeitar | testar | sem_voto    vale só para o conteúdo daquele hash
  amostra  aprovar | rejeitar | nao_escolhida        voto de estilo num teste cego; não libera aquele texto nem a fila
  perfil   anterior | novo | nenhum                  jeito de escrever do canal
  serie, camera                                      ligar, desligar ou manter
Publicação não está aqui: é outra autorização, dada por pacote e destino (nucleo/ESTEIRA.md).

O programa não sabe quem está digitando. Ele guarda a prova citada; não prova identidade."""
import datetime, hashlib, json, os

VALE = dict(ideia={'quero', 'nao_quero', 'testar', 'sem_voto'}, roteiro={'aprovar', 'rejeitar', 'testar', 'sem_voto', 'revogar'}, amostra={'aprovar', 'rejeitar', 'nao_escolhida'},
            perfil={'anterior', 'novo', 'nenhum'}, serie={'ligar', 'desligar'}, camera={'manter', 'trocar'})
COM_HASH = {'roteiro', 'amostra'}
EIXOS_PROMOCAO = ('ciencia', 'identidade', 'viabilidade', 'progressao')
_LINHA = ('fala', 'visual', 'reacao', 'depois_em_silencio', 'narrador')
_TOPO = ('canal', 'id', 'titulo', 'formato', 'content_type', 'editorial_series', 'rotulo')
_FATO = ('id', 'afirmacao', 'expr', 'entradas', 'unidade', 'resultado', 'fala', 'fonte', 'fontes', 'hipotese')


def sha(x): return hashlib.sha256((x if isinstance(x, str) else json.dumps(x, ensure_ascii=False, sort_keys=True, separators=(',', ':'))).encode()).hexdigest()


def sha_texto(r):
    """Só as falas: é o mesmo cálculo da chave dos testes cegos."""
    return sha('\n'.join(l['fala'] for l in r['linhas']))


def sha_roteiro(r):
    """Tudo que muda o vídeo: falas, cenas, fatos e classificação. Nota, crítica e o próprio carimbo de revisão ficam de fora."""
    return sha(dict(topo={k: r.get(k) for k in _TOPO}, linhas=[{k: l.get(k) for k in _LINHA} for l in r['linhas']], fatos=[[{k: x.get(k) for k in _FATO} for x in r.get(b) or []] for b in ('fatos', 'dados', 'calculos')]))


def caminho(raiz): return os.path.join(raiz, 'editorial', 'decisoes.json')


def ler(raiz):
    p = caminho(raiz)
    if not os.path.exists(p): return dict(versao=1, decisoes=[])
    with open(p, encoding='utf-8') as f: return json.load(f)


def gravar(raiz, d):
    p = caminho(raiz); tmp = p + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1); f.write('\n'); f.flush(); os.fsync(f.fileno())
    os.replace(tmp, p)


def registrar(d, tipo, alvo, decisao, prova, sha256=None, versao=None, em=None, por='dono', **extra):
    if tipo not in VALE: raise ValueError(f'tipo deve ser um de {sorted(VALE)}')
    if decisao not in VALE[tipo]: raise ValueError(f'{tipo}: decisão deve ser uma de {sorted(VALE[tipo])}')
    if por != 'dono': raise ValueError('decisão é do dono; quem opera só registra, com a prova')
    if len(prova or '') < 12: raise ValueError('cite a prova: onde e quando o dono decidiu (mensagem, formulário)')
    if tipo in COM_HASH and len(sha256 or '') != 64: raise ValueError(f'{tipo}: a decisão vale para uma versão exata; falta o hash dela')
    x = dict(em=em or datetime.date.today().isoformat(), tipo=tipo, alvo=alvo, decisao=decisao, por=por, prova=prova, **({'sha256': sha256} if sha256 else {}), **({'versao': versao} if versao else {}), **extra)
    if not any({k: v for k, v in y.items() if k != 'em'} == {k: v for k, v in x.items() if k != 'em'} for y in d['decisoes']): d['decisoes'].append(x)
    return x


def ultima(d, tipo, alvo, sha256=None):
    xs = [x for x in d['decisoes'] if x['tipo'] == tipo and x['alvo'] == alvo and (sha256 is None or x.get('sha256') == sha256)]
    return xs[-1] if xs else None


def situacao_roteiro(d, r):
    """('aprovado' | 'rejeitado' | 'mudou' | 'pendente', motivo) para o conteúdo exato que está no arquivo."""
    h = sha_roteiro(r); x = ultima(d, 'roteiro', r['id'], h); y = ultima(d, 'roteiro', r['id'])
    if x and x['decisao'] == 'aprovar': return 'aprovado', f'aprovado em {x["em"]} ({h[:8]})'
    if x and x['decisao'] == 'rejeitar': return 'rejeitado', f'o dono recusou este roteiro em {x["em"]}'
    if y and y['decisao'] == 'rejeitar': return 'rejeitado', f'o dono recusou "{r["id"]}" em {y["em"]}; mudar o texto não desfaz a recusa, só outro voto'
    if y and y['decisao'] == 'aprovar': return 'mudou', f'o texto mudou depois da aprovação de {y["em"]} (aprovado {y["sha256"][:8]}, agora {h[:8]}): precisa voltar ao dono'
    return 'pendente', 'o dono ainda não votou neste roteiro' + (f' (última marca: {y["decisao"]})' if y else '')


def falta(d, r, ideia=None, pf=None):
    """O que o registro do dono exige antes de este roteiro andar. Lista vazia = nada a exigir. Conferência automática verde não entra aqui."""
    o = []; s, m = situacao_roteiro(d, r)
    if s != 'aprovado': o.append((dict(rejeitado='ROTEIRO_RECUSADO', mudou='APROVACAO_DE_OUTRA_VERSAO', pendente='SEM_APROVACAO_DO_TEXTO')[s], m))
    i = ideia or r.get('ideia'); v = ultima(d, 'ideia', i) if i else None
    if v and v['decisao'] == 'nao_quero': o.append(('IDEIA_RECUSADA', f'o dono não quer a ideia "{i}" ({v["em"]})'))
    n = r.get('editorial_series'); v = ultima(d, 'serie', n) if n else None
    if v and v['decisao'] == 'desligar': o.append(('SERIE_DESLIGADA', f'o dono não quer a série "{n}" ({v["em"]})'))
    e = (pf or {}).get('escrita') or {}; p = r.get('perfil_escrita')
    if p and p in e.get('bloqueados', []) and s != 'aprovado': o.append(('PERFIL_BLOQUEADO', f'o jeito de escrever "{p}" não foi aprovado neste canal; só passa um roteiro votado um a um'))
    return o


def recusadas(d): return {x['alvo'] for x in d['decisoes'] if x['tipo'] == 'ideia' and (ultima(d, 'ideia', x['alvo']) or {}).get('decisao') == 'nao_quero'} | {x['alvo'] for x in d['decisoes'] if x['tipo'] == 'roteiro' and (ultima(d, 'roteiro', x['alvo']) or {}).get('decisao') == 'rejeitar'}


def pode_promover(votos, minimo=4):
    """Perfil novo só vira padrão com voto humano, e o mínimo vale em cada eixo: média não compensa. Devolve o que falta."""
    if (votos or {}).get('por') != 'dono' or not votos.get('prova'): return ['falta o voto do dono, com prova; nota do Claude não conta']
    n = votos.get('notas') or {}; o = [f'{k}: {n.get(k, "sem nota")} (mínimo {minimo})' for k in EIXOS_PROMOCAO if not isinstance(n.get(k), int) or n[k] < minimo]
    if votos.get('decisao') != 'aprovar': o.append('o voto geral não foi "aprovar"')
    return o
