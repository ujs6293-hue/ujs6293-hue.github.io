/* 지적업무 AX실험실 방문자 집계 (Abacus 무료 카운터, 쿠키·개인정보 저장 없음)
   - 방문자: 브라우저 1개당 하루 1회만 셈(한국시간 기준) → 오늘 키 d+YYYYMMDD, 누적 키 total
   - 조회수: 화면을 열 때마다 pv_<화면> 1 증가
   - 관리자 페이지에서 '이 브라우저 집계 제외'를 켜면 세지 않음 */
(function(){
  var API='https://abacus.jasoncameron.dev', NS='jijeok_axlab_ujs6293';
  var page=(document.currentScript&&document.currentScript.getAttribute('data-page'))||'home';
  function kst(){return new Date(Date.now()+9*3600e3).toISOString().slice(0,10).replace(/-/g,'');}
  function hit(k){try{fetch(API+'/hit/'+NS+'/'+k,{mode:'cors',credentials:'omit',keepalive:true}).catch(function(){});}catch(e){}}
  var ls=null;try{ls=window.localStorage;}catch(e){}
  try{if(ls&&ls.getItem('axlab_count_off')==='1')return;}catch(e){}
  hit('pv_'+page);
  var today=kst(),seen=false;
  try{seen=!!ls&&ls.getItem('axlab_visit_day')===today;}catch(e){}
  if(seen)return;
  try{ls&&ls.setItem('axlab_visit_day',today);}catch(e){}
  hit('total');hit('d'+today);
})();
