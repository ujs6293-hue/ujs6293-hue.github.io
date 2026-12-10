/* 접근성 보조 (공공 AI 서비스 UI/UX 가이드라인 UJ 2-4-b 보조기술 레이블, UJ 3-2-d 상태 변경 안내)
   - 이름(레이블)이 없는 입력칸에 화면 낭독기용 이름을 붙입니다(자리표시 글·제목·앞 글자 순).
   - 상태 문구(#st, .status, .st)와 알림(#toast)을 화면 낭독기가 읽도록 aria-live로 표시합니다.
   외부 연결 없음 · 화면 내용은 바꾸지 않습니다. */
(function(){
  var NAMES={ok:'확인',date:'일자',type:'사유',from:'이전 지번',to:'결과 지번',jimok:'지목',area:'면적',note:'근거·비고',raw:'원문'};
  function txt(n){return (n&&n.textContent||'').replace(/\s+/g,' ').trim()}
  function nameOf(el){
    if(el.getAttribute('aria-label')||el.getAttribute('aria-labelledby'))return null;
    if(el.labels&&el.labels.length&&txt(el.labels[0]))return null;
    if(el.type==='hidden')return null;
    var k=el.getAttribute('data-k');if(k&&NAMES[k])return NAMES[k];
    if(el.title)return el.title;
    if(el.placeholder)return el.placeholder;
    if(el.type==='file')return '파일 고르기';
    var p=el.previousElementSibling;if(p&&txt(p)&&txt(p).length<40)return txt(p);
    var par=el.parentElement;if(par){var t=txt(par);if(t&&t.length<40)return t}
    var th=el.closest('td');if(th){var tr=th.parentElement,tb=th.closest('table'),i=[].indexOf.call(tr.children,th),h=tb&&tb.querySelector('thead tr');if(h&&h.children[i]&&txt(h.children[i]))return txt(h.children[i])}
    return el.id?el.id:null;
  }
  function fix(root){
    (root.querySelectorAll?root:document).querySelectorAll('input,select,textarea').forEach(function(el){var n=nameOf(el);if(n)el.setAttribute('aria-label',n)});
  }
  function live(){
    document.querySelectorAll('#st,.status,p.st,#toast,.toast').forEach(function(el){
      if(!el.hasAttribute('aria-live')){el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.setAttribute('aria-atomic','true')}
    });
  }
  function run(){fix(document);live();
    try{var pend=false;new MutationObserver(function(){if(pend)return;pend=true;setTimeout(function(){pend=false;fix(document)},150)}).observe(document.body,{childList:true,subtree:true})}catch(e){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
