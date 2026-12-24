"""Painel em um arquivo HTML só: mostra o que espera por você e monta o texto da sua decisão. Não publica, não produz, não guarda nada no navegador."""
import html, json, os
from datetime import datetime
from . import agenda as A, contrato as C, loja as L, motor as M

h = lambda x: html.escape(str(x if x is not None else ''), True)
GRUPO = [('voce', 'Esperando você', {'AWAITING_FINAL_APPROVAL', 'AWAITING_PUBLICATION_AUTHORIZATION', 'WAITING_HUMAN', 'UNKNOWN_REMOTE_STATUS'}), ('parado', 'Parado', {'BLOCKED', 'WAITING_QUOTA', 'WAITING_ASSET', 'FAILED_RETRYABLE', 'FAILED_FINAL'}),
         ('anda', 'Andando', set(C.TRABALHO) | {'PRODUCTION_PLAN'}), ('pronto', 'Autorizado ou enviado', {'DISPATCH_READY', 'UPLOAD_PENDING', 'UPLOAD_CONFIRMED', 'PUBLISHED', 'PACKAGE_READY'}), ('fim', 'Cancelado', {'CANCELLED'})]
CSS = """:root{--f:#f6f5f1;--c:#fff;--t:#1d2321;--s:#5b6562;--l:#d9ddd8;--v:#0c6b58;--a:#8a5a00;--r:#a3301f}@media(prefers-color-scheme:dark){:root{--f:#151917;--c:#1e2422;--t:#edf1ee;--s:#a5b0ab;--l:#37413d;--v:#5fd0b4;--a:#f0bd5c;--r:#ff9c8b}}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:16px/1.5 system-ui,sans-serif}main{max-width:1040px;margin:auto;padding:20px 16px 60px}h1{font-size:1.6rem;margin:.2em 0;text-wrap:balance}h2{font-size:1.2rem;margin:1.8em 0 .5em}h3{font-size:1.02rem;margin:0}p{margin:.4em 0}
.s{color:var(--s);font-size:.92rem}.g{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))}.k{background:var(--c);border:1px solid var(--l);border-radius:10px;padding:14px;min-width:0;overflow-wrap:anywhere}.e{font-weight:600}.voce{color:var(--v)}.parado{color:var(--r)}.anda{color:var(--a)}
fieldset{border:0;padding:0;margin:.7em 0 0}legend{font-weight:600;padding:0}label{display:flex;gap:9px;align-items:center;min-height:44px}input[type=radio],input[type=checkbox]{width:20px;height:20px;flex:none}input[type=text],input[type=datetime-local],textarea{width:100%;font:inherit;padding:10px;border:1px solid var(--l);border-radius:8px;background:var(--f);color:var(--t)}
button{font:inherit;font-weight:600;min-height:46px;padding:0 18px;border-radius:8px;border:1px solid var(--v);background:var(--v);color:var(--f);margin:8px 8px 0 0}button.b{background:none;color:var(--v)}:focus-visible{outline:3px solid var(--a);outline-offset:2px}ol{margin:.5em 0;padding-left:1.2em}details{margin-top:.6em}summary{min-height:44px;display:flex;align-items:center;cursor:pointer}code{font-size:.9em}"""
JS = """const T=()=>{let o=['DECISÕES DO PAINEL · '+document.body.dataset.em,''];document.querySelectorAll('[data-job]').forEach(k=>{const r=k.querySelector('input[type=radio]:checked');if(!r)return;const q=k.querySelector('input[type=datetime-local]'),n=k.querySelector('input[type=text]'),c=[...k.querySelectorAll('input[type=checkbox]')];
o.push(k.dataset.canal+' / '+k.dataset.job,'  versão: '+k.dataset.versao,'  decisão: '+r.value);if(q&&r.value.startsWith('AUTORIZAR'))o.push('  quando (Brasília): '+(q.value||'FALTOU ESCOLHER'),'  destino: '+k.dataset.destino);if(c.length)o.push('  conferi: '+c.filter(x=>x.checked).length+' de '+c.length);if(n&&n.value.trim())o.push('  comentário: '+n.value.trim());o.push('')});return o.length>2?o.join('\\n'):''};
const S=document.getElementById('saida'),D=document.getElementById('dizer');document.getElementById('montar').onclick=()=>{S.value=T();D.textContent=S.value?'Texto pronto. Confira e copie.':'Você ainda não marcou nenhuma decisão.'};
document.getElementById('copiar').onclick=async()=>{S.value=S.value||T();if(!S.value){D.textContent='Você ainda não marcou nenhuma decisão.';return}try{await navigator.clipboard.writeText(S.value);D.textContent='Copiado. Cole na conversa.'}catch(e){S.focus();S.select();D.textContent='Selecionei o texto: use copiar do aparelho.'}};
document.getElementById('baixar').hidden=location.protocol!=='file:';document.getElementById('baixar').onclick=()=>{S.value=S.value||T();if(!S.value){D.textContent='Você ainda não marcou nenhuma decisão.';return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([S.value],{type:'text/plain;charset=utf-8'}));a.download='decisoes.txt';a.click();D.textContent='Arquivo decisoes.txt gerado.'};"""


