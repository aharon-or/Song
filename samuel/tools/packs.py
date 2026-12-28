# python3 tools/packs.py texts.json outdir : synthesize each text with Piper and write audio/dN.json packs
import json,wave,subprocess,sys,os,base64
from piper import PiperVoice, SynthesisConfig
texts=json.load(open(sys.argv[1])); out=sys.argv[2]; cache='/tmp/t/cache'; os.makedirs(cache,exist_ok=True)
v=PiperVoice.load('/tmp/voice/en-us-lessac-medium.onnx'); cfg=SynthesisConfig(length_scale=1.15)
def key(t):
    h=5381
    for c in t.strip(): h=(h*33+ord(c))&0xffffffff
    return format(h,'x')
for n,arr in texts.items():
    pack={}
    for t in arr:
        k=key(t); mp=f'{cache}/{k}.mp3'
        if not os.path.exists(mp):
            with wave.open('/tmp/t/a.wav','wb') as f: v.synthesize_wav(t,f,syn_config=cfg)
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/t/a.wav','-ac','1','-b:a','40k',mp],check=True)
        pack[k]=base64.b64encode(open(mp,'rb').read()).decode()
    json.dump(pack,open(f'{out}/d{n}.json','w'))
