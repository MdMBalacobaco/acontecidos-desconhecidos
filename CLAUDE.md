# acontecidos-desconhecidos

## Gancho dos primeiros 3 s: skill `virality` (padrão dos 4 canais)

Antes de aprovar um roteiro novo (e antes de gerar a voz, para não gastar cota), passe o gancho (0–3 s) pela checklist de 8 pontos da skill `virality` (github.com/ootto-ai/claude-virality-skill, arquivo `virality/SKILL.md`):

1. Quadro 0 já em movimento (sem fade-in, tela preta ou quadro vazio).
2. Quadro 0 mostra algo que o espectador reconhece na hora.
3. O elemento principal ocupa pelo menos 40% do quadro e se move desde o quadro 1.
4. Algo extraordinário acontece antes dos 3 s.
5. A frase-chave aparece entre 1,2 s e 1,6 s, palavra por palavra, grande e com contraste.
6. A primeira palavra falada vem em até 0,5 s e é o assunto.
7. Funciona no mudo.
8. Fala da vida ou da conta do espectador, não de você nem de algo abstrato.

Se algum ponto falhar, reescreva o gancho antes do resto. A skill é um guia: a CTA e o formato seguem as regras deste arquivo. Não reedite episódios já publicados.

## Núcleo de crescimento (dez/2026, fluxo obrigatório)

O núcleo compartilhado das 4 fábricas está em `nucleo/` (cópia sincronizada do repositório privado `sfx-central`;
**não edite nada dentro de `nucleo/`**: o workflow "Núcleo" acusa a diferença). Guia: `nucleo/LEIA-ME.md`.
O que é deste canal fica em `canal.json` (formatos, critérios extras, identidade), `ESTRATEGIA_CANAL.md` (gerado:
`python3 nucleo/tools/canal.py doc`) e `APRENDIZADOS.md`.

1. **Antes da pauta:** ler `ESTRATEGIA_CANAL.md`, `APRENDIZADOS.md` e `metricas/RELATORIO.md`.
2. **Ideia:** comparar 2 ou mais ideias nos 12 critérios + transmissão social + extras do canal, em
   `ideias/avaliacoes/AAAA-MM-DD_<assunto>.json`, e validar com `python3 nucleo/tools/avaliacao.py ideia <arquivo>`.
   Apresentar ao dono a comparação junto com o texto da narração.
3. **Formato:** todo vídeo novo tem um formato do `canal.json` (nunca `legado`). Ao enfileirar: `python3 PUBLICADOR/enfileirar.py projetos/<ep> <md> --data AAAA-MM-DD --formato <formato>`
   (valida e registra antes de mexer no git; commit da fila e de `metricas/registro.json` juntos).
4. **Roteiro:** lint (abaixo) + checklist de 13 pontos em `avaliacao_roteiro.json` ao lado do roteiro
   (`python3 nucleo/tools/avaliacao.py roteiro <arquivo>`). Falha grave = reescrever antes da voz.
5. **Métricas:** o workflow "Métricas" coleta o YouTube todo dia (só leitura) e gera `metricas/RELATORIO.md`.
   Aprendizados só entram em `APRENDIZADOS.md` com o nível de confiança (`nucleo/DADOS_E_CONFIANCA.md`).
   Progresso no YPP: **só números do YouTube** deste canal; nada do Instagram entra nessa conta.
6. **Experimentos:** uma variável por vez, registrada antes (`python3 nucleo/tools/registro.py experimento ...`).
   5 vídeos por variante = leitura inicial, não conclusão.

Repositório **público**: a coleta grava só o que o YouTube já mostra publicamente (views, curtidas, nº de comentários,
inscritos) e contagens de comentários por categoria. Nunca grava Analytics (retenção, inscritos por vídeo), texto de
comentário nem quem comentou. Por isso o relatório deste canal fica sempre PARCIAL (`nucleo/DADOS_E_CONFIANCA.md`).


## Roteiro narrado: regra e lint (dez/2026)

A narração é o que segura o espectador. Antes de aprovar um roteiro novo e **antes de gerar a voz**, siga a skill `roteiro-narrado` (`.claude/skills/roteiro-narrado/`) e as regras em `docs/ROTEIRO_NARRACAO.md`:

- rehook com informação nova entre 5 e 8 s;
- mapa de recompensas (cada unidade de narração declara `piada`, `virada`, `dado`, `pergunta`, `escalada`, `callback`, `revelação` ou `surpresa`);
- no máximo 2 frases seguidas só explicando; piada na última palavra;
- referência de densidade do canal (diagnóstico, nunca bloqueio); uma CTA em pergunta ligada ao conteúdo.

Rode `python3 tools/lint_roteiro.py <roteiro> --canal acontecidos --timeline`. FAIL = reescrever. O lint ainda **não** está ligado ao `qa` nem ao TTS; é checagem manual do roteirista. Ele agora roda o lint do núcleo (`nucleo/tools/lint_roteiro.py`); R7 (duração) é informativa e R8 (densidade) só avisa. As skills `storytelling-hooks`, `retention-audit` e `channel-formula` (MIT, de yaxeen/storytelling-skills) são apoio. Os pontos 2 e 8 do checklist `virality` não bloqueiam roteiro de humor ou de história.

## Direção visual: checklist de retenção (dez/2026)

Atuação, câmera e luz dos vídeos novos: `docs/DIRECAO_CINEMA.md` (opt-in; não muda o traço nem os episódios prontos).
No storyboard de cada vídeo novo, consulte `docs/CHECKLIST_VISUAL_RETENCAO.md` (técnicas medidas em um Short de referência; análise em `docs/ANALISE_REFERENCIA_FERROVIA.md`). Escolha 2 a 4 técnicas que sirvam à história e anote no plano de tomadas. É apoio, não regra: não muda 40–50 s, CTA única nem `pop_check`.
