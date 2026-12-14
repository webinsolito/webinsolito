'use strict';
(()=>{const root=document.documentElement;root.dataset.theme='dark';document.querySelector('#theme')?.remove();if(!document.querySelector('meta[name="theme-color"]')){const meta=document.createElement('meta');meta.name='theme-color';meta.content='#101625';document.head.append(meta)}if(root.lang==='it'){const nav=document.querySelector('.head nav');if(nav){let video=nav.querySelector('a[href="/video/"]');if(!video){video=document.createElement('a');video.href='/video/';video.textContent='Video'}video.dataset.nav='video';const keys=['guide','video','strumenti','software'];const ordered=keys.map(key=>key==='video'?video:nav.querySelector('a[data-nav="'+key+'"]')).filter(Boolean);if(ordered.some((a,i)=>nav.children[i]!==a))nav.prepend(...ordered);}}const route=(document.body.dataset.route||'').replace(/^en\//,'');const active=route==='video'?'video':route.startsWith('software')?'software':/^(strumenti|tools)(\/|$)/.test(route)?'strumenti':/^(guide|guides)(\/|$)/.test(route)?'guide':'';for(const a of document.querySelectorAll('nav a[data-nav]')){const on=!!active&&a.dataset.nav===active;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}if(document.documentElement.lang==='it'){
 const head=document.querySelector('.header .head'), nav=head?.querySelector(':scope > nav');
 if(nav&&!head.querySelector('.wi-phone-menu')){
  const menu=document.createElement('details');menu.className='wi-phone-menu';
  const label=document.createElement('summary');label.textContent='Menu';
  const panel=document.createElement('div');panel.className='wi-phone-links';panel.setAttribute('role','navigation');panel.setAttribute('aria-label','Sezioni del sito');
  const names={guide:'Tutte le guide',video:'Video e tutorial',strumenti:'Strumenti online',software:'Programmi per PC'};
  for(const a of nav.querySelectorAll('a[href]')){
   const copy=a.cloneNode(true);copy.textContent=names[a.dataset.nav]||a.textContent;
   if(a.classList.contains('active')||a.getAttribute('aria-current')==='page')copy.setAttribute('aria-current','page');
   panel.append(copy);
  }
  menu.append(label,panel);head.append(menu);head.classList.add('wi-compact-head');
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;label.focus()}});
  document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
 }
}
})();

(()=>{const intro=document.querySelector('.wi-welcome');
if(!intro||location.hash||document.visibilityState==='hidden'||matchMedia('(prefers-reduced-motion: reduce)').matches||document.activeElement!==document.body||performance.now()>850)return;
try{if(sessionStorage.getItem('wi-welcome-v2'))return;sessionStorage.setItem('wi-welcome-v2','1')}catch{}
intro.hidden=false;
const events=['pointerdown','keydown','focusin','wheel','touchstart'];
const dismiss=()=>{intro.hidden=true;for(const event of events)removeEventListener(event,dismiss,true)};
for(const event of events)addEventListener(event,dismiss,{capture:true,passive:true});
intro.addEventListener('animationend',e=>{if(e.target===intro)dismiss()});
setTimeout(dismiss,2450);
})();

