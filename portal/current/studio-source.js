import {normalizeCorners,sampleRGB,detectDocumentCorners,correctDocumentTone,reviewDocumentGlare} from './photo-geometry.mjs';

import {PDFDocument,degrees,StandardFonts,rgb} from 'pdf-lib';
import {PDFName,PDFRawStream,PDFRef,PDFDict,PDFArray} from 'pdf-lib';
import {zipSync,Zip,ZipPassThrough} from 'fflate';
const $=s=>document.querySelector(s),f=$('#studio'),op=$('#studio-op'),fields=$('#studio-fields'),out=$('#studio-result'),status=$('#studio-status'),run=$('#studio-run');
const descriptions={"pdf":"Anteprime, riordino, rotazione, eliminazione e salvataggio senza rasterizzazione.","opt":"Riscrittura con object stream e compressione senza perdita dei flussi di pagina non compressi, mantenendo testo e contenuti. Il peso può non diminuire. I PDF con possibili firme digitali vengono restituiti senza modifiche.","firma":"Aggiungi testo e una firma grafica a una pagina. Non è una firma digitale certificata.","confronta":"Confronto del testo estratto, non delle immagini.","etichette":"Crea PDF A4 con etichette personalizzate e misure in millimetri.","foto":"Ritaglia con quattro angoli, correggi prospettiva e contrasto, esporta JPEG senza metadati.","tiff":"Converti TIFF in PNG; per più pagine scarica uno ZIP.","moduli":"Compila i campi AcroForm esistenti senza rasterizzare.","visivo":"Confronta le pagine alla stessa scala fisica, anche se hanno dimensioni diverse. Esporta immagini e rapporto CSV delle differenze.","metadati":"Ricostruisci il PDF come immagini, senza metadati, allegati o testo originale.","pulizia":"Rimuovi metadati standard e XMP mantenendo il testo. Non elimina dati nascosti nelle pagine.","heic":"Converti la prima immagine HEIC/HEIF in JPEG o PNG, con motore locale verificato.","heic-multi":"Converti più immagini HEIC in JPEG, modalità sperimentale.","heic-batch":"Converti l’immagine principale di più file HEIC/HEIF in sequenza. Scarica un archivio ZIP JPEG o PNG, senza inviare i file.","pdf-img-opt":"Riduci le immagini JPEG incorporate senza rasterizzare testo e grafica vettoriale. Le immagini speciali e i PDF con possibili firme digitali non vengono modificati."};let resources=[],busy=false,activePdf=null,epoch=0;
function progress(state,label,done,total){f.dispatchEvent(new CustomEvent('wi-progress',{detail:{state,label,done,total}}))}
function note(s){status.textContent=s}
function clean(){epoch++;for(const u of resources)URL.revokeObjectURL(u);resources=[];if(activePdf){activePdf.destroy().catch(()=>{});activePdf=null}for(const c of out.querySelectorAll('canvas'))c.width=c.height=1;out.replaceChildren();note('')}
function el(tag,txt){let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e}
function button(txt,action){let b=el('button',txt);b.type='button';b.onclick=action;return b}
function download(blob,name,original=null){const a=el('a', 'Scarica '+name),u=URL.createObjectURL(blob);resources.push(u);a.href=u;a.download=name;a.className='wi-download';out.append(a);f.dispatchEvent(new CustomEvent('wi-export',{detail:{link:a,blob,original}}));return a}
const file=(id='file',accept='application/pdf')=>'<label>File<input id="'+id+'" type="file" accept="'+accept+'" required></label>';
const num=(id,label,min,max,val)=>'<label>'+label+'<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" value="'+val+'" required></label>';
function setup(){clean();$('#studio-desc').textContent=descriptions[op.value];let s='';switch(op.value){case 'pdf':case 'opt':case 'moduli':case 'metadati':case 'pulizia':s=file();break;case 'heic':s=file('file','.heic,.heif,image/heic,image/heif')+'<label>Formato<select id="heic-format"><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select></label>';break;case 'heic-multi':s=file('file','.heic,.heif,image/heic,image/heif');break;case 'heic-batch':s='<label>File HEIC/HEIF (massimo 20)<input id="file" type="file" multiple accept=".heic,.heif,image/heic,image/heif" required></label><label>Formato<select id="batch-format"><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select></label>'+num('batch-quality','Qualità JPEG (%)',40,95,85)+num('batch-size','Lato massimo (pixel)',600,4096,2400);break;case 'pdf-img-opt':s=file()+num('jpeg-quality','Qualità JPEG (%)',40,95,78)+num('jpeg-limit','Lato massimo immagini (pixel)',600,4096,1800);break;case 'visivo':s=file('file')+file('second')+'<label>Risoluzione confronto<select id="diff-resolution"><option value="900">Standard (900 px)</option><option value="1500">Alta (1500 px)</option><option value="2200">Massima (2200 px)</option></select></label>'+num('diff-threshold','Tolleranza colore (0–255)',0,255,24);break;case 'firma':s=file()+num('page','Pagina',1,30,1)+'<label>Testo da aggiungere<input id="stamp-text" maxlength="160" placeholder="Nome, luogo, data…"></label>'+num('x','Posizione X dal bordo sinistro (%)',0,95,10)+num('y','Posizione dal bordo superiore (%)',0,95,75);break;case 'confronta':s=file('file')+file('second');break;case 'etichette':s='<label>Testo etichetta<textarea id="label-text" rows="4" maxlength="160" required></textarea></label>'+num('lw','Larghezza mm',25,190,70)+num('lh','Altezza mm',15,270,35)+num('count','Numero etichette',1,200,12)+'<details><summary>Calibrazione e foglio già utilizzato</summary>'+num('label-left','Margini laterali mm',0,50,10)+num('label-top','Margini superiore e inferiore mm',0,50,10)+num('label-gapx','Distanza orizzontale mm',0,20,0)+num('label-gapy','Distanza verticale mm',0,20,0)+num('label-dx','Correzione orizzontale mm',-10,10,0)+num('label-dy','Correzione verticale mm (positiva verso il basso)',-10,10,0)+num('label-start','Prima posizione libera',1,200,1)+'<p>Posizioni numerate da sinistra a destra, dall’alto in basso. Stampa al 100%, senza adattare. Misura lo scostamento su un foglio di prova.</p></details>';break;case 'foto':s=file('file','image/*,.heic,.heif')+'<label><input id="contrast" type="checkbox" checked> Migliora contrasto</label><label><input id="shadow" type="checkbox"> Attenua ombre (documenti chiari, protezione testo e colori)</label><label><input id="glare" type="checkbox"> Attenua riflessi locali (sperimentale)</label><p>Seleziona i quattro angoli del documento in qualsiasi ordine; saranno riordinati automaticamente.</p>';break;case 'tiff':s=file('file','.tif,.tiff,image/tiff');break}fields.innerHTML=s;if(op.value==='etichette')labelModels()}
// Conservatively avoid rewriting PDFs with signature-related structures.
function hasSignatureMarkers(d){
  const key=PDFName.of;
  if(d.catalog.has(key('Perms')))return true;
  const stack=d.context.enumerateIndirectObjects().map(([,obj])=>obj),seen=new Set();
  while(stack.length){
    let obj=stack.pop();
    if(obj instanceof PDFRawStream)obj=obj.dict;
    if(!(obj instanceof PDFDict)&&!(obj instanceof PDFArray))continue;
    if(seen.has(obj))continue;seen.add(obj);
    if(obj instanceof PDFArray){for(const v of obj.asArray())stack.push(v);continue}
    if(String(obj.get(key('Type')))==='/Sig'||String(obj.get(key('FT')))==='/Sig'||obj.has(key('ByteRange')))return true;
    for(const [,v] of obj.entries())stack.push(v);
  }
  return false;
}
function originalPDF(file,reason){download(file,'originale-non-modificato.pdf',file);note(reason+' Restituito il file originale.')}
function compressPageStreamsLossless(d){
  const key=PDFName.of,ctx=d.context,refs=new Map();
  // Only actual page content streams; never touch images, attachments or special stream dictionaries.
  for(const p of d.getPages()){
    const raw=p.node.get(key('Contents'));
    if(!raw)continue;
    const value=raw instanceof PDFRef?ctx.lookup(raw):raw;
    if(value instanceof PDFArray){for(const r of value.asArray())if(r instanceof PDFRef)refs.set(String(r),r)}
    else if(raw instanceof PDFRef&&value instanceof PDFRawStream)refs.set(String(raw),raw);
  }
  let changed=0,saved=0,budget=0;
  for(const ref of refs.values()){
    const obj=ctx.lookup(ref);
    if(!(obj instanceof PDFRawStream)||obj.dict.keys().some(k=>String(k)!=='/Length'))continue;
    const bytes=obj.getContents();
    if(bytes.length<128||bytes.length>8*1024*1024||budget+bytes.length>32*1024*1024)continue;
    budget+=bytes.length;
    const replacement=ctx.flateStream(bytes);
    // Compare actual encoded bytes and allow room for the new filter dictionary.
    const delta=bytes.length-replacement.getContents().length;
    if(delta<=64)continue;
    ctx.assign(ref,replacement);changed++;saved+=delta;
  }
  return {changed,saved};
}
async function optimizeStructure(file){
  const d=await doc(file);
  if(hasSignatureMarkers(d)){originalPDF(file,'Possibile firma digitale o certificazione: nessuna modifica.');return}
  const r=compressPageStreamsLossless(d);
  const b=await d.save({useObjectStreams:true});
  if(b.length>=file.size){originalPDF(file,'Nessuna riduzione finale.');return}
  download(new Blob([b],{type:'application/pdf'}),'ottimizzato.pdf',file);
  note(r.changed+' flussi di pagina compressi senza perdita. Originale '+file.size+' byte; risultato '+b.length+' byte. Testo e vettori conservati.');
}
function selected(id='file'){const x=$('#'+id).files[0];if(!x||x.size>50*1024*1024)throw Error('File mancante o oltre 50 MB.');return x}
async function doc(file){const d=await PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});if(d.getPageCount()>30)throw Error('Massimo 30 pagine.');return d}
async function view(file,limit=30){const p=await import('/assets/vendor/pdf.mjs');p.GlobalWorkerOptions.workerSrc='/assets/vendor/pdf.worker.mjs';const d=await p.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,cMapUrl:'/assets/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/vendor/standard_fonts/',wasmUrl:'/assets/vendor/wasm/'}).promise;if(d.numPages>limit){await d.destroy();throw Error('Massimo '+limit+' pagine.')}return d}
async function render(d,n,max=260){const p=await d.getPage(n),v=p.getViewport({scale:1}),vp=p.getViewport({scale:max/Math.max(v.width,v.height)}),c=el('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);await p.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:vp,background:'#fff'}).promise;return c}
async function save(d,name){return download(new Blob([await d.save({useObjectStreams:true})],{type:'application/pdf'}),name)}
async function edit(file){const d=await doc(file),v=await view(file);activePdf=v;let rows=[],drag=-1;const grid=el('div');grid.className='wi-page-grid';const exportBtn=button('Esporta PDF modificato',async()=>{if(busy)return;busy=true;exportBtn.disabled=run.disabled=op.disabled=true;progress('running','Esportazione PDF');try{if(!rows.length)throw Error('Mantieni almeno una pagina.');const result=await PDFDocument.create();let count=0;for(const r of rows){const p=(await result.copyPages(d,[r.i]))[0];p.setRotation(degrees((p.getRotation().angle+r.rot+360)%360));result.addPage(p);progress('running','Pagine esportate',++count,rows.length)}await save(result,'modificato.pdf');progress('done');note('Esportate '+rows.length+' pagine.')}catch(e){progress('error');note(e.message)}finally{busy=false;exportBtn.disabled=run.disabled=op.disabled=false}});out.append(grid,exportBtn);
for(let i=0;i<d.getPageCount();i++){note('Anteprima '+(i+1)+' / '+d.getPageCount());rows.push({i,rot:0,c:await render(v,i+1)});progress('running','Anteprime generate',i+1,d.getPageCount())}
function paint(){grid.replaceChildren();rows.forEach((r,j)=>{const a=el('article');a.className='wi-page-tile';a.draggable=true;a.ondragstart=e=>{drag=j;e.dataTransfer.setData('text/plain',String(j));e.dataTransfer.effectAllowed='move';};a.ondragover=e=>{if(drag<0)return;e.preventDefault();e.dataTransfer.dropEffect='move';a.dataset.dragOver='true'};a.ondragleave=e=>{if(!a.contains(e.relatedTarget))delete a.dataset.dragOver};a.ondrop=e=>{if(drag<0)return;e.preventDefault();delete a.dataset.dragOver;if(drag<rows.length&&drag!==j){const item=rows.splice(drag,1)[0];rows.splice(j,0,item);drag=-1;paint()}};a.ondragend=()=>{drag=-1;for(const tile of grid.querySelectorAll('[data-drag-over]'))delete tile.dataset.dragOver};const title=el('strong','Pagina '+(r.i+1));title.className='wi-page-drag-handle';title.draggable=true;title.title='Trascina per riordinare; usa le frecce da tastiera';const thumb=el('div');thumb.className='wi-page-thumb';r.c.style.transform='rotate('+r.rot+'deg)';thumb.append(r.c);const controls=el('div');controls.className='wi-lab-actions';const up=button('←',()=>{if(j>0){[rows[j-1],rows[j]]=[rows[j],rows[j-1]];paint()}});up.disabled=j===0;up.setAttribute('aria-label','Sposta pagina '+(r.i+1)+' indietro');const down=button('→',()=>{if(j<rows.length-1){[rows[j+1],rows[j]]=[rows[j],rows[j+1]];paint()}});down.disabled=j===rows.length-1;down.setAttribute('aria-label','Sposta pagina '+(r.i+1)+' avanti');const rotate=button('Ruota',()=>{r.rot=(r.rot+90)%360;paint()});const del=button('Elimina',()=>{rows.splice(j,1);paint()});del.disabled=rows.length===1;controls.append(up,down,rotate,del);a.append(title,thumb,controls);grid.append(a)})}paint();note('Anteprime pronte. Modifica ordine e orientamento.')}
async function signature(file){const d=await doc(file),i=Number($('#page').value)-1;if(i<0||i>=d.getPageCount())throw Error('Pagina inesistente.');const v=await view(file);activePdf=v;const preview=await render(v,i+1,720);preview.className='wi-qr-preview';const canvas=el('canvas');canvas.width=640;canvas.height=180;canvas.className='wi-signature';canvas.setAttribute('aria-label','Disegna la firma');const ctx=canvas.getContext('2d');ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.lineCap='round';let drawing=false,ink=false,last=null,pointer=null;const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]};canvas.onpointerdown=e=>{if(drawing||!e.isPrimary||(e.pointerType==='touch'&&e.width>35))return;drawing=true;pointer=e.pointerId;canvas.setPointerCapture(e.pointerId);last=pos(e)};canvas.onpointermove=e=>{if(drawing&&e.pointerId===pointer){for(const v of (e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])){const p=pos(v);ctx.lineWidth=v.pointerType==='pen'?Math.max(1,Math.min(7,1+6*v.pressure)):4;ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...p);ctx.stroke();last=p;ink=true}}};canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===pointer){drawing=false;pointer=null;last=null}};out.append(preview,el('p','Disegna una firma grafica (facoltativa).'),canvas,button('Cancella firma',()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ink=false}));
const btn=button('Esporta documento compilato',async()=>{if(busy)return;busy=true;btn.disabled=run.disabled=op.disabled=true;progress('running','Esportazione documento');try{const p=d.getPage(i),{width:w,height:h}=p.getSize();const x=w*Number($('#x').value)/100,y=h*(1-Number($('#y').value)/100),txt=$('#stamp-text').value.trim();if(!txt&&!ink)throw Error('Inserisci testo o firma.');const font=await d.embedFont(StandardFonts.Helvetica);if(txt)p.drawText(txt,{x,y:Math.max(3,y-14),size:11,font,maxWidth:Math.max(10,w-x-4),lineHeight:13,color:rgb(.05,.05,.05)});if(ink){const im=await d.embedPng(await (await canvasBlob(canvas,'image/png')).arrayBuffer());const sw=Math.min(170,w-x-3),sh=sw*180/640;p.drawImage(im,{x,y:Math.max(0,y-sh-20),width:sw,height:sh})}await save(d,'compilato.pdf');progress('done');note('Firma grafica e testo aggiunti. Verifica il risultato.');btn.disabled=true}catch(e){progress('error');note(e.message)}finally{busy=false;run.disabled=op.disabled=false;btn.disabled=false}});out.append(btn);note('Anteprima pronta. La posizione è espressa in percentuale.')}
function canvasBlob(c,type='image/jpeg',q=.92){return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Esportazione non riuscita.')),type,q))}
async function textOf(file){const d=await view(file);try{const a=[];for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i);a.push((await p.getTextContent()).items.map(x=>x.str||'').join(' '))}return a}finally{await d.destroy()}}
async function compare(a,b){const x=await textOf(a),y=await textOf(b),lines=[];for(let i=0;i<Math.max(x.length,y.length);i++){const aa=x[i]??'',bb=y[i]??'';lines.push('Pagina '+(i+1)+': '+(aa===bb?(aa.trim()?'testo identico':'nessun testo estraibile in entrambi'):'testo differente'));if(aa!==bb)lines.push('A: '+aa.slice(0,4000),'B: '+bb.slice(0,4000))}const t=el('textarea');t.rows=14;t.readOnly=true;t.value=lines.join('\n');out.append(t);download(new Blob([t.value],{type:'text/plain;charset=utf-8'}),'confronto.txt');note('Confronto del testo estratto completato. Non verifica grafica, scansioni o firme.')}
async function labels(){
const mm=72/25.4,read=k=>Number($('#'+k).value),W=read('lw'),H=read('lh'),n=read('count'),left=read('label-left'),top=read('label-top'),gx=read('label-gapx'),gy=read('label-gapy'),dx=read('label-dx'),dy=read('label-dy'),start=read('label-start');
for(const [v,min,max] of [[W,25,190],[H,15,270],[n,1,200],[left,0,50],[top,0,50],[gx,0,20],[gy,0,20],[dx,-10,10],[dy,-10,10],[start,1,200]])if(!Number.isInteger(v)||v<min||v>max)throw Error('Parametri di calibrazione non validi.');
const cols=Math.floor((210-2*left+gx)/(W+gx)),rows=Math.floor((297-2*top+gy)/(H+gy)),capacity=cols*rows;
if(cols<1||rows<1)throw Error('Etichette troppo grandi per i margini selezionati.');
if(start>capacity)throw Error('Prima posizione libera oltre le '+capacity+' posizioni del foglio.');
if(left+dx<0||top+dy<0||left+dx+(cols-1)*(W+gx)+W>210||top+dy+(rows-1)*(H+gy)+H>297)throw Error('La correzione sposta le etichette fuori dal foglio A4.');
const txt=$('#label-text').value.trim(),d=await PDFDocument.create(),font=await d.embedFont(StandardFonts.Helvetica),pw=210*mm,ph=297*mm,w=W*mm,h=H*mm;
let page;for(let i=0;i<n;i++){const j=(start-1+i)%capacity;if(i===0||j===0)page=d.addPage([pw,ph]);const x=(left+dx+(j%cols)*(W+gx))*mm,y=ph-(top+dy+Math.floor(j/cols)*(H+gy)+H)*mm;page.drawRectangle({x,y,width:w,height:h,borderColor:rgb(.7,.7,.7),borderWidth:.4});let yy=y+h-12;for(const line of txt.split('\n')){let buf='';for(const word of line.split(' ')){if(font.widthOfTextAtSize(buf+' '+word,10)>w-10&&buf){if(yy<y+3)throw Error('Testo troppo lungo per le dimensioni.');page.drawText(buf,{x:x+5,y:yy,size:10,font});yy-=12;buf=word}else buf+=(buf?' ':'')+word}if(font.widthOfTextAtSize(buf,10)>w-10||yy<y+3)throw Error('Testo troppo lungo per le dimensioni.');page.drawText(buf,{x:x+5,y:yy,size:10,font});yy-=12}}const bytes=await d.save({useObjectStreams:true}),pages=d.getPageCount();
const v=await view(new File([bytes],'etichette.pdf',{type:'application/pdf'}),200);
activePdf=v;
const session=epoch,frame=el('div'),select=el('select'),caption=el('p'),label=el('label','Pagina da visualizzare');
select.setAttribute('aria-label','Pagina anteprima etichette');
for(let i=1;i<=pages;i++)select.append(new Option('Pagina '+i+' di '+pages,String(i)));
label.append(select);caption.setAttribute('role','status');
const back=button('Pagina precedente',()=>{select.value=String(Number(select.value)-1);void show()}),next=button('Pagina successiva',()=>{select.value=String(Number(select.value)+1);void show()});
const controls=el('div');controls.className='wi-lab-actions';controls.append(back,next);
let token=0;
function buttons(loading=false){const i=Number(select.value);back.disabled=loading||i<=1;next.disabled=loading||i>=pages}
async function show(){
  const id=++token,i=Number(select.value);
  if(!Number.isInteger(i)||i<1||i>pages)return;
  buttons(true);caption.textContent='Caricamento pagina '+i+'…';
  let preview;
  try{
    preview=await render(v,i,640);
    if(epoch!==session||id!==token){preview.width=preview.height=1;return}
    preview.className='wi-qr-preview';
    preview.setAttribute('aria-label',i===1?'Anteprima di stampa prima pagina':'Anteprima di stampa pagina '+i);
    for(const c of frame.querySelectorAll('canvas'))c.width=c.height=1;
    frame.replaceChildren(preview);caption.textContent='Pagina '+i+' di '+pages;
  }catch(e){if(epoch===session&&id===token)caption.textContent='Anteprima non disponibile: '+e.message}
  finally{if(epoch===session&&id===token)buttons()}
}
select.onchange=()=>void show();
out.append(label,controls,caption,frame);
await show();download(new Blob([bytes],{type:'application/pdf'}),'etichette.pdf');note(n+' etichette su '+pages+' pagine; '+capacity+' posizioni per foglio. Stampa al 100%, senza adattare.')}
function solve(a,b){a=a.map((r,i)=>[...r,b[i]]);for(let i=0;i<8;i++){let p=i;for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;[a[i],a[p]]=[a[p],a[i]];const q=a[i][i];if(Math.abs(q)<1e-8)throw Error('Angoli non validi.');for(let k=i;k<=8;k++)a[i][k]/=q;for(let j=0;j<8;j++)if(j!==i){const r=a[j][i];for(let k=i;k<=8;k++)a[j][k]-=r*a[i][k]}}return a.map(r=>r[8])}
function rectify(c,points,enhance,shadow=false,glare=false){points=normalizeCorners(points,c.width,c.height);let a=[],b=[];const corners=[[0,0],[1,0],[1,1],[0,1]];for(let i=0;i<4;i++){const [x,y]=corners[i],[u,v]=points[i];a.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);b.push(u,v)}const t=solve(a,b),dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);let w=Math.max(dist(points[0],points[1]),dist(points[3],points[2])),h=Math.max(dist(points[0],points[3]),dist(points[1],points[2]));if(w<20||h<20)throw Error('Area troppo piccola.');const s=Math.min(1,1800/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);const dest=el('canvas');dest.width=w;dest.height=h;const ctx=dest.getContext('2d'),src=c.getContext('2d').getImageData(0,0,c.width,c.height).data,img=ctx.createImageData(w,h),d=img.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const xx=x/Math.max(1,w-1),yy=y/Math.max(1,h-1),z=t[6]*xx+t[7]*yy+1;if(Math.abs(z)<1e-8)throw Error('Prospettiva non valida.');const u=(t[0]*xx+t[1]*yy+t[2])/z,v=(t[3]*xx+t[4]*yy+t[5])/z,di=(y*w+x)*4;sampleRGB(src,c.width,c.height,u,v,d,di)}const review=reviewDocumentGlare(d,w,h,{attenuate:glare});const tone=correctDocumentTone(d,w,h,{shadow,contrast:enhance});ctx.putImageData(img,0,0);dest.dataset.glareStatus=review.status;dest.dataset.glareTiles=String(review.suspectTiles);dest.dataset.glareClipped=String(review.clippedTiles);dest.dataset.glarePixels=String(review.attenuatedPixels);dest.dataset.shadowApplied=String(tone.shadowApplied);dest.dataset.contrastApplied=String(tone.contrastApplied);return dest}
async function photo(file){const im=await imageBitmapLocal(file);let c=el('canvas');try{const s=Math.min(1,2000/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height)}finally{im.close()}const preview=el('canvas');preview.width=c.width;preview.height=c.height;preview.className='wi-redaction-canvas';let pts=[];const ctx=preview.getContext('2d');function paint(){ctx.drawImage(c,0,0);ctx.fillStyle='#ff3030';ctx.font='24px sans-serif';for(let i=0;i<pts.length;i++){ctx.beginPath();ctx.arc(...pts[i],8,0,Math.PI*2);ctx.fill();ctx.fillText(String(i+1),pts[i][0]+12,pts[i][1]+12)}}paint();preview.onclick=e=>{if(pts.length===4)return;const r=preview.getBoundingClientRect();pts.push([Math.max(0,Math.min(c.width-1,(e.clientX-r.left)*c.width/r.width)),Math.max(0,Math.min(c.height-1,(e.clientY-r.top)*c.height/r.height))]);if(pts.length===4){try{pts=normalizeCorners(pts,c.width,c.height)}catch(err){pts.pop();paint();note(err.message+' Seleziona un altro angolo.');return}}paint();note(pts.length+' / 4 angoli')};out.append(preview,button('Azzera angoli',()=>{pts=[];paint()}),button('Rileva bordi',()=>{const found=detectEdges(c);if(!found){note('Bordi non riconosciuti: seleziona manualmente.');return}try{pts=normalizeCorners(found,c.width,c.height)}catch{note('Bordi non validi: seleziona manualmente.');return}paint();note('Quattro angoli proposti: verifica prima di esportare.')}),button('Usa immagine intera',()=>{pts=[[0,0],[c.width-1,0],[c.width-1,c.height-1],[0,c.height-1]];paint()}),button('Correggi e scarica',async()=>{if(busy)return;if(pts.length!==4){note('Seleziona quattro angoli.');return}busy=true;run.disabled=op.disabled=true;const token=epoch,contrast=$('#contrast').checked,shadow=$('#shadow')?.checked,glare=$('#glare')?.checked,corners=pts.map(p=>[...p]);progress('running','Correzione fotografica',0,2);try{
 const z=rectify(c,corners,contrast,shadow,glare);progress('running','Correzione fotografica',1,2);
 const jpg=await canvasBlob(z);if(token!==epoch){z.width=z.height=1;return}
 for(const old of out.querySelectorAll('canvas[data-photo-result]')){old.width=old.height=1;old.remove()}
 for(const old of out.querySelectorAll('.wi-result-card')){
  const url=old.querySelector('a.wi-download')?.href;if(url){URL.revokeObjectURL(url);resources=resources.filter(u=>u!==url)}old.remove();
 }
 for(const old of out.querySelectorAll('[data-photo-review]'))old.remove();
 z.dataset.photoResult='true';z.className='wi-qr-preview';out.append(z);const review=el('div');review.dataset.photoReview='true';review.setAttribute('role','status');review.className='wi-note';
 const head=el('strong','Controllo fotografico');const detail=el('p');
 const states={clear:'Nessun riflesso localizzato rilevato dal controllo. Verifica comunque il documento.',uncertain:'Analisi non conclusiva: verifica manualmente illuminazione e riflessi.',suspected:'Possibili riflessi localizzati: verifica il contenuto o prova l’attenuazione.',attenuated:'Riflessi locali attenuati. Confronta il risultato con l’originale.',clipped:'Possibili zone sovraesposte: alcuni dettagli potrebbero essere persi. Ripeti la foto senza riflessi; il programma non ricostruisce testo mancante.'};
 detail.textContent=states[z.dataset.glareStatus];review.append(head,detail);out.append(review);download(jpg,'documento-corretto.jpg',file);progress('running','Correzione fotografica',2,2);progress('done');note('Immagine ricostruita, metadati originali rimossi.'+(shadow?(z.dataset.shadowApplied==='true'?' Ombre attenuate.':' Correzione ombre non necessaria o non adatta a questa immagine.'):''));
 }catch(e){progress('error');note(e.message)}finally{busy=false;run.disabled=op.disabled=false}}));note('Seleziona quattro angoli.')}
