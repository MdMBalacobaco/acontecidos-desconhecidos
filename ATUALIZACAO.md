# Atualização das fases (24/12/2026)

Leia isto antes de produzir. Aprovado pelo dono em 24/12/2026: "Todas as etapas foram aprovadas".

## O que mudou
- Núcleo 1.13.0 em `nucleo/` (não edite aqui; a fonte é o repositório `sfx-central`).
- Produção pela esteira: `nucleo/ESTEIRA.md`. Ela **não publica**; o publicador antigo continua igual e é o único que publica.
- Desenho com 3 processos e a mesma imagem: `docs/RENDER_DESEMPENHO.md`.
- Antes da cena: storyboard → `node nucleo/tools/cena.cjs montar <storyboard.json> --saida <projeto>`.
- Conferir a máquina e a fábrica: `python3 nucleo/tools/saude.py`.

## Preparar uma máquina nova (uma vez)
```
pip install numpy scipy soundfile pillow sherpa-onnx
mkdir -p tools/models && curl -L https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2 | tar xj -C tools/models
```
A voz precisa da chave `GEMINI_API_KEY` no ambiente. Sem chave ou sem cota: pare e avise. Nunca troque de voz, conta ou modelo.
Memória menor que 16 GB: `export ESTEIRA_TRABALHADORES=1`.

## Regras que continuam
- Três votos do dono por vídeo: texto, voz e vídeo pronto. Nada publica sem autorização específica.
- Vídeos já aprovados ou publicados não mudam. Visual, personagens e voz não mudam.
- Meta de estoque: 3 a 5 roteiros aprovados e 1 ou 2 vídeos prontos. Comece com um vídeo por semana.

## Este canal
- **Repositório público:** nunca grave números de público, notas do dono, comentários ou e-mails. Sem sons Mixkit e sem vozes de teste.
- Voz Orus, até 2 pedidos por dia. Lendas liberadas pelo dono em 25/12/2026 (série "Histórias que os antigos contam"); cada uma ainda precisa dos três votos.
- **Direção do dono (27/12/2026):** foco em lendas urbanas e contos sobrenaturais, tom macabro e sombrio ("Devemos focar em lendas urbanas, contos sobrenaturais. Trazer um tema mais macabro e sombrio pros vídeos."). Vale para pauta, voz, luz, som e cena. Continuam: fonte por trás da lenda, tradição dita como tradição, respeito à fé e a pessoas reais, sem violência explícita.
- Roteiro aprovado esperando voz e cena: `vendedora-de-hora`. Faltam pelo menos 2 roteiros.
- Cacareco (`rinoceronte-vereador`): texto e final por montagem aprovados. **Voz bloqueada** até uma pessoa conferir o arquivo do Estadão (26/10/1958 e outubro de 1959).
- Teste de público aprovado: abrir pelo fato × abrir por uma consequência estranha e verdadeira (6 de cada lado).
