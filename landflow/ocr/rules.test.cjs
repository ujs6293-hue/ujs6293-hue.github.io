/* 대장 판독 보정·검증 규칙 시험: node landflow/ocr/rules.test.cjs */
const R=require('./rules.js');let ok=0,bad=0;
const eq=(name,got,want)=>{if(JSON.stringify(got)===JSON.stringify(want)){ok++}else{bad++;console.log('✗',name,'\n   받은 값:',JSON.stringify(got),'\n   기대 값:',JSON.stringify(want))}};
const has=(name,arr,re)=>{if(arr.some(f=>re.test(f.m))){ok++}else{bad++;console.log('✗',name,JSON.stringify(arr))}};
const not=(name,arr,re)=>{if(!arr.some(f=>re.test(f.m))){ok++}else{bad++;console.log('✗',name,JSON.stringify(arr))}};

/* 1. 문구 사전 보정 — 손글씨 오판독 예 */
eq('면적환산 오판독',R.fixLine('1977년1월1일평방미더로면적환산둥록').text,'1977년1월1일평방미터로 면적환산등록');
eq('행정구역변경 오판독',R.fixLine('(14)1983년8월1일행정구억변겅').text,'(14)1983년8월1일행정구역변경');
eq('등록전환 오판독',R.fixLine('1987년7월27일 등녹전환').text,'1987년7월27일 등록전환');
eq('지목변경 오판독',R.fixLine('2025년 12월 10일 지묵변경').text,'2025년 12월 10일 지목변경');
/* 정확한 문구·두 글자 문구는 그대로 */
eq('정확한 문구 유지',R.fixLine('1983년8월1일 행정구역변경').text,'1983년8월1일 행정구역변경');
eq('두 글자 문구 미보정',R.fixLine('1957년7월20일 분활').text,'1957년7월20일 분활');
eq('관계없는 글 유지',R.fixLine('홍길동 주소 미상').text,'홍길동 주소 미상');

/* 2. 날짜 표기 보정 */
eq('O→0',R.fixLine('19O7년 3월 1일').text,'1907년 3월 1일');
eq('l→1',R.fixLine('l983년8월1일').text,'1983년8월1일');
eq('넌·윌 보정',R.fixLine('1976넌8윌24일 작성').text.replace(/\s/g,''),'1976년8월24일작성');

/* 3. 검증 */
const F=R.check([
  {n:1,date:'1976-08-24',type:'기타',from:'',to:'217',jimok:'대',area:'',raw:'1976년8월24일 작성'},
  {n:2,date:'1977-01-01',type:'기타',from:'217',to:'217',jimok:'대',area:'6580',raw:'1977년1월1일 평방미터로 면적환산등록 1990 6580'},
  {n:3,date:'1983-08-01',type:'행정구역변경',from:'217',to:'217',jimok:'',area:'',raw:'1983년8월1일 행정구역변경'},
  {n:4,date:'1963-02-30',type:'분할',from:'217',to:'217-1',jimok:'밭',area:'12평',raw:'1963년2월30일 분할',conf:52},
  {n:5,date:'',type:'합병',from:'2l7',to:'217',jimok:'',area:'',raw:'합병'}
],{year:2026});
has('환산 일치',F[1],/환산 일치 \(1,990평 ≈ 6,580㎡\)/);
has('면적환산 안내',F[1],/면적 단위 환산/);
not('정상 건 경고 없음',F[2].filter(f=>f.lv==='warn'),/./);
has('없는 날짜',F[3],/있을 수 없는 일자/);
has('지목 28개 밖',F[3],/밭/);
has('신뢰도',F[3],/신뢰도 낮음\(52\)/);
has('줄 순서 역전',F[3],/이른 일자/);
has('일자 없음',F[4],/일자를 읽지 못함/);
has('지번 형식',F[4],/지번 형식 확인\(2l7\)/);

/* 4. 면적 */
eq('정단무보',Math.round(R.areaM2('1정6단6무')),16463);
eq('평',Math.round(R.areaM2('238평')),787);
eq('칸 대조',R.areaPair('1990','6580'),{py:1990,m2:6580});
eq('칸 불일치',R.areaPair('1990','6000'),null);

console.log(`시험 ${ok+bad}개 중 ${ok}개 통과${bad?` · ${bad}개 실패`:''}`);process.exit(bad?1:0);
