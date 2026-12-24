"""Roda DENTRO do Python isolado do motor local. Entrada: pedido.json; saída: wav + uma linha de métricas. Não importe da fábrica."""
import json, re, sys, time
import numpy as np, soundfile as sf

p = json.load(open(sys.argv[1])); pf = p['perfil']; m = p['motor']; t0 = time.time(); n = pf.get('threads', 4)
if m in ('chatterbox', 'qwen'):
    import torch; torch.set_num_threads(n); torch.manual_seed(pf.get('semente', 7))
if m == 'kokoro':
    import sherpa_onnx; M = pf['modelo']
    t = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{M}/model.onnx', voices=f'{M}/voices.bin', tokens=f'{M}/tokens.txt', data_dir=f'{M}/espeak-ng-data', dict_dir=f'{M}/dict', lang='pt-br'), num_threads=n)))
    def fala(x): a = t.generate(x['texto'], sid=pf['voz'], speed=pf.get('velocidade', 1.)); return np.array(a.samples, np.float32), a.sample_rate
elif m == 'piper':
    from piper import PiperVoice; import io, wave
    v = PiperVoice.load(pf['modelo'])
    def fala(x):
        b = io.BytesIO(); w = wave.open(b, 'wb'); v.synthesize_wav(x['texto'], w); w.close(); b.seek(0); return sf.read(b, dtype='float32')
elif m == 'chatterbox':
    import chatterbox.mtl_tts as C
    # os pesos V3 não trazem o banco de filtros do tokenizador; ele é calculado ao criar a classe. Qualquer OUTRA falta continua sendo erro.
    class _S3(C.S3Gen):
        def load_state_dict(self, sd, strict=True):
            r = super().load_state_dict(sd, strict=False); ruim = [k for k in r.missing_keys if k not in ('tokenizer._mel_filters', 'tokenizer.window')] + list(r.unexpected_keys)
            if ruim: raise RuntimeError(f'pesos incompatíveis: {ruim[:5]}')
            return r
    C.S3Gen = _S3
    t = C.ChatterboxMultilingualTTS.from_local(pf['modelo'], 'cpu') if pf.get('carregar', 'local') == 'local' else C.ChatterboxMultilingualTTS.from_pretrained(device='cpu')
    def fala(x): a = t.generate(x['texto'], language_id='pt', exaggeration=pf.get('exagero', .5), cfg_weight=pf.get('cfg', .5), **({'audio_prompt_path': pf['referencia']} if pf.get('referencia') else {})); return a.squeeze().numpy(), t.sr
elif m == 'qwen':
    from qwen_tts import Qwen3TTSModel
    t = Qwen3TTSModel.from_pretrained(pf['modelo'], device_map='cpu', dtype=torch.bfloat16 if pf.get('bf16', True) else torch.float32)
    def fala(x):
        if pf['tipo'] == 'design': w, sr = t.generate_voice_design(text=x['texto'], language='Portuguese', instruct=pf['voz'] + (' ' + x['estilo'] if x['estilo'] else ''))
        else: w, sr = t.generate_custom_voice(text=x['texto'], language='Portuguese', speaker=pf['voz'], **({'instruct': x['estilo']} if x['estilo'] else {}))
        return np.asarray(w[0], np.float32), sr
frio = time.time() - t0; t1 = time.time(); out = []; sr = 24000
if pf.get('bloco') and len(p['trechos']) > 1:  # uma só geração mantém a voz igual do começo ao fim
    p['trechos'] = [dict(id='tudo', texto=' '.join(x['texto'] for x in p['trechos']), estilo=p['trechos'][0]['estilo'], antes=0, depois=0)]
for x in p['trechos']:
    a, sr = fala(x); i = np.where(np.abs(a) > .008)[0]; a = a[max(0, i[0] - int(.03 * sr)):i[-1] + int(.1 * sr)] if len(i) else a
    k = int(.008 * sr); a = a.copy(); a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
    out += [np.zeros(int(x['antes'] * sr), np.float32), a, np.zeros(int(x['depois'] * sr), np.float32)]
a = np.concatenate(out); sf.write(sys.argv[2], a, sr, subtype='PCM_16'); g = time.time() - t1
print(json.dumps(dict(carga_s=round(frio, 1), geracao_s=round(g, 1), rtf=round(g / (len(a) / sr), 2), ram_mb=int(re.search(r'VmHWM:\s+(\d+)', open('/proc/self/status').read())[1]) // 1024)))