(()=>{if(document.documentElement.lang!=='it')return;const key='wi-favorites-v1';function read(){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.path==='string'&&/^\/(guide|strumenti|software)\//.test(x.path)&&!x.path.startsWith('//')&&typeof x.title==='string'):[]}catch{return []}}function write(a){localStorage.setItem(key,JSON.stringify(a.slice(0,100)))}const path=location.pathname+location.search;const nav=document.querySelector('.head nav');if(nav&&!nav.querySelector('[href="/preferiti/"]')){const a=document.createElement('a');a.href='/preferiti/';a.textContent='Preferiti';nav.append(a);const m=document.querySelector('.wi-phone-links');if(m)m.append(a.cloneNode(true))}if(/^\/(guide|strumenti|software)\/.+/.test(location.pathname)){const h=document.querySelector('main h1');if(h){const b=document.createElement('button');b.type='button';b.className='wi-fav-action';function show(){const on=read().some(x=>x.path===path);b.textContent=on?'★ Salvato nei preferiti':'☆ Salva nei preferiti';b.setAttribute('aria-pressed',String(on))}b.onclick=()=>{try{const a=read();write(a.some(x=>x.path===path)?a.filter(x=>x.path!==path):[{path,title:h.textContent.trim()},...a]);show()}catch{b.textContent='Archivio locale non disponibile'}};show();h.after(b)}}const list=document.querySelector('#wi-favorites-list');if(list){function render(){list.replaceChildren();const a=read();if(!a.length){list.textContent='Nessun preferito salvato.';return}for(const item of a){const row=document.createElement('div'),link=document.createElement('a'),b=document.createElement('button');row.className='wi-extra-card';link.href=item.path;link.textContent=item.title;b.type='button';b.textContent='Rimuovi';b.onclick=()=>{try{write(read().filter(x=>x.path!==item.path));render()}catch{b.textContent='Rimozione non riuscita'}};row.append(link,b);list.append(row)}}render()}const f=document.querySelector('#wi-universal-search');if(f){const input=document.querySelector('#wi-query'),results=document.querySelector('#wi-search-list');const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const synonyms={foto:'immagini iphone icloud jpeg',sparite:'perdere sincronizza recuperare',grande:'comprimi spazio ridimensiona',unire:'unisci combina',dividere:'dividi estrai',truffa:'sospetto falso sicurezza',lento:'prestazioni avvio windows',testo:'ocr estrai documento',scansione:'ocr pdf immagini'};async function search(){results.textContent='Ricerca…';try{const r=await fetch('/search-index.json');if(!r.ok)throw Error();const data=await r.json();let terms=normalize(input.value).match(/[a-z0-9]+/g)||[];terms=terms.filter(t=>t.length>2&&!['come','con','per','una','del','della','che','non','nel'].includes(t));const score=x=>{const s=normalize(x.title+' '+x.desc+' '+x.href);return terms.reduce((n,t)=>n+(s.includes(t)?5:0)+(synonyms[t]||'').split(' ').filter(k=>k&&s.includes(k)).length,0)};const items=data.map(x=>[x,score(x)]).filter(x=>x[1]>0||!terms.length).sort((a,b)=>b[1]-a[1]).slice(0,24);results.replaceChildren();if(!items.length){results.textContent='Nessun risultato. Prova con altre parole.';return}for(const [x] of items){const a=document.createElement('a'),t=document.createElement('strong'),p=document.createElement('p');a.href=x.href;a.className='wi-extra-card';t.textContent=x.title;p.textContent=x.desc;a.append(t,p);results.append(a)}}catch{results.textContent='Ricerca non disponibile.'}}f.onsubmit=e=>{e.preventDefault();search()};input.value=new URLSearchParams(location.search).get('q')||'';search()}})();

/* Local file drop enhancement. Native file inputs remain visible and keyboard accessible. */
(()=>{
 const route=document.body.dataset.route||'';
 if(!/^(strumenti\/|en\/tools\/)/.test(route))return;
 const en=document.documentElement.lang==='en';
 const messages=en?{hint:'Choose files or drop them here. Files stay on this device.',none:'No files selected.',single:'Choose one file only.',type:'Unsupported file type.',large:'A file exceeds 50 MB.',busy:'Wait for the current operation to finish.',fallback:'Use the file picker on this device.',count:n=>n+' files selected',more:n=>'+'+n+' more'}:{hint:'Scegli i file o trascinali qui. Restano sul tuo dispositivo.',none:'Nessun file selezionato.',single:'Seleziona un solo file.',type:'Formato file non supportato.',large:'Un file supera 50 MB.',busy:'Attendi il termine dell’elaborazione.',fallback:'Usa il selettore file del dispositivo.',count:n=>n+' file selezionati',more:n=>'+'+n+' altri'};
 let seq=0;
 const matches=(file,accept)=>!accept||accept.split(',').some(raw=>{const t=raw.trim().toLowerCase(),name=file.name.toLowerCase(),mime=file.type.toLowerCase();return t==='*/*'||(t.startsWith('.')?name.endsWith(t):t.endsWith('/*')?mime.startsWith(t.slice(0,-1)):mime===t||(t==='application/pdf'&&!mime&&name.endsWith('.pdf')))});
 const format=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
 for(const form of document.querySelectorAll('form.wi-local-form')){
  const enhance=()=>{
   for(const input of form.querySelectorAll('input[type=file]')){
    if(input.dataset.wiEnhanced)continue;
    const zone=input.closest('label');if(!zone)continue;
    input.dataset.wiEnhanced='true';zone.classList.add('wi-file-zone');
    const hint=document.createElement('span'),summary=document.createElement('span');hint.className='wi-file-hint';summary.className='wi-file-summary';
    hint.id='wi-file-hint-'+(++seq);hint.textContent=messages.hint;summary.setAttribute('role','status');
    input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),hint.id].filter(Boolean).join(' '));
    zone.append(hint,summary);
    const update=()=>{const files=Array.from(input.files||[]);zone.dataset.selected=String(files.length>0);delete zone.dataset.error;summary.textContent=files.length?[messages.count(files.length),...files.slice(0,3).map(f=>f.name+' · '+format(f.size)),...(files.length>3?[messages.more(files.length-3)]:[])].join('\n'):messages.none};
    const reject=msg=>{zone.dataset.error='true';summary.textContent=msg};
    const busy=()=>input.disabled||Boolean(form.querySelector('button[type=submit]:disabled'));
    input.addEventListener('change',update);
    zone.addEventListener('dragover',e=>{if(!Array.from(e.dataTransfer?.types||[]).includes('Files'))return;e.preventDefault();e.dataTransfer.dropEffect=busy()?'none':'copy';if(!busy())zone.dataset.drag='true'});
    zone.addEventListener('dragleave',e=>{if(!zone.contains(e.relatedTarget))delete zone.dataset.drag});
    zone.addEventListener('drop',e=>{
     if(!e.dataTransfer?.files?.length)return;e.preventDefault();delete zone.dataset.drag;
     if(busy())return reject(messages.busy);
     const files=Array.from(e.dataTransfer.files);
     if(!input.multiple&&files.length!==1)return reject(messages.single);
     if(files.some(f=>!matches(f,input.accept)))return reject(messages.type);
     if(form.classList.contains('wi-workspace')&&files.some(f=>f.size>50*1024*1024))return reject(messages.large);
     try{const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))}catch{reject(messages.fallback)}
    });
    input.form?.addEventListener('reset',()=>queueMicrotask(()=>{if(input.isConnected)update()}),{once:true});
    update();
   }
  };
  enhance();new MutationObserver(enhance).observe(form,{childList:true,subtree:true});
 }
})();

