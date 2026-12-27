// For every mood: which (speaker, line) pairs it can say, and which have no recording.
const V=process.argv[2],fs=require('fs'),{VOICES,BEATS}=require(V+'/lines.js');const src=fs.readFileSync(V+'/buddy.js','utf8'),OTHERS=eval('('+src.match(/const OTHERS = (\{.*\});/)[1]+')');
const id=(w,t)=>{let h=2166136261;for(const c of `${w}|${t}`)h=Math.imul(h^c.codePointAt(0),16777619);return(h>>>0).toString(36)};
const have=new Set(fs.readdirSync(V+'/voices').map(f=>f.replace('.m4a',''))),planned=new Set(JSON.parse(fs.readFileSync('lines.json')).map(l=>l.id)),miss=new Set();
const {CRIES}=require(V+'/lines.js');
for(const [m,v] of Object.entries(VOICES)){let n=0,gone=[];const see=(w,t)=>{n++;const k=id(w,t);if(!have.has(k)){gone.push(`${w}: ${t}${planned.has(k)?'':'  <-- NOT PLANNED'}`);if(process.argv[3]?.split(',').includes(m))miss.add(k)}};
 for(const [mv,ss] of Object.entries(v.scenes))for(const s of ss)s.forEach((t,i)=>{const w=(OTHERS[BEATS[mv][i]]??['foreman'])[0];see(w==='event'?v.partner??w:w,t)});for(const l of Object.values(v.lines).flat())see('foreman',l);
 for(const c of Object.values(CRIES))for(const t of c[v.partner??'event']??[])see(v.partner??'event',t);
 console.log(m,`${n-gone.length}/${n}`,gone.length<16?gone:'')}
{const L=JSON.parse(fs.readFileSync('lines.json')),gone=L.filter(l=>!have.has(l.id));console.log('all lines, the baby too',`${L.length-gone.length}/${L.length}`,gone.slice(0,15).map(l=>`${l.who}: ${l.line}`))}
fs.writeFileSync('first.json',JSON.stringify([...miss]));console.log('to do first',miss.size)
