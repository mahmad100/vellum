# Shortens silent gaps inside recordings (rec/*.wav) to at most 0.4 s, so nobody waits for the next word.
import glob,wave,numpy as np
KEEP=.4; n=0; saved=0
for f in glob.glob('rec/*.wav'):
    w=wave.open(f); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),'<i2'); w.close(); h=int(.02*sr); out=[]; run=0; m=len(x)//h; cut=0
    quiet=[np.sqrt(np.mean((x[i*h:(i+1)*h]/32768.)**2))<.012 for i in range(m)]; i=0
    while i<m:
        j=i
        while j<m and quiet[j]: j+=1
        if j>i:
            k=int(KEEP/.02)
            if j-i>k and i and j<m:
                a=x[i*h:(i+k//2)*h].astype(float); b=x[(j-k//2)*h:j*h].astype(float); r=np.linspace(0,1,h); a[-h:]*=1-r; b[:h]*=r; out+=[a.astype('<i2'),b.astype('<i2')]; cut+=(j-i-k)*h
            else: out.append(x[i*h:j*h])
            i=j
        else: out.append(x[i*h:(i+1)*h]); i+=1
    out.append(x[m*h:])
    if cut:
        y=np.concatenate(out); w=wave.open(f,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes()); w.close(); n+=1; saved+=cut/sr
print(n,'tightened,',round(saved),'seconds of silence gone')
