
import fs from 'node:fs/promises';import path from 'node:path';import {brotliDecompressSync} from 'node:zlib';import {spawnSync} from 'node:child_process';
const base='node_modules/@sparticuz/chromium/bin',dir='/tmp/wi-chromium-libs';await fs.mkdir(dir,{recursive:true});
try{const names=await fs.readdir(base);console.log('CHROMIUM BINS '+names.join(','));for(const name of names.filter(n=>/^al.*\.tar\.br$/.test(n))){const archive=brotliDecompressSync(await fs.readFile(base+'/'+name));const out=dir+'/'+name.slice(0,-3);await fs.writeFile(out,archive);const r=spawnSync('tar',['-xf',out,'-C',dir],{encoding:'utf8'});if(r.status!==0)console.log('CHROMIUM TAR '+r.stderr);await fs.rm(out,{force:true})}
async function dirs(root){let list=[root];for(const x of await fs.readdir(root,{withFileTypes:true}))if(x.isDirectory())list.push(...await dirs(path.join(root,x.name)));return list}const paths=await dirs(dir);process.env.LD_LIBRARY_PATH=[...paths,process.env.LD_LIBRARY_PATH||''].join(':');console.log('CHROMIUM LIB PATHS '+paths.join(':'));}catch(e){console.log('CHROMIUM LIB EXTRACT '+e.message)}
await import('./build-next-prev.mjs');