async function tiff(file){
  const {default:UTIF}=await import('utif'),buf=await file.arrayBuffer(),pages=UTIF.decode(buf);
  if(!pages.length)throw Error('TIFF non leggibile.');
  if(pages.length>30)throw Error('Massimo 30 pagine.');
  let pixels=0,encodedBytes=0;
  for(const p of pages){
    const w=p.t256?.[0],h=p.t257?.[0];
    if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>16000000)throw Error('Immagine troppo grande o non supportata.');
    pixels+=w*h;if(pixels>48000000)throw Error('Massimo 48 megapixel complessivi: dividi il TIFF in file più piccoli.');
  }
  // Reject truncated strips/tiles before allocating decoded images or exporting any page.
  for(const [i,p] of pages.entries())for(const [offsets,counts] of [[p.t273,p.t279],[p.t324,p.t325]]){
    if(offsets===undefined&&counts===undefined)continue;
    if(!offsets||!counts||!offsets.length||offsets.length!==counts.length)throw Error('Pagina '+(i+1)+': struttura TIFF non valida.');
    for(let j=0;j<offsets.length;j++){
      const off=offsets[j],len=counts[j];
      if(!Number.isSafeInteger(off)||!Number.isSafeInteger(len)||off<0||len<1||off>buf.byteLength||len>buf.byteLength-off)throw Error('Pagina '+(i+1)+': TIFF troncato o danneggiato.');
    }
  }
  const parts=[];let zipError=null,zipFinished=false,preview=null;
  const archive=pages.length>1?new Zip((err,chunk,final)=>{
    if(err){zipError=err;return}
    if(chunk.length)parts.push(new Blob([chunk]));
    if(final)zipFinished=true;
  }):null;
  const c=el('canvas');
  try{
    for(let i=0;i<pages.length;i++){
      const p=pages[i];
      try{
        note('Conversione pagina '+(i+1)+' / '+pages.length+'…');
        // Keep decoded pixel arrays inside a synchronous scope, not across PNG encoding.
        {
          UTIF.decodeImage(buf,p);const rgba=UTIF.toRGBA8(p);
          delete p.data;
          if(!p.width||!p.height||p.width!==p.t256[0]||p.height!==p.t257[0]||rgba.length!==p.width*p.height*4)throw Error('Dimensioni TIFF incoerenti.');
          c.width=p.width;c.height=p.height;
          c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer,rgba.byteOffset,rgba.byteLength),p.width,p.height),0,0);
        }
        if(i===0){preview=el('canvas');const ratio=Math.min(1,900/Math.max(c.width,c.height));preview.width=Math.max(1,Math.round(c.width*ratio));preview.height=Math.max(1,Math.round(c.height*ratio));preview.className='wi-qr-preview';preview.getContext('2d').drawImage(c,0,0,preview.width,preview.height)}
        const b=await canvasBlob(c,'image/png');
        c.width=c.height=1;
        encodedBytes+=b.size;if(encodedBytes>64*1024*1024)throw Error('Risultato oltre 64 MB: dividi il TIFF in file più piccoli.');
        if(!archive){progress('running','Pagine TIFF convertite',1,1);out.append(preview);download(b,'tiff-convertito.png');note('Pagina TIFF convertita.');return}
        // Store PNG bytes without recompressing or allocating an archive-sized Uint8Array.
        const entry=new ZipPassThrough('pagina-'+(i+1)+'.png');
        archive.add(entry);
        entry.push(new Uint8Array(await b.arrayBuffer()),true);
        if(zipError)throw zipError;
        progress('running','Pagine TIFF convertite',i+1,pages.length);
      }finally{delete p.data;c.width=c.height=1}
    }
    archive.end();
    if(zipError)throw zipError;
    if(!zipFinished)throw Error('Archivio TIFF incompleto.');
    const result=new Blob(parts,{type:'application/zip'});
    parts.length=0;
    if(preview)out.append(preview);
    download(result,'tiff-pagine.zip');note(pages.length+' pagine TIFF convertite.');
  }catch(e){parts.length=0;if(preview)preview.width=preview.height=1;throw e}
  finally{c.width=c.height=1;archive?.terminate()}
}

