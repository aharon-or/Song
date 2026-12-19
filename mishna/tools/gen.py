import json,wave,subprocess,sys
from piper import PiperVoice
try:
    from piper import SynthesisConfig; cfg=SynthesisConfig(length_scale=1.15)
except Exception: cfg=None
v=PiperVoice.load('/tmp/voice/en-us-lessac-medium.onnx')
def key(t):
    h=5381
    for c in t.strip(): h=(h*33+ord(c))&0xffffffff
    return format(h,'x')
T=json.load(open('/tmp/t/texts.json'))
for t in T:
    w='/tmp/t/a.wav'
    with wave.open(w,'wb') as f:
        if cfg: v.synthesize_wav(t,f,syn_config=cfg)
        else: v.synthesize_wav(t,f)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',w,'-ac','1','-b:a','48k','/home/user/song/mishna/audio/%s.mp3'%key(t)],check=True)
print(len(T))
