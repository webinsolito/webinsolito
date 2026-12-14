'use strict';
const LEGACY='wi-offline-20261213-studio4-r5',META='wi-offline-meta-v2',PREFIX='wi-offline-pack-v2-',POINTER='/__wi_offline_active__';
const validName=n=>typeof n==='string'&&(n===LEGACY||n.startsWith(PREFIX));
async function pointer(){try{const r=await caches.match(POINTER,{cacheName:META});if(r){const p=await r.json();if(validName(p.active))return p}}catch{}return {active:LEGACY,previous:null,revision:null}}

self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('range'))return;
  // Preparation must retrieve fresh network bytes, never reuse the previous pack.
  if(r.headers.get('X-WI-Offline-Prepare')==='1'){e.respondWith(fetch(r));return}
  e.respondWith((async()=>{
    let response;
    try{response=await fetch(r);if(response.status<500||response.status>599)return response}catch{}
    try{
      const p=await pointer(),names=await caches.keys();
      const active=names.includes(p.active)?p.active:validName(p.previous)&&names.includes(p.previous)?p.previous:null;
      if(active){const saved=await caches.match(r,{cacheName:active,ignoreSearch:r.mode==='navigate'});if(saved)return saved}
    }catch{}
    return response||new Response('Risorsa non preparata per la modalità offline.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  })());
});
