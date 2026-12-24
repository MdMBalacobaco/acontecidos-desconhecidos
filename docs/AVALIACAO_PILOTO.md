# Avaliação do piloto de cinema: Acontecidos Desconhecidos

Trecho: os 6,8 s iniciais do EP26 (mesma narração), 540×960 ampliado. Piloto: `projetos/piloto-cinema`.

Notas dadas por quem fez a mudança, olhando os dois vídeos lado a lado: servem de guia, não de prova. O juiz é o público.

| Critério | Antes | Depois | Por quê |
|---|---:|---:|---|
| Fidelidade à identidade visual (eliminatória) | – | 9 | Mesmo traço, elenco, figurino, cenário e cores; lanças e bandeiras conferidas com o original |
| Expressões faciais | 6 | 8 | Troca animada; orgulho → curiosidade → tonto no líder, reação em cadeia na tropa |
| Fluidez dos movimentos | 5 | 8 | Marcha com peso, encolhe com o balde, comemora com achatar e esticar |
| Naturalidade das reações | 4 | 8 | No original a tropa não reage ao balde |
| Qualidade dos enquadramentos | 5 | 8 | O original fica quase no mesmo plano por 4 s |
| Direção de câmera | 5 | 8 | Aberto baixo, plano de cima para a tropa, busto, conjunto |
| Destaque de objetos | 6 | 8 | Balde cai na palavra, com impacto e plano próprio |
| Iluminação | 6 | 8 | Contraluz, sombras no chão, nuvem passando; cores mantidas |
| Efeitos visuais | 6 | 8 | Choque, estrelas e poeira no mesmo traço |
| Sincronização com narração | 8 | 8 | Já era boa |
| Qualidade geral | 6 | 8 |  |

## Medidas
- Render: 641 s o piloto e 397 s o original (204 quadros, 3 abas, contêiner de 4 núcleos sem GPU, com outras tarefas rodando: só ordem de grandeza).
- Memória: até 4 GB por aba antes da correção do cache; ~0,4 GB por aba depois.
- EP26 com o kit novo (quadros 40, 300 e 800) sai idêntico byte a byte.

## Problemas encontrados
- O cache de figuras vazava memória em cena com tropa e derrubou 2 abas; o render se recuperou e a causa foi corrigida em `kit/web/engine.js`. Episódios antigos têm cópia própria do motor antigo: ao refazer algum, rode `setup.sh`.
- Sol por trás escurece pano: some `emissive` da própria cor na bandeira (exemplo em `projetos/piloto-cinema/web/story.js`).
- No plano dos soldados de Modena sobra muito chão vazio embaixo.
