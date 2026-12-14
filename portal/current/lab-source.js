
import {PDFDocument,PDFName} from 'pdf-lib';
import QRCode from 'qrcode';
import {zipSync,strToU8} from 'fflate';
const $=s=>document.querySelector(s), form=$('#lab'), op=$('#op'), fields=$('#lab-fields'), out=$('#lab-result'), status=$('#lab-status'), run=$('#run'), reset=$('#reset-lab');
const desc={"unisci":"Combina più PDF conservando le pagine originali.","dividi":"Seleziona pagine e intervalli, per esempio 1-3,5.","comprimi":"Ricostruisci le pagine come immagini a qualità regolabile; il testo non sarà selezionabile.","pdf-immagini":"Esporta tutte le pagine in PNG o JPEG dentro un archivio ZIP.","oscura":"Seleziona le zone da coprire. Il PDF esportato contiene solo immagini ricostruite.","ocr":"Estrai testo in italiano e inglese direttamente sul dispositivo.","qr":"Crea un codice QR PNG per testo o link.","converti":"Converti JPEG, PNG, WebP e altri formati leggibili dal browser.","verifica":"Calcola SHA-256 e confrontalo con il valore atteso."};
let urls=[], red=null, busy=false;
function clear(){for(const url of urls)URL.revokeObjectURL(url);urls=[];out.replaceChildren();red=null;status.textContent=''}
function link(blob,name,caption=name,original=null){const a=document.createElement('a');const u=URL.createObjectURL(blob);urls.push(u);a.href=u;a.download=name;a.className='wi-download';a.textContent=caption;out.append(a);form.dispatchEvent(new CustomEvent('wi-export',{detail:{link:a,blob,original}}));return a}
function progress(state,label,done,total){form.dispatchEvent(new CustomEvent('wi-progress',{detail:{state,label,done,total}}))}
function note(s){status.textContent=s}
const fileField=(accept,multi=false)=>'<label>Seleziona '+(multi?'file':'file')+'<input id="files" type="file" accept="'+accept+'" '+(multi?'multiple':'')+' required></label>';
const num=(id,label,min,max,val)=>'<label>'+label+'<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" value="'+val+'" required></label>';
function setup(){clear();const m=op.value;$('#lab-desc').textContent=desc[m]||'';run.textContent=m==='oscura'?'Carica anteprima':'Esegui';let s='';if(m==='qr'){s='<label>Testo o URL<textarea id="qr-text" required maxlength="1000" rows="4"></textarea></label>'+num('qr-size','Lato (px)',256,2048,768)}
else if(m==='verifica')s=fileField('*/*')+'<label>SHA-256 atteso (facoltativo)<input id="expected" maxlength="64" pattern="[a-fA-F0-9]{64}"></label>';
else if(m==='converti')s=fileField('image/*',true)+'<label>Formato<select id="format"><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>'+num('size','Lato massimo in pixel',32,4096,1800)+num('quality','Qualità JPEG/WebP (%)',10,100,82);
else if(m==='ocr')s=fileField('image/*,application/pdf')+'<label>Lingua<select id="lang"><option value="ita">Italiano</option><option value="eng">English</option><option value="ita+eng">Italiano e inglese</option></select></label>';
else {s=fileField('application/pdf',m==='unisci');if(m==='dividi')s+='<label>Pagine da estrarre (es. 1-3,5)<input id="ranges" required maxlength="250"></label><label><select id="split"><option value="single">Un solo PDF con le pagine selezionate</option><option value="each">Un PDF per pagina (ZIP)</option></select></label>';
if(m==='comprimi')s+=num('size','Lato massimo in pixel',600,2400,1200)+num('quality','Qualità JPEG (%)',20,95,65);
if(m==='pdf-immagini')s+='<label>Formato<select id="format"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option></select></label>'+num('size','Lato massimo in pixel',600,2400,1600);
if(m==='oscura')s+='<p>Trascina un rettangolo nero sui dati da eliminare. Ripeti su ogni pagina necessaria. Tutte le pagine verranno ricostruite senza testo selezionabile, allegati o metadati originali.</p>'}
fields.innerHTML=s}
function files(){const a=Array.from($('#files').files);if(!a.length||a.length>20||a.some(f=>f.size>50*1024*1024)||a.reduce((n,f)=>n+f.size,0)>100*1024*1024)throw Error('Seleziona da 1 a 20 file, massimo 50 MB ciascuno e 100 MB totali.');return a}
function ranges(s,n){const result=[];for(const item of s.split(',')){const m=item.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Intervallo non valido.');const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<a||b>n)throw Error('Pagine disponibili: 1–'+n);for(let i=a;i<=b;i++)if(!result.includes(i-1))result.push(i-1)}return result}
async function pdf(file){return PDFDocument.load(await file.arrayBuffer(),{ignoreEncryption:false,updateMetadata:false})}
async function savePDF(doc){return new Blob([await doc.save()],{type:'application/pdf'})}
async function pdfjs(file){const p=await import('/assets/vendor/pdf.mjs');p.GlobalWorkerOptions.workerSrc='/assets/vendor/pdf.worker.mjs';const d=await p.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,cMapUrl:'/assets/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/vendor/standard_fonts/',wasmUrl:'/assets/vendor/wasm/'}).promise;if(d.numPages>30){await d.destroy();throw Error('Massimo 30 pagine per questa operazione.')}return d}
async function render(doc,n,max){const page=await doc.getPage(n);const v=page.getViewport({scale:1}), vp=page.getViewport({scale:max/Math.max(v.width,v.height)}), c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);await page.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:vp,background:'#fff'}).promise;return {c,v}}
function blob(c,type,q=.85){return new Promise((ok,fail)=>c.toBlob(b=>b&&b.type===type?ok(b):fail(Error('Formato di esportazione non supportato.')),type,q))}
async function addRaster(doc,c,v,q){const b=await blob(c,'image/jpeg',q),im=await doc.embedJpg(await b.arrayBuffer()),page=doc.addPage([v.width,v.height]);page.drawImage(im,{x:0,y:0,width:v.width,height:v.height})}
async function convert(f,max,type,q){const im=await createImageBitmap(f);try{const scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));const ctx=c.getContext('2d');if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)}ctx.drawImage(im,0,0,c.width,c.height);return await blob(c,type,q)}finally{im.close()}}
async function zip(items,name){link(new Blob([zipSync(items,{level:0})],{type:'application/zip'}),name,'Scarica ZIP')}
async function previewRed(file){
  const d=await pdfjs(file),session={d,rects:{},page:1};red=session;
  const controls=document.createElement('div'),label=document.createElement('span'),summary=document.createElement('p'),prev=document.createElement('button'),next=document.createElement('button'),undo=document.createElement('button'),exportBtn=document.createElement('button'),canvas=document.createElement('canvas');
  for(const b of [prev,next,undo,exportBtn])b.type='button';
  prev.textContent='Precedente';next.textContent='Successiva';undo.textContent='Annulla ultimo rettangolo';exportBtn.textContent='Esporta PDF oscurato';
  canvas.className='wi-redaction-canvas';canvas.setAttribute('aria-label','Anteprima pagina da oscurare mediante trascinamento');
  summary.id='redaction-summary';summary.setAttribute('role','status');summary.setAttribute('aria-live','polite');summary.setAttribute('aria-label','Riepilogo oscuramenti');controls.className='wi-lab-actions';controls.append(prev,label,next,undo,exportBtn);out.append(controls,summary,canvas);
  let image,start=null,rectPreview=null,pointer=null,loading=false,exportLink=null;
  const invalidate=()=>{if(exportLink){const url=exportLink.href;URL.revokeObjectURL(url);urls=urls.filter(x=>x!==url);(exportLink.closest('.wi-result-card')||exportLink).remove();exportLink=null;note('Modifiche non esportate. Genera nuovamente il PDF oscurato.')}};
  function updateSummary(){const marked=Object.values(session.rects).filter(a=>a.length).length,total=Object.values(session.rects).reduce((n,a)=>n+a.length,0);summary.textContent=total+' zone su '+marked+' / '+d.numPages+' pagine. '+(marked<d.numPages?'Le altre '+(d.numPages-marked)+' pagine manterranno il contenuto visibile.':'Verifica visivamente tutte le zone prima di condividere.')}
  function paint(){if(!image)return;const ctx=canvas.getContext('2d',{alpha:false});ctx.drawImage(image,0,0);ctx.fillStyle='#000';for(const r of [...(session.rects[session.page]||[]),...(rectPreview?[rectPreview]:[])])ctx.fillRect(r[0]*canvas.width,r[1]*canvas.height,r[2]*canvas.width,r[3]*canvas.height)}
  function setControls(locked){prev.disabled=locked||session.page<=1;next.disabled=locked||session.page>=d.numPages;undo.disabled=locked;exportBtn.disabled=locked}
  function cancelPointer(){const id=pointer;start=rectPreview=null;pointer=null;if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}
  async function show(target=session.page){
    loading=true;setControls(true);cancelPointer();let item;
    try{item=await render(d,target,1300);if(red!==session){item.c.width=item.c.height=1;return}
      if(image)image.width=image.height=1;image=item.c;session.page=target;canvas.width=image.width;canvas.height=image.height;label.textContent='Pagina '+session.page+' / '+d.numPages;paint();updateSummary();
    }finally{loading=false;if(red===session)setControls(false)}
  }
  const xy=e=>{const r=canvas.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]};
  function rect(a,b){return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])]}
  canvas.onpointerdown=e=>{if(!image||busy||loading||pointer!==null||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;pointer=e.pointerId;start=xy(e);canvas.setPointerCapture(pointer)};
  canvas.onpointermove=e=>{if(start&&e.pointerId===pointer&&!loading&&!busy){rectPreview=rect(start,xy(e));paint()}};
  canvas.onpointerup=e=>{if(!start||e.pointerId!==pointer)return;const r=rect(start,xy(e));if(!loading&&!busy&&r[2]>.003&&r[3]>.003){(session.rects[session.page]??=[]).push(r);invalidate();updateSummary()}cancelPointer();paint()};
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{start=rectPreview=null;pointer=null;paint()};
  async function navigate(delta){if(busy||loading)return;busy=true;run.disabled=reset.disabled=op.disabled=true;try{await show(session.page+delta)}catch(e){note('Errore: '+e.message)}finally{busy=false;run.disabled=reset.disabled=op.disabled=false}}
  prev.onclick=()=>navigate(-1);next.onclick=()=>navigate(1);
  undo.onclick=()=>{if(busy||loading)return;cancelPointer();if(session.rects[session.page]?.length){session.rects[session.page].pop();invalidate();updateSummary()}paint()};
  exportBtn.onclick=async()=>{
    if(busy||loading)return;
    cancelPointer();paint();
    if(!Object.values(session.rects).some(a=>a.length)){note('Seleziona almeno una zona.');return}
    invalidate();busy=true;run.disabled=reset.disabled=op.disabled=true;setControls(true);progress('running');
    try{
      const result=await PDFDocument.create();
      for(let i=1;i<=d.numPages;i++){
        note('Ricostruzione pagina '+i+' / '+d.numPages);
        const {c,v}=await render(d,i,2000);
        try{
          const ctx=c.getContext('2d',{alpha:false});ctx.fillStyle='#000';
          for(const r of session.rects[i]||[]){
            const left=Math.max(0,Math.floor(r[0]*c.width)-2),top=Math.max(0,Math.floor(r[1]*c.height)-2),right=Math.min(c.width,Math.ceil((r[0]+r[2])*c.width)+2),bottom=Math.min(c.height,Math.ceil((r[1]+r[3])*c.height)+2);
            ctx.fillRect(left,top,right-left,bottom-top);
          }
          const png=await blob(c,'image/png'),im=await result.embedPng(await png.arrayBuffer()),page=result.addPage([v.width,v.height]);
          page.drawImage(im,{x:0,y:0,width:v.width,height:v.height});
          // Reconstructed pages need no annotation dictionary, including empty containers.
          page.node.delete(PDFName.of('Annots'));progress('running','Pagine oscurate',i,d.numPages);
        }finally{c.width=c.height=1;(await d.getPage(i)).cleanup()}
      }
      exportLink=link(await savePDF(result),'oscurato.pdf','Scarica PDF ricostruito');progress('done');
      const unmarked=d.numPages-Object.values(session.rects).filter(a=>a.length).length;
      note('Controlla tutte le pagine esportate: solo le zone selezionate sono state oscurate. '+(unmarked?unmarked+(unmarked===1?' pagina senza oscuramenti.':' pagine senza oscuramenti.'):'Tutte le pagine hanno almeno un oscuramento.'));
    }catch(e){progress('error');invalidate();note('Errore: '+e.message)}
    finally{busy=false;run.disabled=reset.disabled=op.disabled=false;setControls(false)}
  };
  await show();note('Anteprima pronta. Trascina sulle zone da oscurare.');
}
async function execute(){const m=op.value;if(m==='qr'){const c=document.createElement('canvas');await QRCode.toCanvas(c,$('#qr-text').value,{width:Number($('#qr-size').value),errorCorrectionLevel:'M',margin:4});c.className='wi-qr-preview';out.append(c);link(await blob(c,'image/png'),'qrcode.png','Scarica QR PNG');return}
const fs=files();
if(m==='verifica'){const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await fs[0].arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');const expected=$('#expected').value.toLowerCase(),p=document.createElement('p');p.textContent=h+(expected?(expected===h?' — corrisponde':' — NON corrisponde'):'');out.append(p);link(new Blob([h+'  '+fs[0].name+'\n'],{type:'text/plain'}),'sha256.txt');return}
if(m==='converti'){let items={},type=$('#format').value,ext=type.split('/')[1];for(let i=0;i<fs.length;i++){note('Immagine '+(i+1)+' / '+fs.length);const b=await convert(fs[i],Number($('#size').value),type,Number($('#quality').value)/100);if(fs.length===1){progress('running','Immagini convertite',1,1);link(b,'immagine.'+ext,'Scarica immagine',fs[0]);return}items['immagine-'+(i+1)+'.'+ext]=new Uint8Array(await b.arrayBuffer());progress('running','Immagini convertite',i+1,fs.length)}await zip(items,'immagini.zip');return}
if(m==='unisci'){if(fs.length<2)throw Error('Seleziona almeno due PDF.');const result=await PDFDocument.create();let done=0;for(const f of fs){const d=await pdf(f);for(const p of await result.copyPages(d,d.getPageIndices()))result.addPage(p);progress('running','PDF uniti',++done,fs.length)}link(await savePDF(result),'unito.pdf');return}
if(m==='dividi'){const d=await pdf(fs[0]),pages=ranges($('#ranges').value,d.getPageCount());if($('#split').value==='each'){let items={};let done=0;for(const i of pages){const result=await PDFDocument.create();result.addPage((await result.copyPages(d,[i]))[0]);items['pagina-'+(i+1)+'.pdf']=new Uint8Array(await result.save());progress('running','Pagine estratte',++done,pages.length)}await zip(items,'pagine.zip')}else{const result=await PDFDocument.create();for(const p of await result.copyPages(d,pages))result.addPage(p);link(await savePDF(result),'estratto.pdf')}return}
if(m==='oscura'){await previewRed(fs[0]);return}
if(m==='ocr'){const T=await import('/assets/vendor/ocr.js');let worker,d;try{worker=await T.createWorker($('#lang').value.split('+'),1,{workerPath:location.origin+'/assets/vendor/worker.min.js',corePath:location.origin+'/assets/vendor/core',langPath:location.origin+'/assets/vendor/lang',workerBlobURL:false,logger:x=>{if(x.status)note(x.status+' '+Math.round((x.progress||0)*100)+'%');if(x.status==='recognizing text'&&Number.isFinite(x.progress))progress('running','OCR: riconoscimento pagina corrente',Math.round(Math.max(0,Math.min(1,x.progress))*100),100)}});let text=[];if(fs[0].type==='application/pdf'||/\.pdf$/i.test(fs[0].name)){d=await pdfjs(fs[0]);for(let i=1;i<=d.numPages;i++){const {c}=await render(d,i,2000);text.push('Pagina '+i+'\n'+(await worker.recognize(c)).data.text);c.width=c.height=1;progress('running','Pagine OCR riconosciute',i,d.numPages)}}else{text.push((await worker.recognize(fs[0])).data.text);progress('running','Immagini OCR riconosciute',1,1)}const ta=document.createElement('textarea');ta.rows=12;ta.readOnly=true;ta.value=text.join('\n\n');out.append(ta);link(new Blob([ta.value],{type:'text/plain;charset=utf-8'}),'testo-ocr.txt')}finally{if(worker)await worker.terminate();if(d)await d.destroy()}return}
const d=await pdfjs(fs[0]);try{const result=m==='comprimi'?await PDFDocument.create():null,items={};for(let i=1;i<=d.numPages;i++){note('Pagina '+i+' / '+d.numPages);const {c,v}=await render(d,i,Number($('#size').value));if(result)await addRaster(result,c,v,Number($('#quality').value)/100);else{const type=$('#format').value;items['pagina-'+i+'.'+type.split('/')[1]]=new Uint8Array(await (await blob(c,type)).arrayBuffer())}c.width=c.height=1;progress('running','Pagine elaborate',i,d.numPages)}if(result){const b=await savePDF(result);link(b,'compresso.pdf','Scarica PDF compresso',fs[0]);note('Originale '+fs[0].size+' byte; risultato '+b.size+' byte. '+(b.size>=fs[0].size?'Il risultato non è più piccolo.':''))}else await zip(items,'pagine-immagini.zip')}finally{await d.destroy()}}
const initial=new URLSearchParams(location.search).get('op');if(desc[initial])op.value=initial;
op.addEventListener('change',()=>{if(red)red.d.destroy();setup();history.replaceState(null,'','?op='+encodeURIComponent(op.value))});reset.onclick=()=>{if(red)red.d.destroy();setup()};form.onsubmit=async e=>{e.preventDefault();if(busy)return;if(red)await red.d.destroy();clear();busy=true;run.disabled=op.disabled=reset.disabled=true;note('Elaborazione…');progress('running');try{await execute();progress('done',red?'Anteprima pronta':'Operazione completata');if(!red&&status.textContent.startsWith('Elaborazione'))note('Completato. Scarica il risultato.')}catch(e){progress('error');note('Errore: '+(e.message||e))}finally{busy=false;run.disabled=op.disabled=reset.disabled=false}};setup();
