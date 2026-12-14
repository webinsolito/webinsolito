import fs from 'node:fs/promises';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium as pw} from 'playwright-core';
import chromium from '@sparticuz/chromium';
import {unzipSync} from 'fflate';
import path from 'node:path';
import http from 'node:http';
const old=execFileSync('git',['show','3b7b888d75fdc75145deadc5747026f25fb651e8:portal/current/studio-source.js'],{encoding:'utf8'});
const current=await fs.readFile('studio-source.js','utf8');
const dir=path.resolve('.tiff-benchmark');await fs.mkdir(dir,{recursive:true});
const harness=src=>{
 const start=src.indexOf('async function tiff(file)'),end=src.indexOf('function labelModels',start);
 assert(start>=0&&end>start);
 return "import {zipSync,Zip,ZipPassThrough} from 'fflate';\n"+
 "const el=t=>document.createElement(t),out=document.body,note=()=>{},canvasBlob=(c,type)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),type));let result;const download=(blob)=>{result=blob};\n"+
 src.slice(start,end)+"\nwindow.runTiff=async data=>{result=null;await tiff(new File([data],'bench.tiff'));if(!result)throw Error('Missing output');window.result=result;return result.size};";
};
for(const [name,src] of [['old',old],['new',current]])await build({stdin:{contents:harness(src),resolveDir:process.cwd(),loader:'js'},bundle:true,format:'iife',platform:'browser',outfile:path.join(dir,name+'.js')});
const count=12,width=1024,height=768,n=10,ifdSize=2+n*12+4,pixels=8+count*ifdSize,bytes=width*height,input=Buffer.alloc(pixels+count*bytes);
input.write('II');input.writeUInt16LE(42,2);input.writeUInt32LE(8,4);
let seed=123456;
for(let i=0;i<count;i++){
 const off=8+i*ifdSize,strip=pixels+i*bytes;input.writeUInt16LE(n,off);
 const tags=[[256,4,width],[257,4,height],[258,3,8],[259,3,1],[262,3,1],[273,4,strip],[277,3,1],[278,4,height],[279,4,bytes],[284,3,1]];
 for(let j=0;j<tags.length;j++){const [tag,type,value]=tags[j],p=off+2+j*12;input.writeUInt16LE(tag,p);input.writeUInt16LE(type,p+2);input.writeUInt32LE(1,p+4);input.writeUInt32LE(value,p+8)}
 input.writeUInt32LE(i===count-1?0:off+ifdSize,off+2+n*12);
 for(let k=0;k<bytes;k++){seed=(Math.imul(seed,1664525)+1013904223)|0;input[strip+k]=seed>>>24}
}
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture.tiff'){res.writeHead(200,{'Content-Type':'image/tiff'});return res.end(input)}
 if(/^\/(old|new)\.js$/.test(u.pathname)){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(await fs.readFile(path.join(dir,u.pathname.slice(1))))}
 if(u.pathname==='/old'||u.pathname==='/new'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<body><script src="'+u.pathname+'.js"></script></body>')}
 res.writeHead(404);res.end();
}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const executablePath=await chromium.executablePath();
function sample(){
 let rss=0,pss=0,pids=0,pssCount=0;
 for(const id of readdirSync('/proc').filter(v=>/^\d+$/.test(v))){
  try{const cmd=readFileSync('/proc/'+id+'/cmdline','utf8').split('\0')[0];if(cmd!==executablePath)continue;
   const status=readFileSync('/proc/'+id+'/status','utf8'),m=status.match(/^VmRSS:\s+(\d+)/m);if(!m)continue;rss+=Number(m[1]);pids++;
   try{const p=readFileSync('/proc/'+id+'/smaps_rollup','utf8').match(/^Pss:\s+(\d+)/m);if(p){pss+=Number(p[1]);pssCount++}}catch{}
  }catch{}
 }
 return {rssKiB:rss,pssKiB:pids&&pids===pssCount?pss:null,pids};
}
const results=[];
try{
 for(const name of ['old','new','new','old','old','new']){
  const browser=await pw.launch({executablePath,args:chromium.args,headless:true});
  try{
   const page=await browser.newPage();await page.goto(base+'/'+name);await page.waitForFunction(()=>typeof window.runTiff==='function');
   await page.evaluate(async()=>{window.fixture=await (await fetch('/fixture.tiff')).arrayBuffer()});
   const before=sample();assert(before.pids>0,'Chromium process measurement unavailable');let peak={...before},samples=1;
   const tick=()=>{const v=sample();samples++;peak.rssKiB=Math.max(peak.rssKiB,v.rssKiB);if(v.pssKiB!==null&&peak.pssKiB!==null)peak.pssKiB=Math.max(peak.pssKiB,v.pssKiB);else peak.pssKiB=null};
   const timer=setInterval(tick,25),start=Date.now();let size;
   try{size=await page.evaluate(()=>window.runTiff(window.fixture));tick()}finally{clearInterval(timer)}
   const elapsedMs=Date.now()-start;
   const data=await page.evaluate(async()=>{const bytes=new Uint8Array(await window.result.arrayBuffer());let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s)});
   const files=unzipSync(Buffer.from(data,'base64'));assert.equal(Object.keys(files).length,count);
   for(let i=1;i<=count;i++){const png=Buffer.from(files['pagina-'+i+'.png']);assert.equal(png.readUInt32BE(16),width);assert.equal(png.readUInt32BE(20),height)}
   const row={version:name,pages:count,inputBytes:input.length,outputBytes:size,elapsedMs,samples,baselineRSSKiB:before.rssKiB,peakRSSKiB:peak.rssKiB,deltaRSSKiB:peak.rssKiB-before.rssKiB,baselinePSSKiB:before.pssKiB,peakPSSKiB:peak.pssKiB};results.push(row);console.log('TIFF_RAM_SAMPLE '+JSON.stringify(row));
  }finally{await browser.close()}
 }
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
 const summary={};for(const version of ['old','new']){const rows=results.filter(r=>r.version===version);summary[version]={medianPeakRSSKiB:median(rows.map(r=>r.peakRSSKiB)),medianDeltaRSSKiB:median(rows.map(r=>r.deltaRSSKiB)),medianPeakPSSKiB:rows.every(r=>r.peakPSSKiB!==null)?median(rows.map(r=>r.peakPSSKiB)):null,medianElapsedMs:median(rows.map(r=>r.elapsedMs))}}
 console.log('TIFF_RAM_SUMMARY '+JSON.stringify(summary));await fs.writeFile(path.join(dir,'result.json'),JSON.stringify({results,summary},null,2));
}finally{await new Promise(r=>server.close(r))}
