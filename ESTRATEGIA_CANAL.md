# Estratégia do canal: Acontecidos Desconhecidos

> Gerado a partir de `canal.json` por `python3 nucleo/tools/canal.py doc`. Edite o canal.json, não este arquivo.

**Reação principal que o canal busca:** surpresa, curiosidade e vontade de contar a alguém: 'como isso aconteceu?'

## Identidade (preservar)

- Acontecimentos reais, históricos, curiosos e bizarros.
- Estética 2D toon (cabeça de feijão) preservada.

## Regras editoriais

- Só acontecimentos reais, pesquisados e verificados em fontes confiáveis.
- Não inventar fatos para melhorar a narrativa.
- Diferenciar fatos documentados, versões históricas e controvérsias; lenda nunca como fato.
- Ficção (caso de seguidor) sempre marcada no vídeo e nos metadados.
- Ritmo narrativo sem sacrificar a precisão; preferir casos pouco conhecidos.
- Construir séries temáticas quando houver potencial.

## Direção visual

- Revelações progressivas com imagem.
- Tensão por trilha e voz, sem violência explícita.

## CTA e comunidade

- A CTA convida a contar a descoberta a alguém, sugerir o próximo caso ou dar a própria explicação.
- Repositório público: comentários são coletados só como contagens (sem textos de terceiros).

## Formatos

| Formato | Papel | Proporção inicial | Descrição |
|---|---|---|---|
| `caso_real` | principal | 80% | Um acontecimento real com revelação progressiva. |
| `serie_tematica` | experimental | 10% | Episódios ligados por tema (guerras absurdas, cidades estranhas) com referência ao anterior. |
| `caso_seguidor_ficcao` | experimental | 10% | Ficção a partir de ideia de seguidor, marcada como ficção (no máximo 1 a cada 5 vídeos). |
| `conto_brasileiro` | experimental | 0% | Lenda popular ou conto de ficção da série "Histórias que os antigos contam". Ligado pelo dono em 25/12/2026 (editorial/perfil.json, series.historias_dos_antigos.ativa); cada vídeo só entra na fila com o voto do dono. |
| `legado` | legado | — | Vídeos anteriores ao núcleo (até dez/2026). Linha de base do canal; fora da comparação entre formatos. |

As proporções são hipótese inicial, ajustadas pelos dados (nucleo/DADOS_E_CONFIANCA.md), não regra fixa.

### Estrutura: `caso_real`

1. Acontecimento surpreendente.
2. Pergunta ou mistério.
3. Contexto.
4. Revelações progressivas.
5. A descoberta mais interessante.
6. Consequência, reflexão ou informação inesperada.

### Estrutura: `serie_tematica`

1. Mesma estrutura do caso real.
2. Gancho de série no fim (próximo caso).

### Estrutura: `caso_seguidor_ficcao`

1. Selo de ficção desde o primeiro quadro.
2. História com reviravolta.
3. Crédito ao seguidor sem @ sem autorização.
4. Pergunta ligada ao conteúdo.

### Estrutura: `conto_brasileiro`

1. Rótulo discreto no vídeo e na descrição (lenda popular, conto fictício ou inspirado no folclore).
2. Rotina e detalhe estranho.
3. Pista que ainda tem explicação simples.
4. Contradição e decisão.
5. Revelação que relê o começo e desfecho.

## Critérios extras na avaliação de ideias

| id | Pergunta | Alerta |
|---|---|---|
| verificabilidade | Os fatos centrais têm fontes confiáveis? | < 7: fontes insuficientes: pesquisar antes de roteirizar |
| pouco_conhecido | O caso é pouco conhecido do público brasileiro? |  |
| revelacao_progressiva | Há revelações em camadas até a descoberta principal? |  |
| vontade_de_contar | O espectador vai querer contar isso para alguém? |  |

## Hipóteses de experimentação

- Casos pouco conhecidos vs famosos (Torre Eiffel, Centralia): views e compartilhamentos.
- Séries temáticas vs episódios avulsos: espectadores recorrentes e inscritos por mil (depende do Analytics).
