const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const T=new Set();
await p.goto('file:///home/user/song/mishna/index.html');
for(let L=0;L<3;L++){await p.click(`[data-l="${L}"]`);
 for(let g=0;g<80;g++){
  const got=await p.evaluate(()=>{const m=document.querySelector('#main');const o=[...document.querySelectorAll('[data-say]')].map(x=>x.dataset.say);
   m.querySelectorAll('.flip strong,.chip').forEach(x=>o.push(x.textContent));m.querySelectorAll('.opt.en').forEach(x=>o.push(x.textContent));return o});
  got.forEach(x=>T.add(x.trim()));
  const r=await p.evaluate(()=>{const m=document.querySelector('#main');return m.querySelector('.big')?'end':m.querySelector('[data-opt]:not([disabled])')?'mc':m.querySelector('[data-pick]:not([disabled])')?'order':'next'});
  if(r==='end')break;
  if(r==='mc')await p.click('[data-opt]');
  else if(r==='order'){const n=await p.$$eval('[data-pick]',x=>x.length);for(let k=0;k<n;k++)await p.click(`[data-pick="${k}"]`);await p.click('[data-check]');
    T.add(await p.$eval('[data-say]',x=>x.dataset.say));}
  await p.click('[data-next]');}
 await p.click('#home');}
require('fs').writeFileSync('/tmp/t/texts.json',JSON.stringify([...T].filter(Boolean)));console.log(T.size);await b.close()})();
