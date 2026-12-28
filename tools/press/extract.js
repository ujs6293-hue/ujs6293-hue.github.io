/* 내장 브라우저(기사 페이지)에서 실행: 기사 정보만 짧게 뽑아 돌려줌 */
(()=>{const M=n=>(document.querySelector(`meta[property="${n}"],meta[name="${n}"]`)||{}).content||'';
const cand=['#article-view-content-div','#articleBody','#articeBody','#article_body','#articletxt','#newsct_article','#news_body_area','.article_body','.article-body','.article_txt','.article_view','.view_con','.news_body','.news-text','.cont_view','.view-content','.article-text','.articleView','article','#content'];
let el=null,best=0;for(const c of cand)for(const e of document.querySelectorAll(c)){const n=(e.innerText||'').length;if(n>best&&n<60000){best=n;el=e}}
if(!el||best<200){el=document.body}
const paras=(el.innerText||'').split(/\n+/).map(s=>s.replace(/\s+/g,' ').trim()).filter(s=>s.length>25&&!/^(사진|▲|△|<저작권|ⓒ|Copyright|저작권자|무단)/.test(s));
const all=document.body.innerText;const rep=(all.match(/([가-힣]{2,4})\s?(?:기자|특파원)(?![가-힣])/)||[])[1]||'';
const dt=M('article:published_time')||M('og:article:published_time')||M('pubdate')||((all.match(/(?:입력|등록|승인|기사입력|게재)\s*[:：]?\s*(20\d\d[.\-\/]\s?\d{1,2}[.\-\/]\s?\d{1,2})/)||[])[1])||((all.match(/20\d\d[.\-]\s?\d{1,2}[.\-]\s?\d{1,2}/)||[])[0])||'';
return {url:location.href,site:M('og:site_name'),title:(M('og:title')||document.title).trim(),date:dt,reporter:rep,lead:paras.slice(0,6).join('\n').slice(0,900)}})()
