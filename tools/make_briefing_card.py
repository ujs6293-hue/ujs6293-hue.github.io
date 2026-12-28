#!/usr/bin/env python3
"""이슈 브리핑 '한 장 요약' 이미지(PNG) 생성 — 공개 구역(직무 동향·충남 주요이슈)만, 직무 동향 먼저.

사용: python3 -I tools/make_briefing_card.py [저장소 경로] YYYYMMDD
결과: briefing/card/YYYYMMDD.png, index.json 해당 날짜에 "card": true 표시
(담당자 승인 2026. 12. 28.)
"""
import json,re,sys,os,html,datetime as D,shutil
from playwright.sync_api import sync_playwright
repo=os.path.abspath(sys.argv[1]);ymd=sys.argv[2]
src=os.path.join(repo,'briefing','data',ymd+'.json')
os.makedirs(os.path.join(repo,'briefing','card'),exist_ok=True)
out=os.path.join(repo,'briefing','card',ymd+'.png')
d=json.load(open(src,encoding='utf-8'))
DOW='월화수목금토일'
dt=D.date.fromisoformat(d['date'])
def groups(sec):
    g=[];note=''
    for it in sec['items']:
        if it[0]=='N': note=it[1]; continue
        if it[0]=='T': g.append({'t':it[1],'o':[],'r':''})
        elif g and it[0]=='O': g[-1]['o'].append(it[1])
        elif g and it[0]=='R': g[-1]['r']=it[1]
    return g,note
U1=r'\d[\d,.~]*\s?(?:여\s?)?(?:만\s?)?(?:필지|건|명|억 원|억|만 원|원|%|cm|㎢|㎡|시간|배|곳|kWh|MWh)'
U2=r'\d+개\s?[가-힣]+'
def big(g):
    """큰 숫자: 굵은 글씨 속 수치 → 본문 수치 순(괄호 설명은 뺌)"""
    bolds=[re.sub(r'\s*\(.*?\)','',b) for o in g['o'] for b in re.findall(r'\*\*(.+?)\*\*',o)]
    texts=[g['t']]+[re.sub(r'\*\*','',o) for o in g['o']]
    for pat in (U1,U2):
        for b in bolds:
            m=re.search(pat,b)
            if m: return b if len(b)<=14 else m.group(0)
        for t in texts:
            m=re.search(pat,t)
            if m: return m.group(0)
    return ''
def plain(s,n=40):
    s=re.sub(r'\*\*','',s); return s if len(s)<=n else s[:n-1]+'…'
def src_short(r):
    ms=re.findall(r'([^,()]+)\((\d+\.\d+)\.\)',r)
    if not ms: return html.escape(r)
    x=ms[0][0].strip()+' '+ms[0][1]+('' if len(ms)==1 else f' 외 {len(ms)-1}')
    return html.escape(x)
JIJ=re.compile('지적|측량|토지대장|지적도|임야|조상땅|경계|토지행정|지목|토지이동|필지|재조사')
secs={s['name']:s for s in d['sections']}
cn,ncn=groups(secs.get('충남 주요이슈',{'items':[]}))
jm,njm=groups(secs.get('직무 동향(지적·공간정보)',{'items':[]}))
jm.sort(key=lambda g:0 if JIJ.search(g['t']+''.join(g['o'])) else 1)
# 담당자 요청(2026. 12. 28.): 한 장 요약에는 같은 유형 기사를 카드 1건만 싣고(충남 기사 우선),
# 나머지 같은 유형은 그 카드에 '같은 유형' 한 줄로 묶는다. 빈 자리는 다른 유형 기사로 채운다.
CAT=[('지적재조사','지적재조사|재조사|경계결정|조정금|사업지구|주민설명회'),
     ('토지행정 평가','종합평가|우수기관|행정평가|평가.*(최우수|우수|대상)'),
     ('토지거래허가','토지거래허가|토지거래'),
     ('지가·공시가격','공시지가|개별공시지가|공시가격|지가'),
     ('조상땅·지적민원','조상땅|토지대장|지적공부|지적도|발급|열람'),
     ('지적측량·드론','측량|드론'),
     ('주소·지명','도로명|주소|지명'),
     ('공간정보','공간정보|디지털트윈|GIS|지도'),
     ('개발부담금','개발부담금'),
     ('LX','LX|국토정보공사'),
     ('대설·재난','대설|폭설|한파|호우|태풍|산불|재난'),
     ('인사','정기인사|인사 |승진'),
     ('축제','축제')]