/* Preview one local file per input; bounded raster and first-page PDF thumbnails. */
(()=>{
 const route=document.body.dataset.route||'';
 if(!/^(strumenti\/|en\/tools\/)/.test(route))return;
 const en=document.documentElement.lang==='en';
 const jobs=new Map();
 for(const form of document.querySelectorAll('form.wi-local-form')){
  const enhance=()=>{
   for(const [input,job] of jobs)if(!input.isConnected){job.cancel();jobs.delete(input)}
   for(const input of form.querySelectorAll('input[type=file]')){
    if(jobs.has(input))continue;
    const zone=input.closest('label');if(!zone)continue;
    const preview=document.createElement('span');preview.className='wi-file-preview';preview.hidden=true;
    const visual=document.createElement('span');visual.className='wi-preview-visual';visual.setAttribute('aria-hidden','true');
    const info=document.createElement('span');info.className='wi-preview-info';
    const name=document.createElement('strong'),meta=document.createElement('span');info.append(name,meta);preview.append(visual,info);zone.append(preview);
    let version=0,task=null,bitmap=null;
    const cancel=()=>{version++;if(task){task.destroy().catch(()=>{});task=null}if(bitmap){bitmap.close();bitmap=null}};
    const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
    const update=async()=>{
     cancel();const token=version;const files=Array.from(input.files||[]),file=files[0];visual.replaceChildren();if(!file){preview.hidden=true;return}
     preview.hidden=false;name.textContent=file.name;const total=files.reduce((n,f)=>n+f.size,0);
     const isPDF=file.type==='application/pdf'||/\.pdf$/i.test(file.name);
     const isImage=/^image\/(?:jpeg|png|webp|gif|bmp)$/.test(file.type)||/\.(?:jpe?g|png|webp|gif|bmp)$/i.test(file.name);
     const ext=(file.name.split('.').pop()||'FILE').toUpperCase().slice(0,5);
     visual.textContent=isPDF?'PDF':isImage?'IMG':ext;
     const detail=(files.length>1?(en?'First of ':'Primo di ')+files.length+' · ':'')+fmt(total)+(files.length>1?(en?' total':' totali'):'');
     meta.textContent=detail;
     // PDF preview is independent of the main engine, cancellable, and local.
     if(isPDF){
      if(file.size>4*1024*1024||!file.size)return;
      let local=null;
      try{
       const pdf=await import('/assets/vendor/pdf.mjs');
       if(token!==version||!input.isConnected)return;
       const data=new Uint8Array(await file.arrayBuffer());if(token!==version||!input.isConnected)return;
       pdf.GlobalWorkerOptions.workerSrc='/assets/vendor/pdf.worker.mjs';
       local=pdf.getDocument({data,isEvalSupported:false,maxImageSize:4000000,stopAtErrors:true});task=local;
       const doc=await local.promise;if(token!==version||!input.isConnected)return;
       const page=await doc.getPage(1),v=page.getViewport({scale:1}),s=Math.min(1,112/Math.max(v.width,v.height)),vp=page.getViewport({scale:s});
       const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(vp.width));c.height=Math.max(1,Math.ceil(vp.height));
       await page.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:vp,background:'#fff'}).promise;
       if(token!==version||!input.isConnected)return;
       visual.replaceChildren(c);visual.dataset.kind='pdf';meta.textContent=detail+' · '+doc.numPages+(en?' pages':' pagine');
      }catch{if(token===version)visual.textContent='PDF'}finally{if(local&&task===local){task=null;await local.destroy().catch(()=>{})}}
      return;
     }
     // Small raster files only; do not activate SVG/HTML or HEIC decoders for a thumbnail.
     if(!isImage||file.size>8*1024*1024||!file.size||typeof createImageBitmap!=='function')return;
     try{
      const image=await createImageBitmap(file,{resizeWidth:112,resizeQuality:'medium'});
      if(token!==version||!input.isConnected){image.close();return}
      bitmap=image;
      const c=document.createElement('canvas'),s=Math.min(1,112/Math.max(image.width,image.height));
      c.width=Math.max(1,Math.round(image.width*s));c.height=Math.max(1,Math.round(image.height*s));
      c.getContext('2d').drawImage(image,0,0,c.width,c.height);visual.replaceChildren(c);visual.dataset.kind='image';image.close();bitmap=null;
     }catch{if(token===version)visual.textContent='IMG'}
    };
    jobs.set(input,{cancel});
    input.addEventListener('change',()=>{delete visual.dataset.kind;void update()});
    // Native reset clears file lists; programmatic field replacement is handled by the observer.
    update();
   }
  };
  enhance();new MutationObserver(enhance).observe(form,{childList:true,subtree:true});
  form.addEventListener('submit',()=>{for(const [input,job] of jobs)if(form.contains(input))job.cancel()},true);
  form.addEventListener('reset',()=>queueMicrotask(()=>{for(const input of form.querySelectorAll('input[type=file]'))input.dispatchEvent(new Event('change'))}));
 }
 addEventListener('pagehide',()=>{for(const job of jobs.values())job.cancel()});
})();

