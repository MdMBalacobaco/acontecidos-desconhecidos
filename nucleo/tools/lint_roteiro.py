#!/usr/bin/env python3
"""Lint de roteiro narrado, para rodar ANTES de gerar a voz (poupa cota do TTS).

Uso:
    python3 tools/lint_roteiro.py CAMINHO_DO_ROTEIRO [--wps 2.8] [--min 34 --max 48] [--json]

Formatos aceitos (detecção automática):
  *.json  -> VIDEO_xx/SCRIPT/roteiro.json (campo linhas[].fala) ou episode.json (beats[].text)
  *.md    -> tabela markdown com coluna "Narração" ou "Texto"
  *.txt   -> uma ou mais frases por linha (script.txt do Acontecidos)

O lint mede só o que dá para medir no TEXTO. Os tempos são ESTIMADOS (palavras / wps)
e têm erro de ±1,5 s; confirme depois no alinhamento real (ASR) antes de aprovar.
Saída: PASS / WARN / FAIL por regra. Código de saída 1 se houver FAIL.

Origem das regras: curvas de retenção do YouTube Studio (17 Shorts, dez/2026):
a perda grande de público ocorre entre 5 s e ~25 s, e não nos primeiros 2 s.
"""
import argparse, json, re, statistics as st, sys

STOP = set("""a o as os um uma uns umas de do da dos das em no na nos nas por para pra com sem sobre entre
e ou mas que se como mais menos muito muita já ainda também só até quando onde quem qual quais
é são foi era ser está estão tem têm tinha ter há vai vão você vocês seu sua seus suas eu ele ela eles elas
isso isto esse essa esses essas aquele aquela lhe me te nos mesmo mesma tudo nada algo""".split())

TURN = re.compile(
    r"\b(mas|só que|porém|até que|e aí|então|ninguém|o pior|a pior|a parte|o detalhe|a pegadinha|esqueci|"
    r"descobr\w+|na verdade|acontece que|só que tem|o problema|o plot twist|a virada|de repente|"
    r"até hoje|ninguém sabe|nunca|jamais|o motivo|a razão|por causa|e o pior|piorou|mudou tudo|"
    r"ficou pior|só que não|spoiler)\b", re.I)
NUM = re.compile(r"\d|\b(mil|milhão|milhões|bilhão|bilhões|por cento|vezes|dobro|triplo|metade|zero)\b", re.I)
CTA = re.compile(r"\b(comenta\w*|conta nos coment\w+|marca(?!dor|ç)\w*|marque\w*|mand[ae]\w* (pra|pro|para)|mand[ae] (isso|essa|esse|este|esta)|(segue|siga)(?=\s+(o canal|a p[aá]gina|a gente|pra|para|por aqui|que)\b|\s*[.!,?]|\s*$)|salva|compartilha\w*|"
                 r"deix[ae] (seu|sua|aqui)|diz aí|me diz|responde|vota\w*)\b", re.I)
FILLER = re.compile(r"\b(você sabia que|prepare-se|chocante|incrível|inacreditável|vem comigo|fica até o fim|"
                    r"não vai acreditar|olha só|presta atenção|antes de começar|hoje vamos)\b", re.I)


# palavras/s MEDIDAS (palavras do roteiro / duração do vídeo publicado) nos Shorts de dez/2026
PRESET = {"fisica": 2.35, "valdo": 2.45, "escolha": 3.1, "acontecidos": 3.4}


def words(s):
    return re.findall(r"[\wÀ-ÿ'-]+", s, flags=re.UNICODE)


def content_words(s):
    return {w.lower() for w in words(s) if len(w) >= 4 and w.lower() not in STOP}


def split_sentences(text):
    text = text.replace("...", "…").strip()
    parts = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-ÚÉ¿¡\"“0-9])", text)
    return [p.strip() for p in parts if p.strip()]


TAGS_OK = {"piada", "virada", "dado", "pergunta", "escalada", "callback", "rehook", "revelação", "revelacao", "surpresa"}


def parse_tags(raw):
    return {x.strip().lower() for x in re.split(r"[,/;]", raw or "") if x.strip().lower() in TAGS_OK}


