var C='elim-v13';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  // cache:'no-cache' asks GitHub every time whether the file changed, so a new
  // version of the app shows on the next open instead of up to 10 minutes later.
  e.respondWith(fetch(r,{cache:'no-cache'}).then(function(res){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)});return res}).catch(function(){return caches.match(r)}));
});
// Announcement and board message alerts sent by the GitHub job (see SETUP.md, part 5).
self.addEventListener('push',function(e){
  var p={};try{p=e.data?e.data.json():{}}catch(x){}
  var d=p.data||{},n=p.notification||{},board=d.kind==='board';
  var title=board?(d.title||'🏛 New board message'):'📢 '+(d.title||n.title||'New announcement');
  e.waitUntil(self.registration.showNotification(title,{
    body:d.body||n.body||'Open the Elim app to read it.',icon:'icon-192.png',badge:'icon-192.png',
    tag:d.tag||'news',data:{url:d.link||'./',go:d.go||''}}));
});
// Tapping an alert opens the app (or brings it to the front).
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var data=e.notification.data||{};
  var url=new URL(data.url||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){if(list[i].url.indexOf(self.registration.scope)===0&&'focus' in list[i]){
      if(data.go)list[i].postMessage({go:data.go});
      return list[i].focus()}}
    return self.clients.openWindow(url);
  }));
});