/* Progress events are emitted by the engines, not estimated by timers. */
(()=>{
 for(const form of document.querySelectorAll('form.wi-workspace')){
  const status=form.querySelector('output[role=status]');if(!status)continue;
  const panel=document.createElement('div');panel.className='wi-operation-progress';panel.hidden=true;
  const row=document.createElement('div');row.className='wi-progress-heading';
  const label=document.createElement('span'),count=document.createElement('strong');row.append(label,count);
  const bar=document.createElement('progress');bar.max=100;bar.setAttribute('aria-label','Avanzamento elaborazione');panel.append(row,bar);status.before(panel);
  const reset=()=>{panel.hidden=true;delete panel.dataset.state;bar.removeAttribute('value');label.textContent='';count.textContent=''};
  form.addEventListener('wi-progress',e=>{
   const d=e.detail||{};if(d.state==='reset'){reset();return}
   panel.hidden=false;panel.dataset.state=d.state||'running';
   if(d.state==='error'){label.textContent='Elaborazione non completata';count.textContent='';bar.removeAttribute('value');return}
   if(d.state==='done'){label.textContent=d.label||'Operazione completata';count.textContent='100%';bar.value=100;return}
   label.textContent=d.label||'Elaborazione in corso';
   if(Number.isFinite(d.done)&&Number.isFinite(d.total)&&d.total>0&&d.done>=0&&d.done<=d.total){
    const percent=Math.round(d.done/d.total*100);count.textContent=d.done+' / '+d.total+' · '+percent+'% fase';bar.value=percent;
   }else{count.textContent='';bar.removeAttribute('value')}
  });
  form.addEventListener('change',e=>{if(e.target.matches('#op,#studio-op'))reset()});
  form.querySelector('#reset-lab')?.addEventListener('click',reset);
 }
})();

