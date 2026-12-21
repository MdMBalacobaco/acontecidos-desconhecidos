# Roteiro narrado: regras e checagem (v1, 15/12/2026)

Canal: **Acontecidos Desconhecidos**. A narração é o que segura o espectador. O visual acompanha. Este documento vale para roteiros novos; não reedite episódios publicados.

## Por que essas regras (dados de dezembro/2026)

Foram lidas 17 curvas de retenção do YouTube Studio dos 4 canais (4 do Escolha, 4 do Física, 5 do Valdo, 4 do Acontecidos) e as tabelas de 48 Shorts e 44 Reels.

- **A abertura funciona.** Aos 3% do vídeo (≈1–2 s) ainda assistem 95% do público (faixa 93–98%).
- **A perda grande está depois da premissa.** Entre 5 s e 10 s, vários Shorts caem de ~0,85 para ~0,50 do público inicial (Sombra do Valdo 0,88→0,50; Dois impérios 0,85→0,51; Teletransporte 0,87→0,59). Mediana aos 25%: 0,58. Aos 50%: 0,46. No fim: 0,23.
- **Mais palavras, menos público aos 10 s.** Correlação de Spearman −0,55 entre palavras do roteiro e a retenção aos 10 s (n=16); dentro do Física e do Valdo o sinal tem o mesmo sentido. Por canal: Física (fala mais lenta, ≈2,3 palavras/s) tem a melhor retenção média aos 10 s (0,72); Acontecidos (≈3,4 palavras/s, 149–161 palavras) a pior (0,58). Canal e tema estão misturados com a densidade, então isto é um sinal, não uma prova.
- **O resto não é provado.** O lint de marcadores (virada, pergunta, número) que testei nos 17 roteiros publicados **não** previu a retenção (correlações +0,23 e −0,37, n=16). Por isso a regra do rehook e do mapa de recompensas é uma **hipótese de roteiro a testar** (ver "Teste"), e não uma lei.

## As regras

1. **Premissa em até 5 s, em até 15 palavras.** Já funciona; não mexer. Evite abrir com fórmula gasta ("você sabia que", "prepare-se", "chocante").
2. **Rehook entre 5 e 8 s com informação nova.** Uma frase que (a) traz fato, regra ou número novo e (b) cria uma nova pergunta. Repetir a premissa com outras palavras não conta. A unidade do rehook leva a tag `rehook`.
3. **Mapa de recompensas.** Toda unidade de narração declara o tipo de recompensa que entrega: `piada`, `virada`, `dado`, `pergunta`, `escalada`, `callback`, `revelação` ou `surpresa`. Intervalo máximo sem recompensa: 7 s (aviso) e 9,5 s (bloqueia).
4. **No máximo 2 frases seguidas só explicando.** Toda explicação termina em recompensa. Se a explicação é necessária, quebre em duas falas com uma pergunta ou número no meio.
5. **Humor na última palavra.** Preparação na frase anterior, desfecho no fim da fala (nunca a piada no meio, nem explicada depois). Mecanismos válidos: surpresa, incongruência, exagero, quebra de expectativa, callback. A fala precisa ser engraçada **sem** a imagem; a imagem só amplia.
6. **Referência de densidade: diagnóstico, não limite** (≈125 palavras) para 36–44 s. Medido: acontecidos fala a ~3.4 palavras/s no canal. Em vídeos mais longos, o orçamento escala com a duração-alvo (≈2,8 palavras por segundo); rode o lint com `--dur-alvo` e `--min/--max` da duração pretendida. A densidade (palavras por segundo) é o que mais pesou nos dados, não o tamanho do vídeo. Confiança **baixa** (n=16, canais misturados): o lint avisa (R8) e nunca bloqueia; a duração (R7) é só informativa. Um roteiro mais longo que conta uma história melhor vale mais que um curto e vazio.
7. **Uma CTA só**, em pergunta ligada ao conteúdo, depois de uma virada/piada. Nada de "marca um amigo" genérico como fecho.
8. **Quebra de ritmo.** Alterne frases longas (15+ palavras) com curtas (≤7). Frases todas do mesmo tamanho soam leitura.

