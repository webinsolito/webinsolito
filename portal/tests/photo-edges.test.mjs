import assert from 'node:assert/strict';
import {detectDocumentCorners} from '../current/photo-geometry.mjs';
function fixture(bg,fg,kind){
 const w=120,h=100,d=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let inside=x>=20&&x<=99&&y>=15&&y<=84;
  if(kind==="two")inside=(x>=5&&x<=53||x>=66&&x<=114)&&y>=10&&y<=89;
  if(kind==="touch")inside=x<=90&&y>=15&&y<=84;
  let v=inside?fg:bg;if(kind==="noise"&&x===3&&y===4)v=fg;if(kind==="text"&&inside&&x>30&&x<80&&y>35&&y<40)v=bg;
  const i=(y*w+x)*4;d.set([v,v,v,255],i);
 }return {d,w,h};
}
const cases=[[40,220,"plain",true],[220,45,"plain",true],[120,146,"plain",true],[150,124,"plain",true],[100,110,"plain",false],[120,120,"plain",false],[40,220,"noise",true],[40,220,"text",true],[40,220,"two",false],[40,220,"touch",false]];
for(const [bg,fg,kind,ok] of cases){const {d,w,h}=fixture(bg,fg,kind);const got=detectDocumentCorners(d,w,h);assert.deepEqual(got,ok?[[20,15],[99,15],[99,84],[20,84]]:null,kind+' '+bg+' '+fg)}
console.log('PASS '+cases.length+' edge contrast checks');
