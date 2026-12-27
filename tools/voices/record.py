# Records every line in lines.json that has no recording yet (info.json, steady.json). Run script.js first.
import os; os.makedirs('rec',exist_ok=True)
exec(open('voice.py').read())
L=json.load(open('lines.json')); info=json.load(open('info.json')); done=set(json.load(open('steady.json'))) if os.path.exists('steady.json') else set(); t=time.time()
RANGE={'scared':(105,235),'shocked':(105,235),'furious':(110,250),'joy':(85,200)}; anchor=[]
def off(l,i):
    lo,hi=RANGE.get(l['feel'],(75,175)); p=i['pitch'] or 60; d=max(0,np.log2(lo/p),np.log2(p/hi))*3
    if len(anchor)>=12: d+=max(0,np.sqrt(np.mean((np.array(i['tone'])-np.median(anchor,0))**2))-1.1)
    return d+(5 if bad(l,i) else 0)
def rank(l):
    i=info.get(l['id']); worry=off(l,i) if i else 9; near=l['mood'] in('classic','shameless') or l['line'] in NOISES; return (-1 if l['line'] in WHIP and worry>.2 else 0 if near and worry>.25 else 1 if not i else 2 if worry>.25 else 3 if near else 4, -worry)
HER="An adult woman, a professional anime voice actress in her late twenties, performing a bubbly, squeaky, high-pitched, hyper-expressive anime comedy heroine in English. Crisp, bright, theatrical. "
HOW={'hurt':"Dramatically outraged and hurt, over-the-top comedic yelp, indignant.",'joy':"Delighted and touched, sparkling, sing-song."}
E=[l for l in L if l['who']=='event']
for l in E:
    if l['id'] in done: continue
    best=None
    for sd in (7,11,23):
        mx.random.seed(sd); x=np.concatenate([np.array(r.audio) for r in m.generate_voice_design(text=l['text'],instruct=HER+HOW[l['feel']],language="English",max_tokens=90)]).squeeze().astype(np.float32)
        x=trim(x); r=np.sqrt(np.mean(x[abs(x)>.02*abs(x).max()]**2)); x=np.tanh(x*(.16/max(r,1e-5))); i=dict(sec=len(x)/sr,pitch=pitch(x),tone=tone(x),seed=sd); d=max(0,np.log2(330/max(i['pitch'],60)),np.log2(i['pitch']/520) if i['pitch'] else 1)*3+(5 if bad(l,i) else 0)
        if best is None or d<best[0]: best=(d,x,i)
        if d<.1: break
    d,x,i=best; i['odd']=bool(bad(l,i)); save(l,x,i); done.add(l['id']); json.dump(sorted(done),open('steady.json','w'))
print('HER LINES DONE',len(E),flush=True)
WHO['grump']="A stuffy, pompous middle-aged male accountant, fussy and nasal, deadpan British-style indignation, comedic. Mature adult man's voice. "
G=[l for l in L if l['who']=='grump' and l['id'] not in info]
for l in G:
    best=None
    for sd in (7,11,23):
        x,i=take(l,sd); d=max(0,np.log2(85/max(i['pitch'],40)),np.log2(max(i['pitch'],40)/210))*3+(5 if bad(l,i) else 0)
        if best is None or d<best[0]: best=(d,x,i)
        if d<.1: break
    d,x,i=best; i['odd']=bool(bad(l,i)); save(l,x,i)
print('GRUMP DONE',len(G),flush=True)
WHO['diva']="A glamorous, mature soap-opera diva, a woman in her late fifties. Deep, smoky, husky contralto voice, theatrical and grand, rolling every word, wildly melodramatic, comedic. "
D=[l for l in L if l['who']=='diva' and l['id'] not in info]
for l in D:
    best=None
    for sd in (7,11,23,42):
        x,i=take(l,sd); p=max(i['pitch'],40); d=max(0,np.log2(130/p),np.log2(p/245))*3+(5 if bad(l,i) else 0)
        if best is None or d<best[0]: best=(d,x,i)
        if d<.1: break
    d,x,i=best; i['odd']=bool(bad(l,i)); save(l,x,i)
print('DIVA DONE',len(D),flush=True)
NOISES={'Ohhh yeah.','Mmm-mmm-MMM.','Ahhh. That’s the spot.','What? I’m hangin’ a sign.','Loose nail. Why, what’d you think?'}
WHIP=set(json.load(open('whip.json')))
F=sorted([l for l in L if l['who']=='foreman' and l['id'] not in done],key=rank); print('foreman lines',len(F),'urgent',sum(rank(l)[0]<=0 for l in F),flush=True)
for k,l in enumerate(F):
    best=None
    for s in (11,7,23,42,5):
        x,i=take2(l,s); d=off(l,i)
        if best is None or d<best[0]: best=(d,x,i)
        if d<.12: break
    d,x,i=best; i['odd']=bool(bad(l,i)); i['off']=round(float(d),2); save(l,x,i); done.add(l['id']); json.dump(sorted(done),open('steady.json','w'))
    if d<.12: anchor.append(i['tone']); anchor=anchor[-60:]
    if rank(l)[0]<=0 and k%5==0 or k%20==0: print(k,len(F),f'{time.time()-t:.0f}s',flush=True)
    if k==0: print('started',flush=True)
her={l['id'] for l in E}; O=[l for l in L if l['who']!='foreman' and l['who'] in WHO and l['id'] not in her] # the baby's lines are for baby.py
for l in O:
    if l['id'] in info: continue
    best=None
    if l['who'] in DEEP:
        for s,how in [(s,KEEP[l['feel']].replace('old man','man')) for s in (11,7,23)]+[(s,RUMBLE) for s in (3,19,31,53)]:
            x,i=take3(l,s,how); d=high(l,i)
            if best is None or d<best[0]: best=(d,x,i)
            if d<.12: break
        d,x,i=best
    else:
        for s in (7,11,23):
            x,i=take(l,s)
            if not bad(l,i): break
    i['odd']=bool(bad(l,i)); save(l,x,i)
print('EVERYONE HAS A VOICE',flush=True)
print('ALLDONE',flush=True)
