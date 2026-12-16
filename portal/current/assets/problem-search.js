/* Local, bilingual problem search. No network service or account required. */
(function(root){
'use strict';
const normalize=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const stop=new Set('a ad al alla alle anche che chi ci con cosa da dal della delle dei di e ed ho ha hanno i il in io la le lo mi mio mia ne nel non o per piu posso quale quando se si su un una uno vorrei voglio riesco come the a an and of to for in on my is are do does can i you your how what with from not too'.split(' '));
const words=s=>normalize(s).split(' ').filter(x=>x.length>1&&!stop.has(x));
const rules=[
[/\b(?:iphone|ipad|icloud)\b.*\b(?:spazio|memoria|storage|space|full|pieno)\b|\b(?:spazio|memoria|storage|space|full|pieno)\b.*\b(?:iphone|ipad|icloud)\b/,['liberare-spazio-iphone','free-iphone-space']],
[/\b(?:foto|photos|pictures)\b.*\b(?:sparite|mancanti|missing|disappeared|sincronizzano|sync)\b/,['foto-icloud-non-si','fix-icloud-photos','recuperare-foto-cancellate','recover-deleted-phone-photos']],
[/\b(?:foto|photos)\b.*\b(?:cancellate|eliminate|deleted|recover|recuperare)\b/,['recuperare-foto-cancellate','recover-deleted-phone-photos']],
[/\b(?:password|accesso|login|sign in)\b.*\b(?:dimenticata|dimenticato|persa|perso|forgot|forgotten|lost|bloccato|locked)\b|\b(?:forgot|dimenticato|dimenticata)\b.*\bpassword\b/,['recuperare-account-senza-numero','recover-account-without-old-phone','recuperare-account-compromesso','recover-compromised-account']],
[/\binstagram\b.*\b(?:rubato|hackerato|hacked|stolen|perso)\b|\b(?:rubato|hackerato|hacked|stolen)\b.*\binstagram\b/,['instagram-hackerato','recover-hacked-instagram']],
[/\b(?:pc|computer|windows)\b.*\b(?:lento|slow|rallenta|startup|avvio)\b/,['windows-11-avvio-lento','windows-11-slow-after']],
[/\b(?:heic|heif)\b/,['op=heic']],
[/\bpdf\b.*\b(?:grande|pesante|compress|comprimere|comprimi|large|big|ridurre)\b|\b(?:compress|comprimere|comprimi)\b.*\bpdf\b/,['op=pdf-img-opt','op=comprimi','op=opt']],
[/\b(?:unire|unisci|merge|combine|accorpare)\b.*\bpdf\b|\bpdf\b.*\b(?:unire|insieme|merge|combine)\b/,['op=unisci']],
[/\b(?:whatsapp)\b.*\b(?:chat|messaggi|messages)\b.*\b(?:persi|persa|backup|recuperare|recover|restore)\b/,['recuperare-chat-whatsapp','recover-whatsapp-chats']]
];
function rank(rows,query,lang='it'){
 const q=normalize(query),terms=words(q),en=lang==='en';
 const eligible=rows.filter(x=>typeof x.href==='string'&&x.href.startsWith('/')&&!x.href.startsWith('//')&&(en?x.href.startsWith('/en/'):!x.href.startsWith('/en/')));
 if(!terms.length)return [];
 // Do not mistake handwritten signatures for qualified digital signatures.
 if(/\bfirma digitale\b|\b(?:qualified|certified) digital signature\b/.test(q))return [];
 // A guide about chats is not a diagnosis of an app that will not launch.
 if(/\bwhatsapp\b/.test(q)&&/\b(?:aprire|apre|launch|open|crashes)\b/.test(q)&&!/\b(?:link|backup|chat|messaggi)\b/.test(q))return [];
 const intents=rules.filter(([re])=>re.test(q)).flatMap(([,a])=>a);
 const aliases={foto:['photo','immagini'],sparite:['mancanti','sincronizzano'],rubato:['hackerato','compromesso'],lento:['prestazioni','avvio'],dimenticata:['recuperare','accesso'],jpg:['jpeg'],jpeg:['jpg'],comprimi:['compressione','riduci'],comprimere:['comprimi','compressione','riduci'],unire:['unisci','combina'],convertire:['converti','conversione'],forgot:['recover','access']};
 const hit=(t,a)=>a.some(w=>w===t||(t.length>=4&&w.startsWith(t)));
 return eligible.map(x=>{
  const title=words(x.title),body=words(x.desc+' '+x.href),boost=intents.findIndex(y=>x.href.includes(y));
  let score=0,matched=0;
  for(const t of terms){const a=aliases[t]||[];if(hit(t,title)){score+=12;matched++}else if(hit(t,body)){score+=5;matched++}else if(a.some(y=>hit(y,title)||hit(y,body))){score+=3;matched++}}
  if(boost>=0)score+=100-boost*8;
  if(normalize(x.title).includes(q))score+=20;
  return {x,score:boost>=0||matched>=Math.max(1,Math.ceil(terms.length*.55))?score:0};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.x);
}
root.WIProblemSearch={rank,normalize};
if(typeof module!=='undefined')module.exports={rank,normalize};
if(typeof document==='undefined')return;
const form=document.querySelector('#wi-universal-search');
if(form){
 const en=document.documentElement.lang==='en',input=document.querySelector('#wi-query'),results=document.querySelector('#wi-search-list');
 let cached,serial=0;
 const get=()=>cached??=(fetch('/search-index.json').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{cached=null;throw e}));
 async function run(){
 const id=++serial,q=input.value.trim();results.replaceChildren();
 if(!q){results.textContent=en?'Enter a problem to get started.':'Scrivi un problema per iniziare.';return}
 results.textContent=en?'Searching…':'Ricerca…';
 try{
 const matches=rank(await get(),q,en?'en':'it').slice(0,20);if(id!==serial)return;results.replaceChildren();
 if(!matches.length){const msg=document.createElement('p');const exact=normalize(q);msg.textContent=/\bfirma digitale\b/.test(exact)?'La firma digitale certificata richiede un servizio o dispositivo abilitato. La firma grafica dei PDF non è equivalente.':/\bwhatsapp\b/.test(exact)&&/\b(?:aprire|apre|launch|open|crashes)\b/.test(exact)?(en?'We do not have a dedicated guide for an app that will not open. Try restarting your phone and checking app updates; do not uninstall without a verified backup.':'Non abbiamo una guida dedicata a WhatsApp che non si apre. Prova a riavviare il telefono e controllare gli aggiornamenti; non disinstallare senza un backup verificato.'):en?'No reliable match. Try a more specific phrase or browse all guides.':'Nessuna soluzione abbastanza pertinente. Prova una frase più precisa oppure consulta tutte le guide.';const link=document.createElement('a');link.href=en?'/en/guides/':'/guide/';link.textContent=en?'Browse guides':'Sfoglia le guide';results.append(msg,link);return}
 for(const x of matches){const a=document.createElement('a'),t=document.createElement('strong'),p=document.createElement('p');a.href=x.href;a.className='wi-extra-card';t.textContent=x.title;p.textContent=x.desc;a.append(t,p);results.append(a)}
 }catch{if(id===serial)results.textContent=en?'Search unavailable. Try again.':'Ricerca non disponibile. Riprova.'}
 }
 form.addEventListener('submit',e=>{e.preventDefault();run()});input.value=new URLSearchParams(location.search).get('q')||'';run();
}
})(typeof globalThis!=='undefined'?globalThis:this);
