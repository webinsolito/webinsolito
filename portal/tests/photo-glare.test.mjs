import assert from 'node:assert/strict';
import {reviewDocumentGlare} from '../current/photo-geometry.mjs';
let n=0;const check=(v,m)=>{assert(v,m);n++};
const W=480,H=320;
function image(fn,w=W,h=H){const d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,p=fn(x,y);d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=255}return d}
const px=(d,x,y)=>d[(y*W+x)*4];
const sample=(x,y)=>x>=192&&x<256&&y>=128&&y<192?(x>=210&&x<234&&y>=144&&y<148?[22,22,22]:x>=210&&x<230&&y>=160&&y<164?[160,32,32]:[246,246,246]):x>=320&&x<352&&y>=128&&y<160?[255,255,255]:[205,205,205];
let d=image(sample),old=d.slice(),r=reviewDocumentGlare(d,W,H);
check(r.status==='clipped','clipped warning');check(r.clippedTiles>0);check(r.suspectTiles>r.clippedTiles);check(d.every((x,i)=>x===old[i]),'review only is non-destructive');
r=reviewDocumentGlare(d,W,H,{attenuate:true});check(r.attenuatedPixels>0);check(px(d,220,136)<246);check(px(d,330,138)===255);check(px(d,220,145)===22);check(px(d,220,161)===160);check(px(d,60,40)===205);check(d.every((x,i)=>i%4!==3||x===255));
for(const [rgb,status] of [[[255,255,255],'clear'],[[220,220,220],'clear'],[[65,145,200],'uncertain']]){d=image(()=>rgb);old=d.slice();r=reviewDocumentGlare(d,W,H,{attenuate:true});check(r.status===status);check(d.every((x,i)=>x===old[i]))}
d=image((x,y)=>x>=192&&x<256&&y>=128&&y<192?[246,246,246]:[205,205,205]);r=reviewDocumentGlare(d,W,H,{attenuate:true});check(r.status==='attenuated');
d=image((x,y)=>x<W/2?[205,205,205]:[250,250,250]);old=d.slice();r=reviewDocumentGlare(d,W,H,{attenuate:true});check(r.attenuatedPixels===0);check(d.every((x,i)=>x===old[i]));
try{reviewDocumentGlare(new Uint8Array(4),100,100);assert.fail()}catch{n++}
const w=1200,h=900,frame=image((x,y)=>x>=450&&x<600&&y>=350&&y<500?[246,246,246]:[205,205,205],w,h);
for(let i=0;i<3;i++)reviewDocumentGlare(frame.slice(),w,h,{attenuate:true});
const times=[];let stats;for(let i=0;i<7;i++){const f=frame.slice(),start=performance.now();stats=reviewDocumentGlare(f,w,h,{attenuate:true});times.push(performance.now()-start)}times.sort((a,b)=>a-b);check(stats.attenuatedPixels>0);check(stats.analysisBytes<16000);console.log('BENCHMARK_GLARE '+JSON.stringify({pixels:w*h,iterations:7,medianMs:times[3],minMs:times[0],maxMs:times[6],analysisBytes:stats.analysisBytes,rgbaBytes:frame.byteLength}));console.log('PASS '+n+' glare review assertions');
