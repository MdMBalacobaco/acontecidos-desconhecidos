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

## Roteiro narrado: regra e lint (dez/2026)

A narração é o que segura o espectador. Antes de aprovar um roteiro novo e **antes de gerar a voz**, siga a skill `roteiro-narrado` (`.claude/skills/roteiro-narrado/`) e as regras em `docs/ROTEIRO_NARRACAO.md`:

- rehook com informação nova entre 5 e 8 s;
- mapa de recompensas (cada unidade de narração declara `piada`, `virada`, `dado`, `pergunta`, `escalada`, `callback`, `revelação` ou `surpresa`);
- no máximo 2 frases seguidas só explicando; piada na última palavra;
- orçamento de palavras do canal; uma CTA em pergunta ligada ao conteúdo.

Rode `python3 tools/lint_roteiro.py <roteiro> --canal acontecidos --timeline`. FAIL = reescrever. O lint ainda **não** está ligado ao `qa` nem ao TTS; é checagem manual do roteirista. As skills `storytelling-hooks`, `retention-audit` e `channel-formula` (MIT, de yaxeen/storytelling-skills) são apoio. Os pontos 2 e 8 do checklist `virality` não bloqueiam roteiro de humor ou de história.

## Direção visual: checklist de retenção (dez/2026)

No storyboard de cada vídeo novo, consulte `docs/CHECKLIST_VISUAL_RETENCAO.md` (técnicas medidas em um Short de referência; análise em `docs/ANALISE_REFERENCIA_FERROVIA.md`). Escolha 2 a 4 técnicas que sirvam à história e anote no plano de tomadas. É apoio, não regra: não muda 40–50 s, CTA única nem `pop_check`.
