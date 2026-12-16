import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const key=crypto.createPublicKey({key:Buffer.from("302a300506032b65700321007b95f022c516fcd1274c1542f71d303a30833bf773a1279ba6c85de5fc72a986",'hex'),format:'der',type:'spki'});
const specs=[{"version":221,"bytes":9378195,"sha256":"6d36a2c82768e948fb71063827efe65b5fa4406dd1256f1d24704cc3ecfa523f","payloadSha256":"3a336f693e3d7cd5bda98dddb6f242b0a257871a7d3436ca277d21dd0918b9ed"},{"version":236,"bytes":9591187,"sha256":"ef7652347ae95a6df136d10ab4ad5f2a72706a124c132ef80fb6074969a64d4b","payloadSha256":"7e463b7825417e3f649b17fdef4000aab599499518b557db6926804aa7731548"},{"version":237,"bytes":9629419,"sha256":"13ca3b79b57f96206d068e5f74b77d96e6bea9d877f78bd0b8441e789f7448f9","payloadSha256":"8bbdefa9b0fd9ec2a7bea795e1c8cf0b25c6e727fe384b286162055a04fc8f97"}];
const expectedLatest="8422b35b611b5104278023c19ecb7900dee2ce587c3435de4994da27383337be";
const dir='public/updates/stampa-tagliandi'; await fs.mkdir(dir,{recursive:true});
for (const r of specs){
 const folder='release-assets/stampa-tagliandi'+(r.version===221?'':'-v'+r.version);
 const names=r.version===221?Array.from({length:9},(_,i)=>'part-'+i+'.txt'):JSON.parse(await fs.readFile(folder+'/integrity.json','utf8')).parts;
 const b=Buffer.concat(await Promise.all(names.map(n=>fs.readFile(folder+'/'+n))));
 assert.equal(b.length,r.bytes);assert.equal(hash(b),r.sha256);
 const p=JSON.parse(b),signed=Buffer.from(p.Manifest,'base64'),m=JSON.parse(signed),payload=Buffer.from(p.Payload,'base64');
 assert(crypto.verify(null,signed,key,Buffer.from(p.Signature,'base64')));assert.equal(m.domain,'StampaTagliandi-Recovery-v1');assert.equal(m.version,r.version);assert.equal(m.product,'StampaTagliandi');assert.equal(m.architecture,'windows-amd64');assert.equal(m.size,payload.length);assert.equal(m.sha256,hash(payload));assert.equal(m.sha256,r.payloadSha256);
 await fs.writeFile(dir+'/v'+r.version+'.stupdate',b);
 if(r.version===237){const latest=await fs.readFile(folder+'/latest.json');assert.equal(hash(latest),expectedLatest);assert.deepEqual(JSON.parse(latest),{Manifest:p.Manifest,Signature:p.Signature});await fs.writeFile(dir+'/latest.json',latest);}
}
await assert.rejects(fs.access('public/release-assets'));await assert.rejects(fs.access('public/stampa-release-assemble.mjs'));console.log('STAMPA UPDATES VERIFIED 221,236,237');
