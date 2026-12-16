import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium as pw} from '../current/node_modules/playwright-core/index.mjs';
import chromium from '../current/node_modules/@sparticuz/chromium/build/index.js';
const rows=(await fs.readFile('../../docs/webinsolito-registro-revisione.tsv','utf8')).trim().split('\n').slice(1).map(l=>l.split('\t'));
const urls=rows.filter(r=>!r[3].startsWith('ritirata')).flatMap(r=>[r[0],r[2]]);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost').pathname;let f=path.join('public',u);if(u.endsWith('/'))f=path.join(f,'index.html');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const errors=[];let passed=0;
try{
 browser=await pw.launch({executablePath:await chromium.executablePath(),args:[...chromium.args.filter(a=>!a.includes('imagesEnabled=false')),'--disable-dev-shm-usage','--no-sandbox'],headless:true});
 const page=await browser.newPage({serviceWorkers:'block'});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 for(const width of [390,1280]){
  await page.setViewportSize({width,height:844});
  for(const u of urls){try{
    const r=await page.goto('http://127.0.0.1:'+server.address().port+u,{waitUntil:'domcontentloaded',timeout:15000});
    assert.equal(r.status(),200);
    const x=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,title:document.title,w:document.documentElement.scrollWidth,viewport:innerWidth,meta:document.querySelectorAll('[data-wi-editorial]').length,votes:document.querySelectorAll('[data-wi-vote]').length,social:!!document.querySelector('meta[property="og:image"]')}));
    assert(x.h1===1&&x.title&&x.w<=x.viewport+2&&x.meta===1&&x.votes===2&&x.social,JSON.stringify(x));passed++;
  }catch(e){errors.push({u,width,error:e.message});}}
 }

 const base='http://127.0.0.1:'+server.address().port;
 for(const s of [{url:'/guide/',lang:'it',query:'foto sparite',path:'/guide/foto-icloud-non-si-sincronizzano/'},{url:'/en/guides/',lang:'en',query:'forgot password',path:'/en/guides/recover-account-without-old-phone-or-authenticator/'}]){
  await page.setViewportSize({width:320,height:800});await page.goto(base+s.url);
  await page.locator('#guide-search-input').waitFor({state:'visible'});
  assert.equal(await page.locator('[data-guide-category]').count(),106);
  await page.locator('[data-topic="account"]').click();assert((await page.locator('[data-guide-category]:visible').count())>0);
  await page.locator('#guide-search-input').fill(s.query);assert.equal(await page.locator('[data-guide-category]:visible').first().getAttribute('href'),s.path);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile guide list overflow');
  await page.goto(base+s.path);await page.locator('[data-wi-favorite]').click();assert.equal(await page.locator('[data-wi-favorite]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-wi-vote="yes"]').click();await page.reload();
  assert.equal(await page.locator('[data-wi-vote="yes"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-wi-favorite]').getAttribute('aria-pressed'),'true');
  await page.goto(base+(s.lang==='en'?'/en/favorites/':'/preferiti/'));assert(await page.locator('#wi-favorites-list a').count()>0);
  console.log('PASS '+s.lang+' mobile category search, favorites and persisted local feedback');
 }
 for(const u of ['/guide/download/','/guide/verificare-qr-code-prima-di-aprirlo/','/guide/rimuovere-gps-metadati-foto/','/en/guides/download/','/en/guides/check-qr-code-destination-before-opening/','/en/guides/remove-gps-photo-metadata-before-sharing/']){
  await page.goto(base+u);const img=page.locator('.wi-guide-screen img');assert.equal(await img.count(),1);await img.scrollIntoViewIfNeeded();const src=await img.getAttribute('src');assert(src.endsWith('.png'),u);const res=await page.request.get(base+src);assert.equal(res.status(),200,u+' '+src);assert.equal(res.headers()['content-type'],'image/png');const bytes=await res.body();assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');await page.waitForFunction(()=>{const x=document.querySelector('.wi-guide-screen img');return x?.complete&&x.naturalWidth>0},{},{timeout:10000});await img.evaluate(x=>x.decode());console.log('PASS rendered '+u+' '+src);
 }console.log('PASS six authentic screenshot references');


 await page.setViewportSize({width:390,height:844});
 for(const s of [{path:'/en/tools/lab/',select:'#op',desc:'#lab-desc',fields:'#lab-fields',ops:9},{path:'/en/tools/studio/',select:'#studio-op',desc:'#studio-desc',fields:'#studio-fields',ops:15}]){
  await page.goto(base+s.path);await page.locator(s.desc).waitFor({state:'visible'});
  await page.waitForFunction(sel=>document.querySelector(sel)?.textContent.trim().length>0,s.desc);
  const values=await page.locator(s.select+' option').evaluateAll(a=>a.map(x=>x.value));
  assert.equal(values.length,s.ops);
  for(const v of values){await page.locator(s.select).selectOption(v);assert((await page.locator(s.desc).textContent()).trim().length>15);assert(await page.locator(s.fields+' input,'+s.fields+' textarea').count()>0);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),s.path+' '+v);}
  console.log('PASS '+s.ops+' English operation forms '+s.path);
 }
 await page.goto(base+'/en/tools/lab/?op=qr');await page.locator('#qr-text').fill('WEBINSOLITO ENGLISH TEST');await page.locator('#run').click();await page.locator('canvas.wi-qr-preview').waitFor();
 const qr=page.locator('.wi-download').last();await qr.waitFor();assert.match(await qr.textContent(),/Download QR PNG/);
 assert.equal(await page.locator('.wi-operation-progress').getAttribute('data-state'),'done');
 await page.goto(base+'/en/tools/lab/?op=verifica');await page.locator('#files').setInputFiles({name:'abc.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});await page.locator('#expected').fill('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');await page.locator('#run').click();await page.getByText('— matches',{exact:false}).waitFor();console.log('PASS English QR and SHA256 operations');
 await page.goto(base+'/en/tools/studio/?op=etichette');await page.locator('#label-text').fill('ENGLISH TEST');await page.locator('#count').fill('4');await page.locator('#studio-run').click();await page.locator('.wi-download').last().waitFor({timeout:20000});assert.match(await page.locator('.wi-download').last().textContent(),/Download/);
 console.log('PASS English label generation');

}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));await fs.writeFile('editorial-browser-report.json',JSON.stringify({passed,expected:urls.length*2,errors},null,2))}
assert.equal(errors.length,0,JSON.stringify(errors));console.log('PASS '+passed+' real browser guide navigations');
