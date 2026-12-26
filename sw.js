// 先抓新版，離線時才用快取；資料庫請求不快取
const C='ledger-32';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/media/')||u.pathname.endsWith('/v.json'))return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
// 繳費提醒
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(d.title||'MONEY光光',{body:d.body||'',tag:d.tag,icon:'icons/icon-192.png',badge:'icons/icon-192.png',lang:'zh-Hant',data:{url:d.url||'./#home'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL(e.notification.data?.url||'./',self.registration.scope);if(u.origin!==location.origin)return;e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(a=>{const c=a.find(x=>x.url.startsWith(self.registration.scope));if(!c)return clients.openWindow(u.href);c.postMessage({go:u.hash||'#home'});return c.focus()}))});