Os pontos 2 e 8 do checklist `virality` do CLAUDE.md (reconhecível na hora; fala da vida do espectador) vêm de uma conta de ferramentas de IA. Em roteiros de humor ou de história, cumpra a intenção (o espectador entende em 1 s) mas **não bloqueie** o roteiro só por esses dois pontos.

## Como escrever (nesta ordem)

1. Uma frase: **qual é a promessa** do vídeo e **qual resposta surpreende** no final.
2. Monte o **mapa de recompensas** (tempo estimado → tipo) antes de escrever as falas. Se houver buraco maior que 7 s, invente a recompensa antes do texto.
3. Escreva as falas **para o ouvido**, em voz alta. Teste do rádio: se o vídeo só com áudio não faz sentido nem graça, o roteiro está fraco.
4. Rode o lint (abaixo). Corrija o que for FAIL; justifique por escrito o que for WARN e mantido.
5. Só depois gere a voz (Gemini TTS é 1 chamada por vídeo e a cota é compartilhada).

## Neste canal

- **Um protagonista, uma pergunta, uma consequência.** Gancho = o fato mais absurdo da história inteira, em até 15 palavras ("Ele sobreviveu à bomba de Hiroshima. Três dias depois, voltou pra casa… em Nagasaki.").
- **Rehook aos 5–8 s = a aposta sobe** ("A pior parte não foi a bomba. Foi o que veio depois."). Nunca recomeçar a história pelo contexto; o contexto entra diluído nas frases seguintes.
- **Tentativas que escalam e falham** (ou revelações em degraus), sem 3 frases seguidas só de explicação. Os 4 Shorts do canal com curva de retenção (emus, fedor, porco, louça) tinham 149–161 palavras e caíram a 51–62% aos 10 s; menos palavras por segundo é a primeira correção.
- **Todo número tem fonte** na seção de fatos, e o que não for confirmado fica com `[a confirmar]` e bloqueia a voz.
- **Humor só onde não há vítima.** Em histórias de guerra, doença ou morte, a graça vem da ironia dos fatos, não de piada sobre pessoas.
- **Fecho com payoff** (o fato que fecha o paradoxo) e uma CTA em pergunta ligada ao tema.

Humor do canal: ironia do fato (o paradoxo real é a piada). Trocadilho só em histórias sem vítima.

## Formato do arquivo e lint

Onde: projetos/epNN-slug/script.txt (uma unidade por linha; recompensa em `{tag}` no fim da linha).

```
python3 tools/lint_roteiro.py CAMINHO_DO_ROTEIRO --canal acontecidos --timeline
```

- Sai com código 1 se houver FAIL. **Nenhum script da fábrica chama o lint ainda.** Rode antes da voz. Quando houver ≥ 10 vídeos com retenção medida sob essas regras, decidir se vira etapa obrigatória do `qa`.
- Tempos são **estimados** (palavras ÷ palavras/s do canal), erro de ±1,5 s. Confirme no alinhamento real antes de aprovar.
- Sem a coluna/tag `Recompensa` o lint roda em modo heurístico e só emite avisos (não prevê retenção; ver acima).

## Teste (como saber se melhorou)

- 5 Shorts por variante no mesmo canal: **A** (roteiro no padrão atual) e **B** (com rehook entre 5–8 s + mapa de recompensas + orçamento de palavras). Alternar A/B em dias seguidos, mesma faixa de duração, uma variável de cada vez. Registre o teste antes (`python3 nucleo/tools/registro.py experimento ...`). Cinco por variante é **leitura inicial** (confiança baixa), não conclusão: continue acumulando.
- Métrica principal: retenção aos 10 s (`r(10 s) ÷ r(0)` da curva do Studio). Hoje: mediana ≈ 0,64 (0,50–0,78). Alvo de teste: ≥ 0,70. Secundárias: porcentagem visualizada média, "continuaram assistindo", inscritos por mil views.
- **Repetir** a regra se B ≥ A em 4 de 5 pares e a mediana de B melhora ≥ 0,05. **Modificar** se melhora só em parte. **Abandonar** se B ≤ A em 3 de 5.
- Views isoladas são ruído (medianas de 1.200–1.450, com raros escapes): não decida por views.