function labelModels(){const key='wi-label-models-v1',box=el('div'),select=el('select'),name=el('input');name.placeholder='Nome modello';name.maxLength=60;select.setAttribute('aria-label','Modelli salvati');function read(){try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}function refresh(){select.replaceChildren(new Option('Scegli un modello',''));for(const n of Object.keys(read()))select.append(new Option(n,n))}const saveBtn=button('Salva modello',()=>{const n=name.value.trim();if(!n||['__proto__','constructor','prototype'].includes(n)){note('Nome modello non valido.');return}try{const a=read();a[n]=Object.fromEntries(['label-text','lw','lh','count','label-left','label-top','label-gapx','label-gapy','label-dx','label-dy','label-start'].map(k=>[k,$('#'+k).value]));localStorage.setItem(key,JSON.stringify(a));refresh();select.value=n;note('Modello salvato su questo dispositivo.')}catch{note('Archivio locale non disponibile.')}});const load=button('Carica modello',()=>{const x=read()[select.value];if(!x)return;const defaults={'label-left':10,'label-top':10,'label-gapx':0,'label-gapy':0,'label-dx':0,'label-dy':0,'label-start':1};for(const k of ['label-text','lw','lh','count','label-left','label-top','label-gapx','label-gapy','label-dx','label-dy','label-start'])if(x[k]!==undefined||Object.hasOwn(defaults,k))$('#'+k).value=x[k]??defaults[k];note('Modello caricato.')});const del=button('Elimina modello',()=>{try{const a=read();delete a[select.value];localStorage.setItem(key,JSON.stringify(a));refresh();note('Modello eliminato.')}catch{note('Archivio locale non disponibile.')}});refresh();box.className='wi-models';box.append(el('strong','Modelli locali'),name,select,saveBtn,load,del);fields.append(box)}
function detectEdges(c){const w=c.width,h=c.height,small=el('canvas'),s=Math.min(1,420/Math.max(w,h));small.width=Math.max(2,Math.round(w*s));small.height=Math.max(2,Math.round(h*s));const ctx=small.getContext('2d');ctx.drawImage(c,0,0,small.width,small.height);const W=small.width,H=small.height,points=detectDocumentCorners(ctx.getImageData(0,0,W,H).data,W,H);small.width=small.height=1;return points?points.map(([x,y])=>[x*(w-1)/(W-1),y*(h-1)/(H-1)]):null}
const formAliases=[
['codicefiscale','cf','taxcode','fiscalcode'],
['nome','firstname','givenname','nomeproprio'],
['cognome','lastname','surname','familyname'],
['nomeecognome','nomecognome','nominativo','fullname','cognomeenome'],
['datadinascita','datanascita','birthdate','dateofbirth'],
['luogodinascita','comunedinascita','luogonascita','birthplace'],
['email','emailaddress','postaelettronica','indirizzoemail'],
['telefono','numerotelefono','cellulare','phonenumber','mobilephone'],
['cap','codiceavviamentopostale','postalcode','zipcode'],
['partitaiva','piva','vatnumber','vatid'],
['provincia','siglaprovincia','province'],
['comuneresidenza','comun di residenza','comunedi residenza','cittadiresidenza','residencecity'],
['indirizzoresidenza','indirizzodiresidenza','residenceaddress']
];
const formNorm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const formAliasMap=new Map(formAliases.flatMap((group,i)=>group.map(a=>[formNorm(a),i])));
function formMatch(records,entries){
  const values=new Map();
  for(const [key,value] of entries){const n=formNorm(key);if(!n)continue;const list=values.get(n)||[];list.push(value);values.set(n,list)}
  const aliases=new Map();
  for(const [k,list] of values){const group=formAliasMap.get(k);if(group===undefined)continue;const a=aliases.get(group)||[];a.push(...list);aliases.set(group,a)}
  const fieldGroups=new Map(),fieldExact=new Map();
  for(const r of records){const n=formNorm(r.fld.getName()),g=formAliasMap.get(n);fieldExact.set(n,(fieldExact.get(n)||0)+1);if(g!==undefined)fieldGroups.set(g,(fieldGroups.get(g)||0)+1)}
  let filled=0,ambiguous=0,invalid=0;
  for(const r of records){
    const n=formNorm(r.fld.getName()),g=formAliasMap.get(n);
    const exact=values.get(n),group=g===undefined?undefined:aliases.get(g);
    const candidates=exact??group;
    if(!candidates)continue;
    if(fieldExact.get(n)>1||(!exact&&fieldGroups.get(g)>1)||new Set(candidates.map(v=>String(v))).size!==1){ambiguous++;continue}
    const v=candidates[0];
    if(r.type==='PDFTextField'&&(typeof v==='string'||typeof v==='number')){r.control.value=String(v);filled++}
    else if(r.type==='PDFCheckBox'&&(typeof v==='boolean'||/^(si|sì|true|1|no|false|0)$/i.test(String(v)))){r.control.checked=typeof v==='boolean'?v:/^(si|sì|true|1)$/i.test(String(v));filled++}
    else if(r.control.tagName==='SELECT'&&(typeof v==='string'||typeof v==='number')){const opts=[...r.control.options].filter(o=>o.value===String(v));const normalized=opts.length?opts:[...r.control.options].filter(o=>o.value&&formNorm(o.value)===formNorm(v));if(normalized.length===1){r.control.value=normalized[0].value;filled++}else if(normalized.length>1)ambiguous++;else invalid++}
    else invalid++;
  }
  return {filled,ambiguous,invalid};
}
async function fillForm(file){const d=await doc(file),form=d.getForm(),records=[];for(const fld of form.getFields()){const type=fld.constructor.name;const label=el('label',fld.getName()+' ('+type+')');let control;if(type==='PDFTextField'){control=el('input');control.value=fld.getText()||''}else if(type==='PDFCheckBox'){control=el('input');control.type='checkbox';control.checked=fld.isChecked()}else if(type==='PDFDropdown'||type==='PDFRadioGroup'){control=el('select');control.append(new Option('—',''));for(const o of fld.getOptions())control.append(new Option(o,o));control.value=(Array.isArray(fld.getSelected())?fld.getSelected()[0]:fld.getSelected())||''}else continue;label.append(control);out.append(label);records.push({fld,type,control})}if(!records.length){note('Nessun campo AcroForm supportato. Usa Compila e firma PDF per documenti senza campi.');return}const data=el('textarea');data.rows=4;data.placeholder='Nome=Mario Rossi';data.setAttribute('aria-label','Dati per compilazione assistita');const assist=button('Abbina dati ai campi',()=>{const entries=[];for(const line of data.value.split(/\r?\n/)){const i=line.indexOf('=');if(i>0)entries.push([line.slice(0,i),line.slice(i+1).trim()])}const {filled,ambiguous,invalid}=formMatch(records,entries);note(filled+' campi abbinati. '+(ambiguous?ambiguous+' ambigui non modificati. ':'')+(invalid?invalid+' valori non validi. ':'')+'Controlla prima di esportare.')});out.append(el('p','Compilazione assistita: una coppia campo=valore per riga. Riconosce sinonimi come CF e codice fiscale. I campi ambigui non vengono compilati. I dati non vengono memorizzati.'),data,assist);const paste=el('textarea');paste.placeholder='JSON: {"Nome":"Mario Rossi"}';paste.setAttribute('aria-label','Dati JSON dei campi');const apply=button('Compila da dati JSON',()=>{try{const values=JSON.parse(paste.value);if(!values||Array.isArray(values)||typeof values!=='object')throw Error('Serve un oggetto JSON.');const {filled,ambiguous,invalid}=formMatch(records,Object.entries(values));note(filled+' campi compilati da JSON. '+(ambiguous?ambiguous+' ambigui non modificati. ':'')+(invalid?invalid+' valori non validi. ':'')+'Verifica prima di esportare.')}catch(e){note('JSON non valido: '+e.message)}});out.append(paste,apply);const flatten=el('input');flatten.type='checkbox';const label=el('label','Rendi i campi non modificabili');label.append(flatten);out.append(label,button('Esporta modulo compilato',async()=>{try{const fresh=await doc(file),ff=fresh.getForm();for(const r of records){const field=ff.getField(r.fld.getName());if(r.type==='PDFTextField')field.setText(r.control.value);else if(r.type==='PDFCheckBox'){if(r.control.checked)field.check();else field.uncheck()}else if(r.control.value)field.select(r.control.value)}if(flatten.checked)ff.flatten();await save(fresh,'modulo-compilato.pdf');note('Modulo compilato. Verifica prima di inviarlo.')}catch(e){note('Errore: '+e.message)}}));note(records.length+' campi compilabili rilevati.')}
async function visualCompare(fa,fb){
  const a=await view(fa);let b;
  const resolution=Number($('#diff-resolution').value),threshold=Number($('#diff-threshold').value);
  if(![900,1500,2200].includes(resolution)||!Number.isInteger(threshold)||threshold<0||threshold>255){await a.destroy();throw Error('Parametri di confronto non validi.')}
  try{
    b=await view(fb);
    const items={},rows=[],totalPages=Math.max(a.numPages,b.numPages);let changed=0,total=0,encoded=0,firstPreview=null;
    const table=el('table');table.setAttribute('aria-label','Rapporto confronto PDF');
    const header=el('thead'),hr=el('tr');for(const h of ['Pagina','Esito','Pixel diversi','Differenza %','Area diversa (mm)'])hr.append(el('th',h));header.append(hr);table.append(header);
    const body=el('tbody');table.append(body);
    const wrapper=el('div');wrapper.style.overflowX='auto';wrapper.append(table);
    const info=el('p','Scala fisica comune · '+resolution+' px · tolleranza '+threshold+'/255 · area delimitante delle differenze, origine in alto a sinistra. Le coordinate sono stimate alla risoluzione di confronto.');
    for(let i=1;i<=totalPages;i++){
      const pa=i<=a.numPages?await a.getPage(i):null,pb=i<=b.numPages?await b.getPage(i):null;
      const va=pa?.getViewport({scale:1}),vb=pb?.getViewport({scale:1});
      const scale=resolution/Math.max(va?.width||0,va?.height||0,vb?.width||0,vb?.height||0);
      const w=Math.max(1,Math.ceil(Math.max(va?.width||0,vb?.width||0)*scale)),h=Math.max(1,Math.ceil(Math.max(va?.height||0,vb?.height||0)*scale));
      const ca=el('canvas'),cb=el('canvas'),c=el('canvas');
      try{
        async function pixels(page,canvas){
          canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{alpha:false});
          ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
          if(page)await page.render({canvasContext:ctx,viewport:page.getViewport({scale}),background:'#fff'}).promise;
          return ctx.getImageData(0,0,w,h).data;
        }
        const x=await pixels(pa,ca),y=await pixels(pb,cb);
        c.width=w;c.height=h;const ctx=c.getContext('2d',{alpha:false}),o=ctx.createImageData(w,h);
        let n=0,minX=w,minY=h,maxX=-1,maxY=-1;const aw=va?Math.ceil(va.width*scale):0,ah=va?Math.ceil(va.height*scale):0,bw=vb?Math.ceil(vb.width*scale):0,bh=vb?Math.ceil(vb.height*scale):0;
        const geometry=!!va&&!!vb&&(Math.abs(va.width-vb.width)>.01||Math.abs(va.height-vb.height)>.01);
        for(let py=0;py<h;py++)for(let px=0;px<w;px++){
          const k=(py*w+px)*4,coverageA=px<aw&&py<ah,coverageB=px<bw&&py<bh;
          const diff=coverageA!==coverageB||Math.max(Math.abs(x[k]-y[k]),Math.abs(x[k+1]-y[k+1]),Math.abs(x[k+2]-y[k+2]))>threshold;
          if(diff){o.data[k]=220;o.data[k+1]=35;o.data[k+2]=60;n++;if(px<minX)minX=px;if(px>maxX)maxX=px;if(py<minY)minY=py;if(py>maxY)maxY=py}
          else{const gray=Math.round(180+(x[k]+x[k+1]+x[k+2])*.29/3);o.data[k]=o.data[k+1]=o.data[k+2]=gray}o.data[k+3]=255;
        }
        ctx.putImageData(o,0,0);
        const different=!!n||geometry||!pa||!pb;
        const label=!pa?'Pagina mancante nel primo PDF':!pb?'Pagina mancante nel secondo PDF':geometry?'Dimensioni diverse':n?'Contenuto diverso':'Nessuna differenza rilevata';
        const pct=(100*n/(w*h)).toFixed(3);
        const bounds=n?[minX,minY,maxX-minX+1,maxY-minY+1]:null;
        const physical=bounds?bounds.map(x=>(x/scale*25.4/72).toFixed(3)):null;
        rows.push([i,label,n,pct,va?.width??'',va?.height??'',vb?.width??'',vb?.height??'',...(bounds||['','','','']),...(physical||['','','',''])]);
        const region=physical?'x '+physical[0]+'; y '+physical[1]+'; '+physical[2]+' × '+physical[3]: '—';
        const tr=el('tr');for(const val of [i,label,n,pct+'%',region])tr.append(el('td',String(val)));body.append(tr);
        if(different){
          changed++;total+=n;const blob=await canvasBlob(c,'image/png');encoded+=blob.size;
          if(encoded>64*1024*1024)throw Error('Rapporto oltre 64 MB. Riduci la risoluzione o dividi il PDF.');
          items['differenze-'+i+'.png']=new Uint8Array(await blob.arrayBuffer());
          if(!firstPreview){firstPreview=el('canvas');const ratio=Math.min(1,720/Math.max(w,h));firstPreview.width=Math.max(1,Math.round(w*ratio));firstPreview.height=Math.max(1,Math.round(h*ratio));firstPreview.className='wi-qr-preview';firstPreview.setAttribute('aria-label','Prima pagina con differenze: '+i);firstPreview.getContext('2d').drawImage(c,0,0,firstPreview.width,firstPreview.height)}
        }
        note('Confronto pagina '+i+' / '+totalPages);progress('running','Pagine confrontate',i,totalPages);
      }finally{ca.width=ca.height=cb.width=cb.height=c.width=c.height=1;pa?.cleanup();pb?.cleanup()}
    }
    const csv=['pagina;esito;pixel_diversi;percentuale;larghezza_A_pt;altezza_A_pt;larghezza_B_pt;altezza_B_pt;x_px;y_px;larghezza_px;altezza_px;x_mm;y_mm;larghezza_mm;altezza_mm',...rows.map(r=>r.join(';'))].join('\n');
    items['rapporto.csv']=new TextEncoder().encode(csv);
    out.append(info,wrapper);if(firstPreview)out.append(firstPreview);
    download(new Blob([zipSync(items,{level:0})],{type:'application/zip'}),'differenze-visive.zip');
    note(changed+' pagine con differenze (incluse mancanti), '+total+' pixel differenti alla risoluzione di confronto. Non certifica identità legale.');
  }finally{await a.destroy();if(b)await b.destroy()}
}
async function stripPDF(file){const d=await view(file),outDoc=await PDFDocument.create();try{for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i),v=p.getViewport({scale:1}),c=await render(d,i,1800),jpg=await canvasBlob(c,'image/jpeg',.92),im=await outDoc.embedJpg(await jpg.arrayBuffer()),page=outDoc.addPage([v.width,v.height]);page.drawImage(im,{x:0,y:0,width:v.width,height:v.height});c.width=c.height=1;note('Ricostruzione pagina '+i+' / '+d.numPages);progress('running','Pagine ricostruite',i,d.numPages)}await save(outDoc,'pdf-ricostruito.pdf');note('PDF ricostruito. Testo, metadati e allegati originali non trasferiti; dati visibili restano visibili.')}finally{await d.destroy()}}


