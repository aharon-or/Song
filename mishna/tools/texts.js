// node tools/texts.js > texts.json : every English string the app can speak, per day
const {DAYS,GRAMMAR_REVIEW,lineOrders,SPECIAL}=require('../content.js');
const plain=h=>String(h).replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const isHe=t=>/[\u0590-\u05FF]/.test(t);
const out={};
for(const d of DAYS){const T=new Set();const add=t=>{t=String(t).trim();if(t)T.add(t)};
 if(d.challenge){d.days.forEach(k=>add(DAYS[k-1].lines.map(l=>l[0]).join(' ')))}
 else{
  d.lines.forEach(l=>add(l[0]));d.words.forEach(w=>add(w[0]));d.grammar.lines.forEach(l=>add(l[0]));
  for(const it of [...d.practice,...d.grammar.ex,...(GRAMMAR_REVIEW[d.n]||[]),...lineOrders(d),...(SPECIAL.ex[d.n]||[])]){
   if(it.k==='order'){add(it.s);it.s.split(' ').forEach(add);continue}
   const q=plain(it.q);if(!isHe(q)&&!/_/.test(q))add(q);
   if(it.en)add(it.o[0]);
  }}
 out[d.n]=[...T];}
console.log(JSON.stringify(out));
