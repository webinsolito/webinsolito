(() => {
 const en=document.documentElement.lang==='en', t=(a,b)=>en?b:a;
 const read=(k)=>{try{return JSON.parse(localStorage.getItem(k)||'[]').filter(x=>typeof x==='string')}catch{return[]}};
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const favKey='wi-guide-favorites-v1',recentKey='wi-guide-recent-v1',href=location.pathname;
 const save=document.querySelector('[data-guide-save]');
 if(save){save.hidden=false;const paint=()=>{const yes=read(favKey).includes(href);save.textContent=yes?t('Rimuovi dai preferiti','Remove favorite'):t('Salva nei preferiti','Save favorite');save.setAttribute('aria-pressed',String(yes))};paint();save.onclick=()=>{const f=read(favKey);if(write(favKey,f.includes(href)?f.filter(x=>x!==href):[href,...f]))paint();else save.textContent=t('Memoria locale non disponibile','Local storage unavailable')};write(recentKey,[href,...read(recentKey).filter(x=>x!==href)].slice(0,40));}
 const data=document.getElementById('wi-editorial-index');if(!data)return;
 const {records,categories}=JSON.parse(data.textContent),map=new Map(records.map(x=>[x.href,x]));
 const cards=[...document.querySelectorAll('a[data-editorial-card]')].filter(a=>map.has(a.getAttribute('href')));
 if(!cards.length)return;const grid=cards[0].parentElement;
 const old=document.getElementById('guide-topics'),oldForm=document.getElementById('guide-search');if(old)old.hidden=true;if(oldForm)oldForm.hidden=true;
 const ui=document.createElement('section');ui.className='wi-editorial-controls';ui.setAttribute('aria-label',t('Filtra le guide','Filter guides'));
 const mk=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e};
 const field=mk('input');field.type='search';field.placeholder=t('Es. Wi-Fi lento, backup, WhatsApp…','e.g. slow Wi-Fi, backup, WhatsApp…');field.setAttribute('aria-label',t('Cerca nelle guide','Search guides'));
 const select=(name,opts)=>{const l=mk('label',name),s=mk('select');s.setAttribute('aria-label',name);for(const [v,label] of opts){const o=mk('option',label);o.value=v;s.append(o)}l.append(s);return [l,s]};
 const [cl,cat]=select(t('Categoria','Category'),[['',t('Tutte','All')],...Object.entries(categories)]);
 const [dl,dev]=select(t('Dispositivo o sistema','Device or system'),[['',t('Tutti','All')],['windows','Windows'],['ios','iPhone / iPad'],['android','Android'],['mac','Mac'],['linux','Linux'],['web','Web'],['network',t('Reti','Networks')]]);
 const [ll,level]=select(t('Difficoltà','Difficulty'),[['',t('Tutte','All')],['basic',t('Base','Beginner')],['intermediate',t('Intermedio','Intermediate')],['advanced',t('Avanzato','Advanced')]]);
 const row=mk('div');row.className='wi-editorial-filters';row.append(cl,dl,ll);
 const actions=mk('div');actions.className='wi-editorial-actions';let mode='all';
 const buttons=[['all',t('Tutte le guide','All guides')],['fav',t('Preferite','Favorites')],['recent',t('Consultate di recente','Recently viewed')]].map(([m,label])=>{const b=mk('button',label);b.type='button';b.onclick=()=>{mode=m;render()};b.dataset.mode=m;actions.append(b);return b});
 const reset=mk('button',t('Azzera filtri','Reset filters'));reset.type='button';reset.onclick=()=>{field.value=cat.value=dev.value=level.value='';mode='all';render()};actions.append(reset);
 const status=mk('p');status.setAttribute('role','status');ui.append(field,row,actions,status);grid.before(ui);
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const synonyms={wifi:'wi fi wireless rete',password:'credenziali accesso',hackerato:'compromesso rubato',memoria:'spazio archiviazione ram',foto:'immagini fotografie',lento:'lenta rallentamento prestazioni',internet:'connessione rete',backup:'copia ripristino',truffa:'frode phishing falso',telefono:'smartphone cellulare',pc:'computer windows'};
 const stop=new Set('come cosa fare per il lo la un una di da con su e a non mi si in the to how do my a is'.split(' '));
 let bodies={},pending=null,loaded=false;
 const load=()=>pending??=(fetch('/assets/guide-text-'+(en?'en':'it')+'.json').then(r=>{if(!r.ok)throw Error('index');return r.json()}).then(x=>{bodies=Object.fromEntries(Object.entries(x).map(([k,v])=>[k,norm(v)]));loaded=true;render()}).catch(()=>{pending=null;render(true)}));
 const legacy={telefono:['phone','social'],truffe:['fraud'],account:['accounts'],computer:['windows','hardware','backup','network','ai']};
 let legacyCats=legacy[location.hash.replace('#argomento-','')]||null;
 if(legacyCats?.length===1)cat.value=legacyCats[0];
 function render(failed=false){
  const q=norm(field.value),words=q.split(' ').filter(x=>x&&!stop.has(x)),f=read(favKey),recent=read(recentKey);
  const scored=cards.map(a=>{const r=map.get(a.getAttribute('href'));const h=norm(r.title),d=norm(r.desc+' '+(categories[r.cat]||'')),b=bodies[r.href]||'';let score=0,matched=0;
   for(const w of words){const variants=[w,...(synonyms[w]||'').split(' ').filter(Boolean)];const hit=variants.some(x=>h.includes(x))?9:variants.some(x=>d.includes(x))?5:variants.some(x=>b.includes(x))?1:0;if(hit){matched++;score+=hit}}
   if(q&&h.includes(q))score+=15;
   const ok=(!cat.value||r.cat===cat.value)&&(!legacyCats||legacyCats.includes(r.cat))&&(!dev.value||r.devices.includes(dev.value))&&(!level.value||r.level===level.value)&&(mode==='all'||(mode==='fav'?f:recent).includes(r.href))&&(!words.length||matched>=Math.max(1,Math.ceil(words.length*.6)));
   return {a,r,score,ok}
  });const hits=scored.filter(x=>x.ok).sort((a,b)=>mode==='recent'&&!q?recent.indexOf(a.r.href)-recent.indexOf(b.r.href):b.score-a.score);
  for(const x of scored)x.a.hidden=!x.ok;for(const x of hits)grid.append(x.a);
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  status.textContent=hits.length+t(' guide trovate',' guides found')+(q&&!loaded?(failed?t(' · ricerca nei titoli disponibile',' · title search available'):t(' · caricamento ricerca nei testi…',' · loading full-text search…')):'');
 }
 for(const s of [cat,dev,level])s.onchange=()=>{legacyCats=null;render()};
 field.oninput=()=>{legacyCats=null;if(field.value.trim()&&!loaded)load();render()};
 window.addEventListener('hashchange',()=>{legacyCats=legacy[location.hash.replace('#argomento-','')]||null;cat.value=legacyCats?.length===1?legacyCats[0]:'';render()});
 reset.addEventListener('click',()=>{legacyCats=null;render()});
 render();
})();