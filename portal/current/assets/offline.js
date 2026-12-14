'use strict';
(()=>{
const status=document.querySelector('#offline-status'),go=document.querySelector('#offline-go'),clear=document.querySelector('#offline-clear');
if(!status||!go||!clear)return;
if(!('serviceWorker'in navigator)||!('caches'in window)||!crypto.subtle){go.disabled=clear.disabled=true;status.textContent='Questo browser non supporta la modalità offline verificata.';return}
const LEGACY='wi-offline-20261213-studio4-r5',META='wi-offline-meta-v2',PREFIX='wi-offline-pack-v2-',POINTER='/__wi_offline_active__';
const validName=n=>typeof n==='string'&&(n===LEGACY||n.startsWith(PREFIX));
async function pointer(){try{const r=await caches.match(POINTER,{cacheName:META});if(r){const p=await r.json();if(validName(p.active))return p}}catch{}return {active:LEGACY,previous:null,revision:null}}

const fresh=url=>fetch(url,{cache:'no-store',credentials:'same-origin',headers:{'X-WI-Offline-Prepare':'1'}});
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(await crypto.subtle.digest('SHA-256',b));
async function manifest(){
  const r=await fresh('/offline-manifest.json');
  if(!r.ok)throw Error('Manifest non disponibile.');
  const raw=await r.text(),m=JSON.parse(raw);
  if(m.version!==2||!Array.isArray(m.files)||!m.files.length||m.files.length>10000)throw Error('Manifest non valido.');
  const seen=new Set();
  for(const f of m.files){
    if(typeof f.url!=='string'||!f.url.startsWith('/')||f.url.startsWith('//')||new URL(f.url,location.origin).origin!==location.origin||/[?#]/.test(f.url)||seen.has(f.url)||!Number.isSafeInteger(f.bytes)||f.bytes<0||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Risorsa non valida nel manifest.');
    seen.add(f.url);
  }
  return {files:m.files,revision:await hash(new TextEncoder().encode(raw))};
}
const lock=fn=>navigator.locks?.request?navigator.locks.request('wi-offline-prepare',fn):fn();
async function prepare(){
  status.textContent='Preparazione…';
  await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;
  const old=await pointer(),m=await manifest();
  const next=PREFIX+m.revision.slice(0,16)+'-'+crypto.randomUUID();
  let committed=false;
  try{
    const cache=await caches.open(next);let done=0,bytes=0;
    const total=m.files.reduce((a,f)=>a+f.bytes,0);
    for(const f of m.files){
      const r=await fresh(f.url);
      if(!r.ok)throw Error('Risorsa non disponibile: '+f.url);
      const b=await r.clone().arrayBuffer();
      if(b.byteLength!==f.bytes||await hash(b)!==f.sha256)throw Error('Integrità non verificata: '+f.url);
      await cache.put(f.url,r);
      bytes+=f.bytes;done++;
      status.textContent='Risorse '+done+' / '+m.files.length+' · '+Math.floor(100*bytes/Math.max(1,total))+'%';
    }
    if((await manifest()).revision!==m.revision)throw Error('Il sito è stato aggiornato durante la preparazione. Riprova.');
    const meta=await caches.open(META);
    await meta.put(POINTER,new Response(JSON.stringify({active:next,previous:old.active,revision:m.revision}),{headers:{'Content-Type':'application/json'}}));
    committed=true;
    // Without a cross-tab lock, leave completed packs alone to avoid deleting another tab's work.
    if(navigator.locks?.request){try{for(const n of await caches.keys())if(n.startsWith(PREFIX)&&n!==next&&n!==old.active)await caches.delete(n)}catch{}}
    status.textContent='Preparazione completata. Risorse verificate; la versione precedente resta disponibile come riserva.';
  }finally{if(!committed)await caches.delete(next).catch(()=>{})}
}
go.onclick=async()=>{go.disabled=clear.disabled=true;try{await lock(prepare)}catch(e){status.textContent='Preparazione non completata: '+e.message+' La copia precedente non è stata sostituita.'}finally{go.disabled=clear.disabled=false}};
clear.onclick=async()=>{go.disabled=clear.disabled=true;try{await lock(async()=>{await caches.delete(META);for(const n of await caches.keys())if(n===LEGACY||n.startsWith(PREFIX))await caches.delete(n)});status.textContent='Cache rimossa.'}catch(e){status.textContent='Rimozione non completata: '+e.message}finally{go.disabled=clear.disabled=false}};
})();