function cleanStandardMetadata(d){
  const ctx=d.context,key=PDFName.of,objects=ctx.enumerateIndirectObjects(),trailer=ctx.trailerInfo;
  const isMetadata=o=>o instanceof PDFRawStream&&String(o.dict.get(key('Type')))==='/Metadata'&&String(o.dict.get(key('Subtype')))==='/XML';
  const candidates=new Map(),remaining=new Set();
  const visit=(roots,onDict,onRef)=>{
    const seen=new Set(),stack=[...roots];
    while(stack.length){let o=stack.pop();if(o instanceof PDFRef){onRef(o);continue}
      if(o instanceof PDFRawStream)o=o.dict;
      if(!(o instanceof PDFDict)&&!(o instanceof PDFArray))continue;
      if(seen.has(o))continue;seen.add(o);
      if(o instanceof PDFArray){stack.push(...o.asArray());continue}
      onDict(o);for(const [,v] of o.entries())stack.push(v);
    }
  };
  if(trailer.Info instanceof PDFRef)candidates.set(String(trailer.Info),trailer.Info);
  delete trailer.Info;
  for(const [ref,o] of objects)if(isMetadata(o))candidates.set(String(ref),ref);
  let removedLinks=0,unrecognized=0;
  visit(objects.map(([,o])=>o),dict=>{
    const k=key('Metadata'),value=dict.get(k);
    if(value===undefined)return;
    const target=value instanceof PDFRef?ctx.lookup(value):value;
    if(!isMetadata(target)){unrecognized++;return}
    if(value instanceof PDFRef)candidates.set(String(value),value);
    dict.delete(k);removedLinks++;
  },()=>{});
  visit([...objects.map(([,o])=>o),...Object.values(trailer)],()=>{},ref=>remaining.add(String(ref)));
  let removedObjects=0,shared=0;
  for(const [id,ref] of candidates){if(remaining.has(id)){shared++;continue}ctx.delete(ref);removedObjects++}
  return {removedLinks,removedObjects,shared,unrecognized};
}
async function cleanInfo(file){
  const d=await doc(file);
  if(hasSignatureMarkers(d)){originalPDF(file,'Possibile firma digitale o certificazione: nessuna modifica.');return}
  const r=cleanStandardMetadata(d),b=await d.save({useObjectStreams:true});
  download(new Blob([b],{type:'application/pdf'}),'pdf-metadati-rimossi.pdf');
  note('Metadati Info e XMP standard rimossi: '+r.removedLinks+' collegamenti e '+r.removedObjects+' oggetti. Testo conservato. '+(r.shared||r.unrecognized?'Attenzione: '+r.shared+' oggetti condivisi e '+r.unrecognized+' collegamenti non riconosciuti conservati per evitare danni. ':'')+'Non è un oscuramento né una bonifica completa di contenuti nascosti.');
}
async function heic(file){
  if(!file.size||file.size>20*1024*1024)throw Error('Il contenitore HEIC deve essere compreso tra 1 byte e 20 MB.');
  note('Decodifica delle immagini HEIC…');
  const {default:convert}=await import('heic2any');
  const result=await convert({blob:file,toType:'image/jpeg',quality:.9,multiple:true});
  const imgs=Array.isArray(result)?result:[result];
  if(!imgs.length||imgs.length>30)throw Error('Numero immagini non supportato (massimo 30).');
  let encoded=0;
  for(const b of imgs){
    if(!(b instanceof Blob)||!b.size||b.type!=='image/jpeg')throw Error('Immagine JPEG non valida: nessun risultato esportato.');
    encoded+=b.size;if(encoded>64*1024*1024)throw Error('Risultato oltre 64 MB: usa un contenitore più piccolo.');
  }
  if(imgs.length===1){progress('running','Immagine HEIC convertita',1,1);download(imgs[0],'heic-convertito.jpg');note('Conversione completata.');return}
  const parts=[];let zipError=null,finished=false;
  const archive=new Zip((err,chunk,final)=>{if(err){zipError=err;return}if(chunk.length)parts.push(new Blob([chunk]));if(final)finished=true});
  try{
    for(let i=0;i<imgs.length;i++){
      const entry=new ZipPassThrough('immagine-'+(i+1)+'.jpg');
      archive.add(entry);
      entry.push(new Uint8Array(await imgs[i].arrayBuffer()),true);
      if(zipError)throw zipError;
      progress('running','Immagini HEIC archiviate',i+1,imgs.length+1);
    }
    note('Completamento archivio ZIP…');archive.end();
    if(zipError)throw zipError;if(!finished)throw Error('Archivio HEIC incompleto.');
    const blob=new Blob(parts,{type:'application/zip'});
    download(blob,'heic-immagini.zip');progress('running','Archivio HEIC completato',imgs.length+1,imgs.length+1);
    note(imgs.length+' immagini convertite.');
  }finally{parts.length=0;archive.terminate()}
}

