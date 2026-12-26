/* Gauri Vrat service worker — app shell only, no Firebase/API caching */
var CACHE = "gauri-vrat-v1";
var SHELL = ["./gauri-vrat.html", "./gauri-manifest.json",
             "./gauri-icon-192.png", "./gauri-icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); })
    .then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){
      return k === CACHE ? null : caches.delete(k);
    }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var url = new URL(e.request.url);
  /* Fakt same-origin GET — Firebase/API ne adva nu nahi */
  if(e.request.method !== "GET" || url.origin !== self.location.origin) return;
  var isPage = url.pathname.endsWith("gauri-vrat.html") ||
               e.request.mode === "navigate";
  if(isPage){
    /* Network-first: navo update tarat ave, offline hoy to cache */
    e.respondWith(fetch(e.request).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put("./gauri-vrat.html", copy); });
      return res;
    }).catch(function(){
      return caches.match("./gauri-vrat.html");
    }));
  }else{
    /* Cache-first: manifest ane icon */
    e.respondWith(caches.match(e.request).then(function(hit){
      return hit || fetch(e.request).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
        return res;
      });
    }));
  }
});
