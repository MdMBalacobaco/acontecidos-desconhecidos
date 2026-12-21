#!/usr/bin/env python3
"""Configuração de canal do núcleo de crescimento (canal.json na raiz de cada fábrica).

  python3 nucleo/tools/canal.py validar [canal.json]      # valida o arquivo; sai com 1 se houver erro
  python3 nucleo/tools/canal.py formatos [canal.json]     # lista os formatos e o papel de cada um
  python3 nucleo/tools/canal.py doc [--verificar]         # gera ESTRATEGIA_CANAL.md a partir do canal.json

Importável: carregar(caminho=None) -> dict, raiz_repo() -> str, formato_valido(cfg, nome) -> (ok, motivo).
"""
import json, os, sys

PAPEIS = {'principal', 'experimental', 'legado'}
CRITERIOS_BASE = ['interrupcao', 'curiosidade', 'identificacao', 'originalidade', 'clareza', 'retencao',
                  'recompensa', 'surpresa', 'compartilhamento', 'discussao', 'conversao', 'identidade']
CRITERIO_ESPECIAL = 'transmissao_social'


def raiz_repo(inicio=None):
    """Sobe a partir de `inicio` (ou deste arquivo) até achar canal.json ou nucleo/MANIFEST.json."""
    d = os.path.abspath(inicio or os.path.dirname(__file__))
    while True:
        if os.path.isfile(os.path.join(d, 'canal.json')) or os.path.isfile(os.path.join(d, 'nucleo', 'MANIFEST.json')):
            return d
        pai = os.path.dirname(d)
        if pai == d: return os.getcwd()
        d = pai


def carregar(caminho=None):
    caminho = caminho or os.path.join(raiz_repo(os.getcwd()), 'canal.json')
    with open(caminho, encoding='utf-8') as f:
        return json.load(f)


def erros(cfg):
    e = []
    for k in ('canal', 'nome', 'reacao_principal', 'formatos', 'lint', 'youtube', 'publicacao'):
        if k not in cfg: e.append(f'falta a chave "{k}"')
    fmts = cfg.get('formatos', {})
    if not isinstance(fmts, dict) or not fmts: e.append('"formatos" precisa ter ao menos um formato')
    soma = 0.0
    for nome, f in (fmts or {}).items():
        if f.get('papel') not in PAPEIS: e.append(f'formato {nome}: papel deve ser um de {sorted(PAPEIS)}')
        if f.get('papel') != 'legado':
            p = f.get('proporcao_inicial')
            if not isinstance(p, (int, float)) or not 0 <= p <= 1: e.append(f'formato {nome}: proporcao_inicial entre 0 e 1')
            else: soma += p
            if not f.get('descricao'): e.append(f'formato {nome}: falta descricao')
            if not f.get('estrutura'): e.append(f'formato {nome}: falta estrutura')
    if fmts and not any(f.get('papel') == 'principal' for f in fmts.values()): e.append('nenhum formato principal')
    if soma > 1.0001: e.append(f'proporções iniciais somam {soma:.2f} (> 1)')
    if 'legado' not in fmts: e.append('falta o formato "legado" (vídeos anteriores ao núcleo)')
    for nome in cfg.get('formatos_proibidos', {}):
        if nome in fmts: e.append(f'{nome} está em formatos e em formatos_proibidos')
    for c in cfg.get('criterios_extras', []):
        if not c.get('id') or not c.get('pergunta'): e.append('criterio_extra sem id ou pergunta')
        if c.get('id') in CRITERIOS_BASE + [CRITERIO_ESPECIAL]: e.append(f'criterio_extra repete um critério base: {c.get("id")}')
    pub = cfg.get('publicacao', {})
    if pub.get('tipo') not in ('estado_json', 'fila_dir'): e.append('publicacao.tipo deve ser estado_json ou fila_dir')
    if not pub.get('caminho'): e.append('publicacao.caminho é obrigatório')
    yt = cfg.get('youtube', {})
    if not (yt.get('segredo_refresh_token') or yt.get('prefixo_env') or yt.get('dicas')):
        e.append('youtube: informe segredo_refresh_token, prefixo_env ou dicas')
    return e


