import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const origin='https://webinsolito.vercel.app/updates/stampa-tagliandi/';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const keyHex='302a300506032b65700321007b95f022c516fcd1274c1542f71d303a30833bf773a1279ba6c85de5fc72a986';
assert.equal(keyHex.length,88,'Ed25519 SPKI key must contain 44 bytes');
const key=crypto.createPublicKey({key:Buffer.from(keyHex,'hex'),format:'der',type:'spki'});
const expected={221:'6d36a2c82768e948fb71063827efe65b5fa4406dd1256f1d24704cc3ecfa523f',236:'ef7652347ae95a6df136d10ab4ad5f2a72706a124c132ef80fb6074969a64d4b'};
const expectedActive={Manifest:'eyJkb21haW4iOiJTdGFtcGFUYWdsaWFuZGktUmVjb3ZlcnktdjEiLCJ2ZXJzaW9uIjoyMzcsInByb2R1Y3QiOiJTdGFtcGFUYWdsaWFuZGkiLCJhcmNoaXRlY3R1cmUiOiJ3aW5kb3dzLWFtZDY0Iiwic2l6ZSI6NzIyMTc2MCwic2hhMjU2IjoiOGJiZGVmYTliMGZkOWVjMmE3YmVhNzk1ZTFjOGNmMGIyNWM2ZTcyN2ZlMzg0YjI4NjE2MjA1NWEwNGZjOGY5NyJ9',Signature:'De+FE95lkSU3lRYdVgzX8Wq98LMPDvT6mRU43g0bQxrflWAFoMihlN89z6T4xVLuxRrElSDoCic8O1KjTeobDg=='};
async function get(name){
 const r=await fetch(origin+name,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(60000)});
 assert.equal(r.status,200,name);const b=Buffer.from(await r.arrayBuffer());assert(b.length<12000000);return b;
}
function verify(b,v){
 if(expected[v])assert.equal(hash(b),expected[v]);
 const p=JSON.parse(b),signed=Buffer.from(p.Manifest,'base64'),m=JSON.parse(signed),payload=Buffer.from(p.Payload,'base64');
 assert(crypto.verify(null,signed,key,Buffer.from(p.Signature,'base64')),'signature '+v);
 assert.equal(m.domain,'StampaTagliandi-Recovery-v1');assert.equal(m.version,v);assert.equal(m.product,'StampaTagliandi');assert.equal(m.architecture,'windows-amd64');assert.equal(m.size,payload.length);assert.equal(m.sha256,hash(payload));
 return {version:v,bytes:b.length,sha256:hash(b),payloadSha256:m.sha256,manifest:{Manifest:p.Manifest,Signature:p.Signature}};
}
const latest=await get('latest.json');assert.deepEqual(JSON.parse(latest),expectedActive,'Production has changed; do not roll it back');
const packages=await Promise.all([221,236,237].map(v=>get('v'+v+'.stupdate')));
const records=packages.map((b,i)=>verify(b,[221,236,237][i]));
assert.deepEqual(records[2].manifest,expectedActive);assert.deepEqual(await get('latest.json'),latest,'Concurrent change to public manifest');
const report={latestSha256:hash(latest),records:records.map(({manifest,...r})=>r)};
await fs.writeFile('editorial-updater-report.json',JSON.stringify(report,null,2));
if(process.argv.includes('--verify-output')){
 for(let i=0;i<3;i++)assert.deepEqual(await fs.readFile('public/updates/stampa-tagliandi/v'+records[i].version+'.stupdate'),packages[i]);
 assert.deepEqual(await fs.readFile('public/updates/stampa-tagliandi/latest.json'),latest);
 console.log('PASS all public updater bytes and original signatures');process.exit(0);
}
for(let i=1;i<3;i++){
 const v=records[i].version,folder='release-assets/stampa-tagliandi-v'+v;
 await fs.mkdir(folder,{recursive:true});
 const parts=[];for(let start=0,n=0;start<packages[i].length;start+=900000,n++){
  const name='part-'+n+'.txt';await fs.writeFile(folder+'/'+name,packages[i].subarray(start,start+900000));parts.push(name);
 }
 await fs.writeFile(folder+'/integrity.json',JSON.stringify({...report.records[i],parts},null,2)+'\n');
}
await fs.writeFile('release-assets/stampa-tagliandi-v237/latest.json',latest);
const assembler = [
"import fs from 'node:fs/promises';",
"import crypto from 'node:crypto';",
"import assert from 'node:assert/strict';",
"const hash=b=>crypto.createHash('sha256').update(b).digest('hex');",
"const key=crypto.createPublicKey({key:Buffer.from("+JSON.stringify(keyHex)+",'hex'),format:'der',type:'spki'});",
"const specs="+JSON.stringify(report.records)+";",
"const expectedLatest="+JSON.stringify(report.latestSha256)+";",
"const dir='public/updates/stampa-tagliandi'; await fs.mkdir(dir,{recursive:true});",
"for (const r of specs){",
" const folder='release-assets/stampa-tagliandi'+(r.version===221?'':'-v'+r.version);",
" const names=r.version===221?Array.from({length:9},(_,i)=>'part-'+i+'.txt'):JSON.parse(await fs.readFile(folder+'/integrity.json','utf8')).parts;",
" const b=Buffer.concat(await Promise.all(names.map(n=>fs.readFile(folder+'/'+n))));",
" assert.equal(b.length,r.bytes);assert.equal(hash(b),r.sha256);",
" const p=JSON.parse(b),signed=Buffer.from(p.Manifest,'base64'),m=JSON.parse(signed),payload=Buffer.from(p.Payload,'base64');",
" assert(crypto.verify(null,signed,key,Buffer.from(p.Signature,'base64')));assert.equal(m.domain,'StampaTagliandi-Recovery-v1');assert.equal(m.version,r.version);assert.equal(m.product,'StampaTagliandi');assert.equal(m.architecture,'windows-amd64');assert.equal(m.size,payload.length);assert.equal(m.sha256,hash(payload));assert.equal(m.sha256,r.payloadSha256);",
" await fs.writeFile(dir+'/v'+r.version+'.stupdate',b);",
" if(r.version===237){const latest=await fs.readFile(folder+'/latest.json');assert.equal(hash(latest),expectedLatest);assert.deepEqual(JSON.parse(latest),{Manifest:p.Manifest,Signature:p.Signature});await fs.writeFile(dir+'/latest.json',latest);}",
"}",
"await assert.rejects(fs.access('public/release-assets'));await assert.rejects(fs.access('public/stampa-release-assemble.mjs'));console.log('STAMPA UPDATES VERIFIED 221,236,237');"
].join('\n')+'\n';
await fs.writeFile('stampa-release-assemble.mjs',assembler);
const cfg=JSON.parse(await fs.readFile('vercel.json','utf8'));
const existing=cfg.headers.find(x=>x.source==='/updates/stampa-tagliandi/v221.stupdate');assert(existing);
for(const v of [236,237]){const source='/updates/stampa-tagliandi/v'+v+'.stupdate';if(!cfg.headers.some(x=>x.source===source))cfg.headers.push({...existing,source});}
await fs.writeFile('vercel.json',JSON.stringify(cfg)+'\n');
console.log('PASS signed public packages; recovered candidate-only files',JSON.stringify(report));
