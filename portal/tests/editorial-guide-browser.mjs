import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium as pw} from '../current/node_modules/playwright-core/index.mjs';
import chromium from '../current/node_modules/@sparticuz/chromium/build/index.js';
const rows=(await fs.readFile('../../docs/webinsolito-registro-revisione.tsv','utf8')).trim().split('\n').slice(1).map(l=>l.split('\t'));
const urls=rows.filter(r=>!r[3].startsWith('ritirata')).flatMap(r=>[r[0],r[2]]);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg'};
const server=http.createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost').pathname;let f=path.join('public',u);if(u.endsWith('/'))f=path.join(f,'index.html');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const errors=[];let passed=0;
try{
 browser=await pw.launch({executablePath:await chromium.executablePath(),args:[...chromium.args,'--disable-dev-shm-usage','--no-sandbox'],headless:true});
 const page=await browser.newPage();
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 for(const width of [390,1280]){
  await page.setViewportSize({width,height:844});
  for(const u of urls){try{
    const r=await page.goto('http://127.0.0.1:'+server.address().port+u,{waitUntil:'domcontentloaded',timeout:15000});
    assert.equal(r.status(),200);
    const x=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,title:document.title,w:document.documentElement.scrollWidth,viewport:innerWidth}));
    assert(x.h1===1&&x.title&&x.w<=x.viewport+2,JSON.stringify(x));passed++;
  }catch(e){errors.push({u,width,error:e.message});}}
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));await fs.writeFile('editorial-browser-report.json',JSON.stringify({passed,expected:urls.length*2,errors},null,2))}
assert.equal(errors.length,0,JSON.stringify(errors));console.log('PASS '+passed+' real browser guide navigations');
