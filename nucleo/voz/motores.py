"""Adaptadores de voz. Cada um traduz o plano para o que o motor REALMENTE aceita e avisa o que ignorou.
Nenhum recebe marcação inventada: motor sem direção recebe só o texto. Preço, licença e fontes: nucleo/VOZ.md."""
import base64, io, json, os, re, urllib.error, urllib.request

CAP = ('instrucao', 'pausa', 'enfase', 'semente', 'local', 'vozes_por_trecho', 'marcas_de_tempo')


class SemCota(Exception): pass
class Definitivo(Exception): pass      # chave inválida, texto recusado, pagamento exigido: não adianta repetir
class Bloqueado(Definitivo): pass   # exige faturamento ou permissão: decisão de quem é dono do canal
class Passageiro(Exception): pass      # 5xx, rede


def _enfase_caps(t, enf):
    for w in enf or []: t = re.sub(rf'(?<!\w){re.escape(w)}(?!\w)', lambda m: m[0].upper(), t, count=1, flags=re.I)
    return t


class Gemini38:
    """Gemini 3.8 TTS (generateContent, v1beta). Direção em speech_metadata.style por trecho; pausa em <short pause>; ênfase em CAIXA-ALTA.
    Documentação: ai.google.dev/gemini-api/docs/speech-generation. O texto é lido ao pé da letra: direção no texto SAI FALADA."""
    nome = 'gemini-3.8'; cap = dict(instrucao=True, pausa=True, enfase=True, semente=False, local=False, vozes_por_trecho=False, marcas_de_tempo=False, max_tokens=8192)
    PAUSA = {'curta': '<short pause>', 'longa': '<long pause>'}

    def pedido(self, plano, perfil):
        av, partes = [], []; ritmo = {'agil': 'brisk pace', 'lento': 'slower, deliberate pace'}
        for b in plano['beats']:
            if b.get('visual_only'): continue
            t = b['falado']
            if perfil.get('enfase') == 'caps': t = _enfase_caps(t, b.get('emphasis'))
            elif b.get('emphasis'): av.append(f"{b['id']}: ênfase não enviada (perfil sem caixa-alta)")
            if b.get('pause_before'): t = f"{self.PAUSA[b['pause_before']]} {t}"
            if b.get('pause_after'): t = f"{t} {self.PAUSA[b['pause_after']]}"
            st = ', '.join(x for x in (b.get('style') or perfil.get('estilo_base', ''), ritmo.get(b.get('pace', 'natural'))) if x)
            p = {'text': t + ' '}
            if st: p['speech_metadata'] = {'style': st}
            partes.append(p)
        corpo = {'contents': [{'role': 'user', 'parts': partes}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': perfil['voz']}}}}}
        return corpo, av

    def gerar(self, corpo, perfil):
        chave = os.environ.get('GEMINI_API_KEY') or 'chave-no-ambiente'
        r = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{perfil['modelo']}:generateContent", data=json.dumps(corpo).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': chave})
        try: d = json.load(urllib.request.urlopen(r, timeout=300))
        except urllib.error.HTTPError as e:
            msg = e.read()[:1500].decode(errors='ignore'); diaria = re.search(r'PerDay|per day', msg)
            if e.code == 429:
                q = re.findall(r'"quota(?:Id|Value)": "([^"]+)"', msg)
                raise (SemCota if diaria else Passageiro)(f"429 {'cota diária' if diaria else 'por minuto'}: {' '.join(q) or msg[:160]}")
            if e.code >= 500: raise Passageiro(f'{e.code}')
            if e.code in (402, 403) and re.search(r'billing|paid|PERMISSION_DENIED|quota', msg, re.I): raise Bloqueado(f'{e.code}: o serviço pediu faturamento ou negou o acesso; nada foi ativado')
            raise Definitivo(f'{e.code} {msg[:300]}')
        except (urllib.error.URLError, TimeoutError) as e: raise Passageiro(str(e))
        try: d0 = d['candidates'][0]['content']['parts'][0]['inlineData']
        except (KeyError, IndexError): raise Passageiro('resposta sem áudio: ' + str(d.get('candidates', d))[:200])
        raw = base64.b64decode(d0['data'])
        if raw[:4] != b'RIFF':
            import wave
            b = io.BytesIO(); w = wave.open(b, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(int((re.search(r'rate=(\d+)', d0.get('mimeType', '')) or [0, 24000])[1])); w.writeframes(raw); w.close(); raw = b.getvalue()
        u = d.get('usageMetadata', {}); return raw, dict(tokens_entrada=u.get('promptTokenCount'), tokens_saida=u.get('candidatesTokenCount'), versao=d.get('modelVersion'))


class Local:
    """Base dos motores desta máquina: rodam num Python próprio (perfil['python']) para não misturar dependências."""
    cap = dict(instrucao=False, pausa=False, enfase=False, semente=False, local=True, vozes_por_trecho=False, marcas_de_tempo=False)

    def pedido(self, plano, perfil):
        av = []; f = [b for b in plano['beats'] if not b.get('visual_only')]
        for k, n in (('style', 'direção'), ('emphasis', 'ênfase')):
            if any(b.get(k) for b in f) and not (k == 'style' and self.cap['instrucao']): av.append(f'{self.nome}: {n} ignorada, o motor não aceita')
        if any(b.get('pause_after') or b.get('pause_before') for b in f): av.append(f'{self.nome}: pausa feita com silêncio na montagem')
        return {'trechos': [dict(id=b['id'], texto=b['falado'], estilo=(b.get('style') or perfil.get('estilo_base', '')) if self.cap['instrucao'] else '',
                                 antes={'curta': .3, 'longa': .7}.get(b.get('pause_before'), 0), depois={'curta': .3, 'longa': .7}.get(b.get('pause_after'), 0) + perfil.get('entre_falas', .18)) for b in f]}, av

    def gerar(self, corpo, perfil):
        import subprocess, tempfile
        aqui = os.path.dirname(os.path.abspath(__file__)); py = os.path.expandvars(perfil.get('python') or 'python3')
        with tempfile.TemporaryDirectory() as d:
            json.dump(dict(motor=self.nome, perfil={k: os.path.expandvars(v) if isinstance(v, str) else v for k, v in perfil.items()}, **corpo), open(f'{d}/p.json', 'w'), ensure_ascii=False)
            r = subprocess.run([py, os.path.join(aqui, 'local.py'), f'{d}/p.json', f'{d}/s.wav'], capture_output=True, text=True)
            if r.returncode: raise Definitivo(f'{self.nome}: ' + (r.stderr or r.stdout)[-400:])
            return open(f'{d}/s.wav', 'rb').read(), json.loads(r.stdout.strip().splitlines()[-1])


class Kokoro(Local): nome = 'kokoro'
class Piper(Local): nome = 'piper'
class Chatterbox(Local): nome = 'chatterbox'; cap = dict(Local.cap, semente=True)
class Qwen(Local): nome = 'qwen'; cap = dict(Local.cap, instrucao=True, semente=True)


class Azure:
    """Azure Neural (SSML documentado). NÃO TESTADO ao vivo: não há credencial. Só monta o pedido; gerar() exige AZURE_SPEECH_KEY e AZURE_SPEECH_REGION de um recurso F0."""
    nome = 'azure'; cap = dict(instrucao=False, pausa=True, enfase=False, semente=False, local=False, vozes_por_trecho=True, marcas_de_tempo=True)

    def pedido(self, plano, perfil):
        from xml.sax.saxutils import escape
        av = ['azure: direção livre ignorada (só estilos da própria voz)'] if any(b.get('style') for b in plano['beats']) else []; x = []
        for b in plano['beats']:
            if b.get('visual_only'): continue
            br = lambda k: {'curta': '<break time="300ms"/>', 'longa': '<break time="700ms"/>'}.get(b.get(k), '')
            x.append(f"{br('pause_before')}<prosody rate=\"{ {'agil': '+8%', 'lento': '-8%'}.get(b.get('pace', 'natural'), '+0%') }\">{escape(b['falado'])}</prosody>{br('pause_after')}")
        return {'ssml': f"<speak version=\"1.0\" xmlns=\"http://www.w3.org/2001/10/synthesis\" xml:lang=\"pt-BR\"><voice name=\"{perfil['voz']}\">{''.join(x)}</voice></speak>"}, av

    def gerar(self, corpo, perfil):
        k, r = os.environ.get('AZURE_SPEECH_KEY'), os.environ.get('AZURE_SPEECH_REGION')
        if not k or not r: raise Definitivo('azure sem credencial: peça autorização e use só um recurso F0')
        q = urllib.request.Request(f'https://{r}.tts.speech.microsoft.com/cognitiveservices/v1', data=corpo['ssml'].encode(), headers={'Ocp-Apim-Subscription-Key': k, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm'})
        try: return urllib.request.urlopen(q, timeout=120).read(), {}
        except urllib.error.HTTPError as e: raise (SemCota if e.code == 429 else Passageiro if e.code >= 500 else Definitivo)(f'azure {e.code}')


class Manual:
    """Voz feita à mão no AI Studio: exporta o que colar e importa o WAV conferido. Não usa API."""
    nome = 'manual'; cap = dict(Gemini38.cap)
    def pedido(self, plano, perfil): return Gemini38().pedido(plano, perfil)
    def gerar(self, corpo, perfil): raise Definitivo('motor manual: use "voz.py exportar" e depois "voz.py importar"')


MOTORES = {m.nome: m for m in (Gemini38, Kokoro, Piper, Chatterbox, Qwen, Azure, Manual)}
