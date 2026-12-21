# Aprendizados do canal: Acontecidos Desconhecidos

Formato de cada linha: data · aprendizado · evidência (vídeos, n, métrica, **fonte**) · confiança · o que muda na prática.
Níveis de confiança e regras: `nucleo/DADOS_E_CONFIANCA.md`. Só entra aqui o que alguém revisou a partir de
`metricas/RELATORIO.md`. Tudo com confiança **baixa ou menor é provisório** e é revisto a cada novo lote de dados.
YouTube e Instagram ficam em linhas separadas e nunca se somam.
**Repositório público:** este arquivo traz só conclusões; números de Analytics (retenção, % assistida, inscritos por vídeo) de qualquer canal ficam exclusivamente no ambiente privado.

## Provisórios (dez/2026)

| Data | Aprendizado | Evidência | Confiança | Na prática |
|---|---|---|---|---|
| 2026-12-21 | A maior perda de público fica logo depois da premissa (entre ~5 e ~25 s); a abertura costuma reter | curvas de retenção dos 4 canais (nov–dez/2026); números só no ambiente privado | baixa | Rehook com informação nova entre ~5 e ~8 s; testar contra a curva |
| 2026-12-21 | Mais palavras por segundo acompanhou menor retenção aos 10 s | Shorts de canais misturados; números só no ambiente privado | baixa | **Diagnóstico**: o lint avisa (R8), nunca bloqueia |
| 2026-12-21 | Em vários vídeos, a maior queda única fica no encerramento e na CTA | poucos Shorts; números só no ambiente privado | muito baixa | Hipótese: CTA curta, ligada à história; testar CTA no meio |
| 2026-12-21 | Sem métricas próprias suficientes ainda: o canal entra na coleta diária com os demais | — | — | Primeira leitura por formato depois de 5 vídeos maduros por formato |

## Em teste

Ver experimentos abertos em `metricas/registro.json` (`python3 nucleo/tools/registro.py listar`).
