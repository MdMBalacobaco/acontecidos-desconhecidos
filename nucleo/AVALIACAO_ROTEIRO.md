# Avaliação de roteiro (antes da voz e do render)

1. Rode o lint: `python3 tools/lint_roteiro.py <roteiro> --canal <canal>` (FAIL bloqueia; WARN e INFO orientam).
2. Preencha o checklist (modelo: `python3 nucleo/tools/avaliacao.py modelo roteiro`) com `ok`, `fraco` ou `falha`
   e um comentário em tudo que não estiver ok.
3. `python3 nucleo/tools/avaliacao.py roteiro <arquivo>`: qualquer **falha** é grave e o roteiro volta para revisão.

| id | Pergunta |
|---|---|
| ideia_interessante | A ideia é realmente interessante? |
| gancho_imediato | O gancho desperta curiosidade imediatamente? |
| compreensivel | O vídeo é compreensível na primeira vez? |
| pergunta_mantem | Existe uma pergunta que mantém o interesse? |
| narrativa_evolui | A narrativa evolui (escala) em vez de repetir? |
| recompensas | Há recompensas distribuídas ao longo do vídeo? |
| momento_memoravel | Há pelo menos um momento memorável? |
| humor_ou_informacao | O humor ou a informação têm força? |
| final_entrega | O final entrega o que prometeu? |
| compartilhamento | Existe potencial de compartilhamento? |
| discussao | Existe potencial de discussão? |
| identidade | O vídeo fortalece a identidade do canal? |
| motivo_para_seguir | Existe motivo para acompanhar o canal depois de assistir? |

Não aprove roteiro só porque passou nas ferramentas: o campo `diagnostico` (qualitativo) é obrigatório.
Arquivo: ao lado do roteiro, `avaliacao_roteiro.json`.