def _cartao(E, nome, j):
    g = next(x[0] for x in GRUPO if j['state'] in x[2]); H = E.loja.historico(j['job_id']); par = [x for x in H if x['para'] in C.PARADAS]; dica = json.loads(par[-1]['dados'] or '{}').get('dica') if par and j['state'] in C.PARADAS else ''; v = next((x['sha256'][:12] for x in (j['stage_output_manifest'] or {}).get('master', [])), '')
    d = E.loja.dono(f"job:{j['episode_id']}"); morto = j['state'] in C.TRABALHO and not (d and d['viva']); fx = any(a.get('fixture') for a in j['approvals']); dest = ', '.join(f"{k} ({x['conta']})" for k, x in (E.cfg.get('destinos') or {}).items())
    o = [f'<article class="k" data-job="{h(j["episode_id"])}" data-canal="{h(nome)}" data-versao="{h(v)}" data-destino="{h(dest)}"><h3>{h(j["episode_id"])}</h3><p class="e {g}">{h(C.PT[j["state"]])}{" · parou no meio, dá para retomar" if morto else ""}</p>']
    if fx: o.append('<p class="s">Exemplo de teste: as aprovações deste cartão são simuladas.</p>')
    if j['state'] in C.PARADAS and par: o.append(f'<p>{h(par[-1]["motivo"].split(": ", 1)[-1])}</p>' + (f'<p class="s">O que fazer: {h(dica)}</p>' if dica else ''))
    opc = []
    if j['state'] == 'AWAITING_FINAL_APPROVAL': o.append(f'<p class="s">Arquivo: <code>{h(j["artifact_paths"].get("master"))}</code></p>'); opc = ['APROVAR O VÍDEO', 'REFAZER', 'DECIDIR DEPOIS']
    if j['state'] == 'AWAITING_PUBLICATION_AUTHORIZATION': o.append(f'<p class="s">Destino configurado: {h(dest)}</p>'); opc = ['AUTORIZAR A PUBLICAÇÃO', 'NÃO PUBLICAR', 'DECIDIR DEPOIS']
    if j['state'] == 'UNKNOWN_REMOTE_STATUS': opc = ['JÁ ESTÁ NO CANAL', 'NÃO ESTÁ NO CANAL']
    if opc:
        i = h(j['job_id']); o.append('<fieldset><legend>Sua decisão</legend>' + ''.join(f'<label><input type="radio" name="{i}" value="{h(x)}">{h(x.capitalize())}</label>' for x in opc) + '</fieldset>')
        if j['state'] == 'AWAITING_FINAL_APPROVAL': o.append(''.join(f'<label><input type="checkbox">{x}</label>' for x in ('Assisti inteiro, com som, no celular', 'A fala, a legenda e a imagem combinam')))
        if j['state'] == 'AWAITING_PUBLICATION_AUTHORIZATION': o.append(f'<label for="q{i}">Quando, no horário de Brasília</label><input type="datetime-local" id="q{i}">')
        o.append(f'<label for="c{i}">Comentário</label><input type="text" id="c{i}">')
    et = ''.join(f'<li>{h(s["id"])}: {h(s["status"])}{" em " + str(s["seconds"]).replace(".", ",") + " s" if s.get("seconds") else ""}{" (arquivo importado)" if s.get("origin") == "importado" else ""}</li>' for s in j['stages']); p = os.path.join(E.pasta(j), 'portoes.json'); A = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else []; ruim = [x for x in A if x['status'] != 'PASS']
    o.append(f'<details><summary>Etapas e conferências ({len(A) - len(ruim)} certas, {len(ruim)} para ver)</summary><ol>{et}</ol>' + ''.join(f'<p class="s"><b>{h(x["code"])}</b>: {h(x["evidence"])}</p>' for x in ruim) + '</details></article>'); return g, ''.join(o)


def gerar(raizes, saida):
    G = {g: [] for g, _, _ in GRUPO}; vazias = []; em = datetime.now(A.SP).strftime('%d/%m/%Y %H:%M'); topo = []
    for r in raizes:
        E = M.Esteira(r); nome = json.load(open(os.path.join(E.raiz, 'canal.json'), encoding='utf-8'))['nome']; T = E.loja.todos(); vivo = {j['episode_id'] for j in T if j['state'] != 'CANCELLED'}; J = [j for j in T if j['state'] != 'CANCELLED' or j['episode_id'] not in vivo]; J = list({(j['episode_id'], j['state'] == 'CANCELLED'): j for j in J}.values()); c = E.cota(); topo.append(f'<li><b>{h(nome)}</b>: {len(J)} episódio(s). ' + ('Voz pedida hoje: ' + '{} de {}'.format(*next(iter(c['usado'].values()))) if c.get('usado') else 'Cota de voz sem registro') + '.</li>')
        for j in J: g, x = _cartao(E, nome, j); G[g].append(x)
        if not J: vazias.append(nome)
    corpo = ''.join(f'<section><h2>{t} ({len(G[g])})</h2><div class="g">{"".join(G[g])}</div></section>' for g, t, _ in GRUPO if G[g]) or '<p>Nenhum episódio na esteira.</p>'
    L.gravar(os.path.abspath(saida), f'''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Painel das fábricas</title><style>{CSS}</style></head><body data-em="{h(em)}"><main><h1>Painel das fábricas</h1>
<p class="s">Retrato de {h(em)}, horário de Brasília. Esta página não publica e não produz: ela monta o texto da sua decisão. Para atualizar, gere o painel de novo.</p><ul class="s">{"".join(topo)}</ul>{corpo}
<section><h2>Mandar as decisões</h2><p class="s">Aprovar o vídeo e autorizar a publicação são duas decisões separadas.</p><button id="montar" class="b">Montar o texto</button><button id="copiar">Copiar decisões</button><button id="baixar" class="b">Baixar TXT</button><p id="dizer" role="status" class="s"></p><label for="saida">Texto</label><textarea id="saida" rows="8" readonly></textarea></section></main><script>{JS}</script></body></html>'''.encode()); return len(raizes)
