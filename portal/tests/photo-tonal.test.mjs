import assert from 'node:assert/strict';
import {correctDocumentTone} from '../current/photo-geometry.mjs';
const W=480,H=320;
function image(fn,w=W,h=H){const d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)d.set([...fn(x,y),255],(y*w+x)*4);return d}
const px=(d,x,y)=>Array.from(d.slice((y*W+x)*4,(y*W+x)*4+3));
const fixture=()=>image((x,y)=>x>40&&x<190&&y>=100&&y<112?[23,23,23]:x>40&&x<90&&y>=160&&y<180?[160,32,32]:x<240?[133,133,133]:[230,230,230]);
let d=fixture();let s=correctDocumentTone(d,W,H,{shadow:true});assert(s.shadowApplied);assert(px(d,60,40)[0]>=195);assert.deepEqual(px(d,400,40),[230,230,230]);assert.deepEqual(px(d,100,105),[23,23,23]);assert.deepEqual(px(d,60,170),[160,32,32]);
d=image(()=>[78,78,78]);let original=d.slice();assert.equal(correctDocumentTone(d,W,H,{shadow:true}).shadowApplied,false);assert.deepEqual(d,original);
d=image(()=>[65,145,200]);original=d.slice();correctDocumentTone(d,W,H,{shadow:true,contrast:true});assert.deepEqual(d,original);
d=image((x,y)=>x<240?[100,100,100]:[175,175,175]);s=correctDocumentTone(d,W,H,{contrast:true});assert(s.contrastApplied);assert(px(d,60,40)[0]<100);assert(px(d,400,40)[0]>175);
d=fixture();original=d.slice();correctDocumentTone(d,W,H);assert.deepEqual(d,original);
assert.throws(()=>correctDocumentTone(new Uint8Array(4),100,100,{shadow:true}));
d=fixture();const start=performance.now();correctDocumentTone(d,W,H,{shadow:true,contrast:true});console.log('BENCHMARK_TONE '+JSON.stringify({pixels:W*H,elapsedMs:performance.now()-start,sourceBytes:d.byteLength}));assert(d.every((v,i)=>i%4!==3||v===255));
console.log('PASS 14 tonal protection assertions');
