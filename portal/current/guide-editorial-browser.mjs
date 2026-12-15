import fs from 'node:fs/promises';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const base='http://127.0.0.1:8765';
const srv=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory','editorial-preview'],{stdio:'ignore'});
const inventory=JSON.parse(await fs.readFile('guide-editorial-report.json','utf8')).articles;
let browser;const failures=[],checks=[];
try{
 for(let i=0;i<60;i++){try{if((await fetch(base+'/guide/')).ok)break}catch{}await new Promise(r=>setTimeout(r,150));}
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1280,height:900}}),page=await context.newPage();
 const test=async(name,fn)=>{try{await fn();checks.push(name);console.log('PASS '+name)}catch(e){failures.push({name,error:String(e)});console.log('FAIL '+name+' '+e.message)}};
 const goto=async(p)=>{const r=await page.goto(base+p,{waitUntil:'domcontentloaded'});assert(r?r.ok():new URL(page.url()).pathname===new URL(base+p).pathname,p);};
 await test('Italian catalog inventory',async()=>{await goto('/guide/');await page.locator('.wi-editorial-controls').waitFor();assert.equal(await page.locator('[data-editorial-card]').count(),inventory.it)});
 const italian=await page.locator('[data-editorial-card]').evaluateAll(xs=>xs.map(x=>x.getAttribute('href')));
 await test('category and device filters',async()=>{await page.getByLabel('Categoria',{exact:true}).selectOption('network');const n=await page.locator('[data-editorial-card]:visible').count();assert(n>0&&n<inventory.it);await page.getByLabel('Dispositivo o sistema').selectOption('network');assert(await page.locator('[data-editorial-card]:visible').count()>0);await page.getByRole('button',{name:'Azzera filtri'}).click();assert.equal(await page.locator('[data-editorial-card]:visible').count(),inventory.it)});
 await test('full text search mdsched',async()=>{await page.getByRole('searchbox',{name:'Cerca nelle guide'}).fill('mdsched');await page.locator('[data-editorial-card][href="/guide/testare-ram-difettosa-windows-11/"]:visible').waitFor();assert(await page.locator('[data-editorial-card]:visible').count()<inventory.it)});
 await test('article favorite persists and recent',async()=>{await goto('/guide/backup/');await page.getByRole('button',{name:'Salva nei preferiti'}).click();await page.reload();await page.getByRole('button',{name:'Rimuovi dai preferiti'}).waitFor();await goto('/guide/');await page.getByRole('button',{name:'Preferite',exact:true}).click();assert.equal(await page.locator('[data-editorial-card]:visible').count(),1);await page.getByRole('button',{name:'Consultate di recente'}).click();assert.equal(await page.locator('[data-editorial-card][href="/guide/backup/"]:visible').count(),1)});
 await test('legacy topic hash',async()=>{await goto('/guide/backup/');await goto('/guide/#argomento-account');await page.locator('.wi-editorial-controls').waitFor();assert.equal(await page.getByLabel('Categoria',{exact:true}).inputValue(),'accounts');assert(await page.locator('[data-editorial-card]:visible').count()<inventory.it)});
 await test('browser URL parser safety examples',async()=>{await goto('/guide/verificare-qr-code-prima-di-aprirlo/');const hosts=await page.evaluate(()=>['https://servizio.example/aiuto','https://servizio.example.conferma.invalid/paga','https://servizio.example@conferma.invalid/paga','https://servizio.example:8443/paga'].map(s=>{const u=new URL(s);return [u.hostname,u.username,u.port]}));assert.deepEqual(hosts,[['servizio.example','',''],['servizio.example.conferma.invalid','',''],['conferma.invalid','servizio.example',''],['servizio.example','','8443']]);});
 await test('converted smartphone table',async()=>{await goto('/guide/recuperare-dati-smartphone-schermo-rotto/');assert.equal(await page.locator('.wi-table-wrap table').count(),1);assert.equal(await page.locator('.wi-table-wrap thead th').count(),3)});
 await test('English catalog inventory',async()=>{await goto('/en/guides/');await page.locator('.wi-editorial-controls').waitFor();assert.equal(await page.locator('[data-editorial-card]').count(),inventory.en)});
 const english=await page.locator('[data-editorial-card]').evaluateAll(xs=>xs.map(x=>x.getAttribute('href')));
 await test('every article mobile metadata and layout',async()=>{const bad=[];await page.setViewportSize({width:390,height:844});for(const p of [...italian,...english]){try{await goto(p);const r=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+3,meta:!!document.querySelector('[data-guide-meta]'),title:!!document.querySelector('main h1'),article:!!document.querySelector('article')}));if(r.overflow||!r.meta||!r.title||!r.article)bad.push({p,...r});}catch(e){bad.push({p,error:e.message})}}assert.equal(bad.length,0,JSON.stringify(bad))});
 await fs.mkdir('editorial-screenshots',{recursive:true});
 for(const width of [390,768,1440])await test('responsive catalog and article '+width,async()=>{await page.setViewportSize({width,height:900});for(const [name,p] of [['catalog','/guide/'],['table','/guide/recuperare-dati-smartphone-schermo-rotto/'],['backup','/guide/backup/']]){await goto(p);await page.locator(name==='catalog'?'.wi-editorial-controls':'[data-guide-meta]').waitFor();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),p);await page.screenshot({path:'editorial-screenshots/'+name+'-'+width+'.png'});}});
 await context.close();
}finally{await browser?.close();srv.kill();await fs.writeFile('guide-browser-report.json',JSON.stringify({checks,failures},null,2))}
assert.equal(failures.length,0,JSON.stringify(failures));
