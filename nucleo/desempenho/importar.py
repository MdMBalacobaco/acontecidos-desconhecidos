"""Importa exportações oficiais para a base privada. Idempotente: importar de novo não duplica; valor corrigido vira nova versão, sem apagar a antiga.

Tipos reconhecidos: pasta/zip "Conteúdo" do YouTube Studio, zip "Retenção de público", metricas/youtube da coleta diária, planilha de Reels por página, e o TEMPLATE_IMPORTACAO_ANALYTICS.csv.
Vazio é "não informado" (null), nunca zero. Nada é casado só pelo título."""
import csv, datetime as dt, hashlib, io, json, os, re, shutil, unicodedata, zipfile
import xml.etree.ElementTree as ET
from . import base as B, definicoes as D

COLUNAS = {'youtube': {
    'conteudo': 'id', 'content': 'id', 'titulo do video': 'titulo', 'video title': 'titulo', 'horario de publicacao do video': 'publicado', 'video publish time': 'publicado', 'duracao': 'duracao_s', 'duration': 'duracao_s', 'data': 'data', 'date': 'data',
    'visualizacoes': 'views', 'views': 'views', 'visualizacoes intencionais': 'engaged_views', 'engaged views': 'engaged_views', 'duracao media da visualizacao': 'tempo_medio_s', 'average view duration': 'tempo_medio_s',
    'porcentagem visualizada media (%)': 'pct_media', 'average percentage viewed (%)': 'pct_media', 'continuaram assistindo (%)': 'continuaram_pct', 'stayed to watch (%)': 'continuaram_pct', 'tempo de exibicao (horas)': 'horas', 'watch time (hours)': 'horas',
    'inscritos': 'inscritos', 'subscribers': 'inscritos', 'impressoes de miniaturas': 'impressoes_miniatura', 'impressoes': 'impressoes_miniatura', 'impressions': 'impressoes_miniatura', 'taxa de cliques na miniatura (%)': 'ctr_pct', 'impressions click-through rate (%)': 'ctr_pct',
    'alcance unico': 'alcance_unico', 'espectadores unicos': 'espectadores_unicos', 'unique viewers': 'espectadores_unicos', 'media de visualizacoes por espectador': 'views_por_espectador', 'average views per viewer': 'views_por_espectador', 'novos espectadores': 'novos_espectadores', 'new viewers': 'novos_espectadores',
    'espectadores recorrentes': 'recorrentes', 'returning viewers': 'recorrentes', 'marcacoes "gostei"': 'curtidas', 'likes': 'curtidas', 'comentarios adicionados': 'comentarios', 'comments added': 'comentarios', 'compartilhamentos': 'compartilhamentos', 'shares': 'compartilhamentos'},
  'instagram': {'data': 'publicado', 'reel': 'titulo', 'views (ig)': 'views', 'views (ig+fb)': 'views_ig_fb', 'viewers': 'alcance', 'content interactions': 'interacoes', 'likes': 'curtidas', 'comments': 'comentarios', 'shares': 'compartilhamentos', 'saves': 'salvamentos', 'reposts': 'reposts', 'follows (seguidores ganhos)': 'inscritos', 'link': 'id'}}
MODELO = ['canal', 'plataforma', 'id_da_publicacao', 'publicado_em', 'fuso', 'duracao_s', 'coletado_em', 'tipo_observacao', 'inicio', 'fim', 'metrica', 'valor', 'sintetico']
OBS = {'acumulado', 'periodo', 'dia'}
PERCENTUAIS = {'continuaram_pct', 'ctr_pct', 'pulou_pct'}   # não passam de 100; pct_media e curva passam, por causa do laço
SHORT_MAX = 180
MESES = {m: i + 1 for i, m in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split())} | {'fev': 2, 'abr': 4, 'mai': 5, 'ago': 8, 'set': 9, 'out': 10, 'dez': 12}


def plano(s): return re.sub(r'\s+', ' ', ''.join(c for c in unicodedata.normalize('NFD', str(s)) if unicodedata.category(c) != 'Mn')).strip().lower()
def lema(s): return re.sub(r'[^a-z0-9]', '', ''.join(c for c in plano(s) if ord(c) < 128))
def sha(b): return hashlib.sha256(b if isinstance(b, bytes) else b.encode()).hexdigest()


def texto(b):
    for e in ('utf-8-sig', 'utf-16' if b[:2] in (b'\xff\xfe', b'\xfe\xff') else 'utf-8', 'cp1252'):
        try: return b.decode(e), e
        except UnicodeError: pass
    raise B.Recusado('CODIFICACAO', 'não consegui ler o texto do arquivo')


