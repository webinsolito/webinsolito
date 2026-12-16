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

(()=>{const en=document.documentElement.lang==='en',favoritePath=en?'/en/favorites/':'/preferiti/';const key='wi-favorites-v1';function read(){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.path==='string'&&/^\/(guide|strumenti|software|en\/guides)\//.test(x.path)&&!x.path.startsWith('//')&&typeof x.title==='string'):[]}catch{return []}}function write(a){localStorage.setItem(key,JSON.stringify(a.slice(0,100)))}const path=location.pathname+location.search;const nav=document.querySelector('.head nav');if(nav&&!nav.querySelector('[href="'+favoritePath+'"]')){const a=document.createElement('a');a.href=favoritePath;a.textContent=en?'Favorites':'Preferiti';nav.append(a);const m=document.querySelector('.wi-phone-links');if(m)m.append(a.cloneNode(true))}if(/^\/(guide|strumenti|software)\/.+/.test(location.pathname)&&!document.querySelector('[data-wi-editorial]')){const h=document.querySelector('main h1');if(h){const b=document.createElement('button');b.type='button';b.className='wi-fav-action';function show(){const on=read().some(x=>x.path===path);b.textContent=on?'★ Salvato nei preferiti':'☆ Salva nei preferiti';b.setAttribute('aria-pressed',String(on))}b.onclick=()=>{try{const a=read();write(a.some(x=>x.path===path)?a.filter(x=>x.path!==path):[{path,title:h.textContent.trim()},...a]);show()}catch{b.textContent='Archivio locale non disponibile'}};show();h.after(b)}}const list=document.querySelector('#wi-favorites-list');if(list){function render(){list.replaceChildren();const a=read();if(!a.length){list.textContent=en?'No saved favorites.':'Nessun preferito salvato.';return}for(const item of a){const row=document.createElement('div'),link=document.createElement('a'),b=document.createElement('button');row.className='wi-extra-card';link.href=item.path;link.textContent=item.title;b.type='button';b.textContent=en?'Remove':'Rimuovi';b.onclick=()=>{try{write(read().filter(x=>x.path!==item.path));render()}catch{b.textContent=en?'Could not remove.':'Rimozione non riuscita'}};row.append(link,b);list.append(row)}}render()}})();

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
  const bar=document.createElement('progress');bar.max=100;bar.setAttribute('aria-label',(document.documentElement.lang==='en'?"Operation progress":'Avanzamento elaborazione'));panel.append(row,bar);status.before(panel);
  const reset=()=>{panel.hidden=true;delete panel.dataset.state;bar.removeAttribute('value');label.textContent='';count.textContent=''};
  form.addEventListener('wi-progress',e=>{
   const d=e.detail||{};if(d.state==='reset'){reset();return}
   panel.hidden=false;panel.dataset.state=d.state||'running';
   if(d.state==='error'){label.textContent=(document.documentElement.lang==='en'?"Operation failed":'Elaborazione non completata');count.textContent='';bar.removeAttribute('value');return}
   if(d.state==='done'){label.textContent=d.label||(document.documentElement.lang==='en'?"Operation complete":'Operazione completata');count.textContent='100%';bar.value=100;return}
   label.textContent=d.label||(document.documentElement.lang==='en'?"Processing":'Elaborazione in corso');
   if(Number.isFinite(d.done)&&Number.isFinite(d.total)&&d.total>0&&d.done>=0&&d.done<=d.total){
    const percent=Math.round(d.done/d.total*100);count.textContent=d.done+' / '+d.total+' · '+percent+(document.documentElement.lang==='en'?"% stage":'% fase');bar.value=percent;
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
 let active=null,generation=0,renderGeneration=0,resources=[],renderTasks=[],documents={},n=1,mode='result',lastFocus=null,zoom=100;
 const dialog=make('dialog','wi-result-viewer');dialog.setAttribute('aria-labelledby','wi-viewer-title');
 const head=make('div','wi-viewer-head'),title=make('h2','',(document.documentElement.lang==='en'?"Document preview":'Anteprima documento'));title.id='wi-viewer-title';
 const close=make('button','secondary',(document.documentElement.lang==='en'?"Close":'Chiudi'));close.type='button';head.append(title,close);
 const tabs=make('div','wi-viewer-tabs'),orig=make('button','secondary',(document.documentElement.lang==='en'?"Original":'Originale')),result=make('button','secondary',(document.documentElement.lang==='en'?"Result":'Risultato')),compare=make('button','secondary',(document.documentElement.lang==='en'?"Side by side":'Affianca'));
 orig.type=result.type=compare.type='button';tabs.append(orig,result,compare);
 const zoomBar=make('div','wi-viewer-zoom'),zoomLabel=make('label','','Zoom'),zoomSelect=make('select');zoomSelect.setAttribute('aria-label',(document.documentElement.lang==='en'?"Preview zoom":'Zoom anteprima'));for(const v of [75,100,125,150,200]){const o=make('option','',v+'%');o.value=String(v);zoomSelect.append(o)}zoomLabel.append(zoomSelect);zoomBar.append(zoomLabel,make('span','',(document.documentElement.lang==='en'?"Same zoom for both previews":'Stesso zoom per entrambe le anteprime')));
 const syncLabel=make('label','wi-viewer-sync',(document.documentElement.lang==='en'?"Synchronized scrolling":'Scorrimento sincronizzato')),sync=make('input');sync.type='checkbox';sync.checked=true;syncLabel.prepend(sync);zoomBar.append(syncLabel);
 const sourceBar=make('div','wi-viewer-source'),sourceLabel=make('label','',(document.documentElement.lang==='en'?"Selected file":'File selezionato')),sourceSelect=make('select');sourceSelect.setAttribute('aria-label',(document.documentElement.lang==='en'?"Selected file":'File selezionato'));sourceLabel.append(sourceSelect);sourceBar.append(sourceLabel);sourceBar.hidden=true;
 const stage=make('div','wi-viewer-stage'),message=make('p','wi-viewer-message');message.setAttribute('role','status');
 const nav=make('div','wi-viewer-nav'),prev=make('button','secondary',(document.documentElement.lang==='en'?"← Previous":'← Precedente')),next=make('button','secondary',(document.documentElement.lang==='en'?"Next →":'Successiva →')),page=make('span','','');
 prev.type=next.type='button';page.setAttribute('aria-live','polite');nav.append(prev,page,next);
 dialog.append(head,sourceBar,tabs,zoomBar,message,stage,nav);document.body.append(dialog);
 const notice=s=>{message.textContent=s};
 const cancelRenders=()=>{renderGeneration++;for(const r of renderTasks)try{r.cancel()}catch{}renderTasks=[]};
 const clearStage=()=>{for(const c of stage.querySelectorAll('canvas'))c.width=c.height=1;stage.replaceChildren()};
 function stop(){
  generation++;cancelRenders();for(const t of resources)t.destroy().catch(()=>{});resources=[];documents={};clearStage();nav.hidden=true;
 }
 function dismiss(){stop();active=null;if(dialog.open)dialog.close();if(lastFocus?.isConnected)lastFocus.focus();lastFocus=null}
 close.onclick=dismiss;dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});dialog.addEventListener('close',()=>{if(active)dismiss()});
 const keys=()=>mode==='compare'?['original','result']:[mode];
 const source=k=>k==='original'?active.original:active.blob;
 const count=()=>Math.max(1,...keys().map(k=>documents[k]?.numPages||1));
 const updateZoom=()=>{zoom=Number(zoomSelect.value)||100;stage.style.setProperty('--wi-viewer-zoom',String(zoom/100))};
 zoomSelect.onchange=updateZoom;
 const expectedScroll=new WeakMap();
 const scrollFraction=(e,axis)=>{const max=axis==='x'?e.scrollWidth-e.clientWidth:e.scrollHeight-e.clientHeight;return max>1?(axis==='x'?e.scrollLeft:e.scrollTop)/max:null};
 function synchronize(from){
  const expected=expectedScroll.get(from);expectedScroll.delete(from);
  if(mode!=='compare'||!sync.checked||!from.isConnected)return;
  if(expected&&Math.abs(from.scrollLeft-expected.x)<=2&&Math.abs(from.scrollTop-expected.y)<=2)return;
  const x=scrollFraction(from,'x'),y=scrollFraction(from,'y');
  for(const other of stage.querySelectorAll('.wi-viewer-scroll')){
   if(other===from)continue;
   const left=x===null?other.scrollLeft:x*Math.max(0,other.scrollWidth-other.clientWidth),top=y===null?other.scrollTop:y*Math.max(0,other.scrollHeight-other.clientHeight);
   if(Math.abs(other.scrollLeft-left)<=2&&Math.abs(other.scrollTop-top)<=2)continue;
   other.scrollLeft=left;other.scrollTop=top;
   expectedScroll.set(other,{x:other.scrollLeft,y:other.scrollTop});
  }
 }
 sync.onchange=()=>{if(sync.checked){const first=stage.querySelector('.wi-viewer-scroll');if(first)synchronize(first)}};
 function pane(k){
  const outer=make('section','wi-viewer-pane');outer.dataset.side=k;
  if(mode==='compare')outer.append(make('h3','wi-viewer-pane-title',k==='original'?(document.documentElement.lang==='en'?"Original":'Originale'):(document.documentElement.lang==='en'?"Result":'Risultato')));
  const body=make('div','wi-viewer-scroll');body.addEventListener('scroll',()=>synchronize(body),{passive:true});outer.append(body);return {outer,body};
 }
 async function renderOne(k,index,body,token){
  const b=source(k),d=documents[k];let canvas=null,bitmap=null,p=null;
  try{
   if(kind(b)==='pdf'){
    if(!d){body.append(make('p','',(document.documentElement.lang==='en'?"Preview unavailable.":'Anteprima non disponibile.')));return}
    if(index>d.numPages){body.append(make('p','wi-viewer-missing',(document.documentElement.lang==='en'?"Page missing from document":'Pagina assente nel documento')));return}
    p=await d.getPage(index);if(token!==renderGeneration)return;
    const v=p.getViewport({scale:1}),s=Math.min(2.5,1600/Math.max(v.width,v.height)),vp=p.getViewport({scale:s});
    canvas=make('canvas');canvas.width=Math.max(1,Math.ceil(vp.width));canvas.height=Math.max(1,Math.ceil(vp.height));canvas.setAttribute('aria-label',(document.documentElement.lang==='en'?"Page ":'Pagina ')+index);
    const r=p.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport:vp,background:'#fff'});renderTasks.push(r);await r.promise;
   }else if(kind(b)==='image'){
    bitmap=await createImageBitmap(b);if(token!==renderGeneration)return;
    const s=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas=make('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*s));canvas.height=Math.max(1,Math.round(bitmap.height*s));canvas.setAttribute('aria-label',k==='original'?(document.documentElement.lang==='en'?"Original image":'Immagine originale'):(document.documentElement.lang==='en'?"Result image":'Immagine risultato'));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
   }
   if(token!==renderGeneration||!active)return;
   if(canvas)body.append(canvas);else body.append(make('p','',(document.documentElement.lang==='en'?"Preview unavailable.":'Anteprima non disponibile.')));
   canvas=null;
  }catch{if(token===renderGeneration)body.append(make('p','',(document.documentElement.lang==='en'?"Preview unavailable.":'Anteprima non disponibile.')))}finally{bitmap?.close();p?.cleanup();if(canvas)canvas.width=canvas.height=1}
 }
 async function showPage(index){
  if(!active)return;cancelRenders();const token=renderGeneration;clearStage();
  stage.dataset.mode=mode;const panes=keys().map(k=>({k,...pane(k)}));for(const p of panes)stage.append(p.outer);
  prev.disabled=next.disabled=true;notice((document.documentElement.lang==='en'?"Loading preview…":'Caricamento anteprima…'));
  for(const p of panes){if(token!==renderGeneration||!active)return;await renderOne(p.k,index,p.body,token)}
  if(token!==renderGeneration||!active)return;renderTasks=[];n=index;
  nav.hidden=!keys().some(k=>kind(source(k))==='pdf'&&documents[k]);page.textContent=(document.documentElement.lang==='en'?"Page ":'Pagina ')+n+' / '+count();prev.disabled=n<=1;next.disabled=n>=count();notice('');
 }
 async function load(which){
  if(!active)return;stop();mode=which;const token=generation;
  orig.setAttribute('aria-pressed',String(which==='original'));result.setAttribute('aria-pressed',String(which==='result'));compare.setAttribute('aria-pressed',String(which==='compare'));notice((document.documentElement.lang==='en'?"Opening local preview…":'Apertura anteprima locale…'));dialog.dataset.mode=which;syncLabel.hidden=which!=='compare';
  for(const k of keys()){
   const b=source(k);if(kind(b)!=='pdf')continue;
   try{
    const pdf=await import('/assets/vendor/pdf.mjs');if(token!==generation||!active)return;
    const data=new Uint8Array(await b.arrayBuffer());if(token!==generation||!active)return;
    pdf.GlobalWorkerOptions.workerSrc='/assets/vendor/pdf.worker.mjs';
    const local=pdf.getDocument({data,isEvalSupported:false,maxImageSize:16000000,stopAtErrors:true,cMapUrl:'/assets/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/vendor/standard_fonts/'});resources.push(local);
    const d=await local.promise;if(token!==generation||!active)return;documents[k]=d;
   }catch{if(token!==generation)return}
  }
  if(token===generation&&active)await showPage(Math.min(n,count()));
 }
 prev.onclick=()=>{if(active&&n>1)void showPage(n-1)};next.onclick=()=>{if(active&&n<count())void showPage(n+1)};
 orig.onclick=()=>{if(active&&mode!=='original')void load('original')};result.onclick=()=>{if(active&&mode!=='result')void load('result')};compare.onclick=()=>{if(active&&mode!=='compare')void load('compare')};
 sourceSelect.onchange=()=>{
  if(!active?.choices)return;
  const item=active.choices[Number(sourceSelect.value)];if(!item||!can(item.file))return;
  active.input=item.input;active.blob=item.file;active.name=item.file.name;n=1;title.textContent=item.file.name;void load('result');
 };
 function open(d,button){
  if(active)dismiss();active=d;lastFocus=button;n=1;zoomSelect.value='100';sync.checked=true;updateZoom();
  sourceSelect.replaceChildren();sourceBar.hidden=!d.choices||d.choices.length<2;
  for(const [i,item] of (d.choices||[]).entries()){const o=make('option','',(i+1)+'. '+item.file.name+' · '+fmt(item.file.size));o.value=String(i);sourceSelect.append(o)}
  if(d.choices)sourceSelect.value=String(d.choices.findIndex(x=>x.file===d.blob));
  title.textContent=d.name||d.link.download||(document.documentElement.lang==='en'?"Document preview":'Anteprima documento');tabs.hidden=!can(d.original);compare.hidden=!can(d.original)||kind(d.original)!==kind(d.blob);dialog.showModal();close.focus();void load('result')
 }
 for(const form of forms){
  const out=form.querySelector('#lab-result,#studio-result');if(!out)continue;
  const fields=form.querySelector('#lab-fields,#studio-fields');
  if(fields){
   let previous=[];
   const refresh=()=>{
    if(active?.input&&(!active.input.isConnected||!Array.from(active.input.files).includes(active.blob)))dismiss();
    let controls=fields.querySelector(':scope > .wi-input-preview-actions');
    const choices=[...fields.querySelectorAll('input[type=file]')].flatMap(input=>Array.from(input.files||[],file=>({input,file}))).filter(x=>can(x.file)).slice(0,20);
    if(controls&&choices.length===previous.length&&choices.every((x,i)=>x.input===previous[i].input&&x.file===previous[i].file))return;
    if(active?.input&&active.choices&&(choices.length!==active.choices.length||choices.some((x,i)=>x.file!==active.choices[i]?.file)))dismiss();
    previous=choices;
    if(!choices.length){controls?.remove();return}
    if(!controls){controls=make('div','wi-input-preview-actions');fields.append(controls)}
    controls.replaceChildren();
    const b=make('button','secondary wi-view-input',choices.length===1?(document.documentElement.lang==='en'?"Preview original file":'Anteprima file originale'):(document.documentElement.lang==='en'?"Preview selected files (":'Anteprima file selezionati (')+choices.length+')');b.type='button';
    b.onclick=()=>{const item=choices[0];if(item&&item.input.isConnected&&Array.from(item.input.files).includes(item.file))open({link:b,input:item.input,blob:item.file,name:item.file.name,choices},b)};
    controls.append(b);
    if(choices.length>1){
     const list=make('ol','wi-preview-file-list');
     for(const [i,item] of choices.entries()){const li=make('li'),pick=make('button','secondary wi-preview-file-choice',item.file.name),size=make('span','',fmt(item.file.size));pick.type='button';pick.onclick=()=>{if(item.input.isConnected&&Array.from(item.input.files).includes(item.file))open({link:pick,input:item.input,blob:item.file,name:item.file.name,choices},pick)};li.append(pick,size);list.append(li)}
     controls.append(list);
    }
   };
   form.addEventListener('change',refresh);new MutationObserver(refresh).observe(fields,{childList:true});
   form.addEventListener('submit',()=>{if(active?.input)dismiss()},true);refresh();
  }
  form.addEventListener('wi-export',e=>{
   const d=e.detail;if(!d?.link||!(d.blob instanceof Blob)||!out.contains(d.link))return;
   const a=d.link,card=make('section','wi-result-card');card.dataset.bytes=String(d.blob.size);
   const identity=make('div','wi-result-identity'),symbol=make('span','wi-result-symbol',a.download.split('.').pop().toUpperCase().slice(0,5));symbol.setAttribute('aria-hidden','true');
   const description=make('div','wi-result-description'),name=make('strong','',a.download),size=make('span','wi-result-size',fmt(d.blob.size));description.append(name,size);identity.append(symbol,description);card.append(identity);
   if(d.original instanceof Blob&&d.original.size>0){
    const comparison=make('div','wi-result-comparison');const before=make('span','',(document.documentElement.lang==='en'?"Original: ":'Originale: ')+fmt(d.original.size)),after=make('strong','','');
    const diff=d.original.size-d.blob.size,pct=Math.abs(diff/d.original.size*100);
    after.textContent=diff===0?(document.documentElement.lang==='en'?"Size unchanged":'Dimensione invariata'):(diff>0?(document.documentElement.lang==='en'?"Reduction: ":'Riduzione: '):(document.documentElement.lang==='en'?"Increase: ":'Aumento: '))+pct.toFixed(1)+'% · '+fmt(Math.abs(diff));
    comparison.dataset.delta=String(diff);comparison.dataset.originalBytes=String(d.original.size);comparison.append(before,after);card.append(comparison);
   }
   const actions=make('div','wi-result-actions');a.before(card);actions.append(a);
   if(can(d.blob)){const b=make('button','secondary wi-view-result',(document.documentElement.lang==='en'?"Open preview":'Apri anteprima'));b.type='button';b.onclick=()=>open(d,b);actions.append(b)}
   card.append(actions);
  });
  new MutationObserver(()=>{if(active&&!active.link.isConnected)dismiss()}).observe(out,{childList:true,subtree:true});
 }
 addEventListener('pagehide',dismiss);
})();

/* Filter the existing tool cards; no remote index, no hidden additional services. */
(()=>{
 const route=(document.body.dataset.route||'').replace(/\/$/,'');
 if(!['strumenti','en/tools'].includes(route))return;
 const en=document.documentElement.lang==='en',main=document.querySelector('main');
 const cards=[...main.querySelectorAll('a.toolcard,a.wi-extra-card')];if(!cards.length)return;
 const lang=en?{label:'Find a tool',placeholder:'PDF, images, QR…',all:'All tools',pdf:'PDF and documents',image:'Images',other:'Other tools',clear:'Clear filters',none:'No matching tools',count:n=>n+' tools found'}:{label:'Trova uno strumento',placeholder:'PDF, immagini, QR…',all:'Tutti gli strumenti',pdf:'PDF e documenti',image:'Immagini',other:'Altri strumenti',clear:'Azzera filtri',none:'Nessuno strumento corrispondente',count:n=>n+' strumenti trovati'};
 const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el};
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const aliases={unire:'unisci combina merge',dividere:'dividi estrai split',ridurre:'comprimi ottimizza ridimensiona',foto:'immagini image fotografico',scansione:'ocr scanner',password:'password sicurezza',firmare:'firma signature'};
 const entries=cards.map(a=>{const url=new URL(a.href),op=url.searchParams.get('op')||'',path=url.pathname,txt=norm(a.textContent+' '+op);let cat='other';if(/^(pdf|opt|firma|confronta|etichette|moduli|visivo|metadati|pulizia|pdf-img-opt|unisci|dividi|comprimi|pdf-immagini|oscura|ocr)$/.test(op)||/\/foto-pdf\/$/.test(path))cat='pdf';else if(/^(foto|tiff|heic|heic-multi|heic-batch|converti)$/.test(op)||/\/(image|foto)\/$/.test(path))cat='image';return {a,txt,cat}});
 const panel=make('section','wi-tool-catalog-filter');panel.setAttribute('aria-label',lang.label);
 const label=make('label','',lang.label),input=make('input');input.type='search';input.placeholder=lang.placeholder;input.maxLength=160;label.append(input);
 const buttons=make('div','wi-tool-filter-buttons');buttons.setAttribute('role','group');buttons.setAttribute('aria-label',en?'Tool categories':'Categorie strumenti');
 const status=make('p','wi-tool-filter-count');status.setAttribute('role','status');
 const reset=make('button','secondary wi-tool-filter-clear',lang.clear);reset.type='button';
 let category='all';const controls=[];
 for(const key of ['all','pdf','image','other']){
  const b=make('button','',lang[key]);b.type='button';b.dataset.toolCategory=key;b.onclick=()=>{category=key;apply()};buttons.append(b);controls.push(b);
 }
 const sections=[...new Set(cards.map(a=>a.closest('section')).filter(Boolean))];
 function apply(){
  const terms=norm(input.value).match(/[a-z0-9]+/g)||[];let found=0;
  for(const e of entries){const words=new Set(e.txt.match(/[a-z0-9]+/g)||[]);const hit=(category==='all'||category===e.cat)&&terms.every(t=>e.txt.includes(t)||(aliases[t]||'').split(' ').some(k=>k&&words.has(k)));e.a.hidden=!hit;if(hit)found++}
  for(const s of sections)s.hidden=!cards.some(a=>s.contains(a)&&!a.hidden);
  for(const b of controls)b.setAttribute('aria-pressed',String(b.dataset.toolCategory===category));
  status.textContent=found?lang.count(found):lang.none;reset.hidden=category==='all'&&!input.value;
 }
 input.addEventListener('input',apply);reset.onclick=()=>{category='all';input.value='';apply();input.focus()};
 panel.append(label,buttons,status,reset);main.querySelector('.intro')?.after(panel);apply();
})();
