var C='elim-v1';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(function(res){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)});return res}).catch(function(){return caches.match(r)}));
});
// Announcement alerts sent by the GitHub job (see SETUP.md, part 5).
self.addEventListener('push',function(e){
  var p={};try{p=e.data?e.data.json():{}}catch(x){}
  var d=p.data||{},n=p.notification||{};
  e.waitUntil(self.registration.showNotification('📢 '+(d.title||n.title||'New announcement'),{
    body:d.body||n.body||'Open the Elim app to read it.',icon:'icon-192.png',badge:'icon-192.png',
    tag:d.tag||'news',data:{url:d.link||'./'}}));
});
// Tapping an alert opens the app (or brings it to the front).
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){if(list[i].url.indexOf(self.registration.scope)===0&&'focus' in list[i])return list[i].focus()}
    return self.clients.openWindow(url);
  }));
});