async function imageBitmapLocal(file){if(/\.(heic|heif)$/i.test(file.name||'')||/^image\/hei[cf]/i.test(file.type||'')){note('Decodifica HEIC locale…');const {heicTo}=await import('/assets/vendor/heic.js');return await heicTo({blob:file,type:'bitmap'})}return await createImageBitmap(file)}
async function convertHEIC(file){const {heicTo}=await import('/assets/vendor/heic.js');const type=$('#heic-format').value;note('Decodifica HEIC locale…');const b=await heicTo({blob:file,type,quality:.9});if(!(b instanceof Blob))throw Error('Conversione non riuscita.');const img=el('img');img.className='wi-qr-preview';img.alt='Anteprima conversione HEIC';const u=URL.createObjectURL(b);resources.push(u);img.src=u;out.append(img);download(b,type==='image/png'?'convertito.png':'convertito.jpg');note('Immagine principale convertita. Verifica il risultato.')}
async function heicBatch(){
  const files=Array.from($('#file').files),type=$('#batch-format').value,q=Number($('#batch-quality').value)/100,max=Number($('#batch-size').value);
  if(!files.length||files.length>20)throw Error('Seleziona da 1 a 20 file HEIC/HEIF.');
  if(!['image/jpeg','image/png'].includes(type)||!Number.isFinite(q)||q<.4||q>.95||!Number.isInteger(max)||max<600||max>4096)throw Error('Parametri non validi.');
  let total=0;for(const f of files){if(!f.size||f.size>20*1024*1024)throw Error('Ogni file deve essere compreso tra 1 byte e 20 MB.');total+=f.size;if(total>80*1024*1024)throw Error('Massimo 80 MB complessivi.')}
  const {heicTo}=await import('/assets/vendor/heic.js');
  const parts=[];let zipError=null,zipFinished=false;
  const archive=new Zip((err,chunk,final)=>{if(err){zipError=err;return}if(chunk.length)parts.push(new Blob([chunk]));if(final)zipFinished=true});
  let encoded=0,preview=null;
  try{
    for(let i=0;i<files.length;i++){
      let bitmap;const c=el('canvas');
      try{
        note('Conversione '+(i+1)+' / '+files.length+'…');
        bitmap=await heicTo({blob:files[i],type:'bitmap'});
        if(!bitmap?.width||!bitmap?.height||bitmap.width*bitmap.height>50000000)throw Error('Dimensione immagine non supportata.');
        const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
        c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
        const ctx=c.getContext('2d',{alpha:type==='image/png'});
        if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)}
        ctx.drawImage(bitmap,0,0,c.width,c.height);
        bitmap.close?.();bitmap=null;
        const b=await canvasBlob(c,type,q);
        if(b.type!==type)throw Error('Formato di esportazione non disponibile.');
        encoded+=b.size;if(encoded>64*1024*1024)throw Error('Risultato oltre 64 MB: riduci la risoluzione o dividi il gruppo.');
        if(i===0){preview=el('canvas');const ratio=Math.min(1,640/Math.max(c.width,c.height));preview.width=Math.max(1,Math.round(c.width*ratio));preview.height=Math.max(1,Math.round(c.height*ratio));preview.getContext('2d').drawImage(c,0,0,preview.width,preview.height);preview.className='wi-qr-preview';preview.setAttribute('aria-label','Anteprima prima immagine convertita')}
        const entry=new ZipPassThrough('immagine-'+String(i+1).padStart(3,'0')+(type==='image/png'?'.png':'.jpg'));archive.add(entry);entry.push(new Uint8Array(await b.arrayBuffer()),true);if(zipError)throw zipError;progress('running','Immagini HEIC convertite',i+1,files.length+1);
      }catch(e){throw Error('File '+(i+1)+' non convertito: '+(e?.message||'errore di decodifica')+'. Nessun archivio parziale esportato.')}
      finally{bitmap?.close?.();c.width=c.height=1}
    }
    note('Completamento archivio ZIP…');archive.end();if(zipError)throw zipError;if(!zipFinished)throw Error('Archivio HEIC incompleto.');
    const result=new Blob(parts,{type:'application/zip'});
    if(preview)out.append(preview);
    download(result,'heic-conversione-multipla.zip');progress('running','Archivio HEIC completato',files.length+1,files.length+1);
    note(files.length+' immagini convertite in '+(type==='image/png'?'PNG':'JPEG')+'. Una immagine principale per file.');
  }catch(e){if(preview)preview.width=preview.height=1;throw e}finally{parts.length=0;archive.terminate()}
}
async function optimizeImages(file){
  const d=await doc(file),q=Number($('#jpeg-quality').value)/100,max=Number($('#jpeg-limit').value);
  if(hasSignatureMarkers(d)){originalPDF(file,'Possibile firma digitale o certificazione: nessuna modifica.');return}
  let changed=0,skipped=0;const name=PDFName.of;
  // Do not discard specialized image dictionaries, masks, tagged-PDF links or metadata.
  const allowed=new Set(['/Type','/Subtype','/Length','/Width','/Height','/ColorSpace','/BitsPerComponent','/Filter','/Interpolate','/Intent']);
  for(const [ref,obj] of d.context.enumerateIndirectObjects()){
    if(!(obj instanceof PDFRawStream))continue;
    const dict=obj.dict;
    if(String(dict.get(name('Subtype')))!=='/Image'||String(dict.get(name('Filter')))!=='/DCTDecode')continue;
    const cs=String(dict.get(name('ColorSpace'))),w=Number(String(dict.get(name('Width')))),h=Number(String(dict.get(name('Height'))));
    if(!['/DeviceRGB','/DeviceGray'].includes(cs)||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>16000000||String(dict.get(name('BitsPerComponent')))!=='8'||dict.keys().some(k=>!allowed.has(String(k)))){skipped++;continue}
    let im,c;
    try{
      const bytes=obj.getContents();
      im=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}),{imageOrientation:'none'});
      if(im.width!==w||im.height!==h){skipped++;continue}
      c=el('canvas');const ratio=Math.min(1,max/Math.max(im.width,im.height));
      c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio));
      c.getContext('2d',{alpha:false}).drawImage(im,0,0,c.width,c.height);
      const b=await canvasBlob(c,'image/jpeg',q);
      if(b.size>=bytes.length*.97){skipped++;continue}
      const embedded=await d.embedJpg(await b.arrayBuffer());await embedded.embed();
      const replacement=d.context.lookup(embedded.ref);
      for(const k of ['Interpolate','Intent'])if(dict.has(name(k)))replacement.dict.set(name(k),dict.get(name(k)));
      d.context.assign(ref,replacement);d.context.delete(embedded.ref);changed++;
      note(changed+' immagini JPEG ottimizzate');
    }catch{skipped++}finally{im?.close();if(c)c.width=c.height=1}
  }
  if(!changed){originalPDF(file,'Nessuna immagine JPEG compatibile ridotta.');return}
  const bytes=await d.save({useObjectStreams:true});
  if(bytes.length>=file.size){originalPDF(file,'Nessuna riduzione finale.');return}
  download(new Blob([bytes],{type:'application/pdf'}),'pdf-immagini-ottimizzate.pdf',file);
  note(changed+' immagini ricompresse, '+skipped+' non modificate. Originale '+file.size+' byte; risultato '+bytes.length+' byte. Testo e vettori non rasterizzati; qualità immagini ridotta.');
}


