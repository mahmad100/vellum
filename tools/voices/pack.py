# Turns the finished recordings into small files for Vellum.
import json,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
out=sys.argv[1]; os.makedirs(out,exist_ok=True); A=json.load(open('lines.json')); new=[l for l in A if os.path.exists(f"rec/{l['id']}.wav")]
def one(l): subprocess.run(['afconvert','-f','m4af','-d','aac','-b','40000',f"rec/{l['id']}.wav",f"{out}/{l['id']}.m4a"],check=True,capture_output=True)
with ThreadPoolExecutor(4) as p: list(p.map(one,new))
L=[l for l in A if os.path.exists(f"{out}/{l['id']}.m4a")]
open(f'{out}/clips.js','w').write("// Codes of the lines that have a recording (voices/<code>.m4a).\nconst CLIPS = new Set('"+' '.join(l['id'] for l in L)+"'.split(' '));\nif (typeof module !== 'undefined') module.exports = { CLIPS };\n"); print(len(L),'packed')

keep={l['id'] for l in L}
for f in os.listdir(out): # recordings no line uses any more
    if f.endswith('.m4a') and f[:-4] not in keep: os.remove(f'{out}/{f}') # stale
