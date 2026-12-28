/* Samuel in English: daily program engine (grown from mishna/app.js) */
{
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuf(a).slice(0,n);
const plain=h=>String(h).replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const isHe=t=>/[\u0590-\u05FF]/.test(t);
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dstr(new Date());
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return dstr(new Date(y,m-1,d+n))};
const INT=[1,1,2,4,7,14];

/* ---------- words ---------- */
const W={};DAYS.forEach(d=>(d.words||[]).forEach(([en,he,e])=>{W[en]={en,he,e,day:d.n}}));
const GL={};Object.entries(GLOSS).forEach(([k,v])=>{GL[k]=v});Object.values(W).forEach(w=>{GL[w.en]=w.he});
function gloss(t){const w=t.toLowerCase().replace(/[^a-z']/g,'').replace(/^'|'$/g,'');
 for(const b of [w,w.replace(/s$/,''),w.replace(/es$/,''),w.replace(/ies$/,'y'),w.replace(/ied$/,'y'),w.replace(/ed$/,''),w.replace(/d$/,''),w.replace(/ing$/,'')])if(Object.hasOwn(GL,b))return GL[b];return null}
/* wrap every English word of a (possibly tagged) string, so that a tap shows its translation */
const tap=h=>String(h).split(/(<[^>]+>)/).map(p=>p[0]==='<'?p:p.replace(/[A-Za-z][A-Za-z']*/g,w=>gloss(w)?`<span class="g" data-g="${esc(w)}">${esc(w)}</span>`:w)).join('');
let tipT=null;
function tip(w){const t=$('tip');t.innerHTML=`<b class="en">${esc(w)}</b> = ${esc(gloss(w))}`;t.hidden=false;clearTimeout(tipT);tipT=setTimeout(()=>{t.hidden=true},3500)}
const wordsUpTo=n=>Object.values(W).filter(w=>w.day<=n);

/* ---------- audio ---------- */
const akey=t=>{let h=5381;for(const c of t.trim())h=(h*33+c.codePointAt(0))>>>0;return h.toString(16)};
const packs={},urls={};
const loadPack=n=>packs[n]||(packs[n]=fetch(`audio/d${n}.json`).then(r=>r.ok?r.json():{}).catch(()=>({})));
const loadPacks=n=>Promise.all(DAYS.filter(d=>d.n<=n).map(d=>loadPack(d.n)));
let voice=null;
try{const pv=()=>{const vs=speechSynthesis.getVoices();voice=vs.find(v=>/^en[-_]US/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null};pv();speechSynthesis.onvoiceschanged=pv}catch(e){}
const tts=t=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.8;if(voice)u.voice=voice;speechSynthesis.speak(u)}catch(e){}};
const player=new Audio();
async function findAudio(t){const k=akey(t);if(urls[k])return urls[k];for(const p of Object.values(packs)){const j=await p;if(j[k]){const b=Uint8Array.from(atob(j[k]),c=>c.charCodeAt(0));return urls[k]=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))}}return null}
function say(t){t=String(t).trim();if(!t)return;findAudio(t).then(u=>{if(!u)return tts(t);try{player.pause();player.src=u;const p=player.play();if(p&&p.catch)p.catch(e=>{if(!e||e.name!=='AbortError')tts(t)})}catch(e){tts(t)}})}
const sayBtn=(t,id)=>`<button class="say" type="button" data-say="${esc(t)}"${id!=null?` data-line="${id}"`:''} aria-label="השמע">🔊</button>`;

/* ---------- progress ---------- */
const blank=()=>({v:1,name:'',pts:0,days:{},words:{},streak:{n:0,last:''},log:[],unlock:0,best:0,updated:0});
let P=blank();
try{const j=JSON.parse(localStorage.getItem('samuel-p1')||'null');if(j&&j.v===1)P=j}catch(e){}
let db=null,dbReady=false,writing=false,dirty=false,cloud='local';
function saveLocal(){try{localStorage.setItem('samuel-p1',JSON.stringify(P))}catch(e){}}
function save(){P.updated=Date.now();saveLocal();push()}
let retryT=null;
async function push(){if(!db||!dbReady)return;if(writing){dirty=true;return}writing=true;dirty=false;
 try{await db.doc('progress/main').set(JSON.parse(JSON.stringify(P)));cloud='cloud'}
 catch(e){cloud='local';if(!retryT)retryT=setTimeout(()=>{retryT=null;push()},15000)}
 writing=false;if(dirty)push();showCloud()}
function showCloud(){const c=$('cloud');if(c)c.textContent=cloud==='cloud'?'☁️ ההתקדמות נשמרת בענן (טלפון ומחשב)':'💾 ההתקדמות נשמרת במכשיר הזה (מחכה לחיבור לענן)'}
/* Merge two copies of the progress, so that no device can wipe days that only the other one has. */
function merge(a,b){
 const M=JSON.parse(JSON.stringify((a.updated||0)>=(b.updated||0)?a:b)),o=M===a?b:a;
 const A=JSON.parse(JSON.stringify(a)),B=JSON.parse(JSON.stringify(b));
 M.days={};new Set([...Object.keys(A.days||{}),...Object.keys(B.days||{})]).forEach(k=>{const x=A.days&&A.days[k],y=B.days&&B.days[k];
  M.days[k]=!x?y:!y?x:((x.runs||0)!==(y.runs||0)?((x.runs||0)>(y.runs||0)?x:y):((x.last||'')>=(y.last||'')?x:y))});
 M.words={};new Set([...Object.keys(A.words||{}),...Object.keys(B.words||{})]).forEach(k=>{const x=A.words&&A.words[k],y=B.words&&B.words[k];
  M.words[k]=!x?y:!y?x:((x.ok+x.bad)>=(y.ok+y.bad)?x:y)});
 const seen=new Set();M.log=[...(A.log||[]),...(B.log||[])].filter(l=>{const k=[l.date,l.day,l.secs,l.pct].join('|');if(seen.has(k))return false;seen.add(k);return true}).sort((x,y)=>x.date<y.date?-1:x.date>y.date?1:0).slice(-200);
 const dp=Object.values(M.days).reduce((t,d)=>t+(d.pts||0),0);
 M.pts=Math.max(A.pts||0,B.pts||0,dp);M.best=Math.max(A.best||0,B.best||0);M.unlock=Math.max(A.unlock||0,B.unlock||0);
 const sa=A.streak||{n:0,last:''},sb=B.streak||{n:0,last:''};M.streak=sa.last!==sb.last?(sa.last>sb.last?sa:sb):(sa.n>=sb.n?sa:sb);
 M.name=A.name||B.name||'';M.updated=Math.max(A.updated||0,B.updated||0);M.v=1;return M}
function connect(d){let answered=false;
 d.doc('progress/main').get().then(snap=>{answered=true;dbReady=true;cloud='cloud';
  if(snap.exists){const r=snap.data();if(r&&r.v===1){const M=merge(P,r);const same=JSON.stringify(M)===JSON.stringify(merge(r,r));P=M;saveLocal();if(!same)push();if(V==='home'||V==='parent')render()}}
  else if(P.updated)push();
  showCloud()}).catch(()=>{answered=true;setTimeout(()=>connect(d),15000)});
 setTimeout(()=>{if(!answered&&!dbReady)connect(d)},15000)}
try{const u=window.claude&&window.claude.use;if(u)u('db').then(d=>{if(!d)return;db=d;connect(d)}).catch(()=>{})}catch(e){}
addEventListener('online',()=>{if(dbReady)push();else if(db)connect(db)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){saveLocal();if(dirty||cloud!=='cloud')push()}});

function wstat(en){return P.words[en]||(P.words[en]={box:0,due:addDays(today(),1),ok:0,bad:0})}
function wres(en,ok){if(!W[en])return;const s=wstat(en);if(ok){s.ok++;s.box=Math.min(5,s.box+1)}else{s.bad++;s.box=0}s.due=addDays(today(),INT[s.box])}
function avail(n){if(n===1)return true;const p=P.days[n-1];if(!p)return false;return p.date<today()||P.unlock>=n}

/* ---------- session building ---------- */
function vocabItem(w,type,pool,test){
 const others=pick(pool.filter(x=>x.en!==w.en),3);
 if(type==='listen')return{k:'mc',listen:w.en,q:'מה שמעת? 🎧',o:[w.en,...others.map(x=>x.en)],en:1,word:w.en,h:`זה אומר "${w.he}". הקשיבי שוב.`,test};
 if(type==='en2he')return{k:'mc',q:`<span class="bigw en">${esc(w.en)}</span><br>מה זה?`,sayq:w.en,o:[w.he,...others.map(x=>x.he)],word:w.en,h:'הקשיבי למילה ונסי להיזכר בכרטיס.',test};
 return{k:'mc',q:`<span class="bigw">${w.e} ${esc(w.he)}</span><br>איך אומרים באנגלית?`,o:[w.en,...others.map(x=>x.en)],en:1,word:w.en,h:`רמז: המילה מתחילה ב-${w.en[0]}.`,test};
}
const typeItem=w=>({k:'type',en:w.en,he:w.he,e:w.e,word:w.en});
const canSpell=w=>/^[a-z]+$/.test(w.en)&&w.en.length<=9;
function warmup(n){
 const t=today(),pool=wordsUpTo(n);
 let cand=wordsUpTo(n-1).filter(w=>P.words[w.en]);
 let due=cand.filter(w=>P.words[w.en].due<=t).sort((a,b)=>P.words[a.en].box-P.words[b.en].box);
 if(due.length<8){const rest=cand.filter(w=>!due.includes(w)).sort((a,b)=>(P.words[b.en].bad-P.words[b.en].ok)-(P.words[a.en].bad-P.words[a.en].ok));due=due.concat(rest)}
 due=due.slice(0,8);let sp=0,ty=0;
 return due.map((w,i)=>{if(ty<2&&canSpell(w)&&P.words[w.en].box>=2){ty++;return typeItem(w)}if(!sp&&canSpell(w)&&i%3===2){sp=1;return{k:'spell',en:w.en,he:w.he,e:w.e}}return vocabItem(w,['he2en','listen','en2he'][i%3],pool)});
}
function gscore(k){const p=P.days[k];if(!p)return null;return p.gramR!=null?p.gramR:p.gram!=null?p.gram:p.pct}
function weakGrammar(n){const prev=DAYS.filter(d=>d.n<n&&!d.challenge&&P.days[d.n]);if(!prev.length)return null;
 const sc=prev.map(d=>[d.n,gscore(d.n)]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 return sc[0][1]<85?sc[0][0]:prev[Math.floor(Math.random()*prev.length)].n}
const norm=(it,sec,test)=>it.k==='order'?{...it,sec,test}:{k:'mc',...it,sec,test};
function build(n){
 const d=DAYS[n-1],items=[];const add=(sec,arr)=>arr.forEach(x=>items.push({...x,sec}));
 if(!d.challenge){
  const pool=wordsUpTo(n);
  const wu=warmup(n);
  add('הכנה',[{k:'intro',n}]);
  if(wu.length)add('חימום',[{k:'title',t:'חימום: חזרה על מילים',s:'מילים מהימים הקודמים. מה שקשה לך יחזור יותר.'},...wu]);
  const gk=weakGrammar(n);
  if(gk){const g=DAYS[gk-1].grammar,low=gscore(gk)<70;add('חזרה על דקדוק',[{k:'grammar',n:gk,review:1}]);
   const ex=shuf(GRAMMAR_REVIEW[gk]||[]).concat(shuf(g.ex)).slice(0,low?6:5);shuf(ex).forEach(x=>items.push({...norm(x,'חזרה על דקדוק'),gk}))}
  add('סיפור',[{k:'read',n},{k:'info',html:d.note,t:'מה קרה כאן?'}]);
  add('מילים',[{k:'cards',words:d.words.map(x=>x[0])},{k:'match',words:d.words.map(x=>x[0])}]);
  add('מילים',shuf(d.words.map(x=>vocabItem(W[x[0]],'listen',pool))));
  add('מילים',pick(d.words.map(x=>W[x[0]]).filter(canSpell),2).map(w=>({k:'spell',en:w.en,he:w.he,e:w.e})));
  add('הבנה',[{k:'title',t:'בואי נבדוק שהבנת',s:'קראי כל שאלה באנגלית. לחצי על 🔊 כדי לשמוע, ועל מילה כדי לתרגם אותה.'}]);
  d.practice.forEach(x=>items.push(norm(x,'הבנה')));
  const known=d.practice.map(x=>x.s);const lo=pick(lineOrders(d).filter(x=>!known.includes(x.s)),2);if(lo.length){add('סיפור',[{k:'title',t:'בני את הסיפור',s:'בני מהמילים את השורות שקראת היום. אחר כך לחצי 🔊 וקראי בקול.'}]);lo.forEach(x=>items.push(norm(x,'סיפור')))}
  add('דקדוק',[{k:'grammar',n}]);
  d.grammar.ex.forEach(x=>items.push(norm(x,'דקדוק')));
  add('כתיבה',pick(d.words.map(x=>W[x[0]]).filter(canSpell),2).map(typeItem));
  add('בונוס',[{k:'gate',n}]);
  add('משחק',[{k:'speed',secs:90,n}]);
 }else{
  const ds=d.days.map(k=>DAYS[k-1]);const ww=ds.flatMap(x=>x.words.map(y=>W[y[0]]));const pool=wordsUpTo(n);
  add('הכנה',[{k:'intro',n}]);
  add('חזרה',[{k:'title',t:'סיבוב 1: זוגות',s:'כל המילים של השבוע. מצאי את הזוגות.'}]);
  for(let i=0;i<ww.length;i+=8)add('חזרה',[{k:'match',words:ww.slice(i,i+8).map(w=>w.en)}]);
  add('סיפור',[{k:'read',n}]);
  add('סיפור',pick(ds.filter(x=>x.lines.length>=3),3).map(x=>({k:'order',he:`סדרי את השורות של "${x.he}"`,units:x.lines.map(l=>l[0]),lines:1})));
  const weak=ww.filter(canSpell).sort((a,b)=>((P.words[b.en]||{}).bad||0)-((P.words[a.en]||{}).bad||0)).slice(0,4);
  add('איות',weak.map(w=>({k:'spell',en:w.en,he:w.he,e:w.e})));
  add('מבחן',[{k:'title',t:'המבחן השבועי',s:'20 שאלות. כאן אין רמזים: עונים פעם אחת. אחרי טעות תראי את התשובה הנכונה. התוצאה עוזרת לי להתאים לך את הרמה.'}]);
  const test=[...pick(ww,10).map((w,i)=>vocabItem(w,['he2en','listen','en2he','listen'][i%4],pool,1)),
   ...pick(ds.flatMap(x=>x.grammar.ex),5).map(x=>norm(x,'מבחן',1)),
   ...pick(ds.flatMap(x=>x.practice.filter(p=>!p.k)),5).map(x=>norm(x,'מבחן',1))];
  shuf(test).forEach(x=>items.push({...x,sec:'מבחן',test:1}));
  add('משחק',[{k:'speed',secs:120,n}]);
 }
 add('סיום',[{k:'done'}]);
 return items;
}

/* ---------- state ---------- */
let V='home',S=null,parentArm=0;
const cur=()=>S.items[S.i];
const SK='samuel-s';
function saveS(){try{if(V==='day'&&S&&!S.done)localStorage.setItem(SK,JSON.stringify(S));else if(S&&S.done)localStorage.removeItem(SK)}catch(e){}}
function savedS(){try{const s=JSON.parse(localStorage.getItem(SK)||'null');return s&&s.date===today()&&!s.done&&s.i>0?s:null}catch(e){return null}}
function resume(s){S=s;if(S.speed&&S.speed.left>0)S.speed=null;V='day';loadPacks(S.n);render()}
/* after the regular part: harder items for a strong day, another round on the missed words otherwise */
function openGate(){const n=S.n,d=DAYS[n-1];let t=0,ok=0;Object.values(S.first).forEach(s=>{t+=s.n;ok+=s.ok});let arr;
 if(!t||ok/t>=.8){const ls=pick(lineOrders(d),2),ex=pick(wordsUpTo(n).map(w=>w.en).filter(w=>ls[0]&&!w.includes(' ')&&!ls[0].s.toLowerCase().split(' ').includes(w)),3);
  arr=[{k:'title',t:'פתחת את שלב הבונוס! ⭐',s:'הצלחת היום יפה מאוד, אז הנה שאלות קשות יותר. כל תשובה נכונה = 20 נקודות, וטעות לא מורידה מהציון.'},...shuf(d.bonus).map(x=>norm(x))];
  if(ls[0])arr.push({k:'order',dict:1,he:ls[0].he,s:ls[0].s,extra:ex});
  if(ls[1])arr.push({k:'type',en:ls[1].s,he:ls[1].he,sent:1})}
 else{const ws=[...new Set(S.missW)].slice(0,5),pool=wordsUpTo(n);arr=ws.length?[{k:'title',t:'עוד סיבוב קצר',s:'בואי נחזק את המילים שהיו קשות היום. בלי ציון, רק תרגול.'},...ws.map((e,i)=>({...vocabItem(W[e],['listen','he2en'][i%2],pool),retry:1}))]:[]}
 S.items.splice(S.i,1,...arr.map(x=>({...x,sec:ok/t<.8?'חיזוק':'בונוס'})))}
function startDay(n){
 const sv=savedS();if(sv&&sv.n===n)return resume(sv);
 S={n,date:today(),missW:[],i:0,items:build(n),pts:0,first:{},secs:0,miss:[],heard:[],picked:[],done:false,speed:null};
 V='day';loadPacks(n);render();
}
function rec(it,ok){ // first attempt only
 if(it.retry||it.rec)return;it.rec=1;
 const s=S.first[it.sec]||(S.first[it.sec]={n:0,ok:0});s.n++;if(ok)s.ok++;
 if(it.word)wres(it.word,ok);
 if(!ok)S.miss.push(it.k==='spell'||it.k==='type'?`${it.he} = ${it.en}`:it.k==='order'?(it.lines?it.he:`${it.he} → ${it.s}`):`${plain(it.q)} → ${it.o[0]}`);
 if(!ok&&it.word&&W[it.word])S.missW.push(it.word);
 S.pts+=ok?(it.sec==='בונוס'?20:10):0;
}
function requeue(it){if(it.retry||it.test)return;const end=S.items.findIndex((x,k)=>k>S.i&&(x.k==='gate'||x.k==='speed'));const at=Math.min(S.i+4,end<0?S.items.length:end);S.items.splice(at,0,{...JSON.parse(JSON.stringify(it)),retry:1,rec:0,ord:null,wrong:[],state:null,played:0,solved:0,pool:null,pk:null,good:0,tries:0,glow:null,tx:'',lock:0})}
setInterval(()=>{if(V==='day'&&S&&!S.done&&document.visibilityState==='visible'&&Date.now()-lastAct<90000)S.secs++},1000);
let lastAct=Date.now();

/* ---------- views ---------- */
const unitsOf=it=>it.units||it.s.split(' ');const tiles=it=>unitsOf(it).concat(it.extra||[]);
const foot=h=>{if(h==null){$('foot').hidden=true;return}$('foot').hidden=false;$('footin').innerHTML=h};
const nextBtn=(on,label)=>`<button type="button" data-next ${on?'':'disabled'}>${label||'המשך'}</button>`;
function render(){
 window.scrollTo(0,0);
 if(V==='home')return home();
 if(V==='parent')return parent();
 const it=cur();$('bar').hidden=false;
 $('prog').style.width=(S.i/S.items.length*100)+'%';$('pts').textContent=`★ ${S.pts}`;$('sec').textContent=it.sec;
 const m=$('main');const d=DAYS[S.n-1];
 if(it.k==='intro'){
  m.innerHTML=d.challenge?`<div class="kicker">יום ${d.n} · יום אתגר</div><h2>${esc(d.he)}</h2><p>היום אין חומר חדש. חצי שעה של חזרה, משחקים ומבחן קצר על כל מה שלמדת השבוע.</p>
  <ol class="plan"><li>זוגות: כל המילים של השבוע</li><li>קריאת כל הסיפור באנגלית</li><li>סידור הסיפור לפי הסדר</li><li>איות המילים הקשות</li><li>מבחן שבועי</li><li>משחק מהירות 120 שניות</li></ol>`
  :`<div class="kicker">יום ${d.n} · ${d.m}</div><h2 class="en">${esc(d.title)}</h2><p class="he-sub">${esc(d.he)}</p>
  <ol class="plan"><li>חימום: חזרה על מילים</li>${S.items.find(x=>x.review)?`<li>חזרה על דקדוק: <span class="en">${esc(DAYS[S.items.find(x=>x.review).n-1].grammar.title)}</span></li>`:''}<li>הסיפור באנגלית</li><li>${d.words.length} מילים חדשות</li><li>שאלות הבנה</li><li>דקדוק: <span class="en">${esc(d.grammar.title)}</span></li><li>בונוס ומשחק מהירות</li></ol>
  <div class="box y">כל תשובה נכונה בניסיון הראשון = 10 נקודות. טעות? תקבלי רמז, תנסי שוב, והשאלה תחזור אלייך בהמשך.</div>`;
  foot(nextBtn(1,'יאללה, מתחילים'));
 }else if(it.k==='title'){m.innerHTML=`<div class="kicker">${esc(it.sec)}</div><h2>${esc(it.t)}</h2><p>${esc(it.s||'')}</p>`;foot(nextBtn(1))}
 else if(it.k==='info'){m.innerHTML=`<div class="kicker">${esc(it.sec)}</div><h2>${esc(it.t)}</h2><div class="box y">${it.html}</div>`;foot(nextBtn(1))}
 else if(it.k==='read'){
  const lines=d.challenge?d.days.flatMap(k=>DAYS[k-1].lines):d.lines;
  const heb=d.challenge?'':`<div class="mish">${d.text}</div>`;
  const n=lines.filter((_,k)=>S.heard.includes(k)).length;
  m.innerHTML=`<div class="kicker">${esc(it.sec)}</div><h2>${d.challenge?'כל הסיפור של השבוע':'הסיפור של היום'}</h2>${heb}<p>לחצי 🔊 בכל שורה, נסי להבין לבד, ואז יופיע התרגום. קראי יחד עם ההקראה בקול. לחיצה על מילה מתרגמת אותה.</p>
  ${lines.map(([en,he],k)=>`<div class="line ${S.heard.includes(k)?'heard':''}">${sayBtn(en,k)}<div class="txt"><span class="en">${tap(en)}</span><span class="he" ${S.heard.includes(k)?'':'hidden'}>${esc(he)}</span></div></div>`).join('')}`;
  foot(nextBtn(n===lines.length,n===lines.length?'המשך':`שמעת ${n} מתוך ${lines.length} שורות`));
 }else if(it.k==='cards'){
  const f=it.flipped||(it.flipped=[]);
  m.innerHTML=`<div class="kicker">${esc(it.sec)}</div><h2>מילים חדשות</h2><p>לחצי על כל כרטיס: תשמעי את המילה ותראי מה היא אומרת. אמרי אותה בקול.</p><div class="cards">${it.words.map(e=>{const w=W[e],on=f.includes(e);return `<button class="flip ${on?'on':''}" type="button" data-flip="${esc(e)}"><span class="e">${w.e}</span><strong class="en">${esc(e)}</strong><span class="h" ${on?'':'hidden'}>${esc(w.he)}</span></button>`}).join('')}</div>`;
  foot(nextBtn(f.length===it.words.length,f.length===it.words.length?'למדתי, בואי נשחק':`פתחת ${f.length} מתוך ${it.words.length}`));
 }else if(it.k==='match'){
  const st=it.state||(it.state={L:shuf(it.words),R:shuf(it.words),done:[],sel:null});
  m.innerHTML=`<div class="kicker">${esc(it.sec)}</div><h2>מצאי את הזוגות</h2><p>לחצי על מילה באנגלית ואז על הפירוש שלה.</p>
  <div class="match"><div>${st.L.map(e=>`<button class="tile en ${st.done.includes(e)?'ok':''} ${st.sel===e?'sel':''}" type="button" data-ml="${esc(e)}" ${st.done.includes(e)?'disabled':''}>${esc(e)}</button>`).join('')}</div>
  <div>${st.R.map(e=>`<button class="tile ${st.done.includes(e)?'ok':''}" type="button" data-mr="${esc(e)}" ${st.done.includes(e)?'disabled':''}>${esc(W[e].he)}</button>`).join('')}</div></div>`;
  foot(nextBtn(st.done.length===it.words.length));
 }else if(it.k==='mc'){
  const ord=it.ord||(it.ord=shuf(it.o.map((_,k)=>k)));const wr=it.wrong||(it.wrong=[]);const solved=it.solved;
  const qt=plain(it.q),ltr=!isHe(qt);const sq=it.sayq||(ltr&&!/[_=]/.test(qt)?qt:null);const locked=!solved&&it.lock>Date.now();
  m.innerHTML=`<div class="kicker">${esc(it.sec)}${it.retry?' · שוב':''}${it.test?' · מבחן':''}</div>
  ${it.listen?`<button class="bigsay" type="button" data-say="${esc(it.listen)}">🔊 הקשיבי</button>`:''}
  <div class="q ${ltr?'ltr':''}">${it.word||it.test?it.q:tap(it.q)}</div>${sq?sayBtn(sq):''}<div style="height:10px"></div>
  ${ord.map(k=>{let c='opt'+(it.en?' en':'');if(solved&&k===0)c+=' right';if(wr.includes(k))c+=' wrong';return `<button class="${c}" type="button" data-opt="${k}" ${solved||locked||wr.includes(k)?'disabled':''}>${esc(it.o[k])}</button>`}).join('')}
  <div class="fb ${solved?(wr.length?'no':'ok'):wr.length?'no':''}">${solved?(wr.length?(it.test?'התשובה הנכונה מסומנת בירוק.':'עכשיו נכון. השאלה תחזור אלייך בהמשך.'):(it.sec==='בונוס'?'נכון! +20 ✓':'נכון! +10 ✓')):wr.length?'💡 '+esc(it.h||'לא נכון. קראי שוב ונסי עוד פעם.'):''}</div>`;
  foot(nextBtn(solved));
  if(it.listen&&!it.played){it.played=1;say(it.listen)}
 }else if(it.k==='order'){
  const units=tiles(it),need=unitsOf(it).length;const pool=it.pool||(it.pool=shuf(units.map((_,k)=>k)));const pk=it.pk||(it.pk=[]);const good=it.good||0;
  m.innerHTML=`<div class="kicker">${esc(it.sec)}${it.test?' · מבחן':''}</div><div class="q">${it.lines?esc(it.he):it.dict?'הקשיבי ובני את מה ששמעת. שימי לב: יש מילים מיותרות!'+(it.solved?'<br>'+esc(it.he):''):'בני את המשפט באנגלית:<br>'+esc(it.he)}</div>${it.dict?`<button class="bigsay" type="button" data-say="${esc(it.s)}">🔊 הקשיבי</button>`:''}
  <div class="ans ${it.lines?'col':''} ${it.solved?'right':''}">${pk.map((k,p)=>`<button class="chip ${p<good?'good':''}" type="button" data-un="${p}" ${it.solved||p<good?'disabled':''}>${esc(units[k])}</button>`).join('')}</div>
  <div class="pool ${it.lines?'col':''}">${pool.map(k=>`<button class="chip ${pk.includes(k)?'used':''} ${it.glow===k?'glow':''}" type="button" data-pk="${k}" ${it.solved?'disabled':''}>${esc(units[k])}</button>`).join('')}</div>
  <div class="fb ${it.solved?'ok':it.tries?'no':''}">${it.solved?(it.tries?'עכשיו נכון ✓':(it.sec==='בונוס'?'נכון! +20 ✓':'נכון! +10 ✓')):it.tries?'💡 החלקים הירוקים נכונים. המשיכי מהם.':''}</div>${it.solved&&!it.lines?sayBtn(it.s):''}`;
  foot(it.solved?nextBtn(1):`<button type="button" data-check ${pk.length<need?'disabled':''}>בדיקה</button>`);
 }else if(it.k==='spell'){
  const st=it.state||(it.state={tiles:shuf((it.en+pick('abcdefghijklmnoprstuvwy'.split('').filter(c=>!it.en.includes(c)),2).join('')).split('')).map((c,k)=>({c,k})),got:0,used:[],bad:0,shake:null});
  const done=st.got===it.en.length;
  m.innerHTML=`<div class="kicker">${esc(it.sec)} · איות</div><div class="q">איך כותבים באנגלית?<br><span class="bigw">${it.e} ${esc(it.he)}</span></div>${sayBtn(it.en)}
  <div class="spell en">${it.en.split('').map((c,k)=>`<span class="${k<st.got?'on':''}">${k<st.got?esc(c):''}</span>`).join('')}</div>
  <div class="pool">${st.tiles.map(t=>`<button class="chip letter ${st.used.includes(t.k)?'used':''} ${st.shake===t.k?'shake':''} ${st.bad>=3&&!done&&t.c===it.en[st.got]&&!st.used.includes(t.k)?'glow':''}" type="button" data-lt="${t.k}" ${done?'disabled':''}>${esc(t.c)}</button>`).join('')}</div>
  <div class="fb ${done?'ok':st.bad?'no':''}">${done?(st.bad?'עכשיו נכון ✓':'מושלם! +10 ✓'):st.bad?'💡 לחצי 🔊 והקשיבי לצלילים. '+(st.bad>=3?'האות הבאה מאירה.':''):''}</div>`;
  foot(nextBtn(done));
 }else if(it.k==='type'){
  const tr=it.tries||0,ws=it.en.split(' ');
  const mask=it.sent?`${ws.length} מילים. ההתחלה: `+`<bdi class="en">${esc(ws.slice(0,Math.min(ws.length-1,(it.gw||0)+1)).join(' '))} ...</bdi>`:`<bdi class="en">${esc(it.en[0]+' _'.repeat(it.en.length-1))}</bdi>`;
  m.innerHTML=`<div class="kicker">${esc(it.sec)} · כתיבה${it.retry?' · שוב':''}</div><div class="q">${it.sent?'כתבי את המשפט באנגלית:':'כתבי באנגלית:'}<br><span class="${it.sent?'':'bigw'}">${it.e||''} ${esc(it.he)}</span></div>
  <input type="text" id="ty" class="en" dir="ltr" lang="en" aria-label="התשובה באנגלית" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(it.tx||'')}" ${it.solved?'disabled':''}>
  <div class="fb ${it.solved?'ok':tr?'no':''}">${it.solved?(tr?'עכשיו נכון ✓':it.sec==='בונוס'?'מושלם! +20 ✓':'מושלם! +10 ✓'):tr>=3?`💡 כך כותבים: <bdi class="en">${esc(it.en)}</bdi>. העתיקי את זה.`:tr?`💡 עוד לא. ${mask}`:''}</div>${it.solved||tr?sayBtn(it.en):''}`;
  foot(it.solved?nextBtn(1):`<button type="button" data-ty>בדיקה</button>`);
  if(!it.solved)$('ty').focus({preventScroll:true});
 }else if(it.k==='grammar'){
  const g=DAYS[(it.n||S.n)-1].grammar;
  m.innerHTML=`<div class="kicker">${esc(it.sec)}</div>${it.review?`<p class="he-sub">תזכורת מיום ${it.n}. בואי נוודא שזה יושב טוב:</p>`:''}<h2 class="en">${esc(g.title)}</h2><div class="box">${g.html}</div>${g.lines.map(([en,he],k)=>`<div class="line">${sayBtn(en)}<div class="txt"><span class="en">${tap(en)}</span><span class="he">${esc(he)}</span></div></div>`).join('')}`;
  foot(nextBtn(1,it.review?'נזכרתי, בואי נתרגל':'הבנתי, בואי נתרגל'));
 }else if(it.k==='speed'){
  const sp=S.speed||(S.speed={left:it.secs,score:0,on:false,q:null,wrong:[]});
  if(!sp.on&&sp.left===it.secs){m.innerHTML=`<div class="kicker">${esc(it.sec)}</div><h2>משחק מהירות ⚡</h2><p>יש לך ${it.secs} שניות. תראי מילה בעברית ותבחרי את המילה באנגלית. כל תשובה נכונה = 5 נקודות. טעות? צריך לתקן לפני שממשיכים.</p><div class="box y">השיא שלך: ${P.best||0}</div>`;foot(`<button type="button" data-go>התחילי!</button>`);return}
  if(sp.left<=0){m.innerHTML=`<div class="kicker">${esc(it.sec)}</div><h2>הזמן נגמר!</h2><div class="big">${sp.score}</div><p>מילים נכונות. ${sp.score>(P.best||0)?'🏆 שיא חדש!':''}</p>`;foot(nextBtn(1,'לסיכום'));return}
  if(!sp.q){const pool=wordsUpTo(S.n);const w=pool[Math.floor(Math.random()*pool.length)];sp.q={en:w.en,o:shuf([w.en,...pick(pool.filter(x=>x.en!==w.en),3).map(x=>x.en)])};sp.wrong=[]}
  const w=W[sp.q.en];
  m.innerHTML=`<div class="speedtop"><span>⏱ <b id="tleft">${sp.left}</b></span><span>✓ ${sp.score}</span></div><div class="q center"><span class="bigw">${w.e} ${esc(w.he)}</span></div>
  <div class="grid2">${sp.q.o.map(e=>`<button class="opt en ${sp.wrong.includes(e)?'wrong':''}" type="button" data-sp="${esc(e)}" ${sp.wrong.includes(e)?'disabled':''}>${esc(e)}</button>`).join('')}</div>`;
  foot(null);
 }else if(it.k==='done')done();
 saveS();snap();
}
let timer=null;
function speedTick(){const sp=S.speed;if(!sp||!sp.on)return;sp.left--;const t=$('tleft');if(t)t.textContent=sp.left;if(sp.left<=0){sp.on=false;clearInterval(timer);if(sp.score>(P.best||0)){P.best=sp.score}record();render()}}

function record(){
 if(!S.done){
  S.done=true;const d=DAYS[S.n-1];const sp=S.speed||{score:0};S.pts+=sp.score*5;
  let n=0,ok=0;Object.entries(S.first).forEach(([k,s])=>{if(k==='בונוס')return;n+=s.n;ok+=s.ok});const pct=n?Math.round(ok/n*100):100;
  const tst=S.first['מבחן'];const testPct=tst?Math.round(tst.ok/tst.n*100):null;
  const stars=pct>=90?3:pct>=75?2:1;const t=today();
  const prev=P.days[S.n];
  P.days[S.n]={date:prev?prev.date:t,last:t,pct:prev?prev.pct:pct,lastPct:pct,stars:Math.max(stars,prev?prev.stars:0),pts:(prev?prev.pts:0)+S.pts,secs:(prev?prev.secs:0)+S.secs,runs:(prev?prev.runs:0)+1,test:prev&&prev.test!=null?prev.test:testPct,miss:S.miss.slice(0,12),speed:sp.score};
  if(S.first['בונוס'])P.days[S.n].bonus=Math.round(S.first['בונוס'].ok/S.first['בונוס'].n*100);
  if(P.streak.last!==t){P.streak.n=P.streak.last===addDays(t,-1)?P.streak.n+1:1;P.streak.last=t}
  P.pts+=S.pts;P.log.push({date:t,day:S.n,pct,secs:S.secs,test:testPct,speed:sp.score});if(P.log.length>200)P.log=P.log.slice(-200);
  const gp=k=>{const f=S.first[k];return f&&f.n?Math.round(f.ok/f.n*100):null};
  if(gp('דקדוק')!=null)P.days[S.n].gram=gp('דקדוק');
  const gi=S.items.find(x=>x.gk);if(gi&&gp('חזרה על דקדוק')!=null&&P.days[gi.gk])P.days[gi.gk].gramR=gp('חזרה על דקדוק');
  S.res={pct,stars,testPct};save();saveS();
 }
}
function done(){
 record();
 const r=S.res,d=DAYS[S.n-1];$('prog').style.width='100%';
 $('main').innerHTML=`<div class="kicker">יום ${S.n}: ${esc(d.he)}</div><h2>${P.name?esc(P.name)+', ':''}סיימת את היום! 🎉</h2><p>עוד כוכב נדלק מעל שילה.</p>
 <div class="stars" aria-label="${r.stars} כוכבים">${'★'.repeat(r.stars)}${'☆'.repeat(3-r.stars)}</div>
 <div class="facts"><div><b>${S.pts}</b>נקודות</div><div><b>${r.pct}%</b>נכון בניסיון ראשון</div><div><b>🔥 ${P.streak.n}</b>ימים ברצף</div><div><b>${Math.max(1,Math.round(S.secs/60))}</b>דקות</div></div>
 ${r.testPct!=null?`<div class="box y"><b>ציון המבחן השבועי: ${r.testPct}%</b></div>`:''}
 <div class="rows box">${Object.entries(S.first).map(([k,s])=>`<div><div class="r"><span>${esc(k)}</span><b>${s.ok}/${s.n}</b></div><div class="b2"><i style="width:${s.ok/s.n*100}%"></i></div></div>`).join('')}</div>
 ${S.miss.length?`<div class="box"><b>על זה נחזור מחר:</b><ul class="miss">${S.miss.map(x=>`<li><bdi>${esc(x)}</bdi></li>`).join('')}</ul></div>`:'<div class="box y">בלי אף טעות. אלופה! 🏆</div>'}
 <p class="miss">${S.n<DAYS.length?'היום הבא ייפתח מחר. נתראה!':'סיימת את כל 14 הימים! 👑'}</p>`;
 foot(`<button type="button" data-home>למפה</button>`);
}

function home(){
 V='home';$('bar').hidden=true;
 const nextN=(DAYS.find(d=>!P.days[d.n])||{}).n;
 const node=d=>{const p=P.days[d.n],a=avail(d.n),c=p?'did':a?'now':'lock';
  return `<button type="button" class="node ${c} ${d.challenge?'ch':''}" data-day="${d.n}" ${a||p?'':'disabled'} aria-label="יום ${d.n}">
  <span class="dot">${d.challenge?'🏆':d.n}</span><span class="nt"><b>${d.challenge?esc(d.he):'יום '+d.n+': '+esc(d.he)}</b><small>${p?'★'.repeat(p.stars)+'☆'.repeat(3-p.stars):savedS()?.n===d.n?'המשיכי מאיפה שעצרת':a?(d.challenge?'חצי שעה':'רבע שעה'):d.n===nextN?'ייפתח מחר':'נעול'}</small></span></button>`};
 $('main').innerHTML=`<div class="hero"><h1 class="en">Samuel in English</h1><p>ספר שמואל · רבע שעה ביום</p>${ART(Object.keys(P.days).map(Number))}</div>
 ${P.name?'':`<label for="nm"><b>איך קוראים לך?</b></label><input type="text" id="nm" autocomplete="given-name" placeholder="השם שלך">`}
 <div class="stat"><div><b>🔥 ${P.streak.last===today()||P.streak.last===addDays(today(),-1)?P.streak.n:0}</b>ימים ברצף</div><div><b>⭐ ${P.pts}</b>נקודות</div><div><b>${Object.keys(P.days).length}/${DAYS.length}</b>ימים</div></div>
 <h3 class="wk">שבוע 1 · חנה ושמואל התינוק</h3><div class="map">${DAYS.slice(0,7).map(node).join('')}</div>
 <h3 class="wk">שבוע 2 · שמואל בשילה</h3><div class="map">${DAYS.slice(7).map(node).join('')}</div>
 <p class="miss" id="cloud"></p><button type="button" class="alt" data-parent>מסך הורים</button>`;
 showCloud();foot(null);snap();
}

function summary(){
 const lines=[`Samuel in English: ${P.name||''}`,`ימים: ${Object.keys(P.days).length}/${DAYS.length}, רצף: ${P.streak.n}, נקודות: ${P.pts}, שיא מהירות: ${P.best||0}`];
 DAYS.forEach(d=>{const p=P.days[d.n];if(p)lines.push(`יום ${d.n}: ${p.date}, ${p.pct}% בניסיון ראשון${p.test!=null?`, מבחן ${p.test}%`:''}, ${Math.round(p.secs/60)} דק', ${p.runs} פעמים`)});
 const weak=Object.entries(P.words).filter(([,s])=>s.bad>0).sort((a,b)=>(b[1].bad-b[1].ok)-(a[1].bad-a[1].ok)).slice(0,12);
 if(weak.length)lines.push('מילים קשות: '+weak.map(([e,s])=>`${e} (${s.ok}✓ ${s.bad}✗)`).join(', '));
 return lines.join('\n');
}
function parent(){
 V='parent';$('bar').hidden=true;
 const tot=P.log.reduce((a,x)=>a+x.secs,0);
 const weak=Object.entries(P.words).filter(([,s])=>s.bad>0).sort((a,b)=>(b[1].bad-b[1].ok)-(a[1].bad-a[1].ok)).slice(0,12);
 const nextN=(DAYS.find(d=>!P.days[d.n])||{}).n;
 $('main').innerHTML=`<h2>מסך הורים</h2>
 <div class="facts"><div><b>${Object.keys(P.days).length}/${DAYS.length}</b>ימים שהושלמו</div><div><b>${Math.round(tot/60)}</b>דקות למידה בסך הכול</div><div><b>${P.streak.n}</b>רצף ימים</div><div><b>${P.best||0}</b>שיא במשחק המהירות</div></div>
 <table class="tbl"><tr><th>יום</th><th>תאריך</th><th>ניסיון ראשון</th><th>דקות</th><th>מבחן</th></tr>
 ${DAYS.map(d=>{const p=P.days[d.n];return p?`<tr><td>${d.n}</td><td>${esc(p.date.slice(5))}</td><td>${p.pct}%</td><td>${Math.round(p.secs/60)}</td><td>${p.test!=null?p.test+'%':''}</td></tr>`:''}).join('')||'<tr><td colspan="5">עוד אין נתונים</td></tr>'}</table>
 ${weak.length?`<div class="box"><b>מילים שקשה לה איתן</b><ul class="miss">${weak.map(([e,s])=>`<li><bdi>${esc(e)}</bdi> (${esc(W[e]?W[e].he:'')}): ${s.ok} נכון, ${s.bad} טעויות</li>`).join('')}</ul></div>`:''}
 <p class="miss" id="cloud"></p>
 <div class="pbtns"><button type="button" data-copy>העתק סיכום</button><pre id="sum" hidden></pre>
 ${nextN&&!avail(nextN)?`<button type="button" class="alt" data-unlock="${nextN}">פתח את יום ${nextN} כבר עכשיו</button>`:''}
 <button type="button" class="alt" data-reset>${parentArm?'בטוח? לחץ שוב כדי למחוק הכול':'איפוס כל ההתקדמות'}</button>
 <button type="button" data-home>חזרה</button></div>`;
 showCloud();foot(null);snap();
}

/* ---------- events ---------- */
document.addEventListener('pointerdown',()=>{lastAct=Date.now()},true);
document.addEventListener('keydown',e=>{lastAct=Date.now();if(e.key==='Enter'&&e.target.id==='ty'){e.preventDefault();e.stopPropagation();checkType()}});
document.addEventListener('input',e=>{if(e.target.id==='ty'){cur().tx=e.target.value;return}if(e.target.id==='nm'){P.name=e.target.value.trim()}});
document.addEventListener('change',e=>{if(e.target.id==='nm')save()});
document.addEventListener('click',e=>{
 const g=e.target.closest('[data-g]');if(g){tip(g.dataset.g);return}
 const b=e.target.closest('button');if(!b)return;lastAct=Date.now();
 if(b.dataset.say){say(b.dataset.say);if(b.dataset.line!=null&&!S.heard.includes(+b.dataset.line)){S.heard.push(+b.dataset.line);render()}return}
 if(b.dataset.day){const nm=$('nm');if(nm&&nm.value.trim()){P.name=nm.value.trim();save()}startDay(+b.dataset.day);return}
 if(b.dataset.parent!=null){parentArm=0;parent();return}
 if(b.dataset.home!=null||b.id==='home'){clearInterval(timer);if(S&&S.speed)S.speed.on=false;home();return}
 if(b.dataset.copy!=null){const t=summary();const pre=$('sum');pre.textContent=t;pre.hidden=false;try{navigator.clipboard.writeText(t).then(()=>{b.textContent='הועתק ✓'},()=>{b.textContent='סמן והעתק מהתיבה'})}catch(x){}return}
 if(b.dataset.unlock){P.unlock=+b.dataset.unlock;save();parent();return}
 if(b.dataset.reset!=null){if(!parentArm){parentArm=1;parent();return}parentArm=0;const nm=P.name;P=blank();P.name=nm;save();home();return}
 if(V!=='day')return;
 const it=cur();
 if(b.dataset.next!=null){S.i++;S.heard=[];$('tip').hidden=true;while(cur().k==='gate')openGate();saveLocal();render();return}
 if(b.dataset.ty!=null){checkType();return}
 if(b.dataset.flip){const f=it.flipped;if(!f.includes(b.dataset.flip)){f.push(b.dataset.flip);wstat(b.dataset.flip)}say(b.dataset.flip);render();return}
 if(b.dataset.ml){it.state.sel=b.dataset.ml;say(b.dataset.ml);render();return}
 if(b.dataset.mr){const st=it.state;if(!st.sel){b.classList.add('shake');return}
  if(st.sel===b.dataset.mr){st.done.push(st.sel);if(!it['m_'+st.sel]){S.pts+=2}st.sel=null;render()}
  else{const bad=st.sel;it['m_'+bad]=1;const s=wstat(bad);s.bad++;S.miss.includes(bad+' = '+W[bad].he)||S.miss.push(bad+' = '+W[bad].he);b.classList.add('shake');document.querySelector(`[data-ml="${CSS.escape(bad)}"]`)?.classList.add('shake');st.sel=null;setTimeout(render,450)}return}
 if(b.dataset.opt!=null&&!it.solved){if(it.lock>Date.now())return;const k=+b.dataset.opt;
  if(k===0){if(!it.wrong.length)rec(it,true);else if(it.retry)S.pts+=3;it.solved=1;if(it.en)say(spoken(it))}
  else{if(!it.wrong.length){rec(it,false);requeue(it)}it.wrong.push(k);if(it.test)it.solved=1;else{it.lock=Date.now()+1800;setTimeout(()=>{if(V==='day'&&cur()===it)render()},1850)}}
  render();return}
 if(b.dataset.pk!=null){const k=+b.dataset.pk;const units=tiles(it);if(it.pk.includes(k)||it.pk.length>=unitsOf(it).length)return;it.pk.push(k);it.glow=null;if(!it.lines)say(units[k]);render();return}
 if(b.dataset.un!=null){it.pk.splice(+b.dataset.un,1);render();return}
 if(b.dataset.check!=null){const units=unitsOf(it),tl=tiles(it);const got=it.pk.map(k=>tl[k]);
  let g=0;while(g<units.length&&got[g]===units[g])g++;
  if(g===units.length){if(!it.tries)rec(it,true);it.solved=1;say(it.lines?units.join(' '):it.s)}
  else{if(!it.tries){rec(it,false);if(!it.lines)requeue(it)}it.tries=(it.tries||0)+1;
   if(it.test){it.pk=units.map((_,k)=>k);it.good=units.length;it.solved=1}
   else{it.pk=it.pk.slice(0,g);it.good=g;if(it.tries>=2){const nxt=units.findIndex((u,k)=>u===units[g]&&!it.pk.includes(k));it.glow=nxt}}}
  render();return}
 if(b.dataset.lt!=null){const st=it.state;const t=st.tiles.find(x=>x.k===+b.dataset.lt);
  if(t.c===it.en[st.got]){st.used.push(t.k);st.got++;st.shake=null;if(st.got===it.en.length){rec({...it,word:it.en,k:'spell'},!st.bad);it.rec=1;say(it.en)}}
  else{st.bad++;st.shake=t.k;if(st.bad===1)requeue(it)}
  render();return}
 if(b.dataset.go!=null){S.speed.on=true;clearInterval(timer);timer=setInterval(speedTick,1000);render();return}
 if(b.dataset.sp){const sp=S.speed;if(!sp.on)return;if(b.dataset.sp===sp.q.en){if(!sp.wrong.length)sp.score++;say(sp.q.en);sp.q=null}else{sp.wrong.push(b.dataset.sp);wres(sp.q.en,false)}render();return}
});
const flat=t=>String(t).toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();
function checkType(){const it=cur();if(V!=='day'||it.k!=='type'||it.solved)return;const v=flat(it.tx||'');if(!v)return;
 if(v===flat(it.en)){if(!it.tries)rec(it,true);it.solved=1;it.tx=it.en;say(it.en)}
 else{if(!it.tries){rec(it,false);requeue(it)}it.tries=(it.tries||0)+1;if(it.sent){const a=v.split(' '),b=flat(it.en).split(' ');let g=0;while(g<b.length&&a[g]===b[g])g++;it.gw=g}if(it.tries>=3)it.tx=''}
 render()}

function snap(){try{window.claude&&window.claude.hot&&window.claude.hot.snapshot(()=>({V,S}))}catch(e){}}
const boot=d=>{if(d&&d.V==='day'&&d.S&&!d.S.done){resume(d.S)}else home()};
try{const h=window.claude&&window.claude.hot;h&&h.ready?h.ready(boot):boot(h&&h.data)}catch(e){boot(null)}
}
