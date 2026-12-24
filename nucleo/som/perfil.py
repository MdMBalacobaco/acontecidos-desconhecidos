"""Perfil sonoro do canal (som/perfil.json na fábrica). O núcleo processa igual para todos; o perfil decide a linguagem."""
import json, os
from pathlib import Path

PADRAO = {
    'versao': 1, 'modo': 'legado',                                    # legado = mixador antigo da fábrica | eventos = direção sonora
    'nivel_db': {'essential': -6, 'support': -12, 'ornament': -16},   # pico de energia do som em relação à voz
    'nivel_intensidade_db': {'1': -3, '2': 0, '3': 2},
    'sob_fala_db': {'essential': -3, 'support': -4, 'ornament': -6},   # recuo quando cai em cima da fala
    'ambiente_db': -24, 'ambiente_vao_db': 4,                          # nível do ambiente e quanto ele sobe quando não há fala
    'plano_db': {'near': 1, 'mid': 0, 'far': -4},
    'pan_max': .4, 'ganho_min_db': -30, 'ganho_max_db': -2,
    'eq_sob_fala_db': -3,                                              # alívio de 1,5 a 4 kHz do som que cai em cima da fala
    'duck': {'ataque_ms': 40, 'solta_ms': 250, 'ambiente_db': -3},
    'reverb': {'mix_db': -18}, 'repeticao': {'sem_repetir': 2, 'pitch_semitons': .6, 'ganho_db': 1.0},
    'densidade': {'janela_s': 2.0, 'max_fala': 4, 'max_vao': 8, 'juntos_ms': 60, 'max_juntos': 3},
    'proibidos': [], 'vao_vazio_s': .7,
    'aproximacoes_aceitas': [],                                        # "acao/material" que uma pessoa ouviu e aceitou como aproximação
    'folga_voz_dbtp': None,                                            # ex. -3: abaixa TODAS as pistas juntas até a voz ter essa folga; o master devolve o volume
    'musica': {'permitida': False, 'sob_voz_db': -17, 'vao_db': 4, 'gag_db': -5, 'ataque_ms': 150, 'solta_ms': 700, 'entra_s': .5, 'sai_s': 1.2,
               'aprovada': None},                                          # trilha que o dono aprovou: {asset_id, de_s, aprovada_em, prova}. Só ela entra sozinha
    'master': {'lufs': -14, 'pico_dbtp': -1.5},
}


class ErroPerfil(ValueError):
    pass


def _junta(a, b, onde=''):
    out = dict(a)
    for k, v in b.items():
        if k.startswith('_'): continue
        if k not in a and k not in ('canal', 'direcao', 'familias', 'ambientes', 'paridade'): raise ErroPerfil(f'perfil: campo desconhecido "{onde}{k}"')
        out[k] = _junta(a[k], v, k + '.') if isinstance(a.get(k), dict) else v
    return out


def validar(p):
    er = []
    if p['modo'] not in ('legado', 'eventos'): er.append('modo precisa ser "legado" ou "eventos"')
    if not 0 <= p['pan_max'] <= .6: er.append('pan_max fora de 0 a 0,6')
    if not -18 <= p['master']['lufs'] <= -12: er.append('master.lufs fora de -18 a -12')
    if p['master']['pico_dbtp'] > -1: er.append('master.pico_dbtp precisa ser no máximo -1')
    if p['folga_voz_dbtp'] is not None and not -12 <= p['folga_voz_dbtp'] <= -1: er.append('folga_voz_dbtp fora de -12 a -1')
    if p['musica']['aprovada'] and not (p['musica']['permitida'] and p['musica']['aprovada'].get('asset_id')): er.append('musica.aprovada precisa de asset_id e de musica.permitida = true')
    if p['musica']['sob_voz_db'] > -8: er.append('musica.sob_voz_db acima de -8 encobre a fala')
    if p['repeticao']['pitch_semitons'] > 2: er.append('variação de tom acima de 2 semitons descaracteriza o som')
    return er


def ler(raiz):
    f = os.path.join(raiz, 'som', 'perfil.json')
    if not os.path.exists(f): return None                              # fábrica sem perfil: modo antigo, sem erro
    try: p = _junta(PADRAO, json.loads(Path(f).read_text(encoding='utf-8')))
    except json.JSONDecodeError as e: raise ErroPerfil(f'som/perfil.json não é um JSON válido: {e}')
    er = validar(p)
    if er: raise ErroPerfil('som/perfil.json: ' + '; '.join(er))
    return p