def load(path):
    units = []
    tags = []
    if path.endswith(".json"):
        d = json.load(open(path, encoding="utf-8"))
        if "linhas" in d:
            units = [l.get("fala", "") for l in d["linhas"]]
            tags = [parse_tags(l.get("recompensa", "")) for l in d["linhas"]]
        elif "beats" in d:
            units = [b.get("text", "") for b in d["beats"]]
            tags = [parse_tags(b.get("recompensa", "")) for b in d["beats"]]
        else:
            sys.exit("json sem 'linhas' nem 'beats'")
    elif path.endswith(".md"):
        col = rcol = None
        for ln in open(path, encoding="utf-8"):
            if not ln.lstrip().startswith("|"):
                continue
            cells = [c.strip() for c in ln.strip().strip("|").split("|")]
            if all(re.fullmatch(r":?-{2,}:?", c) for c in cells if c):
                continue
            low = [c.lower() for c in cells]
            if col is None:
                for name in ("narração", "narracao", "texto", "fala"):
                    if name in low:
                        col = low.index(name)
                        break
                for name in ("recompensa", "tipo de recompensa"):
                    if name in low:
                        rcol = low.index(name)
                continue
            if col is not None and col < len(cells) and cells[col]:
                units.append(cells[col])
                tags.append(parse_tags(cells[rcol]) if rcol is not None and rcol < len(cells) else set())
            if col is None:
                continue
    else:
        for l in open(path, encoding="utf-8"):
            l = l.strip()
            if not l or l.startswith("#"):
                continue
            m = re.search(r"\{([^}]*)\}\s*$", l)
            tags.append(parse_tags(m.group(1)) if m else set())
            units.append(l[:m.start()].strip() if m else l)
    units = [re.sub(r"\[[^\]]*\]|\*", "", u).strip() for u in units]
    tags = (tags + [set()] * len(units))[:len(units)]
    pairs = [(u, tg) for u, tg in zip(units, tags) if u]
    return pairs


def analyse(units, wps):
    sents = []
    stags = []
    for u, tg in units:
        ss = split_sentences(u)
        sents += ss
        # 'rehook' vale a partir do INÍCIO da unidade; as demais tags, no FIM (onde a piada cai)
        first = {x for x in tg if x == "rehook"}
        last = tg - first
        if len(ss) == 1:
            stags.append(tg)
        else:
            stags += [first] + [set()] * (len(ss) - 2) + [last]
    t = 0.0
    seen = set()
    rows = []
    prev_len = 0
    for i, s in enumerate(sents):
        n = len(words(s))
        cw = content_words(s)
        novelty = len(cw - seen) / len(cw) if cw else 0.0
        markers = ["tag:" + x for x in sorted(stags[i])]
        if "?" in s: markers.append("pergunta")
        if TURN.search(s): markers.append("virada")
        if NUM.search(s): markers.append("número")
        if s.rstrip().endswith("!"): markers.append("exclamação")
        if n <= 7 and prev_len >= 12: markers.append("quebra-de-ritmo")
        rows.append(dict(i=i, text=s, words=n, start=round(t, 1), novelty=round(novelty, 2),
                         markers=markers, tagged=bool(stags[i]), tags=sorted(stags[i]), cta=bool(CTA.search(s)), filler=bool(FILLER.search(s))))
        seen |= cw
        t += n / wps  # wps já é medido de ponta a ponta (inclui pausas)
        prev_len = n
    return rows, round(t, 1)


