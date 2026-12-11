/* 시·군 배포판: 이전 버전의 외부 AI 연혁 정리가 이 브라우저에 남긴 자료(대장 그림 전달, API 키, 설정)를 지웁니다. 외부 연결 없음. */
(function(){try{['land-flow-ai-handoff','land-flow-extai','land-flow-extai-mode'].forEach(function(k){localStorage.removeItem(k)});
for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf('land-flow-extai-key-')===0)localStorage.removeItem(k)}
var el=document.getElementById('purged');if(el)el.textContent='이전 버전에서 이 브라우저에 저장된 외부 AI 키·그림 전달 자료가 있었다면 방금 삭제했습니다.'}catch(e){}})();
