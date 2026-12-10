/* 대장 판독 보정·검증 규칙 (토지이동 흐름도 · 대장 판독)
   - 외부 연결 없음 · 이 PC 브라우저 안에서만 실행
   1) 문구 사전 보정: 연혁란은 정해진 문구로 쓰이므로, 판독이 조금 틀린 글(예: '평방미더로면적환산둥록')을
      자모 단위로 비교해 가장 가까운 표준 문구로 바꿉니다. 바꾼 내용은 모두 기록해 화면에 보여 줍니다.
   2) 날짜 표기 보정: 숫자 옆의 O·l·| 같은 글자, '넌·윌·잍' 같은 년·월·일 오판독을 고칩니다.
   3) 검증: 일자·지번·지목·면적(평↔㎡ 환산)·줄 순서·판독 신뢰도를 점검해 '확인 필요' 표시를 만듭니다.
   규칙은 판독 결과를 대신하지 않습니다. 모든 결과는 원본 대장과 대조해야 합니다. */
(function(root){
'use strict';
/* ---------- 한글 자모 분해 ---------- */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',JONG=' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
function jamo(s){let o='';for(const ch of String(s)){const c=ch.charCodeAt(0)-0xAC00;if(c>=0&&c<11172){o+=CHO[(c/588)|0]+JUNG[((c%588)/28)|0];const j=c%28;if(j)o+=JONG[j]}else o+=ch}return o}
function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=new Array(n+1),q=new Array(n+1);for(let j=0;j<=n;j++)p[j]=j;
  for(let i=1;i<=m;i++){q[0]=i;for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));[p,q]=[q,p]}return p[n]}
const sim=(a,b)=>{const A=jamo(a),B=jamo(b);return 1-lev(A,B)/Math.max(A.length,B.length,1)};

/* ---------- 연혁 표준 문구 사전 ----------
   [표준 표기, 최소 유사도] · 두 글자 문구(분할·합병·사정)는 오보정 위험이 커서 자동 보정하지 않습니다(기존 규칙이 처리) */
const PHRASES=[
  ['평방미터로 면적환산등록',.78],['면적환산등록',.8],['면적환산',.85],
  ['행정구역명칭변경',.8],['행정구역변경',.8],
  ['토지등급설정',.8],['토지등급수정',.8],['토지등급정정',.8],['기준수확량등급설정',.8],
  ['등록전환',.84],['신규등록',.84],['지목변경',.84],['면적정정',.84],['등록사항정정',.8],['경계정정',.84],
  ['지번변경',.84],['축척변경',.84],['지적재조사',.84],['등록말소',.84],
  ['토지대장에 등록',.8],['임야대장에 등록',.8],
  ['소유권이전',.82],['소유권보존',.82],
  ['카드에 이기',.82],['카드작성',.84],['대장작성',.84],['정리 아니함',.82]
];
const PC=PHRASES.map(([p,t])=>({p,t,c:p.replace(/\s/g,''),j:jamo(p.replace(/\s/g,''))}));

/* ---------- 날짜·숫자 표기 보정 ---------- */
function fixDigits(s){const fixes=[];let t=String(s);
  const rep=(re,f,why)=>{t=t.replace(re,(...a)=>{const r=f(...a);if(r!==a[0])fixes.push({from:a[0],to:r,why});return r})};
  /* 숫자 사이·옆의 영문 O·o → 0, l·I·| → 1 (예: 19O7 → 1907, l983 → 1983) */
  rep(/(\d)[Oo](?=\d)|(\d)[Oo](?=\s*[년월일.\-\/])|(^|[^A-Za-z])[Oo](?=\d{2,})/g,(m,a,b,c)=>(a||b||c||'')+'0','숫자 사이 O→0');
  rep(/(\d)[lI|](?=\d)|(\d)[lI|](?=\s*[년월일.\-\/])|(^|[^A-Za-z])[lI|](?=\d{2,})/g,(m,a,b,c)=>(a||b||c||'')+'1','숫자 사이 l·I→1');
  /* 년·월·일 오판독 */
  rep(/(\d)(\s*)[넌녁녕넨](?=\s*\d)/g,(m,a,sp)=>a+sp+'년','년');
  rep(/(\d)(\s*)[윌웜원웥웰](?=\s*\d)/g,(m,a,sp)=>a+sp+'월','월');
  rep(/(\d)(\s*)[잍잎닐인입길릴읠](?=[^\d가-힣]|[가-힣]{2}|$)/g,(m,a,sp)=>a+sp+'일','일');
  return{text:t,fixes}}

