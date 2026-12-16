/* Real Chromium screenshots of our own tools, no personal data. */
import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium as pw} from 'playwright-core';import chromium from '@sparticuz/chromium';
const folder='public/assets/guide-screens';await fs.mkdir(folder,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname;let f=path.join('public',u);if(u.endsWith('/'))f=path.join(f,'index.html');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const shots=[
['/strumenti/hash/','#toolpanel','hash.png','/guide/download/','/en/guides/download/','Controllo SHA-256','SHA-256 file checker','Seleziona il file e incolla il codice ufficiale. Non è un controllo antivirus.','Select the file and enter the publisher’s official hash. This is not a malware scan.'],
['/strumenti/link/','#wi-link','link.png','/guide/verificare-qr-code-prima-di-aprirlo/','/en/guides/check-qr-code-destination-before-opening/','Controllo preliminare link','Preliminary link checker','Se riesci a copiare il testo del QR, esaminane il formato senza visitare il sito. Il controllo non certifica la destinazione.','If you can copy the QR text, inspect its format without visiting the site. This check does not certify the destination.'],
['/strumenti/foto/','#wi-photo','photo.png','/guide/rimuovere-gps-metadati-foto/','/en/guides/remove-gps-photo-metadata-before-sharing/','Comprimi e ridimensiona foto','Resize and compress photos','Crea una copia JPEG locale, conserva l’originale e verifica separatamente che la posizione non sia più presente.','Create a local JPEG copy, preserve the original and separately verify that GPS data is absent.']
];
let browser;try{
 browser=await pw.launch({executablePath:await chromium.executablePath(),args:[...chromium.args,'--disable-dev-shm-usage','--no-sandbox'],headless:true});
 const page=await browser.newPage({viewport:{width:1080,height:840},deviceScaleFactor:1});
 await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
 for(const [url,selector,file,it,en,label,english,note,noteEn] of shots){
  const res=await page.goto(base+url,{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);
  const target=page.locator(selector);await target.waitFor({state:'visible'});await page.evaluate(()=>document.fonts.ready);
  await target.screenshot({path:folder+'/'+file,type:'png',animations:'disabled'});const png=await fs.readFile(folder+'/'+file);assert(png.length>2000);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert(png.readUInt32BE(16)>0&&png.readUInt32BE(20)>0);
  for(const [route,isEn] of [[it,false],[en,true]]){
   const f=path.join('public',route.slice(1),'index.html');let h=await fs.readFile(f,'utf8');
   const figure='<figure class="wi-guide-screen"><img src="/assets/guide-screens/'+file+'" alt="'+(isEn?english:label)+'" loading="eager" decoding="async"><figcaption>'+(isEn?'Actual WebInsolito interface (Italian). ':'Schermata autentica di WebInsolito. ')+(isEn?noteEn:note)+' <a href="'+url+'"'+(isEn?' hreflang="it" lang="it"':'')+'>'+(isEn?'Open tool (Italian)':'Apri lo strumento')+'</a></figcaption></figure>';
   assert(h.includes('</article>'));await fs.writeFile(f,h.replace('</article>',figure+'</article>'));
  }console.log('CAPTURED real tool interface '+url+' and inserted in IT/EN guide');
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
await fs.rm('public/editorial-capture.mjs',{force:true});
