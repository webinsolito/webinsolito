/* Add static editorial metadata before offline hashes and browser checks. */
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const {guides,labels}=JSON.parse(await fs.readFile('editorial-metadata.json','utf8')),origin='https://webinsolito.vercel.app';
const index=JSON.parse(await fs.readFile('public/search-index.json','utf8')),byPath=new Map(index.map(x=>[x.href,x]));
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&[a-z0-9#]+;/gi,' ').replace(/\s+/g,' ').trim();
const stop=new Set('come della delle degli nella nello senza prima dopo guida guide controlla verifica verificare windows with from your that this what when before after check using about help into'.split(' '));
const terms=s=>new Set(s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/[a-z0-9]{4,}/g)?.filter(x=>!stop.has(x))||[]);
function related(route,m){const a=terms((byPath.get(route)?.title||'')+' '+(byPath.get(route)?.desc||''));return Object.entries(guides).filter(([u,v])=>u!==route&&u.startsWith('/en/')===route.startsWith('/en/')&&v.category===m.category).map(([u,v])=>[u,v,[...terms((byPath.get(u)?.title||'')+' '+(byPath.get(u)?.desc||''))].filter(t=>a.has(t)).length]).filter(x=>x[2]>0).sort((a,b)=>b[2]-a[2]).slice(0,3);}
let count=0;
for(const [route,m] of Object.entries(guides)){
 const p=path.join('public',route.slice(1),'index.html');let h=await fs.readFile(p,'utf8');const en=route.startsWith('/en/'),lang=en?'en':'it',a=h.match(/<article\b[^>]*>[\s\S]*?<\/article>/),title=h.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);assert(a&&title,route);
 if(m.override){const o=m.override;h=h.replace(title[0],()=>'<h1>'+esc(o.title)+'</h1>').replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+esc(o.title)+' | WebInsolito</title>').replace(/(<meta name="description" content=")[^"]*(">)/,(_,x,y)=>x+esc(o.desc)+y).replace(/(<meta property="og:title" content=")[^"]*(">)/,(_,x,y)=>x+esc(o.title+' | WebInsolito')+y).replace(/(<meta property="og:description" content=")[^"]*(">)/,(_,x,y)=>x+esc(o.desc)+y);h=h.replace(/<p class="lead">[\s\S]*?<\/p>/,()=>'<p class="lead">'+esc(o.desc)+'</p>');title[0]='<h1>'+esc(o.title)+'</h1>';}
 const words=plain(a[0]).split(/\s+/).length,minutes=Math.max(1,Math.ceil(words/200));const links=related(route,m);
 const date=m.date?'<span> · '+(en?'Editorial review ':'Revisione editoriale ')+'<time datetime="'+m.date+'">'+(en?m.date:m.date.split('-').reverse().join('/'))+'</time></span>':'';
 const meta='<div class="wi-editorial-meta" data-wi-editorial><span>'+ (en?'WebInsolito editorial team':'Redazione WebInsolito')+' · '+minutes+' min '+(en?'read':'di lettura')+'</span>'+date+'<button class="wi-fav-action" type="button" data-wi-favorite aria-pressed="false">'+(en?'☆ Save guide':'☆ Salva guida')+'</button><a href="'+(en?'/en/favorites/':'/preferiti/')+'">'+(en?'All favorites':'Tutti i preferiti')+'</a><span data-wi-fav-status role="status"></span></div>';
 h=h.replace(title[0],()=>title[0]+meta);
 const more=links.length?'<aside class="wi-guide-next wi-related" aria-label="'+(en?'Related guides':'Guide correlate')+'"><strong>'+(en?'Related guides':'Guide correlate')+'</strong>'+links.map(([u,v])=>'<a href="'+u+'">'+esc(v.title)+'</a>').join('')+'</aside>':'';
 const feedback='<section class="wi-guide-next wi-feedback" aria-label="'+(en?'Guide feedback':'Valutazione guida')+'"><strong>'+(en?'Was this guide useful?':'Questa guida ti è stata utile?')+'</strong><p>'+(en?'Your answer stays on this device.':'La risposta resta su questo dispositivo.')+'</p><div><button type="button" data-wi-vote="yes" aria-pressed="false">'+(en?'Yes':'Sì')+'</button> <button type="button" data-wi-vote="no" aria-pressed="false">No</button></div><p role="status" data-wi-vote-status></p></section>';
 h=h.replace('</article>',more+feedback+'</article>');
 // Keep existing canonical and alternate declarations; add only missing metadata.
 const social=[['og:url',origin+route],['og:image',origin+'/assets/mascotte-webinsolito.jpg'],['og:image:alt',en?'WebInsolito mascot':'Mascotte WebInsolito'],['og:site_name','WebInsolito'],['og:locale',en?'en_US':'it_IT'],['og:type','article']];
 let head='';for(const [k,v] of social)if(!h.includes('property="'+k+'"'))head+='<meta property="'+k+'" content="'+esc(v)+'">';
 if(!h.includes('property="og:title"'))head+='<meta property="og:title" content="'+esc(m.title+' | WebInsolito')+'">';
 if(!h.includes('property="og:description"'))head+='<meta property="og:description" content="'+esc(byPath.get(route)?.desc||'')+'">';
 if(!h.includes('name="author"'))head+='<meta name="author" content="WebInsolito">';
 if(!h.includes('name="twitter:card"'))head+='<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+origin+'/assets/mascotte-webinsolito.jpg">';
 if(!h.includes('href="/assets/guide-reader.css"'))head+='<link rel="stylesheet" href="/assets/guide-reader.css">';
 h=h.replace('</head>',head+'</head>').replace('</body>','<script src="/assets/editorial-reader.js" defer></script></body>');
 await fs.writeFile(p,h);count++;
}
assert.equal(count,212);console.log('PASS static editorial metadata for '+count+' guide pages');
await fs.rm('public/editorial-enrich.mjs',{force:true});await fs.rm('public/editorial-metadata.json',{force:true});