/* ---------- 문구 사전 보정 ---------- */
function fixPhrases(s){const fixes=[];let t=String(s);
  /* 한글(공백 포함) 덩어리마다 가장 비슷한 표준 문구를 찾아 바꿈 */
  t=t.replace(/[가-힣](?:[가-힣\s]*[가-힣])?/g,seg=>{const n0=fixes.length;let c=seg.replace(/\s/g,''),out=c,changed=false;
    for(let round=0;round<4;round++){let best=null;
      for(const P of PC){const L=P.c.length;if(L<3)continue;
        if(out.includes(P.c))continue;/* 이미 정확히 있음 */
        for(let w=Math.max(2,L-1);w<=L+1;w++)for(let i=0;i+w<=out.length;i++){const sub=out.slice(i,i+w);
          /* 바꿀 부분이 이미 다른 표준 문구의 일부면 건드리지 않음 */
          const v=1-lev(jamo(sub),P.j)/Math.max(jamo(sub).length,P.j.length);
          if(v>=P.t&&(!best||v>best.v||(v===best.v&&L>best.P.c.length)))best={v,i,w,P,sub}}}
      if(!best)break;
      if(PC.some(Q=>Q!==best.P&&!best.P.c.includes(Q.c)&&out.includes(Q.c)&&out.indexOf(Q.c)<best.i+best.w&&out.indexOf(Q.c)+Q.c.length>best.i))break;
      out=out.slice(0,best.i)+best.P.c+out.slice(best.i+best.w);fixes.push({from:best.sub,to:best.P.p,why:'문구 사전',sim:Math.round(best.v*100)});changed=true}
    if(!changed)return seg;
    /* 원래 띄어쓰기는 살리고, 바뀐 부분만 표준 문구(띄어쓰기 표기 그대로)로 */
    let r=seg;for(const f of fixes.slice(n0)){const re=new RegExp(f.from.split('').join('\\s*'));r=r.replace(re,f.to)}
    /* 같은 자리를 두 번 고친 경우(짧은 문구 → 긴 문구) 긴 쪽만 남김 */
    for(let k=fixes.length-1;k>n0;k--)for(let q=n0;q<k;q++){const a=fixes[q].to.replace(/\s/g,''),b=fixes[k].to.replace(/\s/g,'');if(b.includes(a)){fixes[q].drop=1}}
    for(let k=fixes.length-1;k>=n0;k--)if(fixes[k].drop)fixes.splice(k,1);
    return r});
  return{text:t,fixes}}

/* 한 줄 보정: 날짜 표기 → 문구 사전 */
function fixLine(s){const a=fixDigits(s),b=fixPhrases(a.text);return{text:b.text,fixes:[...a.fixes,...b.fixes]}}

/* ---------- 검증 ---------- */
const JIMOK28='전 답 과수원 목장용지 임야 광천지 염전 대 공장용지 학교용지 주차장 주유소용지 창고용지 도로 철도용지 제방 하천 구거 유지 양어장 수도용지 공원 체육용지 유원지 종교용지 사적지 묘지 잡종지'.split(' ');
const PY=400/121;/* 1평 = 400/121㎡ */
const JBRE=/^산?\d{1,5}(-\d{1,4})?$/;
function areaM2(a){a=String(a||'').replace(/\s|,/g,'');if(!a)return null;let m;
  if(m=a.match(/^(\d+(?:\.\d+)?)(?:㎡|m2)?$/))return+m[1];
  if(m=a.match(/^(\d+(?:\.\d+)?)평$/))return+m[1]*PY;
  const j=+((a.match(/(\d+)정/)||[])[1]||0),d=+((a.match(/(\d+)[단반]/)||[])[1]||0),mu=+((a.match(/(\d+)무/)||[])[1]||0),b=+((a.match(/(\d+)보/)||[])[1]||0);
  if(j||d||mu||b)return(j*3000+d*300+mu*30+b)*PY;return null}
function validDate(d){const m=String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return false;const y=+m[1],mo=+m[2],da=+m[3];if(mo<1||mo>12||da<1)return false;return da<=new Date(y,mo,0).getDate()}

