# Câmera por intenção

Câmera e montagem dirigidas por um plano escrito, em vez de cortes por tempo fixo ou movimento automático. É **opcional por episódio**: sem plano, ou com `"modo": "desligado"`, o vídeo sai igual ao de antes.

Motor: `nucleo/direcao/camera.js`. Cada fábrica tem um adaptador fino e um conferidor que não renderiza.

| Fábrica | Plano | Conferir (segundos) | Renderizar com a câmera nova |
|---|---|---|---|
| Sobrevivaldo (`VALDO_FACTORY/REMOTION`) | `data/direcao/<roteiro>.json` | `node scripts/camera.mjs cachorra data/roteiros/cachorra-som.json [saida.json]` | prop `camera: "plano"` na composição |
| Física | `projetos/<id>/direcao.json` | `node engine/conferir_camera.js <id> [saida.json]` | `node engine/render.js <id> --camera plano` |
| Acontecidos (dentro do projeto) | `projetos/<id>/direcao.json` | `node ../../kit/tools/camera.mjs [saida.json]` | `node ../../kit/tools/render.mjs … --camera` |
| Escolhas | `<episódio>/direcao.json` | `node engine/conferir_camera.js <episódio> [saida.json]` | `node engine/render.js <episódio> --camera plano` |

## Um plano

```json
{ "camera": { "modo": "desligado", "perfil": { "vel_max": 1.1, "legenda": [0.05, 0.73, 0.95, 0.79] }, "shots": [
  { "id": "01_porta", "de": 0, "tipo": "medium_action", "intent": "hook", "foco": ["ator", "porta"], "porque": "quem é e o que quer, no primeiro quadro" },
  { "id": "02_cara", "de": ["Depois", 1, -0.05], "tipo": "reaction", "intent": "reaction", "foco": ["ator_rosto"], "motivo": "reacao", "porque": "a queda só tem graça na cara dele" }
] } }
```

| Campo | O que é |
|---|---|
| `de` | quando começa: segundos, `"palavra"` ou `["palavra", vez, deslocamento]` no relógio da voz. No Acontecidos e na Escolhas, `"cena": "nome"` começa junto com a cena |
| `tipo` | `establishing`, `medium_action`, `medium_close`, `insert_detail`, `reaction`, `over_shoulder`, `tracking`, `comparative`, `top_down_demonstration`, `reveal` |
| `intent` | `hook`, `setup`, `cause`, `action`, `reveal`, `reaction`, `payoff`, `cta` |
| `motivo` | por que corta aqui: `informacao`, `acao`, `reacao`, `lugar`, `revelacao`, `pausa`, `contraste`. Obrigatório a partir do segundo plano |
| `porque` | o que o público ganha com o plano. Obrigatório |
| `foco`, `contexto` | o que tem de caber na janela segura; o que só precisa aparecer na tela |
| `ocupa`, `janela` | fração da janela que o assunto toma; janela `[esquerda, topo, direita, base]` em fração da tela |
| `az`, `el`, `fov` | lado, altura e lente. Sem eles, vale o padrão do tipo |
| `move` | `push`, `pull`, `giro` ou `pan`; `q` é quanto, `ate` é onde assenta. Sem `move`, a câmera fica parada |
| `segue` | acompanha o assunto, amaciado. `true` ou `[x, y, z]` |
| `eixo`, `reorienta` | os dois personagens da conversa (regra dos 180°); `reorienta` declara a exceção |
| `entra` | segundos em que o assunto ainda está chegando ao quadro |
| `choice_id` | Escolhas: de qual alternativa é o plano. Gera o quadro de equilíbrio |
| `manual` | dois quadros fixados à mão, quando nenhum enquadramento automático serve |

A câmera projeta a caixa do assunto em vários instantes do plano e resolve distância e alvo até caber. O movimento assenta quatro quadros antes do acontecimento essencial.

## O que a conferência acusa

- **Bloqueia:** assunto cortado ou coberto, câmera atrás da parede, corte até quatro quadros depois do contato, personagem que muda de lugar dentro do plano, troca de lado do eixo, buraco ou sobra de quadros.
- **Avisa:** plano curto ou longo, câmera apressada, rosto com lente aberta, corte entre dois planos quase iguais, assunto fora da área segura.

As caixas são aproximações: a conferência não vê mão que não encosta, texto que estoura a placa nem expressão errada. **Sempre olhe quadros antes de renderizar.** Conferência limpa não prova que o vídeo ficou melhor; isso é voto de quem assiste.

## Montagem

```
node nucleo/tools/montagem.cjs janelas <palavras.json> [eventos.json]   # onde dá para cortar, com nota e motivo
node nucleo/tools/montagem.cjs mapa <edl.json> mapa.md                  # planos em tabela, para revisão
node nucleo/tools/montagem.cjs csv <edl.json> cortes.csv
node nucleo/tools/montagem.cjs gate <edl.json> [legendas.json]          # ready_for_review ou blocked
python3 nucleo/tools/legendas.py auditar <fonte> --edl <edl.json> --json legendas.json
python3 nucleo/tools/legendas.py exportar <fonte> legendas.srt          # recurso extra; a legenda queimada não muda
```

O portão é ensaio: **o publicador não o consulta**.

## Voltar atrás

Deixe `"modo": "desligado"` ou renderize sem `--camera plano`. Nada mais precisa ser desfeito.
