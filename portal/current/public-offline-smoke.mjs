import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium as pw} from 'playwright-core';
import chromium from '@sparticuz/chromium';
import {PDFDocument,StandardFonts} from 'pdf-lib';
const base='https://webinsolito.vercel.app',checks=[];
const browser=await pw.launch({executablePath:await chromium.executablePath(),args:[...chromium.args.filter(a=>a!=='--disable-web-security'),'--disable-gpu','--disable-dev-shm-usage','--no-sandbox'],headless:true});
const context=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:800}}),page=await context.newPage();
page.setDefaultTimeout(45000);
page.on('pageerror',e=>console.log('PUBLIC BROWSER ERROR '+e.message));
page.on('response',r=>{if(r.url().includes('offline-manifest'))console.log('PUBLIC MANIFEST RESPONSE '+r.status()+' '+r.url())});
page.on('requestfailed',r=>{if(r.url().includes('offline-manifest'))console.log('PUBLIC MANIFEST FAILED '+r.failure()?.errorText)});
function pass(n){checks.push(n);console.log('PUBLIC PASS '+n)}
async function download(click){
  const [dl]=await Promise.all([page.waitForEvent('download'),click()]);
  return new Uint8Array(await fs.readFile(await dl.path()));
}
try{
  for(const path of ['/offline-manifest.json','/assets/offline.js','/sw.js','/assets/studio.js','/assets/lab.js','/public/offline-manifest.json','/public/assets/studio.js','/browser-verification.json']){
    for(const prepare of [false,true]){
      try{
        const r=await fetch(base+path,{headers:prepare?{'X-WI-Offline-Prepare':'1'}:{},redirect:'follow'});
        const text=await r.text();console.log('PUBLIC HTTP '+JSON.stringify({path,prepare,status:r.status,url:r.url,contentType:r.headers.get('content-type'),body:text.slice(0,200)}));
      }catch(e){console.log('PUBLIC HTTP ERROR '+path+' '+e.message)}
    }
  }
  const res=await page.goto(base+'/offline/',{waitUntil:'domcontentloaded'});
  assert.equal(res.status(),200);
  assert.equal(new URL(page.url()).origin,base);
  await page.locator('#offline-go').click();
  await page.locator('#offline-status').filter({hasText:/Preparazione completata|Preparazione non completata/}).waitFor({timeout:180000});
  const status=await page.locator('#offline-status').innerText();console.log('PUBLIC CACHE '+status);
  assert.match(status,/Preparazione completata/);pass('public-offline-preparation');
  const cache=await page.evaluate(async()=>{const r=await fetch('/offline-manifest.json',{cache:'no-store'}),m=await r.json(),p=await (await caches.match('/__wi_offline_active__',{cacheName:'wi-offline-meta-v2'})).json(),c=await caches.open(p.active);return {expected:m.files.length,actual:(await c.keys()).length,bytes:m.files.reduce((a,f)=>a+f.bytes,0),complete:(await Promise.all(m.files.map(f=>c.match(f.url)))).every(Boolean)}});
  assert.equal(cache.actual,cache.expected);assert(cache.complete);console.log('PUBLIC CACHE VERIFIED '+JSON.stringify(cache));pass('public-cache-complete');
  await context.setOffline(true);
  await page.goto(base+'/strumenti/lab/?op=qr');await page.locator('#qr-text').fill('WEBINSOLITO PUBLIC OFFLINE');await page.locator('#run').click();await page.locator('canvas.wi-qr-preview').waitFor();
  const qr=await download(()=>page.locator('.wi-download').last().click());assert.equal(qr[0],137);assert.equal(qr[1],80);pass('public-offline-qr');
  await page.goto(base+'/strumenti/studio/?op=etichette');await page.locator('#label-text').fill('COLLAUDO PUBBLICO');await page.locator('#count').fill('3');await page.locator('#studio-run').click();await page.locator('.wi-download').last().waitFor();
  const labels=await download(()=>page.locator('.wi-download').last().click());assert.equal((await PDFDocument.load(labels)).getPageCount(),1);pass('public-offline-labels');
  const d=await PDFDocument.create(),font=await d.embedFont(StandardFonts.Helvetica);for(let i=0;i<2;i++)d.addPage().drawText('PAGINA '+(i+1),{x:30,y:500,font});
  const file={name:'prova.pdf',mimeType:'application/pdf',buffer:Buffer.from(await d.save())};
  await page.goto(base+'/strumenti/studio/?op=pdf');await page.locator('#file').setInputFiles(file);await page.locator('#studio-run').click();await page.getByText('Anteprime pronte.',{exact:false}).waitFor();await page.getByRole('button',{name:'Esporta PDF modificato'}).click();await page.locator('.wi-download').last().waitFor();const pdf=await download(()=>page.locator('.wi-download').last().click());assert.equal((await PDFDocument.load(pdf)).getPageCount(),2);pass('public-offline-pdf');
  console.log('PUBLIC GATE PASS '+checks.length+' checks');
}finally{await context.close();await browser.close()}
