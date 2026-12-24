# Núcleo de crescimento (cópia sincronizada do sfx-central)

Não edite nada dentro de `nucleo/` na fábrica: o teste `verificar_nucleo.py` acusa a diferença. Mudanças no núcleo
são feitas no repositório `sfx-central` e chegam por PR de sincronização. O que é de cada canal fica fora daqui:
`canal.json` (formatos, critérios extras, reação principal), `APRENDIZADOS.md` e os documentos da fábrica.

## O ciclo

IDEIA → AVALIAÇÃO → ROTEIRO → PRODUÇÃO → PUBLICAÇÃO → MÉTRICAS → APRENDIZADO → NOVA IDEIA

| Etapa | O que fazer | Ferramenta |
|---|---|---|
| Antes de escolher a pauta | ler `APRENDIZADOS.md` e `metricas/RELATORIO.md` | — |
| Ideia | comparar 2+ ideias nos 12 critérios + transmissão social ([AVALIACAO_IDEIA.md](AVALIACAO_IDEIA.md)) | `tools/avaliacao.py ideia <arquivo>` |
| Criação (ativa) | bíblia, ideias, originalidade, causalidade, fatos ([EDITORIAL.md](EDITORIAL.md)) | `tools/editorial.py briefing`, `conferir` |
| Roteiro | lint + checklist de 13 pontos ([AVALIACAO_ROTEIRO.md](AVALIACAO_ROTEIRO.md)); falha grave volta para o roteiro | `tools/lint_roteiro.py`, `tools/avaliacao.py roteiro <arquivo>` |
| Direção (experimental) | plano por beat: intenção, ação, olhar, reação, câmera ([DIRECAO.md](DIRECAO.md)) | `node nucleo/tools/direcao.cjs rascunho`, `conferir` |
| Câmera e montagem (opcional por episódio) | plano de câmera com motivo para cada corte, conferência sem render, legendas ([CAMERA.md](CAMERA.md)) | `node nucleo/tools/montagem.cjs`, `tools/legendas.py auditar` |
| Voz (experimental) | plano de voz, fala × cena, geração com cota e relógio do áudio real ([VOZ.md](VOZ.md)) | `tools/voz.py modo`, `mostrar`, `simular` |
| Fila | registrar o formato (e a variante, se for teste) antes de publicar. Valdo e Acontecidos: `PUBLICADOR/enfileirar.py ... --formato F [--experimento X --variante V]` já registra. Escolha e Física: `registro.py formato` | `tools/registro.py formato <video> <formato>` |
| Métricas | coleta diária automática (workflow "Métricas") | `tools/coletar_youtube.py`, `tools/comentarios.py`, `tools/relatorio.py` |
| Aprendizado | promover candidatos do relatório para `APRENDIZADOS.md`, com nível de confiança | [DADOS_E_CONFIANCA.md](DADOS_E_CONFIANCA.md) |

Vídeo publicado à mão, sem ID do YouTube no estado da fábrica: anote em `metricas/youtube_ids.json`
(`{"id interno": "id do YouTube"}`). Sem isso a coleta tenta casar pelo título e avisa o que ficou sem par.

Os comandos rodam a partir da raiz da fábrica: `python3 nucleo/tools/<ferramenta>.py ...`.
Estratégia: [ESTRATEGIA.md](ESTRATEGIA.md). Permissões do Google: [AUTORIZAR_GOOGLE.md](AUTORIZAR_GOOGLE.md).
Validar a coleta com o YouTube Studio (obrigatório antes de usar os números): [VALIDAR_COLETA.md](VALIDAR_COLETA.md).

Estados do relatório: **sem dados** (sem leitura: o workflow nem grava), **parcial** (falta Analytics ou há vídeo sem par:
não decide nada) e **completo**. Mesmo completo, só vale como resultado depois da conferência com o Studio.
