"""Guarda para o publicador antigo. DESLIGADA: nenhum workflow e nenhum publicador importa este arquivo (há teste para isso).

O problema: o publicador roda numa máquina que nasce vazia todo dia, então o registro de autorizações da esteira não está lá.
A saída: uma LICENÇA por vídeo e destino, com tudo escrito por extenso (hash completo do vídeo e dos textos, plataforma, conta, validade),
conferida por um verificador que prova quem autorizou, e um LIVRO que só deixa um envio começar por vez.
Guia: nucleo/ESTEIRA.md, seção "Fechar o desvio do publicador antigo"."""
import json, os
from datetime import datetime, timedelta
from . import contrato as C, envio as S, loja as L

CAMPOS = ('id', 'episodio', 'canal', 'plataforma', 'conta', 'master', 'metadados', 'a_partir_de', 'vale_ate', 'teste')


def licenca(E, job, plataforma, dias=3):
    """Transforma a autorização registrada na esteira num arquivo que viaja. Não autoriza nada sozinha: repete o que o dono já autorizou."""
    j = E.loja.ler(job); pac = S.abrir_pacote(E, j); a = S.autorizados(E, j, pac).get(plataforma); C.exigir(a, 'SEM_AUTORIZACAO', f'{plataforma} não foi autorizado', estado='WAITING_HUMAN'); p = a['preso_a']
    d = dict(episodio=j['episode_id'], canal=j['channel'], plataforma=plataforma, conta=p['conta'], master=p['master'], metadados=p['metadados'], a_partir_de=p['a_partir_de'], vale_ate=(datetime.fromisoformat(p['a_partir_de']) + timedelta(days=dias)).isoformat(), teste=bool(a['fixture'] or pac['fixture']))
    return dict(d, id=C.sha([d['episodio'], plataforma, d['conta'], d['master']]))


class LivroLocal:
    """Um arquivo por envio, criado com exclusividade: dois processos não começam o mesmo. No GitHub, a mesma regra vale criando uma referência git
    (o servidor recusa a segunda criação); essa versão remota não foi escrita, só descrita no guia."""
    def __init__(s, pasta): s.d = pasta; os.makedirs(pasta, exist_ok=True)
    def _p(s, i): C.exigir(len(i) == 64 and set(i) <= set('0123456789abcdef'), 'NOME_INVALIDO', 'identificador de licença inválido'); return os.path.join(s.d, i + '.json')
    def ler(s, i): return json.load(open(s._p(i), encoding='utf-8')) if os.path.exists(s._p(i)) else None
    def abrir(s, i, dado):
        try: f = os.open(s._p(i), os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError: return False
        with os.fdopen(f, 'w', encoding='utf-8') as x: json.dump(dict(dado, estado='ENVIANDO', em=L.agora()), x); x.flush(); os.fsync(x.fileno())
        return True
    def anotar(s, i, **k): L.gravar(s._p(i), dict(s.ler(i) or {}, **k, em=L.agora()))


def sem_verificador(lic): return None


class Guarda:
    """verificar(licenca) → quem autorizou, ou None. O padrão recusa tudo: quem ligar a guarda precisa dizer como se prova que foi o dono."""
    def __init__(s, cfg, livro, verificar=sem_verificador): s.ligada = (cfg.get('publicacao') or {}).get('guarda') == 'ligada'; s.livro, s.verificar = livro, verificar

    def antes(s, mp4, metadados, plataforma, conta, lic, agora=None):
        """Chamar imediatamente antes de enviar. Devolve o identificador do envio ou recusa com o motivo."""
        C.exigir(s.ligada, 'GUARDA_DESLIGADA', 'a guarda não está ligada nesta fábrica'); C.exigir(isinstance(lic, dict) and all(lic.get(k) not in (None, '') for k in CAMPOS), 'SEM_LICENCA', 'este vídeo não tem licença de envio', estado='WAITING_HUMAN')
        C.exigir(len(lic['master']) == 64 and lic['master'] == C.sha_arquivo(mp4), 'HASH_DIFERENTE', 'o arquivo não é o que foi autorizado'); C.exigir(len(lic['metadados']) == 64 and lic['metadados'] == C.sha(metadados), 'TEXTO_PUBLICO_MUDOU', 'título ou descrição não são os autorizados')
        C.exigir(lic['plataforma'] == plataforma, 'OUTRO_DESTINO', f'a licença é para {lic["plataforma"]}'); C.exigir(lic['conta'] == conta and 'CONFIRMAR' not in conta.upper(), 'CONTA_ERRADA', f'a licença é da conta {lic["conta"]}'); C.exigir(lic['id'] == C.sha([lic['episodio'], plataforma, conta, lic['master']]), 'LICENCA_ALTERADA', 'o identificador não bate com o conteúdo')
        t = agora or datetime.now().astimezone(); C.exigir(datetime.fromisoformat(lic['a_partir_de']) <= t, 'ANTES_DA_HORA', 'a janela autorizada ainda não chegou', estado='WAITING_HUMAN'); C.exigir(t <= datetime.fromisoformat(lic['vale_ate']), 'LICENCA_VENCIDA', 'a licença venceu', estado='WAITING_HUMAN')
        C.exigir(lic['teste'] is False, 'APROVACAO_SIMULADA', 'licença de teste não publica'); quem = s.verificar(lic); C.exigir(quem, 'AUTORIA_NAO_PROVADA', 'não dá para provar que foi o dono quem autorizou', estado='WAITING_HUMAN')
        x = s.livro.ler(lic['id'])
        if x and x['estado'] == 'NAO_SUBIU': s.livro.anotar(lic['id'], estado='ENVIANDO'); return lic['id']
        C.exigir(not x or x['estado'] != 'CONFIRMADO', 'JA_SUBIU', f"já está no ar: {x and x.get('remoto')}"); C.exigir(not x and s.livro.abrir(lic['id'], dict(episodio=lic['episodio'], plataforma=plataforma, conta=conta, master=lic['master'], quem=quem)), 'CONCILIAR_ANTES', 'um envio deste vídeo começou e não sei como terminou', estado='UNKNOWN_REMOTE_STATUS', dica='pergunte à plataforma antes de repetir'); return lic['id']

    def depois(s, i, remoto): C.exigir(remoto, 'SEM_COMPROVANTE', 'sem o identificador da plataforma o envio continua em dúvida', estado='UNKNOWN_REMOTE_STATUS'); s.livro.anotar(i, estado='CONFIRMADO', remoto=str(remoto))

    def conciliar(s, i, procurar):
        """procurar(registro) pergunta à plataforma: identificador se achou, False se tem certeza de que não está lá, None se não sabe."""
        x = s.livro.ler(i); C.exigir(x, 'NADA_A_CONCILIAR', 'não há envio com esse identificador')
        if x['estado'] == 'ENVIANDO':
            r = procurar(x)
            if r: s.livro.anotar(i, estado='CONFIRMADO', remoto=str(r))
            elif r is False: s.livro.anotar(i, estado='NAO_SUBIU')
        return s.livro.ler(i)['estado']