const initial=new URLSearchParams(location.search).get('op');if(Object.hasOwn(descriptions,initial))op.value=initial;op.onchange=()=>{setup();history.replaceState(null,'','?op='+encodeURIComponent(op.value))};f.onsubmit=async e=>{e.preventDefault();if(busy)return;clean();busy=true;run.disabled=op.disabled=true;note('Elaborazione…');progress('running');try{switch(op.value){case 'pdf':await edit(selected());break;case 'opt':await optimizeStructure(selected());break;case 'firma':await signature(selected());break;case 'confronta':await compare(selected(),selected('second'));break;case 'etichette':await labels();break;case 'foto':await photo(selected());break;case 'tiff':await tiff(selected());break;case 'moduli':await fillForm(selected());break;case 'visivo':await visualCompare(selected(),selected('second'));break;case 'metadati':await stripPDF(selected());break;case 'pulizia':await cleanInfo(selected());break;case 'heic':await convertHEIC(selected());break;case 'heic-multi':await heic(selected());break;case 'heic-batch':await heicBatch();break;case 'pdf-img-opt':await optimizeImages(selected());break}progress('done',['pdf','firma','foto','moduli'].includes(op.value)?'Anteprima pronta':'Operazione completata')}catch(e){progress('error');note('Errore: '+e.message)}finally{busy=false;run.disabled=op.disabled=false}};setup();
