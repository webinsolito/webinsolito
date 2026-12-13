'use strict';
const NAME='wi-offline-20261213-studio4-r5';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const n of await caches.keys())if(n.startsWith('wi-offline-')&&n!==NAME)await caches.delete(n);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
  e.respondWith((async()=>{
    let response;
    try{response=await fetch(e.request);if(response.status<500||response.status>599)return response}catch{}
    try{
      const cache=await caches.open(NAME);
      const saved=await cache.match(e.request,{ignoreSearch:e.request.mode==='navigate'});
      if(saved)return saved;
    }catch{}
    return response||new Response('Risorsa non preparata per la modalità offline.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  })());
});
