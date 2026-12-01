#!/usr/bin/env python3
"""Coloca um episódio pronto na fila de publicação (Acontecidos Desconhecidos).

  python3 PUBLICADOR/enfileirar.py projetos/ep03-microondas metadados/ep03_descricoes_plataformas.md --data 2026-12-04 [--sem-push]

Textos: seções "YouTube Shorts" (**Título:** / **Descrição:**) e "Instagram Reels" do .md de metadados.
Vídeo: o mp4 mais recente de <projeto>/out/. O mp4 vai para um ramo só dele (video/<data>_<canal>_<ep>), criado sem
checkout (git plumbing); o item vai para PUBLICADOR/fila/ no ramo atual. O publicador (GitHub Actions) apaga o ramo
depois que o vídeo sai em todas as plataformas ativas.
"""
import argparse, datetime as dt, glob, json, os, re, subprocess, sys, tempfile, time

AQUI = os.path.dirname(os.path.abspath(__file__))
LIMITE_MB = 95  # o GitHub recusa arquivos acima de 100 MB


def git(*a, entrada=None, cwd=None):
    r = subprocess.run(['git', *a], input=entrada, capture_output=True, text=True, cwd=cwd)
    if r.returncode: sys.exit(f"git {' '.join(a)} falhou: {r.stderr.strip()}")
    return r.stdout.strip()


def secoes(md):
    out = {}
    for bloco in re.split(r'\n## ', '\n' + md)[1:]:
        nome, _, corpo = bloco.partition('\n')
        out[nome.strip()] = re.sub(r'\n-{3,}\s*$', '', corpo.strip()).strip()
    return out


def textos(md_p):
    s = secoes(open(md_p, encoding='utf-8').read())
    yt, ig = s.get('YouTube Shorts', ''), s.get('Instagram Reels', '')
    m = re.search(r'\*\*Título:\*\*\s*(.+)', yt)
    if not m or '**Descrição:**' not in yt or not ig: sys.exit(f'{md_p}: faltam **Título:**, **Descrição:** ou a seção Instagram Reels')
    desc = yt.split('**Descrição:**', 1)[1].strip()
    tags = re.findall(r'#(\w+)', desc.strip().splitlines()[-1])
    return {'titulo': m.group(1).strip(), 'hashtags': ['#' + t for t in tags],
            'youtube': {'titulo': m.group(1).strip(), 'descricao': desc}, 'instagram': {'legenda': ig}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('projeto'); ap.add_argument('md'); ap.add_argument('--data', required=True, help='AAAA-MM-DD (dia da publicação)')
    ap.add_argument('--canal', default='acontecidos'); ap.add_argument('--mp4', help='caminho do mp4 (padrão: o mais recente de <projeto>/out/)')
    ap.add_argument('--sem-push', action='store_true', help='só prepara localmente (testes)')
    ap.add_argument('--remoto', default='origin')
    a = ap.parse_args()

    dt.date.fromisoformat(a.data)
    proj = os.path.abspath(a.projeto); ep = os.path.basename(proj.rstrip('/'))
    with open(os.path.join(AQUI, 'canais.json'), encoding='utf-8') as f:
        if a.canal not in json.load(f)['canais']: sys.exit(f'canal {a.canal!r} não existe em PUBLICADOR/canais.json')
    mp4 = a.mp4 or max(glob.glob(os.path.join(proj, 'out', '*.mp4')), key=os.path.getmtime, default=None)
    if not mp4 or not os.path.isfile(mp4): sys.exit(f'mp4 final de {ep} não encontrado em {proj}/out/')
    if os.path.getsize(mp4) > LIMITE_MB * 2**20:  # recomprime só se precisar (Shorts/Reels recomprimem de qualquer jeito)
        menor = os.path.join(tempfile.mkdtemp(), os.path.basename(mp4))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp4, '-c:v', 'libx264', '-crf', '20', '-maxrate', '9M', '-bufsize', '18M',
                        '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', menor], check=True)
        mp4 = menor
        if os.path.getsize(mp4) > LIMITE_MB * 2**20: sys.exit('mp4 continua acima de 95 MB mesmo recomprimido')

    base = f'{a.data}_{a.canal}_{ep}'; ramo = f'video/{base}'; nome = f'{base}.mp4'
    item = {'canal': a.canal, 'data': a.data, 'video': nome, 'ramo': ramo, 'origem': ep, **textos(a.md)}
    raiz = git('rev-parse', '--show-toplevel')
    destino = os.path.join(raiz, 'PUBLICADOR', 'fila', f'{base}.json')
    if glob.glob(os.path.join(raiz, 'PUBLICADOR', 'fila', f'*_{a.canal}_{ep}.json')): sys.exit(f'{ep} já está na fila')

    # ramo do vídeo: um commit órfão com só este arquivo, sem mexer na pasta de trabalho
    blob = git('hash-object', '-w', mp4, cwd=raiz)
    arvore = git('mktree', entrada=f'100644 blob {blob}\t{nome}\n', cwd=raiz)
    commit = git('commit-tree', arvore, '-m', f'vídeo para publicar: {nome}', cwd=raiz)
    git('update-ref', f'refs/heads/{ramo}', commit, cwd=raiz)
    with open(destino, 'w', encoding='utf-8') as f: json.dump(item, f, ensure_ascii=False, indent=1); f.write('\n')
    print(f'na fila: {os.path.relpath(destino, raiz)} · ramo {ramo} · {os.path.getsize(mp4) / 2**20:.1f} MB')
    if a.sem_push: return
    for t in range(4):
        r = subprocess.run(['git', 'push', '-q', a.remoto, f'refs/heads/{ramo}:refs/heads/{ramo}'], cwd=raiz, capture_output=True, text=True)
        if not r.returncode: print('ramo enviado ao GitHub (faça commit e push da fila)'); return
        print(f'  push falhou ({r.stderr.strip()[:200]}); tentando de novo'); time.sleep(4 * (t + 1))
    sys.exit(f'não consegui enviar {ramo}')


if __name__ == '__main__':
    main()
