# Records the baby's lines in both his voices: Button (a boy) and Mouse (a girl). Run script.js first. Stop it whenever you
# like: it carries on with what's missing. Then tighten.py and pack.py, as for the others.
import glob,json,os,time,wave,numpy as np,mlx.core as mx
from mlx_audio.tts.utils import load
src=open('voice.py').read(); m=load(glob.glob('hf/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit/snapshots/*')[0]); sr=m.sample_rate
exec(src[src.index('def trim'):src.index('def take(')]) # trim, pitch and tone
WHO={'button':'A shy, very small toddler boy, three years old, breathy gentle high voice, mumbly baby talk, very cute. ',
'mouse':'A shy, very small toddler girl, three years old, breathy tiny high voice, mumbly baby talk, very cute. '}
os.makedirs('rec',exist_ok=True); L=[l for l in json.load(open('lines.json')) if l['who'] in WHO]
info=json.load(open('baby.json')) if os.path.exists('baby.json') else {}; t=time.time(); made=0
def make(l,seed):
    mx.random.seed(seed); x=np.concatenate([np.array(r.audio) for r in m.generate_voice_design(text=l['text'],instruct=WHO[l['who']]+l['how'],language='English',max_tokens=100)]).squeeze().astype(np.float32)
    x=trim(x); x=np.tanh(x*(.16/max(np.sqrt(np.mean(x[abs(x)>.02*abs(x).max()]**2)),1e-5))); return x,dict(sec=len(x)/sr,pitch=pitch(x),tone=tone(x),seed=seed)
def worry(l,i): # not a small child's pitch, cut off or rambling, or not the voice of the lines before
    p=i['pitch'] or 60; n=len(l['text']); d=max(0,np.log2(290/p),np.log2(p/560))*3+(5 if i['sec']<.3+n*.025 or i['sec']>2.6+n*.17 else 0)
    same=[v['tone'] for k,v in info.items() if v['who']==l['who'] and v['worry']<.15][-60:]
    return d+(max(0,np.sqrt(np.mean((np.array(i['tone'])-np.median(same,0))**2))-1.2) if len(same)>=12 else 0)
todo=[l for l in L if not os.path.exists(f"../../voices/{l['id']}.m4a") and (l['id'] not in info or not os.path.exists(f"rec/{l['id']}.wav"))]
half=len(L)//2; order={l['id']:i%half for i,l in enumerate(L)}; todo.sort(key=lambda l:order[l['id']]) # both voices of a line, one after the other
print(len(todo),'to record',flush=True)
for l in todo:
    best=None
    for seed in (7,23,11):
        x,i=make(l,seed); w=float(worry(l,i))
        if best is None or w<best[0]: best=(w,x,i)
        if w<.15: break
    w,x,i=best; f=wave.open(f"rec/{l['id']}.wav",'wb'); f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes((x*32000).astype('<i2').tobytes()); f.close()
    info[l['id']]={**i,'who':l['who'],'worry':round(w,2),'line':l['line']}; json.dump(info,open('baby.json','w')); made+=1
    if made in(3,10) or made%50==0: s=time.time()-t; print(f"{made}/{len(todo)}, {s/made:.1f}s a line, {(len(todo)-made)*s/made/60:.0f} min to go, worried about {sum(v['worry']>.3 for v in info.values())}",flush=True)
print('ALLDONE',flush=True)