def formato_valido(cfg, nome, para_novo_video=True):
    fmts = cfg.get('formatos', {})
    if nome in cfg.get('formatos_proibidos', {}):
        return False, f'formato proibido: {cfg["formatos_proibidos"][nome]}'
    if nome not in fmts:
        return False, f'formato desconhecido "{nome}". Válidos: {", ".join(k for k, v in fmts.items() if v.get("papel") != "legado")}'
    if para_novo_video and fmts[nome].get('papel') == 'legado':
        return False, '"legado" é só para vídeos anteriores ao núcleo'
    return True, ''


def doc(cfg):
    """ESTRATEGIA_CANAL.md: versão legível do canal.json (gerada; não editar à mão)."""
    L = [f'# Estratégia do canal: {cfg["nome"]}', '',
         '> Gerado a partir de `canal.json` por `python3 nucleo/tools/canal.py doc`. Edite o canal.json, não este arquivo.', '',
         f'**Reação principal que o canal busca:** {cfg["reacao_principal"]}', '']
    for titulo, chave in (('Identidade (preservar)', 'identidade'), ('Regras editoriais', 'regras'),
                          ('Direção visual', 'visual'), ('CTA e comunidade', 'cta')):
        if cfg.get(chave): L += [f'## {titulo}', ''] + [f'- {x}' for x in cfg[chave]] + ['']
    L += ['## Formatos', '', '| Formato | Papel | Proporção inicial | Descrição |', '|---|---|---|---|']
    for nome, f in cfg['formatos'].items():
        p = f.get('proporcao_inicial')
        L.append(f'| `{nome}` | {f["papel"]} | {"—" if p is None else f"{p:.0%}"} | {f.get("descricao", "")} |')
    for nome, motivo in cfg.get('formatos_proibidos', {}).items():
        L.append(f'| `{nome}` | **proibido** | — | {motivo} |')
    L += ['', 'As proporções são hipótese inicial, ajustadas pelos dados (nucleo/DADOS_E_CONFIANCA.md), não regra fixa.', '']
    for nome, f in cfg['formatos'].items():
        if f.get('estrutura'):
            L += [f'### Estrutura: `{nome}`', ''] + [f'{i}. {x}' for i, x in enumerate(f['estrutura'], 1)] + ['']
    if cfg.get('criterios_extras'):
        L += ['## Critérios extras na avaliação de ideias', '', '| id | Pergunta | Alerta |', '|---|---|---|']
        for c in cfg['criterios_extras']:
            al = f'< {c["alerta_abaixo_de"]}: {c.get("alerta", "")}' if 'alerta_abaixo_de' in c else ''
            L.append(f'| {c["id"]} | {c["pergunta"]} | {al} |')
        L.append('')
    if cfg.get('hipoteses_de_teste'):
        L += ['## Hipóteses de experimentação', ''] + [f'- {x}' for x in cfg['hipoteses_de_teste']] + ['']
    return '\n'.join(L)


def main(argv):
    cmd = argv[0] if argv else ''
    if cmd == 'doc':
        raiz = raiz_repo(os.getcwd()); cfg = carregar(os.path.join(raiz, 'canal.json'))
        alvo = os.path.join(raiz, 'ESTRATEGIA_CANAL.md'); novo = doc(cfg)
        if '--verificar' in argv:
            atual = open(alvo, encoding='utf-8').read() if os.path.exists(alvo) else ''
            ok = atual == novo
            print('[PASS] ESTRATEGIA_CANAL.md em dia com canal.json' if ok else '[FAIL] ESTRATEGIA_CANAL.md desatualizado: rode canal.py doc')
            return 0 if ok else 1
        with open(alvo, 'w', encoding='utf-8') as f: f.write(novo)
        print(f'gravado: {alvo}'); return 0
    caminho = argv[1] if len(argv) > 1 else None
    if cmd not in ('validar', 'formatos'):
        print(__doc__); return 2
    cfg = carregar(caminho)
    if cmd == 'validar':
        e = erros(cfg)
        for x in e: print(f'[FAIL] canal.json: {x}')
        if not e: print(f'[PASS] canal.json de {cfg["nome"]}: {len(cfg["formatos"])} formatos, {len(cfg.get("criterios_extras", []))} critérios extras')
        return 1 if e else 0
    for nome, f in cfg['formatos'].items():
        p = f.get('proporcao_inicial')
        print(f'{nome:28} {f["papel"]:12} {"" if p is None else f"{p:.0%}":>5}  {f.get("descricao", "")[:80]}')
    for nome, motivo in cfg.get('formatos_proibidos', {}).items():
        print(f'{nome:28} PROIBIDO      {motivo[:80]}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