def cat(g,body=True):
    for name,pat in CAT:
        if re.search(pat,g['t']): return name
    if body:   # 직무 동향만 본문까지 보고 유형을 정함(충남은 제목 기준)
        t=re.sub(r'\*\*','',' '.join(g['o']))
        for name,pat in CAT[:10]:
            if re.search(pat,t): return name
    return None
def pick(gs,K=6,body=True):
    groups={}
    order=[]
    for g in gs:
        c=cat(g,body)
        key=c or ('_'+g['t'])
        if key not in groups: groups[key]=[];order.append(key)
        groups[key].append(g)
    reps=[]
    for key in order:
        gl=groups[key]
        rep=next((g for g in gl if '충남' in g['t'] or re.match(r'(천안|공주|보령|아산|서산|논산|계룡|당진|금산|부여|서천|청양|홍성|예산|태안)',g['t'])),gl[0])
        rep=dict(rep);rep['same']=[g for g in gl if g['t']!=rep['t']];rep['cat']=key if not key.startswith('_') else ''
        reps.append(rep)
    return reps[:K],reps[K:]
def who(t): return t.split(',')[0].strip() if ',' in t else t
def card(g,i,cls):
    b=big(g)
    lines=''.join(f'<li>{html.escape(plain(o,46))}</li>' for o in g['o'][:2])
    same=''
    if g.get('same'):
        same=f'<div class="same">같은 유형({html.escape(g["cat"])}) {len(g["same"])}건 더: '+html.escape(' · '.join(who(x['t']) for x in g['same']))+'</div>'
    return f'''<div class="card {cls}"><div class="hd"><span class="no">{i:02d}</span><span class="tt">{html.escape(g["t"])}</span></div>
<div class="big">{html.escape(b)}</div><ul>{lines}</ul>{same}<div class="src">{src_short(g["r"])}</div></div>'''
def rest(gs,start):
    if not gs: return ''
    out=[]
    for k,g in enumerate(gs):
        x=f'{start+k:02d} {html.escape(g["t"])}'
        if g.get('same'): x+=f' 외 같은 유형 {len(g["same"])}건'
        out.append(x)
    return '<div class="rest"><b>그 밖에</b> '+' · '.join(out)+'</div>'
