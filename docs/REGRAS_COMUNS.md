# Regras comuns das 4 fábricas (v1, 07/12/2026)

Fonte única. Este arquivo existe com o **mesmo texto** em `escolha-errada/docs/`, `fisica-sj/documentacao/`,
`sobrevi-valdo/VALDO_FACTORY/docs/` e `desenho-curto/docs/`. Quando uma regra mudar, muda nos quatro.
Cada canal mantém seu visual e sua persona; estas regras valem para roteiro, ritmo, som, QA e publicação.

## 1. Duração e estrutura
- Shorts de **40–50 s** (teto 50 s). Cauda final de 1,0–1,5 s após a última palavra.
- **Gancho:** premissa/conflito nos 0–3 s. O gancho promete, não mostra o resultado.
- **Re-gancho** na metade do vídeo (≈ 50 %): uma frase ou imagem que reabre a curiosidade.
- **Novidade visual a cada 2–4 s.** Nada parado por mais de 2 s.
- **Uma virada final única e clara.** Final em punchline seguida de no máximo 1 s de reação e corte (ou final em laço).
- Exemplos rápidos: não esticar sub-blocos.
- Narração: ≈ 2,9 palavras/s (40–50 s ≈ 115–145 palavras).

## 2. Humor
- **Humor de quinta série obrigatório:** pelo menos 1 duplo sentido ou trocadilho por vídeo (no gancho, na virada
  ou na reação), com malícia e zoom quando couber.
- Limites: sem palavrão, nada sexual, nada de piada sobre grupos de pessoas.

## 3. CTA (chamada para ação)
- **CTA é escolha, não obrigação** (no máximo 1 por vídeo). Quatro formas: **explícita** (manda, marca, segue), **implícita** (uma frase que dá
  vontade de mandar, sem pedir), **pergunta contextual** (só faz sentido depois deste vídeo) e **encerramento sem CTA** (termina no payoff).
- Escolher pelo objetivo do vídeo e pela força do payoff. Payoff forte pode terminar sozinho. Registrar a forma e o motivo no roteiro.
- **Variar o formato** entre vídeos seguidos; nunca repetir a mesma frase em dois vídeos seguidos.
- Nenhuma forma vira padrão: conferir as últimas com `python3 nucleo/tools/editorial.py diversidade`.

## 4. Fonte
- **1 dado real com fonte por vídeo** quando o assunto for fato histórico, científico ou documentado. Cartões de dado:
  no máximo 3 por vídeo.
- A fonte aparece no arquivo de metadados (`Fontes:`) e na descrição da publicação.
- Lenda ou ficção é marcada como tal no vídeo e nos metadados.

## 5. Roteiro, aprovação e narração
- **Roteiro e narração em texto primeiro** (bloco a bloco, com o plano visual resumido). O áudio só é gerado
  depois do "pode seguir".
- Voz: **1 chamada à API de voz por vídeo**, com cache. Sem insistir após erro 429 (cota).

## 6. Som
- Trilha e música **−12 dB** abaixo da voz (ducking automático). Nunca competir com a narração.
- SFX curtos e nítidos em transição, notificação, contagem e virada. Sem poluir.
- Loudness integrada **−14 LUFS** (aceito de −15,5 a −12,5). True peak ≤ −0,9 dBFS.

## 7. QA antes de entregar (todas as fábricas)
- **Congelamento:** nenhum trecho parado por mais de **2,0 s** (`freezedetect` com `d=2.0`).
- **Quadros pretos:** nenhum (`blackdetect`).
- **Legenda:** sempre presente, com espaço livre na tela e sem sumir e surgir.
- Folha de contato revisada antes da entrega.
- Elementos grandes nunca tapam o personagem nem a reação principal.

## 8. Publicação e processo
- **Não reeditar vídeos já publicados.** Mudanças valem para os próximos.
- Fila por data em `PUBLICADOR/fila/`. Commit e push ao fim de cada etapa.
- Credenciais só por variáveis de ambiente. Nunca pedir chave no chat, nunca gravar chave em arquivo do repositório.
- Imagens e testes de tela ficam fora do repositório.

## Roteiro narrado (acrescentado em 15/12/2026)

Regras de rehook, mapa de recompensas, orçamento de palavras e lint de roteiro: ver `ROTEIRO_NARRACAO.md`. Valem para roteiros novos.