/* Export cards and an opt-in, local, one-page-at-a-time document viewer. */
(()=>{
 const forms=[...document.querySelectorAll('form.wi-workspace')];if(!forms.length)return;
 const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
 const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
 const kind=b=>b?.type==='application/pdf'?'pdf':/^image\/(?:jpeg|png|webp|gif|bmp)$/.test(b?.type||'')?'image':'';
 const can=b=>!!kind(b)&&b.size>0&&b.size<=12*1024*1024;
 let active=null,task=null,doc=null,generation=0,renderTask=null;
 const dialog=make('dialog','wi-result-viewer');dialog.setAttribute('aria-labelledby','wi-viewer-title');
 const head=make('div','wi-viewer-head'),title=make('h2','','Anteprima documento');title.id='wi-viewer-title';
 const close=make('button','secondary','Chiudi');close.type='button';head.append(title,close);
 const tabs=make('div','wi-viewer-tabs'),orig=make('button','secondary','Originale'),result=make('button','secondary','Risultato');
 orig.type=result.type='button';tabs.append(orig,result);
 const stage=make('div','wi-viewer-stage'),message=make('p','wi-viewer-message');message.setAttribute('role','status');
 const nav=make('div','wi-viewer-nav'),prev=make('button','secondary','← Precedente'),next=make('button','secondary','Successiva →'),page=make('span','','');
 prev.type=next.type='button';page.setAttribute('aria-live','polite');nav.append(prev,page,next);
 dialog.append(head,tabs,message,stage,nav);document.body.append(dialog);
 let n=1,mode='result',lastFocus=null;
 function stop(){
  generation++;renderTask?.cancel();renderTask=null;
  const old=task;task=null;doc=null;if(old)old.destroy().catch(()=>{});
  for(const c of stage.querySelectorAll('canvas'))c.width=c.height=1;
  stage.replaceChildren();nav.hidden=true;
 }
 function dismiss(){stop();active=null;if(dialog.open)dialog.close();if(lastFocus?.isConnected)lastFocus.focus();lastFocus=null}
 close.onclick=dismiss;dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});dialog.addEventListener('close',()=>{if(active)dismiss()});
 const notice=s=>{message.textContent=s};
 const showPage=async(index)=>{
  if(!doc||!active)return;const local=doc,token=++generation;
  renderTask?.cancel();renderTask=null;prev.disabled=next.disabled=true;notice('Caricamento pagina…');
  try{
   const p=await local.getPage(index);if(token!==generation||!active)return;
   const v=p.getViewport({scale:1}),s=Math.min(2,1000/Math.max(v.width,v.height)),vp=p.getViewport({scale:s});
   const c=make('canvas');c.width=Math.max(1,Math.ceil(vp.width));c.height=Math.max(1,Math.ceil(vp.height));c.setAttribute('aria-label','Pagina '+index);
   const r=p.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:vp,background:'#fff'});renderTask=r;await r.promise;
   if(token!==generation||!active){c.width=c.height=1;return}
   for(const old of stage.querySelectorAll('canvas'))old.width=old.height=1;
   stage.replaceChildren(c);n=index;page.textContent='Pagina '+n+' / '+local.numPages;nav.hidden=false;prev.disabled=n<=1;next.disabled=n>=local.numPages;notice('');renderTask=null;p.cleanup();
  }catch{if(token===generation){notice('Anteprima non disponibile. Il file scaricabile non è stato modificato.');renderTask=null;prev.disabled=next.disabled=true}}
 };
 async function load(which){
  if(!active)return;stop();mode=which;const token=generation,b=which==='original'?active.original:active.blob;
  orig.setAttribute('aria-pressed',String(which==='original'));result.setAttribute('aria-pressed',String(which==='result'));notice('Apertura anteprima locale…');
  try{
   if(kind(b)==='pdf'){
    const pdf=await import('/assets/vendor/pdf.mjs');if(token!==generation||!active)return;
    const data=new Uint8Array(await b.arrayBuffer());if(token!==generation||!active)return;
    pdf.GlobalWorkerOptions.workerSrc='/assets/vendor/pdf.worker.mjs';
    const local=pdf.getDocument({data,isEvalSupported:false,maxImageSize:16000000,stopAtErrors:true,cMapUrl:'/assets/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/vendor/standard_fonts/'});task=local;
    const d=await local.promise;if(token!==generation||!active)return;doc=d;await showPage(Math.min(n,d.numPages));
   }else if(kind(b)==='image'){
    let bitmap;try{bitmap=await createImageBitmap(b);if(token!==generation||!active)return;
     const s=Math.min(1,1200/Math.max(bitmap.width,bitmap.height)),c=make('canvas');c.width=Math.max(1,Math.round(bitmap.width*s));c.height=Math.max(1,Math.round(bitmap.height*s));c.setAttribute('aria-label',which==='original'?'Immagine originale':'Immagine risultato');c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);stage.replaceChildren(c);notice(bitmap.width+' × '+bitmap.height+' pixel');
    }finally{bitmap?.close()}
   }else notice('Anteprima non disponibile.');
  }catch{if(token===generation)notice('Anteprima non disponibile. Puoi comunque scaricare il file.')}
 }
 prev.onclick=()=>{if(doc&&n>1)void showPage(n-1)};next.onclick=()=>{if(doc&&n<doc.numPages)void showPage(n+1)};
 orig.onclick=()=>{if(active&&mode!=='original')void load('original')};result.onclick=()=>{if(active&&mode!=='result')void load('result')};
 function open(d,button){if(active)dismiss();active=d;lastFocus=button;n=1;title.textContent=d.link.download;tabs.hidden=!can(d.original);dialog.showModal();close.focus();void load('result')}
 for(const form of forms){
  const out=form.querySelector('#lab-result,#studio-result');if(!out)continue;
  form.addEventListener('wi-export',e=>{
   const d=e.detail;if(!d?.link||!(d.blob instanceof Blob)||!out.contains(d.link))return;
   const a=d.link,card=make('section','wi-result-card');card.dataset.bytes=String(d.blob.size);
   const identity=make('div','wi-result-identity'),symbol=make('span','wi-result-symbol',a.download.split('.').pop().toUpperCase().slice(0,5));symbol.setAttribute('aria-hidden','true');
   const description=make('div','wi-result-description'),name=make('strong','',a.download),size=make('span','wi-result-size',fmt(d.blob.size));description.append(name,size);identity.append(symbol,description);card.append(identity);
   if(d.original instanceof Blob&&d.original.size>0){
    const comparison=make('div','wi-result-comparison');const before=make('span','','Originale: '+fmt(d.original.size)),after=make('strong','','');
    const diff=d.original.size-d.blob.size,pct=Math.abs(diff/d.original.size*100);
    after.textContent=diff===0?'Dimensione invariata':(diff>0?'Riduzione: ':'Aumento: ')+pct.toFixed(1)+'% · '+fmt(Math.abs(diff));
    comparison.dataset.delta=String(diff);comparison.dataset.originalBytes=String(d.original.size);comparison.append(before,after);card.append(comparison);
   }
   const actions=make('div','wi-result-actions');a.before(card);actions.append(a);
   if(can(d.blob)){const b=make('button','secondary wi-view-result','Apri anteprima');b.type='button';b.onclick=()=>open(d,b);actions.append(b)}
   card.append(actions);
  });
  new MutationObserver(()=>{if(active&&!active.link.isConnected)dismiss()}).observe(out,{childList:true,subtree:true});
 }
 addEventListener('pagehide',dismiss);
})();