def tabela(b):
    t, e = texto(b); prim = t.split('\n', 1)[0]; sep = max(',;\t', key=prim.count)
    ls = list(csv.reader(io.StringIO(t), delimiter=sep)); return ls[0] if ls else [], ls[1:], dict(codificacao=e, separador=sep)


def locale(valores):
    """'br' (1.234,5) ou 'int' (1,234.5), pela coluna inteira. Ambíguo (só "1.234" ou só "1,234") = recusa: adivinhar troca mil por um."""
    br = any(re.fullmatch(r'-?(\d{1,3}(\.\d{3})+|\d+),\d+', v) and not re.fullmatch(r'-?\d{1,3},\d{3}', v) or re.fullmatch(r'-?\d{1,3}(\.\d{3}){2,}', v) for v in valores)
    it = any(re.fullmatch(r'-?(\d{1,3}(,\d{3})+|\d+)\.\d+', v) and not re.fullmatch(r'-?\d{1,3}\.\d{3}', v) or re.fullmatch(r'-?\d{1,3}(,\d{3}){2,}', v) for v in valores)
    if br and it: raise B.Recusado('DECIMAL_MISTURADO', 'o arquivo mistura vírgula e ponto como decimal')
    if br or it: return 'br' if br else 'int'
    return None if any(re.fullmatch(r'-?\d{1,3}[.,]\d{3}', v) for v in valores) else 'int'


def numero(v, loc):
    v = str(v).strip().replace('\u00a0', '').rstrip('%').strip()
    if v in ('', '-', '–', '—', 'N/A', 'n/a'): return None
    if re.fullmatch(r'\d+:\d{2}(:\d{2})?', v):
        s = 0
        for p in v.split(':'): s = s * 60 + int(p)
        return float(s)
    v = v.replace('.', '').replace(',', '.') if loc == 'br' else v.replace(',', '')
    return float(v)


def data(v):
    v = str(v).strip()
    if not v: return None
    m = re.fullmatch(r'([A-Za-zç]{3})[a-zç]*\.? (\d{1,2}), (\d{4})', v)
    if m and m[1].lower() in MESES: return dt.date(int(m[3]), MESES[m[1].lower()], int(m[2]))
    m = re.fullmatch(r'(\d{1,2}) (?:de )?([A-Za-zç]{3})[a-zç]*\.? (?:de )?(\d{4})', v)
    if m and m[2].lower() in MESES: return dt.date(int(m[3]), MESES[m[2].lower()], int(m[1]))
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', v[:10]) and (len(v) == 10 or v[10] in 'T '): return dt.date.fromisoformat(v[:10])
    m = re.fullmatch(r'(\d{1,2})/(\d{1,2})/(\d{4})', v)
    if m:
        a, b = int(m[1]), int(m[2])
        if a > 12: return dt.date(int(m[3]), b, a)
        raise B.Recusado('DATA_AMBIGUA', f'"{v}" pode ser dia/mês ou mês/dia; exporte como AAAA-MM-DD')
    raise ValueError(f'data inválida: "{v}"')


def quando(v, fuso='UTC'):
    """Instante em UTC. Só a data = meio-dia UTC, com precisão 'dia'."""
    v = str(v).strip()
    if len(v) <= 10 or not re.match(r'\d{4}-\d{2}-\d{2}[T ]', v): return dt.datetime.combine(data(v), dt.time(12), dt.timezone.utc), 'dia'
    x = dt.datetime.fromisoformat(v.replace('Z', '+00:00'))
    if x.tzinfo is None:
        from zoneinfo import ZoneInfo
        x = x.replace(tzinfo=ZoneInfo(fuso))
    return x.astimezone(dt.timezone.utc), 'hora'


