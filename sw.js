/* 지적업무 AX실험실 포털 서비스워커
   - 관리 범위: 포털(첫 화면·편람·이슈 브리핑·법령정보) 파일만. 같은 주소(ujs6293-hue.github.io) 아래의
     다른 시스템(/landflow/, /chungnam-devcharge/, /jijeok-field/ 등)의 요청과 캐시는 건드리지 않습니다.
   - 캐시 이름은 'axlab-portal-' 로 시작하며, 업데이트 때 이 이름의 옛 캐시만 지웁니다.
   - 화면(HTML)은 인터넷 우선 → 실패하면 저장본. 정상 응답(200)만 저장합니다.
   - 파일을 고치면 VER 값을 올리세요(화면 아래 버전 표시와 맞춤). */
const VER='axlab-portal-2026.12.28.7';
const PREFIX='axlab-portal-';
const LEGACY=/^jijeok-axlab-v\d+$/;          // 예전 포털 캐시 이름(정리 대상)
const BASE=new URL('./',self.registration.scope).pathname;   // 보통 '/'
const SHELL=['./','./index.html','./handbook/','./handbook/index.html','./briefing/','./briefing/index.html','./ideas/','./ideas/index.html','./laws/','./laws/index.html','./press/','./press/index.html','./press/template.js','./press/hwpx.js','./manifest.webmanifest','./a11y.js','./icons/icon-192.png','./icons/icon-512.png','./icons/favicon-32.png'];
/* 포털이 관리하는 경로: 루트 파일과 /handbook/, /briefing/, /ideas/, /laws/, /press/, /icons/, /admin/ 만 */
function mine(path){
  if(!path.startsWith(BASE))return false;
  const rest=path.slice(BASE.length);
  if(rest===''||rest==='index.html'||rest==='manifest.webmanifest'||rest==='a11y.js')return true;
  return /^(handbook|briefing|ideas|laws|press|icons|admin)(\/|$)/.test(rest);
}
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith(PREFIX)&&k!==VER)||LEGACY.test(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin!==location.origin||!mine(u.pathname))return;   // 다른 시스템·외부 요청은 관여하지 않음
  const isPage=req.mode==='navigate'||req.destination==='document';
  const data=/\/briefing\/data\//.test(u.pathname);
  e.respondWith((async()=>{
    try{
      const r=await fetch(req,data?{cache:'no-cache'}:undefined);
      if(r&&r.ok&&r.type==='basic'){const c=await caches.open(VER);c.put(req,r.clone())}
      return r;
    }catch(err){
      const c=await caches.open(VER);
      const hit=await c.match(req,{ignoreSearch:isPage});
      if(hit)return hit;
      if(isPage){const home=await c.match('./index.html');if(home)return home}
      return new Response('오프라인 상태이며 저장된 사본이 없습니다.',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}});
    }
  })());
});