/* cands: [{date,type,from,to,jimok,area,raw,n,conf,fixes}] → 각 후보에 flags:[{lv:'warn'|'info'|'ok',m}] */
function check(cands,opt){opt=opt||{};const now=opt.year||new Date().getFullYear(),out=[];let maxD='',maxN=-1;
  const byN=cands.slice().sort((a,b)=>(a.n||0)-(b.n||0));const seen={};
  for(const c of byN){/* 원문 줄 순서 대비 일자 역전 */if(c.date&&c.n!=null){if(c.n>maxN&&maxD&&c.date<maxD&&!seen[c.n])c._order=maxD;if(c.date>maxD)maxD=c.date;maxN=Math.max(maxN,c.n);seen[c.n]=1}}
  for(const c of cands){const F=[];const raw=String(c.raw||'');
    /* 일자 */
    if(!c.date)F.push({lv:'warn',m:'일자를 읽지 못함'});
    else if(!validDate(c.date))F.push({lv:'warn',m:`있을 수 없는 일자(${c.date})`});
    else{const y=+c.date.slice(0,4);if(y<1905)F.push({lv:'warn',m:`${y}년 — 1905년 이전 · 연호 환산 확인`});else if(y>now)F.push({lv:'warn',m:`${y}년 — 미래 일자`});
      if(/-01$/.test(c.date)&&!/\d\s*일|日/.test(raw))F.push({lv:'info',m:'‘일’ 미판독 → 1일'})}
    if(c._order)F.push({lv:'info',m:`앞 줄(${c._order})보다 이른 일자 · 오판독?`});
    /* 사유 */
    if(/면적\s*환산|평방\s*미터/.test(raw))F.push({lv:'info',m:'면적 단위 환산 기록(흐름도엔 ‘기타’)'});
    else if(c.type==='기타'&&!/카드|등급|정리\s*아니|작\s*성|전산\s*입력/.test(raw))F.push({lv:'warn',m:'이동 사유를 알아보지 못함'});
    /* 지번 */
    for(const j of String(c.from||'').split(/,\s*/).concat([c.to||''])){if(j&&!JBRE.test(j.trim()))F.push({lv:'warn',m:`지번 형식 확인(${j})`})}
    if(!String(c.to||'').trim()&&c.type!=='등록말소')F.push({lv:'warn',m:'지번 없음'});
    /* 지목 */
    if(c.jimok&&!JIMOK28.includes(c.jimok))F.push({lv:'warn',m:`지목 ‘${c.jimok}’은 28개 지목에 없음`});
    /* 면적 */
    const m2=areaM2(c.area);if(c.area&&m2==null)F.push({lv:'warn',m:`면적 표기 확인(${c.area})`});
    if(m2!=null&&(m2<=0||m2>5e7))F.push({lv:'warn',m:`면적 ${Math.round(m2)}㎡ — 범위 밖`});
    /* 같은 줄의 두 수가 평↔㎡ 환산 관계인지 */
    const nums=[...raw.replace(/(\d{4})\s*[년.\-\/]\s*\d{1,2}\s*[월.\-\/]\s*\d{1,2}/g,' ').matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(x=>+x[0].replace(/,/g,'')).filter(v=>v>=10);
    let pair=null;for(const a of nums)for(const b of nums)if(a!==b&&Math.abs(a-b*PY)<=Math.max(1,a*.005))pair=[b,a];
    if(pair)F.push({lv:'ok',m:`환산 일치 ${pair[0].toLocaleString()}평≈${pair[1].toLocaleString()}㎡`});
    /* 판독 신뢰도 */
    if(c.conf!=null&&c.conf<70)F.push({lv:'warn',m:`판독 신뢰도 낮음(${Math.round(c.conf)})`});
    /* 자동 보정 기록 */
    if((c.fixes||[]).some(f=>/날짜 추정/.test(f.why||'')))F.push({lv:'warn',m:'날짜를 확률로 추정함 — 원본 대조'});
    for(const f of (c.fixes||[]))F.push({lv:'info',m:`자동 보정: ‘${f.from}’→‘${f.to}’${f.sim?` (${f.sim}%)`:''}`});
    delete c._order;out.push(F)}
  return out}

/* 두 면적 칸(예: 평 칸 1990, ㎡ 칸 6580)이 환산 관계인지 */
function areaPair(a,b){a=+String(a).replace(/[^\d.]/g,'');b=+String(b).replace(/[^\d.]/g,'');if(!a||!b)return null;
  if(Math.abs(b-a*PY)<=Math.max(1,b*.005))return{py:a,m2:b};if(Math.abs(a-b*PY)<=Math.max(1,a*.005))return{py:b,m2:a};return null}

const API={jamo,lev,sim,fixDigits,fixPhrases,fixLine,check,areaM2,areaPair,validDate,PHRASES,JIMOK28};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.LF_RULES=API;
})(typeof window!=='undefined'?window:globalThis);
