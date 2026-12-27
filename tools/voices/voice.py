import json,time,wave,glob,os,subprocess,sys,numpy as np,mlx.core as mx
from mlx_audio.tts.utils import load
WHO={
'foreman':"A grizzled old Texan cowboy in his sixties, deep gravelly weathered voice, thick Southern drawl, exaggerated cartoon Western character. ",
'event':"A tiny squeaky cartoon creature, very high-pitched childish cartoon voice. ",
'rival':"A smooth lazy British villain, middle-aged man, posh accent, silky, drawn-out. ",
'bandit':"A deep, raspy, menacing man's voice: a Wild West bandit, a man of forty-five, gravelly baritone, low pitch, cold and slow, muffled behind a bandana. ",
'worker':"A gruff middle-aged construction worker from Chicago, husky voice, working-class accent. ",
'bag':"A goofy, laid-back surfer dude, a grown man of thirty, relaxed low-pitched stoner drawl, Californian, deep lazy voice. ",
'ski':"A huge slow thug, a grown man with a very low, booming bass voice, dim-witted and friendly. ",
'bandana':"A hot-headed tough guy from Brooklyn, a grown man of forty, thick New York accent, hoarse, gruff, low-pitched voice. "}
FEEL={
'stern':"Dry, unimpressed and slow, like a sheriff sizing someone up.",'calm':"Relaxed, warm and gentle, unhurried.",'joy':"Overjoyed, laughing, bursting with excitement.",'smug':"Smug and self-satisfied, amused, with a little chuckle.",
'wink':"Playful and teasing, charming, smiling, with a wink in the voice.",'love':"Smitten and tender, dreamy, warm and soft.",'hot':"Flustered and swooning, breathy, comically over the top.",
'scared':"Terrified and panicking, high strained yelp, breathless.",'shocked':"Shocked and in disbelief, gasping, voice jumping up.",'furious':"Absolutely furious, shouting at the top of his lungs, voice cracking with rage.",
'tired':"Exhausted, sleepy, bored, sighing, mumbling.",'hurt':"Comically hurt and outraged, whining."}
MOOD={'assertive':" Commanding, crisp and in control, like a drill sergeant."}
OLD='''A deep, gravelly, weathered old man's voice: a grizzled Texan cowboy, seventy years old, bass-baritone, low pitch, thick slow Southern drawl. '''
KEEP={'stern':'Dry and unimpressed, slow and low.','calm':'Relaxed, warm, unhurried, low and soft.','joy':'Delighted, with a hearty deep belly laugh. Voice stays low and gravelly.','smug':'Smug and amused, with a low chuckle.','wink':'Playful and teasing, low and warm, smiling.','love':'Smitten and tender, low, soft and warm.','hot':'Flustered old man, low breathy voice, comically overwhelmed.','scared':'Frightened old man, hoarse and shaky, urgent, breathless. Voice stays deep and gravelly.','shocked':'Startled old man, hoarse disbelief, emphatic. Voice stays deep and gravelly.','furious':'Furious old man, roaring and growling from the chest, hoarse, loud. Voice stays deep.','tired':'Sleepy old man, mumbling, very low.'}
m=load(glob.glob('hf/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit/snapshots/*')[0]); sr=m.sample_rate
def trim(x):
    e=np.flatnonzero(abs(x)>.02*abs(x).max()); return x[max(0,e[0]-int(.03*sr)):e[-1]+int(.12*sr)] if len(e) else x
def pitch(x):
    p=[]
    for i in range(0,len(x)-1200,600):
        s=x[i:i+1200]
        if s.std()<.04*max(1e-6,abs(x).max())*4: continue
        s=s-s.mean(); c=np.correlate(s,s,'full')[1199:]; lo,hi=sr//600,sr//65; k=lo+c[lo:hi].argmax()
        if c[k]/c[0]>.5: p.append(sr/k)
    return float(np.median(p)) if p else 0
def tone(x): # average spectrum in 24 bands: a rough fingerprint of the voice
    n=1024; f=[abs(np.fft.rfft(x[i:i+n]*np.hanning(n)))**2 for i in range(0,max(1,len(x)-n),n//2) if len(x[i:i+n])==n]
    s=np.mean(f,0) if f else np.ones(n//2+1); e=np.geomspace(3,n//2,25).astype(int); b=np.log(np.array([s[a:max(a+1,c)].mean() for a,c in zip(e,e[1:])])+1e-9); return (b-b.mean()).tolist()
def take(l,seed):
    mx.random.seed(seed); feel=FEEL[l['feel']]+(MOOD.get(l['mood'],'') if l['who']=='foreman' and l['feel']!='furious' else '')
    if l['who'] in('event',): feel=feel.replace('his','its')
    x=np.concatenate([np.array(r.audio) for r in m.generate_voice_design(text=l['text'],instruct=WHO[l['who']]+feel,language="English",max_tokens=110)]).squeeze().astype(np.float32)
    x=trim(x); r=np.sqrt(np.mean(x[abs(x)>.02*abs(x).max()]**2)); x=np.tanh(x*(.16/max(r,1e-5))*1.0)
    return x,dict(sec=len(x)/sr,pitch=pitch(x),tone=tone(x),seed=seed)
DEEP={'bandit':(75,165),'bag':(80,185),'ski':(55,140),'bandana':(85,200)} # these four drift into high voices: the pitch they should have
RUMBLE='Not shouting: a low, slow, heavy rumble from the chest, grumbling. Voice stays very deep.' # when asked to shout they go high
def take3(l,seed,how):
    mx.random.seed(seed); x=np.concatenate([np.array(r.audio) for r in m.generate_voice_design(text=l['text'],instruct=WHO[l['who']]+how,language="English",max_tokens=110)]).squeeze().astype(np.float32)
    x=trim(x); r=np.sqrt(np.mean(x[abs(x)>.02*abs(x).max()]**2)); x=np.tanh(x*(.16/max(r,1e-5))); return x,dict(sec=len(x)/sr,pitch=pitch(x),tone=tone(x),seed=seed)
def high(l,i):
    lo,hi=DEEP[l['who']]; hi*=1.15 if l['feel']=='furious' else 1; p=i['pitch'] or 60; return max(0,np.log2(lo/p),np.log2(p/hi))*3+(5 if bad(l,i) else 0)
def bad(l,i): n=len(l['text']); return i['sec']<.25+n*.022 or i['sec']>2.2+n*.16
def save(l,x,i):
    w=wave.open(f"rec/{l['id']}.wav",'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x*32000).astype('<i2').tobytes()); w.close(); info[l['id']]=i; json.dump(info,open('info.json','w'))

def take2(l,seed):
    mx.random.seed(seed); x=np.concatenate([np.array(r.audio) for r in m.generate_voice_design(text=l['text'],instruct=OLD+KEEP[l['feel']]+(MOOD.get(l['mood'],'') if l['feel']!='furious' else ''),language="English",max_tokens=110)]).squeeze().astype(np.float32)
    x=trim(x); r=np.sqrt(np.mean(x[abs(x)>.02*abs(x).max()]**2)); x=np.tanh(x*(.16/max(r,1e-5))); return x,dict(sec=len(x)/sr,pitch=pitch(x),tone=tone(x),seed=seed)
