const VERSION='logariasmoi-sw-v1';
const SHELL=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const CDN=['https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js'];

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(VERSION);
    await Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})));
    await Promise.all(CDN.map(u=>fetch(u,{mode:'no-cors'}).then(r=>c.put(u,r)).catch(()=>{})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  const same=url.origin===self.location.origin;
  const lib=url.hostname==='cdn.jsdelivr.net'||(url.hostname==='www.gstatic.com'&&url.pathname.indexOf('/firebasejs/')===0);
  if(!same&&!lib)return;
  if(lib){
    e.respondWith(caches.open(VERSION).then(async c=>{
      const hit=await c.match(req);
      if(hit)return hit;
      const r=await fetch(req);
      if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());
      return r;
    }));
    return;
  }
  e.respondWith((async()=>{
    const c=await caches.open(VERSION);
    try{
      const r=await fetch(req);
      if(r&&r.ok)c.put(req,r.clone());
      return r;
    }catch(err){
      const hit=await c.match(req,{ignoreSearch:true});
      if(hit)return hit;
      if(req.mode==='navigate'){const idx=await c.match('index.html')||await c.match('./');if(idx)return idx}
      throw err;
    }
  })());
});
