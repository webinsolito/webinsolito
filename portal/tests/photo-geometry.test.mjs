import assert from 'node:assert/strict';
import {normalizeCorners,sampleRGB} from '../current/photo-geometry.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function permutations(xs){return xs.length===0?[[]]:xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>i!==j)).map(p=>[x,...p]))}
const q=[[10,20],[160,30],[170,140],[20,150]];
for(const p of permutations(q))assert.deepEqual(normalizeCorners(p,200,200),q);
const invalid=[["duplicate",[[0,0],[0,0],[100,100],[0,100]]],["collinear",[[10,10],[40,10],[60,10],[80,10]]],["concave",[[0,0],[100,0],[20,20],[0,100]]],["outside",[[-1,0],[100,0],[100,100],[0,100]]],["nan",[[NaN,0],[100,0],[100,100],[0,100]]],["small",[[0,0],[10,0],[10,10],[0,10]]],["missing",[[0,0],[100,0],[0,100]]]];
for(const [name,p] of invalid)assert.throws(()=>normalizeCorners(p,200,200),Error,name);
const src=new Uint8ClampedArray([0,10,20,255,100,110,120,255,100,110,120,255,200,210,220,255]),dest=new Uint8ClampedArray(4);
for(const [x,y,want] of [[.5,.5,[100,110,120,255]],[0,0,[0,10,20,255]],[4,4,[200,210,220,255]],[.25,.25,[50,60,70,255]]]){sampleRGB(src,2,2,x,y,dest,0);assert.deepEqual([...dest],want)}
console.log('PASS 35 photo geometry checks');