class Importador:
    def __init__(self, con, pasta, canal, plataforma, seco=False, sintetico=False, conta_ok=None):
        self.con, self.pasta, self.canal, self.plat, self.seco, self.sint, self.conta_ok = con, pasta, canal, plataforma, seco, int(sintetico), conta_ok
        self.r = dict(novos=0, iguais=0, corrigidos=0, nulos=0, pontos=0, pendentes=0, publicacoes=0, avisos=[], fontes=[])

    # --- gravação ---
    def fonte(self, nome, b, tipo, ini=None, fim=None, em=None):
        h = sha(b); self.r['fontes'].append(h)
        if self.con.execute('SELECT 1 FROM Source WHERE source_sha=?', (h,)).fetchone(): self.r['avisos'].append(f'{nome}: já importado antes, nada mudou'); return None
        cam = os.path.join('fontes', self.canal, self.plat, f'{h[:12]}_{re.sub(r"[^A-Za-z0-9._-]+", "_", os.path.basename(nome))[-70:]}')
        self.con.execute('INSERT INTO Source VALUES(?,?,?,?,?,?,?,?,?,?,?)', (h, os.path.basename(nome), tipo, self.canal, self.plat, str(ini or ''), str(fim or ''), str(em or ''), self.sint, cam, json.dumps(dict(conta_ok=self.conta_ok), ensure_ascii=False)))
        if not self.seco:
            p = os.path.join(self.pasta, cam); os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'wb') as f: f.write(b)
        return h

    def pendente(self, h, linha, code, motivo, dados):
        self.con.execute('INSERT OR IGNORE INTO Unresolved VALUES(?,?,?,?,?,NULL)', (h, linha, code, motivo, json.dumps(dados, ensure_ascii=False))); self.r['pendentes'] += 1; self.r['avisos'].append(f'linha {linha}: {code}: {motivo}')

    def publicacao(self, rid, titulo=None, em=None, prec=None, dur=None, episodio=None, por=None, fuso='UTC'):
        x = self.con.execute('SELECT * FROM Publication WHERE platform=? AND remote_post_id=?', (self.plat, rid)).fetchone()
        fmt = None if dur is None else 'longo' if dur > SHORT_MAX else 'short'
        if x:
            if x['channel_id'] != self.canal: raise B.Recusado('CONTA_ERRADA', f'a publicação {rid} já é do canal "{x["channel_id"]}"; este arquivo não é do canal "{self.canal}"')
            novo = {}
            if em and (not x['published_at_utc'] or x['published_precision'] == 'dia' and prec == 'hora'): novo.update(published_at_utc=em.isoformat(), published_precision=prec)
            if dur is not None and x['duration_s'] is None: novo.update(duration_s=dur, destination_format=fmt)
            if titulo and not x['title']: novo['title'] = titulo
            if episodio and not x['episode_id']: novo.update(episode_id=episodio, mapped_by=por)
            if novo: self.con.execute(f'UPDATE Publication SET {",".join(k + "=?" for k in novo)} WHERE publication_id=?', (*novo.values(), x['publication_id']))
            return x['publication_id']
        pid = f'{self.canal}/{self.plat}/{rid}'
        self.con.execute('INSERT INTO Publication VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', (pid, episodio, self.canal, self.plat, None, rid, titulo, em and em.isoformat(), prec, fuso, dur, fmt, 'publicado', por, self.sint)); self.r['publicacoes'] += 1; return pid

    def medir(self, pid, met, val, tipo, ini, fim, cap, h, linha, flag=''):
        if val is None: self.r['nulos'] += 1; return
        if met not in D.METRICAS[self.plat]: raise B.Recusado('METRICA_DESCONHECIDA', f'"{met}" não está no dicionário de {self.plat}')
        if val < 0 and met != 'inscritos' or met in PERCENTUAIS and val > 100: self.pendente(h, linha, 'VALOR_FORA_DA_FAIXA', f'{met} = {val}', dict(publicacao=pid)); return
        p = self.con.execute('SELECT published_at_utc FROM Publication WHERE publication_id=?', (pid,)).fetchone()['published_at_utc']; pub = p and dt.datetime.fromisoformat(p)
        de = max(D.dia(ini), pub.date()) if pub and D.dia(ini) < pub.date() <= D.dia(fim) else D.dia(ini)
        did, mudou = D.definicao(self.plat, met, de, fim); fl = [flag] if flag else []
        if mudou: fl.append('definicao_mudou_no_intervalo')
        if tipo == 'periodo' and pub and D.dia(ini) > pub.date(): fl.append('vida_parcial')
        idade = round((cap - pub).total_seconds() / 3600, 1) if pub else None
        if idade is not None and idade < -24: self.pendente(h, linha, 'MEDIDO_ANTES_DE_PUBLICAR', f'{met} em {cap:%Y-%m-%d}, publicado em {pub:%Y-%m-%d}', dict(publicacao=pid)); return
        q = 'SELECT * FROM MetricSnapshot WHERE publication_id=? AND metric_name=? AND observation_type=? AND superseded_by IS NULL'
        k = [x for x in self.con.execute(q, (pid, met, tipo)) if (x['interval_start'], x['interval_end'], x['metric_definition_id']) == (str(ini), str(fim), did) and (tipo != 'acumulado' or x['captured_at_utc'] == cap.isoformat())]
        if k and abs(k[-1]['metric_value'] - val) < 1e-9: self.r['iguais'] += 1; return
        if tipo == 'acumulado' and D.METRICAS[self.plat][met]['unidade'] == 'eventos':
            a = self.con.execute(q + ' AND captured_at_utc<? ORDER BY captured_at_utc DESC', (pid, met, tipo, cap.isoformat())).fetchone()
            if a and a['metric_value'] > val: fl.append('acumulado_diminuiu')
        c = self.con.execute('INSERT INTO MetricSnapshot(publication_id,captured_at_utc,age_hours,interval_start,interval_end,metric_name,metric_value,unit,metric_definition_id,dimension_scope,source_file_sha,source_row,observation_type,quality_flag,version,synthetic) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                             (pid, cap.isoformat(), idade, str(ini), str(fim), met, val, D.METRICAS[self.plat][met]['unidade'], did, 'publicacao', h, linha, tipo, ' '.join(fl), k[-1]['version'] + 1 if k else 1, self.sint))
        if k: self.con.execute('UPDATE MetricSnapshot SET superseded_by=? WHERE snapshot_id=?', (c.lastrowid, k[-1]['snapshot_id'])); self.r['corrigidos'] += 1
        else: self.r['novos'] += 1

    def conta(self, ids):
        """O arquivo é mesmo deste canal? Um id de outro canal recusa tudo; nenhum id conhecido, quando o canal já tem ids, pede confirmação."""
        alheio = [r for r in self.con.execute(f'SELECT remote_post_id i, channel_id c FROM Publication WHERE platform=? AND remote_post_id IN ({",".join("?" * len(ids))})', (self.plat, *ids)) if r['c'] != self.canal]
        if alheio: raise B.Recusado('CONTA_ERRADA', f'{len(alheio)} publicação(ões) deste arquivo são do canal "{alheio[0]["c"]}", não do "{self.canal}"')
        tem = {r['i'] for r in self.con.execute('SELECT remote_post_id i FROM Publication WHERE platform=? AND channel_id=?', (self.plat, self.canal))}
        if tem and not tem & set(ids) and not self.conta_ok: raise B.Recusado('CONTA_NAO_CONFIRMADA', 'nenhuma publicação do arquivo é conhecida neste canal; confira a conta e use --conta-conferida "como conferiu"')

    # --- formatos ---
    def studio(self, nome, partes):
        """partes: {nome do csv: bytes}. A janela vem das datas do gráfico; sem ele, o arquivo não diz de quando é."""
        tab = next((b for n, b in partes.items() if plano(n).startswith(('dados da tabela', 'table data'))), None); gra = next((b for n, b in partes.items() if plano(n).startswith(('dados do gra', 'chart data'))), None)
        if tab is None: raise B.Recusado('SEM_TABELA', 'falta "Dados da tabela.csv"')
        if gra is None: raise B.Recusado('SEM_JANELA', 'falta "Dados do gráfico.csv", de onde sai o período')
        mapa = COLUNAS['youtube']; cg, lg, _ = tabela(gra); dias = sorted({l[0] for l in lg if l}); ini, fim = data(dias[0]), data(dias[-1]); cap = dt.datetime.combine(fim, dt.time(23, 59), dt.timezone.utc)
        cab, ls, info = tabela(tab); cols = [mapa.get(plano(c)) for c in cab]
        if 'id' not in cols or not {'views', 'engaged_views'} & set(cols): raise B.Recusado('COLUNA_AUSENTE', 'a tabela precisa de "Conteúdo" e de "Visualizações"')
        for c, m in zip(cab, cols):
            if m is None: self.r['avisos'].append(f'coluna ignorada (sem definição): {c}')
        ls = [l for l in ls if l and plano(l[0]) != 'total']; ix = cols.index('id'); ids = [l[ix].strip() for l in ls]; self.conta(ids)
        h = self.fonte(nome + '.tabela.csv', tab, 'youtube_studio_tabela', ini, fim, cap)
        loc = locale([l[i].strip() for l in ls for i, m in enumerate(cols) if m not in (None, 'id', 'titulo', 'publicado') and i < len(l)]) 
        if loc is None: raise B.Recusado('DECIMAL_AMBIGUO', 'não dá para saber se 1.234 é mil ou um vírgula dois')
        vistos = {}
        if h:
            for n, l in enumerate(ls, 2):
                d = dict(zip(cols, l)); rid = d['id'].strip()
                if not rid: self.pendente(h, n, 'SEM_ID', 'linha sem id do vídeo', dict(titulo=d.get('titulo'))); continue
                if rid in vistos: self.pendente(h, n, 'LINHA_REPETIDA', f'{rid} já apareceu na linha {vistos[rid]}', dict(id=rid)); continue
                vistos[rid] = n
                try: em, prec = quando(data(d['publicado']).isoformat()) if d.get('publicado') else (None, None)
                except ValueError as e: self.pendente(h, n, 'DATA_INVALIDA', str(e), dict(id=rid)); continue
                pid = self.publicacao(rid, d.get('titulo'), em, prec, numero(d.get('duracao_s', ''), loc))
                for m, v in d.items():
                    if m in D.METRICAS['youtube']:
                        try: x = numero(v, loc)
                        except ValueError: self.pendente(h, n, 'VALOR_INVALIDO', f'{m} = "{v}"', dict(id=rid)); continue
                        self.medir(pid, m, x, 'periodo', ini, fim, cap, h, n)
        met = mapa.get(plano(cg[-1])); h2 = self.fonte(nome + '.grafico.csv', gra, 'youtube_studio_dia', ini, fim, cap); ic = [mapa.get(plano(c)) for c in cg].index('id') if 'id' in [mapa.get(plano(c)) for c in cg] else None
        if h2 and ic is not None and met in ('views', 'engaged_views'):   # tempo médio por dia não se soma: fica de fora
            for n, l in enumerate(lg, 2):
                rid = l[ic].strip(); x = self.con.execute('SELECT publication_id p, published_at_utc d FROM Publication WHERE platform=? AND remote_post_id=?', (self.plat, rid)).fetchone()
                if x and D.dia(l[0]) >= D.dia(x['d']) - dt.timedelta(days=1): d = data(l[0]); self.medir(x['p'], met, numero(l[-1], loc), 'dia', d, d, dt.datetime.combine(d, dt.time(23, 59), dt.timezone.utc), h2, n)

    def curva(self, nome, partes):
        """Só casa com título igual E data de publicação igual ao início do período E um único candidato. Senão, fila de pendências."""
        tod = next((b for n, b in partes.items() if plano(n) == 'todos.csv' or plano(n) == 'all.csv'), None); org = next((b for n, b in partes.items() if plano(n).startswith(('organicos', 'organic.'))), None)
        if tod is None: raise B.Recusado('SEM_CURVA', 'falta "Todos.csv" na exportação de retenção')
        m = re.search(r'(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})_(.+?)(?:\.zip)?$', nome)
        if not m: raise B.Recusado('NOME_DA_CURVA', 'o nome do arquivo precisa do período e do título, como o Studio exporta')
        ini, fim, tit = data(m[1]), data(m[2]), lema(re.sub(r'_+', ' ', m[3])); cab, ls, _ = tabela(tod)
        # o nome do arquivo troca acento e símbolo por "_": compara só o que sobrou, na ordem
        casa = lambda t: re.fullmatch('.{0,3}'.join(map(re.escape, [p for p in re.split(r'_+', m[3].lower()) if p])).replace(r'\#', '') + '.{0,6}', re.sub(r'[^a-z0-9]', '', t.lower().encode('ascii', 'ignore').decode())) is not None
        cand = [r for r in self.con.execute('SELECT * FROM Publication WHERE platform=? AND channel_id=?', (self.plat, self.canal)) if r['published_at_utc'] and r['title'] and abs((D.dia(r['published_at_utc']) - ini).days) <= 1 and casa(r['title'])]
        h = self.fonte(nome + '.todos.csv', tod + b'\n#' + m[0].encode(), 'youtube_retencao', ini, fim, dt.datetime.combine(fim, dt.time(23, 59), dt.timezone.utc))
        if not h: return
        if len(cand) != 1: self.pendente(h, 0, 'CURVA_SEM_PAR', f'{len(cand)} publicação(ões) com esse título e essa data no canal "{self.canal}"', dict(arquivo=nome)); return
        p = cand[0]; dur = p['duration_s']; rel = {}
        if org:
            _c, lo, _i = tabela(org); rel = {float(l[0]): numero(l[2], 'int') for l in lo if len(l) > 2}
        for n, l in enumerate(ls, 2):
            pos, v = float(l[0]), numero(l[1], 'int')
            if not 0 <= pos <= 100: self.pendente(h, n, 'PONTO_FORA_DO_VIDEO', f'posição {pos}%', dict(publicacao=p['publication_id'])); continue
            if v is None or v < 0: continue
            self.con.execute('INSERT OR IGNORE INTO RetentionPoint VALUES(?,?,?,?,?,?,?,?,?)', (p['publication_id'], f'{ini}_{fim}', None if dur is None else round(pos / 100 * dur, 2), pos / 100, v, rel.get(pos), 'visualizações do vídeo no período', D.CURVA['youtube'][0], f'casada por título e data de publicação; fonte {h[:12]}')); self.r['pontos'] += 1

    def coleta(self, pasta_yt):
        """metricas/youtube/{videos.json,historico.jsonl} da coleta diária do repositório."""
        pub = B.repo_publico(pasta_yt); bruto = open(os.path.join(pasta_yt, 'videos.json'), 'rb').read(); d = json.loads(bruto)
        if pub:
            from importlib import import_module
            import sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools')); mau = import_module('verificar_publico').achados(d)
            if mau: raise B.Recusado('FONTE_PUBLICA_COM_DADO_PRIVADO', f'o repositório público tem campo de Analytics ({mau[0]}): tire de lá antes de importar')
        self.conta(list(d['videos'])); cap, _ = quando(d['coletado_em']); h = self.fonte('videos.json', bruto, 'youtube_coleta', fim=cap.date(), em=cap)
        nomes = dict(views='views', curtidas='curtidas', comentarios='comentarios'); an = dict(averageViewDuration='tempo_medio_s', averageViewPercentage='pct_media', subscribersGained='inscritos', subscribersLost='inscritos_perdidos', shares='compartilhamentos')
        if h:
            for n, (rid, v) in enumerate(d['videos'].items(), 1):
                em, prec = quando(v['publicado_em']); ep = v.get('video'); eid = ep and f'{self.canal}/{ep}'
                if ep: self.con.execute('INSERT OR IGNORE INTO Episode(episode_id,channel_id,internal_id,title,duration_s) VALUES(?,?,?,?,?)', (eid, self.canal, ep, v['titulo'], v.get('duracao_s')))
                pid = self.publicacao(rid, v['titulo'], em, prec, v.get('duracao_s'), eid, v.get('mapeado_por') and 'id na coleta')
                for a, b in nomes.items(): self.medir(pid, b, v.get(a), 'acumulado', em.date(), cap.date(), cap, h, n)
                for a, b in an.items(): self.medir(pid, b, (v.get('analytics') or {}).get(a), 'acumulado', em.date(), cap.date(), cap, h, n, 'analytics_com_atraso')
        hj = os.path.join(pasta_yt, 'historico.jsonl')
        if os.path.exists(hj):
            b = open(hj, 'rb').read(); h = self.fonte('historico.jsonl', b, 'youtube_coleta_dia', em=cap)
            for n, l in enumerate(b.decode().splitlines() if h else [], 1):
                if not l.strip(): continue
                x = json.loads(l); p = self.con.execute('SELECT * FROM Publication WHERE platform=? AND remote_post_id=?', (self.plat, x['youtube_id'])).fetchone()
                if not p: self.pendente(h, n, 'ID_DESCONHECIDO', x['youtube_id'], dict(id=x['youtube_id'])); continue
                c, _ = quando(x['data'])
                if c.date() == cap.date(): continue   # o mesmo retrato já entrou, com hora exata, por videos.json
                for a, m in nomes.items(): self.medir(p['publication_id'], m, x.get(a), 'acumulado', D.dia(p['published_at_utc']), c.date(), c, h, n, 'hora_estimada')

    def mapa(self, pasta):
        """Fila do publicador (JSONs com "origem" e o id que a plataforma devolveu) ou youtube_ids.json: liga publicação a episódio por id. Não traz medida nenhuma."""
        pares = {}
        if os.path.isfile(pasta): pares = {v.strip(): k for k, v in json.load(open(pasta, encoding='utf-8')).items() if not k.startswith('_') and isinstance(v, str) and v.strip()}
        else:
            def ids(o):
                if isinstance(o, dict):
                    if o.get('id') and 'youtu' in str(o.get('link')): yield str(o['id'])
                    for v in o.values(): yield from ids(v)
            for f in sorted(os.listdir(pasta)):
                if f.endswith('.json'): d = json.load(open(os.path.join(pasta, f), encoding='utf-8')); pares.update({i: d.get('origem') for i in ids(d) if d.get('origem')})
        for i, ep in pares.items():
            x = self.con.execute('SELECT * FROM Publication WHERE platform=? AND remote_post_id=?', (self.plat, i)).fetchone()
            if not x: self.r['avisos'].append(f'{ep}: o id {i} não está em nenhuma tabela importada'); continue
            if x['channel_id'] != self.canal: raise B.Recusado('CONTA_ERRADA', f'{i} é do canal "{x["channel_id"]}"')
            eid = f'{self.canal}/{ep}'
            if x['episode_id'] and x['episode_id'] != eid: self.r['avisos'].append(f'{i}: já ligado a {x["episode_id"]}, e aqui aparece como {eid}; deixei como estava'); continue
            self.con.execute('INSERT OR IGNORE INTO Episode(episode_id,channel_id,internal_id,title,duration_s) VALUES(?,?,?,?,?)', (eid, self.canal, ep, x['title'], x['duration_s'])); self.con.execute('UPDATE Publication SET episode_id=?, mapped_by=COALESCE(mapped_by,?) WHERE publication_id=?', (eid, 'id no registro do publicador', x['publication_id'])); self.r['ligados'] = self.r.get('ligados', 0) + 1

    def reels(self, nome, b, aba, coletado):
        cab, ls = planilha(b)[aba]; mapa = COLUNAS['instagram']; cols = [mapa.get(plano(c)) for c in cab]
        if not {'id', 'views'} <= set(cols): raise B.Recusado('COLUNA_AUSENTE', 'a aba precisa de "Link" e "Views (IG)"')
        ls = [l for l in ls if len(l) > cols.index('id') and '/reel/' in str(l[cols.index('id')])]; rid = lambda l: re.search(r'/reel/([^/?]+)', l[cols.index('id')])[1]; self.conta([rid(l) for l in ls])
        cap, _ = quando(coletado); h = self.fonte(f'{nome}.{aba}.json', json.dumps([cab, ls, str(coletado)], ensure_ascii=False).encode(), 'instagram_tabela', fim=cap.date(), em=cap)
        for n, l in enumerate(ls if h else [], 2):
            d = dict(zip(cols, l)); em, prec = quando(d['publicado']); pid = self.publicacao(rid(l), d.get('titulo'), em, prec)
            for m, v in d.items():
                if m in D.METRICAS['instagram']: self.medir(pid, m, numero(v, 'int'), 'acumulado', em.date(), cap.date(), cap, h, n, 'tabela_de_terceiro')

    def modelo(self, nome, b):
        cab, ls, _ = tabela(b); cab = [plano(c) for c in cab]; falta = [c for c in MODELO if c not in cab]
        if falta: raise B.Recusado('COLUNA_AUSENTE', 'faltam no modelo: ' + ', '.join(falta))
        ds = [(n, dict(zip(cab, l))) for n, l in enumerate(ls, 2) if l and not l[0].startswith('#')]; out = {(x['canal'], x['plataforma']) for _n, x in ds} - {(self.canal, self.plat)}
        if out: raise B.Recusado('CONTA_ERRADA', f'há linhas de {sorted(out)[0]}; importe um canal e uma plataforma por vez')
        s = {plano(x['sintetico']) in ('sim', '1', 'true') for _n, x in ds}
        if len(s) > 1: raise B.Recusado('SINTETICO_MISTURADO', 'dado sintético e real no mesmo arquivo')
        if s == {True} and not self.sint: raise B.Recusado('SINTETICO_SEM_MARCA', 'arquivo sintético: use --sintetico e uma base separada')
        self.conta(sorted({x['id_da_publicacao'].strip() for _n, x in ds})); h = self.fonte(nome, b, 'modelo'); loc = locale([x['valor'].strip() for _n, x in ds])
        if loc is None: raise B.Recusado('DECIMAL_AMBIGUO', 'não dá para saber se 1.234 é mil ou um vírgula dois')
        for n, x in ds if h else []:
            try:
                if x['tipo_observacao'] not in OBS: raise ValueError(f'tipo_observacao deve ser um de {sorted(OBS)}')
                em, prec = quando(x['publicado_em'], x['fuso'] or 'UTC'); cap, _p = quando(x['coletado_em'], x['fuso'] or 'UTC'); ini = data(x['inicio']) if x['inicio'] else em.date(); fim = data(x['fim']) if x['fim'] else cap.date(); v = numero(x['valor'], loc)
            except (ValueError, B.Recusado) as e: self.pendente(h, n, getattr(e, 'code', 'LINHA_INVALIDA'), str(e), x); continue
            self.medir(self.publicacao(x['id_da_publicacao'].strip(), None, em, prec, numero(x['duracao_s'], loc), fuso=x['fuso'] or 'UTC'), x['metrica'], v, x['tipo_observacao'], ini, fim, cap, h, n)


def planilha(b):
    """xlsx -> {aba: (cabeçalho, linhas)}, só com a biblioteca padrão."""
    n = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'; Z = zipfile.ZipFile(io.BytesIO(b)); nomes = [s.get('name') for s in ET.fromstring(Z.read('xl/workbook.xml')).iter(n + 'sheet')]; o = {}
    ss = [''.join(t.text or '' for t in s.iter(n + 't')) for s in ET.fromstring(Z.read('xl/sharedStrings.xml'))] if 'xl/sharedStrings.xml' in Z.namelist() else []
    for i, a in enumerate(nomes, 1):
        ls = []
        for r in ET.fromstring(Z.read(f'xl/worksheets/sheet{i}.xml')).iter(n + 'row'):
            l = []
            for c in r:
                k = 0
                for ch in re.match('[A-Z]+', c.get('r', 'A'))[0]: k = k * 26 + ord(ch) - 64
                v, s = c.find(n + 'v'), c.find(n + 'is'); x = ''.join(t.text or '' for t in s.iter(n + 't')) if s is not None else (v.text or '') if v is not None else ''
                l += [''] * (k - 1 - len(l)) + [ss[int(x)] if c.get('t') == 's' and x else x]
            ls.append(l)
        o[a] = (ls[0], ls[1:]) if ls else ([], [])
    return o


def partes(caminho):
    if os.path.isdir(caminho): return {f: open(os.path.join(caminho, f), 'rb').read() for f in sorted(os.listdir(caminho)) if f.lower().endswith('.csv')}
    Z = zipfile.ZipFile(caminho); fs = [i for i in Z.infolist() if not i.is_dir()]
    if sum(i.file_size for i in fs) > 50e6: raise B.Recusado('ARQUIVO_GRANDE', 'zip com mais de 50 MB aberto')
    return {os.path.basename(i.filename): Z.read(i) for i in fs}


def importar(con, pasta, caminho, plataforma, canal, seco=False, sintetico=False, conta_ok=None, aba=None, coletado=None):
    """Tudo ou nada: qualquer recusa desfaz a importação inteira. --dry-run faz tudo e desfaz."""
    if plataforma not in D.METRICAS: raise B.Recusado('PLATAFORMA', f'plataforma deve ser uma de {sorted(D.METRICAS)}')
    outro = {r[0] for r in con.execute('SELECT DISTINCT synthetic FROM Source')} - {int(sintetico)}
    if outro: raise B.Recusado('SINTETICO_MISTURADO', 'esta base já tem dados ' + ('reais' if sintetico else 'sintéticos') + '; use outra pasta')
    im = Importador(con, pasta, canal, plataforma, seco, sintetico, conta_ok); nome = os.path.basename(os.path.normpath(caminho)); antes = {r[0] for r in con.execute('SELECT stored_path FROM Source')}
    try:
        if os.path.isdir(caminho) and os.path.exists(os.path.join(caminho, 'videos.json')): im.coleta(caminho)
        elif caminho.endswith('youtube_ids.json') or os.path.isdir(caminho) and any(f.endswith('.json') for f in os.listdir(caminho)): im.mapa(caminho)
        elif caminho.lower().endswith('.xlsx'):
            if not aba or not coletado: raise B.Recusado('FALTA_ABA_OU_DATA', 'planilha de Reels: diga --aba e --coletado AAAA-MM-DD')
            im.reels(nome, open(caminho, 'rb').read(), aba, coletado)
        elif os.path.isdir(caminho) or caminho.lower().endswith('.zip'):
            p = partes(caminho); im.curva(re.sub(r'^[0-9a-f]{8}-', '', nome), p) if any(plano(n) in ('todos.csv', 'all.csv') for n in p) else im.studio(nome, p)
        else: im.modelo(nome, open(caminho, 'rb').read())
    except BaseException:
        con.rollback()
        for r in set(im.r['fontes']): 
            for a in _achar(pasta, r): a in antes or os.remove(os.path.join(pasta, a))
        raise
    con.rollback() if seco else con.commit(); return im.r


def _achar(pasta, h):
    for d, _s, fs in os.walk(os.path.join(pasta, 'fontes')):
        for f in fs:
            if f.startswith(h[:12] + '_'): yield os.path.relpath(os.path.join(d, f), pasta)


def modelo_csv():
    """Cabeçalho e exemplo inventado. Quem importar sem trocar "sim" por "nao" recebe recusa ou selo SINTÉTICO, nunca mistura."""
    b = 'exemplo,youtube,VIDEO_DE_EXEMPLO,2026-12-20T16:00:00,America/Sao_Paulo,42,2026-12-23T16:00:00,acumulado,,,'
    return ','.join(MODELO) + '\n' + ''.join(f'{b}{m},{v},sim\n' for m, v in (('views', '1200'), ('continuaram_pct', '"55,5"'), ('pct_media', '"61,2"'), ('tempo_medio_s', '"25,7"'), ('inscritos', '3'), ('compartilhamentos', '')))


def votos(con, raiz):
    """Decisões do dono viram Feedback: sinal editorial, nunca número de público."""
    c = json.load(open(os.path.join(raiz, 'canal.json'), encoding='utf-8'))['canal']; D_ = json.load(open(os.path.join(raiz, 'editorial', 'decisoes.json'), encoding='utf-8'))['decisoes']; n = 0
    with con:
        for d in D_:
            i = sha(json.dumps([c, d], ensure_ascii=False, sort_keys=True).encode()); n += con.execute('INSERT OR IGNORE INTO Feedback VALUES(?,?,?,?,?,?,?,?,?,?)', (i, f"{c}/{d['alvo']}", c, json.dumps(d.get('notas') or {}, ensure_ascii=False), d.get('prova'), None, f"{d['tipo']}: {d['decisao']}", d.get('por'), d.get('sha256'), d.get('em'))).rowcount
    return f'{c}: {n} decisões novas guardadas, separadas dos números de público'
