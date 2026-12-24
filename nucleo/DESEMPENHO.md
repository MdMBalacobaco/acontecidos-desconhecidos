# Inteligência de desempenho

Junta os números que as plataformas dão, diz o que dá para concluir e o que não dá. **Lê e recomenda. Não publica, não aprova roteiro e não muda perfil de escrita.**

## Onde ficam os dados

Na pasta `privado/desempenho` do `sfx-central`, ou na pasta indicada em `FABRICA_DADOS`. O programa recusa pasta dentro de repositório público. O código e os testes vão para todas as fábricas; os números, não.

## Usar

```
python3 nucleo/tools/perf.py importar <arquivo ou pasta> --plataforma youtube --canal valdo --dry-run
python3 nucleo/tools/perf.py cobertura
python3 nucleo/tools/perf.py diagnosticar --canal valdo --plataforma youtube --janela 72h
python3 nucleo/tools/perf.py padroes --canal valdo
python3 nucleo/tools/perf.py episodio valdo/VIDEO_18
python3 nucleo/tools/perf.py experimento listar | planejar <plano.json> | avaliar <id>
python3 nucleo/tools/perf.py votos <raiz da fábrica>
python3 nucleo/tools/perf.py painel <arquivo.html>
python3 nucleo/tools/perf.py pendencias
python3 nucleo/tools/perf.py dicionario | modelo
```

## O que ele aceita

| De onde | O que entregar |
|---|---|
| Coleta diária da fábrica | a pasta `metricas/youtube` |
| YouTube Studio, tabela | a pasta ou o ZIP de Analytics → Conteúdo → Exportar |
| YouTube Studio, retenção | o ZIP de Retenção de público de cada vídeo, sem mudar o nome |
| Instagram | a planilha da Meta, com `--aba` e a data em que foi baixada (`--coletado`) |
| Qualquer outra | o modelo de `perf.py modelo`, preenchido com o identificador do post |

Importar duas vezes não duplica. Um valor corrigido entra como versão nova e o antigo fica. Se alguma coisa impede a leitura, nada é gravado e aparece o motivo. Um vídeo que não dá para identificar vai para `pendencias`: título parecido não basta.

## Regras de leitura

- **Vazio não é zero.** Vazio é "ninguém coletou".
- **Mesma idade com mesma idade.** 24 h, 72 h ou 7 dias depois de publicar. Se não houve coleta nesse ponto, fica vazio.
- **Mediana e miolo, não média.** O miolo é onde ficam a metade do meio dos vídeos. Um vídeo que estourou aparece como "fora da faixa" e não puxa a conclusão.
- **Curto e longo separados. Plataformas separadas. Canais separados.**
- **Regra que mudou.** O YouTube mudou a contagem de visualizações em 31/03/2025, 27/08/2026 e 16/11/2026. Período que atravessa uma dessas datas fica marcado.
- **Curva só com o vídeo certo.** Título e data precisam bater, e a duração da narração precisa ser a do vídeo publicado (2 s de tolerância). Sem isso, a queda não é ligada a nenhuma fala.
- **Coincidência não é causa.** Cada queda vem com um palpite, uma outra explicação e um teste que separa os dois.

## Experimentos

O plano declara antes: o que se viu, o que muda, os dois lados, a métrica, as travas, a janela, quantos vídeos e quando decidir. Depois que começa, a hipótese não muda. A leitura diz *manter*, *testar novamente*, *ajustar* ou *descontinuar*; com menos de 6 vídeos de cada lado, ou se a diferença some sem o melhor vídeo, a resposta é sempre *testar novamente*. Quem decide é o dono.

Votos do dono ficam em outra tabela. São gosto e direção editorial, não resultado de público.

## Para a próxima fase

Tabelas que outras partes podem ler: `Episode`, `Publication`, `MetricSnapshot`, `RetentionPoint`, `Experiment`, `Feedback`. A esteira não lê nenhuma delas e nenhuma delas chama a esteira. Ligar as duas é decisão da Fase 12.

## Voltar atrás

Apagar `perf.sqlite` e importar de novo as pastas de `fontes/` refaz a base. Tirar `nucleo/desempenho/` e `nucleo/tools/perf.py` não afeta nenhuma outra ferramenta. O relatório diário antigo (`relatorio.py`) continua igual.