def lint(rows, total, a):
    res = []
    tagged = any(r["tagged"] for r in rows)
    mode = "tags" if tagged else "heurístico (sem coluna Recompensa: resultado indicativo)"

    def add(rule, level, msg):
        if not tagged and level == "FAIL" and rule[:2] in ("R2", "R3", "R4"):
            level = "WARN"  # sem tags o lint só adivinha; não bloqueia
        res.append((rule, level, msg))

    if not rows:
        add("R0", "FAIL", "roteiro vazio")
        return res
    add("modo", "INFO", mode)
    # R1 gancho (soft: a abertura já funciona nos dados; só barra exagero)
    h = rows[0]
    if h["words"] > 24: add("R1 gancho", "FAIL", f"1ª frase com {h['words']} palavras (>24)")
    elif h["words"] > 16: add("R1 gancho", "WARN", f"1ª frase com {h['words']} palavras (>16)")
    else: add("R1 gancho", "PASS", f"1ª frase com {h['words']} palavras")
    if h["filler"]: add("R1b clichê", "WARN", "gancho abre com fórmula gasta")
    # R2 rehook com informação nova na janela 4,5-9 s
    win = [r for r in rows if 4.5 <= r["start"] <= 9.0 and r["i"] > 0]
    if tagged:
        good = [r for r in win if "rehook" in r["tags"] and r["novelty"] >= 0.5]
        has_tag = [r for r in rows if "rehook" in r["tags"]]
    else:
        good = [r for r in win if r["novelty"] >= 0.5 and r["markers"]]
        has_tag = []
    if good: add("R2 rehook 5-8 s", "PASS", f"frase {good[0]['i']+1} em ~{good[0]['start']} s ({', '.join(good[0]['markers'])}; novidade {good[0]['novelty']})")
    elif has_tag: add("R2 rehook 5-8 s", "FAIL", f"rehook declarado na frase {has_tag[0]['i']+1}, mas em ~{has_tag[0]['start']} s (fora de 4,5-9 s) ou sem informação nova")
    elif win: add("R2 rehook 5-8 s", "FAIL", "há frases na janela, mas nenhuma tem virada/pergunta/número e informação nova")
    else: add("R2 rehook 5-8 s", "FAIL", "nenhuma frase começa entre 4,5 e 9 s (frase muito longa cobrindo a janela)")
    # R3 zonas sem recompensa
    rew = [r for r in rows if r["markers"] or r["i"] == 0]
    gaps = [(y["start"] - x["start"], x["i"] + 1, y["i"] + 1) for x, y in zip(rew, rew[1:])]
    gaps.append((total - rew[-1]["start"], rew[-1]["i"] + 1, "fim"))
    worst = max(gaps)
    if worst[0] > 9.5: add("R3 zona morta", "FAIL", f"{worst[0]:.1f} s sem recompensa entre frases {worst[1]} e {worst[2]}")
    elif worst[0] > 7.0: add("R3 zona morta", "WARN", f"{worst[0]:.1f} s sem recompensa entre frases {worst[1]} e {worst[2]}")
    else: add("R3 zona morta", "PASS", f"maior intervalo sem recompensa: {worst[0]:.1f} s")
    run = mx = 0
    for r in rows[1:]:
        if r["markers"] or r["cta"]: run = 0
        else: run += 1
        mx = max(mx, run)
    if mx >= 3: add("R4 explicação seguida", "FAIL", f"{mx} frases seguidas só explicando")
    elif mx == 2: add("R4 explicação seguida", "WARN", "2 frases seguidas só explicando")
    else: add("R4 explicação seguida", "PASS", "no máximo 1 frase seguida só explicando")
    # R5 ritmo e frases longas
    lens = [r["words"] for r in rows]
    longs = [r["i"] + 1 for r in rows if r["words"] > 24]
    if longs: add("R5 frase longa", "WARN", f"frases {longs} com mais de 24 palavras")
    cv = st.pstdev(lens) / st.mean(lens) if len(lens) > 2 else 0
    if cv < 0.30: add("R5b ritmo", "WARN", f"frases de tamanho muito parecido (variação {cv:.2f}); falta quebra de ritmo")
    else: add("R5b ritmo", "PASS", f"variação de tamanho das frases {cv:.2f}")
    # R6 CTA: blocos consecutivos de CTA contam como um; última frase com '?' também conta
    cand = [r["i"] for r in rows if r["cta"] or (r is rows[-1] and "?" in r["text"])]
    blocks = []
    for i in cand:
        if blocks and i - blocks[-1][-1] <= 1: blocks[-1].append(i)
        else: blocks.append([i])
    if blocks and blocks[-1][0] > 0 and rows[blocks[-1][0] - 1]["text"].rstrip().endswith("?"):
        blocks[-1].insert(0, blocks[-1][0] - 1)  # a pergunta que antecede o "Comenta." faz parte da CTA
    if not blocks: add("R6 CTA", "WARN", "termina sem pedido: certo se o payoff fecha o vídeo; registre a escolha")
    elif len(blocks) > 1: add("R6 CTA", "FAIL", f"{len(blocks)} pedidos de ação separados (só 1)")
    else:
        idx = blocks[0][0]; c = rows[idx]
        ctext = " ".join(rows[k]["text"] for k in blocks[0])
        cwn = len(words(ctext))
        body = set().union(*[content_words(r["text"]) for r in rows[:idx]]) if idx else set()
        pref = lambda ws: {w[:5] for w in ws}
        bound = len(pref(content_words(ctext)) & pref(body)) >= 1 and "?" in ctext
        pos = c["start"] / total if total else 1
        if cwn > 16: add("R6 CTA", "WARN", f"CTA com {cwn} palavras (>16)")
        elif not bound: add("R6 CTA", "WARN", "CTA genérico: não é pergunta ligada ao conteúdo do vídeo")
        else: add("R6 CTA", "PASS", f"CTA em {pos:.0%} do vídeo, pergunta ligada ao conteúdo")
        before = rows[idx - 1] if idx else None
        if before is not None and not before["markers"]:
            add("R6b fecho", "WARN", "a frase antes da CTA não é virada/piada: o vídeo termina em explicação")
        elif before is not None:
            add("R6b fecho", "PASS", "a CTA vem depois de uma virada/piada")
    # R8 densidade: INDICADOR DE DIAGNÓSTICO, nunca bloqueio. Nos 16 Shorts medidos (dez/2026) foi o único fator
    # associado à retenção em 10 s (correlação negativa moderada), mas a amostra é pequena e mistura canais: confiança baixa (ver nucleo/DADOS_E_CONFIANCA.md).
    nw = sum(r["words"] for r in rows)
    budget = 2.8 * a.dur_alvo
    if nw > 1.15 * budget: add("R8 densidade (diagnóstico)", "WARN", f"{nw} palavras para ~{a.dur_alvo:.0f} s ({nw/a.dur_alvo:.2f}/s; referência {budget:.0f}): narração densa")
    elif nw > budget: add("R8 densidade (diagnóstico)", "WARN", f"{nw} palavras para ~{a.dur_alvo:.0f} s ({nw/a.dur_alvo:.2f}/s): pouco acima da referência de {budget:.0f}")
    else: add("R8 densidade (diagnóstico)", "PASS", f"{nw} palavras para ~{a.dur_alvo:.0f} s ({nw/a.dur_alvo:.2f}/s, referência {budget:.0f})")
    # R7 duração: só informativa. A duração é consequência da história (núcleo, ESTRATEGIA.md); --min/--max ficam
    # para quem quiser comparar com a faixa do canal, mas nunca viram aviso nem bloqueio.
    faixa = "dentro" if a.min <= total <= a.max else "fora"
    add("R7 duração (informativa)", "INFO", f"~{total:.0f} s estimados ({faixa} da faixa de referência {a.min:.0f}-{a.max:.0f} s)")
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("roteiro")
    ap.add_argument("--canal", choices=list(PRESET), help="define wps medido no canal")
    ap.add_argument("--wps", type=float, default=None, help="palavras por segundo da voz (sobrepõe --canal)")
    ap.add_argument("--dur-alvo", dest="dur_alvo", type=float, default=40, help="duração-alvo em s; define o orçamento de palavras (2,8 palavras/s)")
    ap.add_argument("--min", type=float, default=34)
    ap.add_argument("--max", type=float, default=48)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--timeline", action="store_true")
    a = ap.parse_args()
    if a.wps is None:
        a.wps = PRESET.get(a.canal, 2.7)
    rows, total = analyse(load(a.roteiro), a.wps)
    res = lint(rows, total, a)
    if a.json:
        print(json.dumps(dict(total=total, regras=res, frases=rows), ensure_ascii=False, indent=1));
    else:
        if a.timeline:
            for r in rows:
                print(f"{r['start']:5.1f}s {r['words']:2d}p nov{r['novelty']:.2f} {','.join(r['markers']) or '-':26} {r['text'][:90]}")
        for rule, lvl, msg in res:
            print(f"[{lvl:4}] {rule}: {msg}")
    sys.exit(1 if any(l == "FAIL" for _, l, _ in res) else 0)


if __name__ == "__main__":
    main()
