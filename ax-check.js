(()=>{
if(location.hostname!=='ujs6293-hue.github.io'||/Electron\//.test(navigator.userAgent))return;
const gate='/ax-check.html',salt='de3ac877-834a-4839-9204-75c94e086165',store='ax.review.'+salt,ttl=28800000;
if(location.pathname!==gate){
 const check=()=>{let end=0;try{end=Number(localStorage.getItem(store))}catch{}
 if(end>Date.now()&&end<=Date.now()+ttl)return;
 document.documentElement.style.visibility='hidden';location.replace(gate+'?next='+encodeURIComponent(location.pathname))};
 check();addEventListener('pageshow',check);return;
}
const q=new URLSearchParams(location.search),input=document.getElementById('pass'),btn=document.getElementById('enter'),msg=document.getElementById('msg');
if(q.has('lock'))try{localStorage.removeItem(store)}catch{}
btn.onclick=async()=>{if(btn.disabled)return;btn.disabled=true;msg.textContent='확인 중입니다.';
try{const enc=s=>new TextEncoder().encode(s),k=await crypto.subtle.importKey('raw',enc(input.value),'PBKDF2',false,['deriveBits']);input.value='';
const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc(salt),iterations:600000,hash:'SHA-256'},k,256);
if(new Uint8Array(bits).join(',')!=='54,153,221,164,124,224,78,192,158,231,193,213,57,172,182,192,158,167,90,71,254,240,210,179,165,139,167,40,91,0,100,25'){msg.textContent='비밀번호가 일치하지 않습니다.';input.focus();return}
localStorage.setItem(store,String(Date.now()+ttl));const target=new URL(q.get('next')||'/',location.origin);location.replace(target.origin===location.origin&&target.protocol==='https:'?target.href:'/');
}catch{msg.textContent='브라우저의 사이트 데이터 저장 설정을 확인해 주세요.'}finally{btn.disabled=false}};
input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)btn.click()};
})();
