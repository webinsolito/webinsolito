import fs from 'node:fs/promises';
import path from 'node:path';
import {rank,related,category,categories,isGuide,language} from './assets/editorial-search.mjs';
const root='public',host='https://webinsolito.vercel.app',esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),unesc=s=>s.replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"');
const read=p=>fs.readFile(path.join(root,p),'utf8'),write=(p,h)=>fs.writeFile(path.join(root,p),h);
const rows=JSON.parse(await read('search-index.json'));
const changes={
 '/guide/controllare-pc-desktop-remoto-sicurezza/':['Controllare il proprio PC a distanza, in sicurezza','Accedi al computer da fuori casa oppure aiuta un familiare: scegli il metodo adatto senza esporre il PC a Internet.'],
 '/guide/connessione-internet-riserva-hotspot-failover/':['Internet non funziona? Prepara una connessione di riserva','Usa il telefono come hotspot quando la connessione di casa si interrompe; verifica prima costi e limiti del piano dati.'],
 '/guide/verificare-sicurezza-router-casa/':['Come rendere più sicuro il Wi-Fi di casa','Controlla password, aggiornamenti e accessi al router senza cambiare impostazioni che non conosci.'],
 '/guide/creare-pubblicare-sito-gratis-ai-cloudflare/':['Come creare un piccolo sito gratis con l’IA','Prepara una pagina semplice con l’aiuto dell’IA e pubblicala con Cloudflare Pages, se disponibile sul tuo account.'],
 '/en/guides/control-your-pc-with-remote-desktop-safely/':['Control your own PC remotely, safely','Access your computer from outside home or help a family member without exposing it directly to the Internet.'],
 '/en/guides/backup-internet-mobile-hotspot-wan-failover/':['Internet down? Prepare a backup connection','Use your phone as a hotspot when home Internet fails, and check your mobile data plan before relying on it.'],
 '/en/guides/check-home-router-security/':['Make your home Wi-Fi more secure','Check router passwords, updates and access settings without changing unfamiliar options.'],
 '/en/guides/build-publish-free-ai-assisted-website-cloudflare/':['Build a small free website with AI','Create a simple page with AI assistance and publish it with Cloudflare Pages if available in your account.'],
 '/strumenti/lab/?op=comprimi':['Comprimi PDF come immagini','Riduci il peso ricostruendo le pagine: il testo non sarà più selezionabile.'],
 '/strumenti/studio/?op=opt':['Ottimizza PDF mantenendo il testo','Riorganizza la struttura interna senza trasformare le pagine in immagini. Il peso può non diminuire.'],
 '/strumenti/studio/?op=firma':['Aggiungi firma grafica al PDF','Scrivi o disegna una firma su una pagina. Non è una firma digitale certificata.']
};
for(const x of rows)if(changes[x.href])[x.title,x.desc]=changes[x.href];
for(const x of [{href:'/en/tools/password/',title:'Password generator',desc:'Create strong passwords in your browser.'},{href:'/en/tools/image/',title:'Image converter',desc:'Convert PNG JPEG and WebP files.'},{href:'/en/tools/text/',title:'Text counter',desc:'Count words, characters and lines.'}])if(!rows.some(y=>y.href===x.href))rows.push(x);
await write('search-index.json',JSON.stringify(rows));
const inject=h=>h.replace('</head>','<link rel="stylesheet" href="/assets/editorial.css"></head>').replace('</body>','<script type="module" src="/assets/editorial-ui.mjs"></script></body>');
const setMeta=(h,name,value,prop='name')=>{const tag='<meta '+prop+'="'+name+'" content="'+esc(value)+'">',re=new RegExp('<meta\\s+'+prop+'="'+name+'"[^>]*>','i');return re.test(h)?h.replace(re,()=>tag):h.replace('</head>',tag+'</head>')};
for(const x of rows.filter(isGuide)){
 const p=x.href.slice(1)+'index.html',en=language(x)==='en';let h=await read(p);
 if(changes[x.href]){
  h=h.replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+esc(x.title)+' | WebInsolito</title>').replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/,m=>m.replace(/>[\s\S]*<\/h1>/,()=> '>'+esc(x.title)+'</h1>'));
  h=h.replace(/<p class="lead">[\s\S]*?<\/p>/,()=>'<p class="lead">'+esc(x.desc)+'</p>');
 }
 const article=h.match(/<article\b[\s\S]*?<\/article>/)?.[0]||'';
 const words=article.replace(/<[^>]+>/g,' ').trim().split(/\s+/).length,minutes=Math.max(1,Math.ceil(words/180));
 const date=h.match(/<time[^>]*datetime="(\d{4}-\d{2}-\d{2})"/)?.[1];
 const dateLabel=date?new Intl.DateTimeFormat(en?'en-GB':'it-IT',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')):null;
 const meta='<p class="wi-editorial-meta">'+(en?'WebInsolito editorial team':'Redazione WebInsolito')+' · '+minutes+' min '+(en?'read':'di lettura')+(dateLabel?' · '+(en?'Existing source review: ':'Verifica fonti indicata: ')+esc(dateLabel):'')+'</p>';
 h=h.replace('</h1>','</h1>'+meta);
 const rel=related(rows,x);
 const relatedHtml=rel.length?'<aside class="wi-editorial-related"><h2>'+(en?'Related guides':'Guide correlate')+'</h2>'+rel.map(y=>'<a href="'+esc(y.href)+'">'+esc(y.title)+'</a>').join('')+'</aside>':'';
 const feedback='<section class="wi-editorial-feedback" data-wi-feedback><h2>'+(en?'Was this guide useful?':'Questa guida ti è stata utile?')+'</h2><p>'+(en?'Your answer stays on this device.':'La risposta resta su questo dispositivo.')+'</p><button type="button" value="yes" aria-pressed="false">'+(en?'Yes':'Sì')+'</button><button type="button" value="no" aria-pressed="false">'+(en?'No':'No')+'</button><p role="status"></p></section>';
 h=h.replace('</article>',relatedHtml+feedback+'</article>');
 h=setMeta(h,'description',x.desc);h=setMeta(h,'og:title',x.title+' | WebInsolito','property');h=setMeta(h,'og:description',x.desc,'property');h=setMeta(h,'og:url',host+x.href,'property');h=setMeta(h,'og:type','article','property');h=setMeta(h,'og:image',host+'/assets/mascotte-webinsolito.jpg','property');h=setMeta(h,'og:image:alt','WebInsolito','property');h=setMeta(h,'twitter:card','summary_large_image');h=setMeta(h,'twitter:title',x.title);h=setMeta(h,'twitter:description',x.desc);h=setMeta(h,'twitter:image',host+'/assets/mascotte-webinsolito.jpg');
 await write(p,inject(h));
}
const forms=en=>'<form class="wi-guide-search" role="search" id="guide-search" hidden><label for="guide-search-input">'+(en?'Find a guide':'Cerca una guida')+'</label><div class="wi-guide-search-controls"><input id="guide-search-input" type="search" placeholder="'+(en?'E.g. WhatsApp, iPhone, scams':'Es. WhatsApp, iPhone, truffe')+'" autocomplete="off" aria-controls="guide-results" aria-describedby="guide-search-info"><button type="button" id="guide-search-clear">'+(en?'Clear':'Azzera')+'</button></div><p id="guide-search-info" role="status" aria-atomic="true"></p></form><section class="wi-guide-topics" id="guide-topics" hidden><h2>'+(en?'Or choose a topic':'Oppure scegli un argomento')+'</h2><div class="wi-topic-buttons">'+categories[en?'en':'it'].map((c,i)=>'<button type="button" data-topic="'+i+'" aria-pressed="false">'+c+'</button>').join('')+'</div><p id="guide-topic-info" role="status"></p><button type="button" id="guide-topic-reset" hidden>'+(en?'Show all guides':'Mostra tutte le guide')+'</button></section>';
for(const en of [false,true]){
 const p=en?'en/guides/index.html':'guide/index.html';let h=await read(p);
 if(en){h=h.replace('</head>','<link rel="stylesheet" href="/assets/guide-search.css"></head>').replace('<section class="section"><div class="guidegrid">','<section class="section">'+forms(true)+'<div class="guidegrid" id="guide-results">');}
 else {h=h.replace(/<form\b[^>]*id="guide-search"[\s\S]*?<\/form>[\s\S]*?(?=<div[^>]*id="guide-results")/,()=>forms(false));h=h.replace(/<script\b[^>]*src="\/assets\/guide-search\.js"[^>]*><\/script>/,'')}
 if(!h.includes('id="guide-results"')||!h.includes('id="guide-topics"'))throw Error('guide filters '+p);
 h=h.replace(/<a\b[^>]*href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g,(m,u)=>{
  const x=rows.find(y=>y.href===u&&isGuide(y));if(!x||!m.includes('<h3>'))return m;
  let n=m.replace(/<h3>[\s\S]*?<\/h3>/,()=>'<h3>'+esc(x.title)+'</h3>').replace(/<p>[\s\S]*?<\/p>/,()=>'<p>'+esc(x.desc)+'</p>');
  const label='<span class="muted">'+esc(categories[en?'en':'it'][category(x)])+'</span>';return /<span class="muted">/.test(n)?n.replace(/<span class="muted">[\s\S]*?<\/span>/,()=>label):n.replace('<h3>',label+'<h3>')
 });await write(p,inject(h));
}
let search=await read('cerca/index.html');search=search.replace('id="wi-universal-search"','id="wi-smart-search"').replace('<div id="wi-search-list"','<p id="wi-search-status" role="status"></p><div id="wi-search-list"').replace('<a href="/strumenti/">Strumenti</a></div>','Ricerca</div>');await write('cerca/index.html',inject(search));
let enSearch=await read('en/index.html');const shell=(title,body,route)=>enSearch.replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+title+' | WebInsolito</title>').replace(/<main\b[\s\S]*?<\/main>/,()=>'<main id="main" class="wrap"><section class="intro"><h1>'+title+'</h1></section>'+body+'</main>').replace(/data-route="[^"]+"/,'data-route="'+route+'"').replace(/<link rel="(?:canonical|alternate)"[^>]*>/g,'').replace('</head>','<meta name="robots" content="noindex,follow"><link rel="canonical" href="'+host+'/'+route+'/"></head>');
await fs.mkdir(root+'/en/search',{recursive:true});await write('en/search/index.html',inject(shell('Find a solution','<form class="wi-local-form" id="wi-smart-search" role="search"><label>What problem do you want to solve?<input type="search" id="wi-query" maxlength="160" placeholder="E.g. iPhone storage, hacked Instagram"></label><button class="primary">Search</button></form><p id="wi-search-status" role="status"></p><div id="wi-search-list" class="wi-new-tools"></div><p>More document tools are currently available in <a href="/strumenti/">Italian</a>.</p>','en/search')));
await fs.mkdir(root+'/en/favorites',{recursive:true});await write('en/favorites/index.html',inject(shell('Favorites','<p>Saved guides remain on this device.</p><div id="wi-editorial-favorites" class="wi-new-tools"></div>','en/favorites')));
enSearch=enSearch.replace('action="/en/software/"','action="/en/search/"').replace('aria-label="Search software and tools" placeholder="Search software or tools"','aria-label="Search for a solution" placeholder="E.g. iPhone storage, hacked Instagram"');await write('en/index.html',enSearch);
let tools=await read('strumenti/index.html');tools=tools.replace('<strong>Comprimi PDF</strong>','<strong>Comprimi PDF come immagini</strong>').replace('<strong>Ottimizza PDF</strong>','<strong>Ottimizza PDF mantenendo il testo</strong>').replace('<strong>Compila e firma PDF</strong>','<strong>Aggiungi firma grafica al PDF</strong>').replace('Riscrittura con object stream, mantenendo testo e contenuti. Il peso può non diminuire.','Riorganizza il PDF mantenendo testo e contenuti. Il peso può non diminuire.').replace('<strong>Compila moduli PDF</strong><p>Rileva e compila campi AcroForm.','<strong>Compila moduli PDF</strong><p>Rileva e compila i campi già presenti nel modulo.');
tools=tools.replace('</section><section class="section" aria-labelledby="lab-title">','</section><section class="wi-editorial-tools"><h2>Vuoi ridurre il peso di un PDF?</h2><p>Scegli in base a ciò che vuoi conservare.</p><a href="/strumenti/studio/?op=pdf-img-opt">Riduci le immagini mantenendo il testo</a><a href="/strumenti/studio/?op=opt">Ottimizza la struttura senza perdere il testo</a><a href="/strumenti/lab/?op=comprimi">Comprimi trasformando le pagine in immagini</a></section><section class="section" aria-labelledby="lab-title">');await write('strumenti/index.html',inject(tools));
for(const en of [false,true]){const p=en?'en/privacy/index.html':'privacy/index.html';let h=await read(p);h=h.replace('</article>',(en?'<h2>Favorites, feedback and search</h2><p>Favorites and guide usefulness votes are kept in browser storage, not sent to WebInsolito. Search runs locally on the site index; a search URL can contain your query, so avoid entering confidential data. Offline preparation stores site resources in browser caches. Clear site data to remove local preferences and feedback.</p>':'<h2>Preferiti, valutazioni e ricerca</h2><p>I preferiti e le valutazioni delle guide restano nella memoria del browser, senza invio a WebInsolito. La ricerca avviene localmente sull’indice; l’indirizzo della pagina può contenere la ricerca, quindi non inserire dati riservati. La modalità offline salva le risorse nella cache. Cancella i dati del sito per rimuovere preferenze e valutazioni.</p>')+'</article>');await write(p,h)}
console.log('EDITORIAL BUILD '+rows.filter(isGuide).length+' guide pages enriched');
