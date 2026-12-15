(()=>{
if(location.hostname!=='ujs6293-hue.github.io'||/Electron\//.test(navigator.userAgent))return;
const gate='/ax-check.html', store='ax.review.2c273725-20eb-4e62-bb95-253f843cc3dc', ttl=28800000;
if(location.pathname!==gate){
 const check=()=>{let end=0;try{end=Number(localStorage.getItem(store))}catch{}if(end>Date.now()&&end<=Date.now()+ttl)return;
 document.documentElement.style.visibility='hidden';location.replace(gate+'?next='+encodeURIComponent(location.pathname))};
 check();addEventListener('pageshow',check);return;
}
const q=new URLSearchParams(location.search),input=document.getElementById('pass'),btn=document.getElementById('enter'),msg=document.getElementById('msg');
if(q.has('lock'))try{localStorage.removeItem(store)}catch{}
btn.onclick=async()=>{if(btn.disabled)return;btn.disabled=true;msg.textContent='확인 중입니다.';
try{const enc=s=>new TextEncoder().encode(s),k=await crypto.subtle.importKey('raw',enc(input.value),'PBKDF2',false,['deriveBits']);input.value='';
const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc('2c273725-20eb-4e62-bb95-253f843cc3dc'),iterations:600000,hash:'SHA-256'},k,256);
if(new Uint8Array(bits).join(',')!=='220,14,35,57,184,37,6,246,40,133,224,34,227,233,199,8,0,36,194,63,159,67,213,229,27,42,161,32,146,116,91,74'){msg.textContent='비밀번호가 일치하지 않습니다.';input.focus();return}
localStorage.setItem(store,String(Date.now()+ttl));const target=new URL(q.get('next')||'/',location.origin);location.replace(target.origin===location.origin&&target.protocol==='https:'?target.href:'/');
}catch{msg.textContent='브라우저의 사이트 데이터 저장 설정을 확인해 주세요.'}finally{btn.disabled=false}};
input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)btn.click()};
})();