cn_show,cn_more=pick(cn,body=False);jm_show,jm_more=pick(jm)
cn_html=''.join(card(g,i+1,'b') for i,g in enumerate(cn_show))+rest(cn_more,len(cn_show)+1)
jm_html=''.join(card(g,i+1,'g') for i,g in enumerate(jm_show))+rest(jm_more,len(jm_show)+1)
nj=sum(1 for g in jm if JIJ.search(g['t']+''.join(g['o'])))
period=(ncn or njm).replace('연휴 합본: ','')
sub=f'연휴 합본 · {period}' if period else '전일 보도 기준'
top=cn[0]['t'] if cn else ''
H=f'''<!doctype html><html><head><meta charset="utf-8"><style>
*{{box-sizing:border-box;margin:0;padding:0}}body{{width:1240px;font-family:"Noto Sans CJK KR",sans-serif;background:#f3f6fb;color:#14213d;padding:40px}}
.bar{{height:10px;border-radius:5px;background:linear-gradient(90deg,#14285a,#2563eb);margin-bottom:26px}}
.top{{display:flex;justify-content:space-between;align-items:flex-end}}
h1{{font-size:64px;font-weight:900;letter-spacing:-2px;color:#14285a}}h1 span{{color:#2563eb}}
.kick{{font-size:22px;color:#475569;font-weight:700;margin-top:6px}}
.date{{background:#14285a;color:#fff;border-radius:18px;padding:18px 28px;text-align:right}}
.date .d{{font-size:34px;font-weight:900}}.date .c{{font-size:20px;color:#93c5fd;font-weight:700;margin-top:4px}}
.chips{{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:24px 0}}
.chip{{background:#fff;border:1px solid #dbe3ef;border-radius:14px;padding:14px 18px}}.chip small{{color:#2563eb;font-weight:700;font-size:16px}}.chip p{{font-size:21px;font-weight:800;margin-top:4px}}
.sec{{display:flex;justify-content:space-between;color:#fff;font-size:26px;font-weight:800;padding:10px 22px;border-radius:12px;margin:18px 0 14px}}
.sec.b{{background:linear-gradient(90deg,#14285a,#2563eb)}}.sec.g{{background:linear-gradient(90deg,#0f5132,#0d9488)}}
.grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}}
.card{{background:#fff;border:1px solid #dbe3ef;border-radius:16px;padding:16px 18px;display:flex;flex-direction:column}}
.hd{{display:flex;gap:10px;align-items:center}}.no{{flex:none;width:34px;height:34px;border-radius:50%;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:16px}}
.b .no{{background:#2563eb}}.g .no{{background:#0d9488}}.tt{{font-size:20px;font-weight:800;line-height:1.3}}
.big{{font-size:32px;font-weight:900;margin:10px 0 6px;letter-spacing:-1px}}.b .big{{color:#2563eb}}.g .big{{color:#0d9488}}
ul{{list-style:none;font-size:16px;line-height:1.5;color:#334155;flex:1}}li::before{{content:"· "}}
.src{{border-top:1px solid #e2e8f0;margin-top:10px;padding-top:6px;font-size:14px;color:#64748b}}
.same{{margin-top:8px;background:#f1f5f9;border-radius:8px;padding:6px 10px;font-size:14px;color:#475569}}
.rest{{grid-column:1/-1;background:#fff;border:1px dashed #cbd5e1;border-radius:12px;padding:12px 18px;font-size:16px;line-height:1.6;color:#334155}}
.foot{{display:flex;justify-content:space-between;margin-top:22px;font-size:16px;color:#64748b;font-weight:700}}
</style></head><body><div class="bar"></div>
<div class="top"><div><h1>오늘의 <span>토지공간</span> 브리핑</h1><div class="kick">지적·공간정보 직무 동향 · 충남 주요이슈 · {sub}</div></div>
<div class="date"><div class="d">{dt.year}. {dt.month}. {dt.day}.({DOW[dt.weekday()]})</div><div class="c">직무 {len(jm)}건(지적 {nj}) · 충남 {len(cn)}건</div></div></div>
<div class="chips"><div class="chip"><small>직무 핵심</small><p>{html.escape(plain(jm_show[0]["t"],22)) if jm else "-"}</p></div>
<div class="chip"><small>충남 핵심</small><p>{html.escape(plain(top,22))}</p></div>
<div class="chip"><small>지적 관련</small><p>{nj}건 / 직무 {len(jm)}건</p></div></div>
<div class="sec g"><span>직무 동향(지적·공간정보)</span><span>{len(jm)}건</span></div><div class="grid">{jm_html}</div>
<div class="sec b"><span>충남 주요이슈</span><span>{len(cn)}건</span></div><div class="grid">{cn_html}</div>
<div class="foot"><span>AI 초안 · 수치는 원문 대조 필요 · 출처 전체는 브리핑 페이지</span><span>ujs6293-hue.github.io/briefing</span></div>
</body></html>'''
with sync_playwright() as p:
    exe=shutil.which('google-chrome') or shutil.which('chromium')
    b=p.chromium.launch(executable_path=exe,args=['--no-sandbox']) if exe else p.chromium.launch();pg=b.new_page(viewport={'width':1240,'height':800},device_scale_factor=2)
    pg.set_content(H);pg.wait_for_timeout(300);pg.screenshot(path=out,full_page=True);b.close()
ip=os.path.join(repo,'briefing','data','index.json')
idx=json.load(open(ip,encoding='utf-8'))
for e in idx:
    if e['date']==d['date']: e['card']=True
json.dump(idx,open(ip,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('한 장 요약 생성:',os.path.relpath(out,repo))
