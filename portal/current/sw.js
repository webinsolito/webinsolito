
'use strict';
const NAME='wi-offline-20261213-studio3-r4';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const n of await caches.keys())if(n.startsWith('wi-offline-')&&n!==NAME)await caches.delete(n);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;e.respondWith((async()=>{try{return await fetch(e.request)}catch(err){const c=await caches.open(NAME),r=await c.match(e.request,{ignoreSearch:e.request.mode==='navigate'});if(r)return r;return new Response('Risorsa non preparata per la modalità offline.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}})())});
