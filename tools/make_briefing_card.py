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
def card(g,i,cls):
    b=big(g)
    lines=''.join(f'<li>{html.escape(plain(o,46))}</li>' for o in g['o'][:2])
    return f'''<div class="card {cls}"><div class="hd"><span class="no">{i:02d}</span><span class="tt">{html.escape(g["t"])}</span></div>
<div class="big">{html.escape(b)}</div><ul>{lines}</ul><div class="src">{src_short(g["r"])}</div></div>'''
def rest(gs,start):
    if not gs: return ''
    return '<div class="rest"><b>그 밖에</b> '+' · '.join(f'{start+k:02d} {html.escape(g["t"])}' for k,g in enumerate(gs))+'</div>'
K=6
cn_html=''.join(card(g,i+1,'b') for i,g in enumerate(cn[:K]))+rest(cn[K:],K+1)
jm_html=''.join(card(g,i+1,'g') for i,g in enumerate(jm[:K]))+rest(jm[K:],K+1)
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
.rest{{grid-column:1/-1;background:#fff;border:1px dashed #cbd5e1;border-radius:12px;padding:12px 18px;font-size:16px;line-height:1.6;color:#334155}}
.foot{{display:flex;justify-content:space-between;margin-top:22px;font-size:16px;color:#64748b;font-weight:700}}
</style></head><body><div class="bar"></div>
<div class="top"><div><h1>오늘의 <span>토지공간</span> 브리핑</h1><div class="kick">지적·공간정보 직무 동향 · 충남 주요이슈 · {sub}</div></div>
<div class="date"><div class="d">{dt.year}. {dt.month}. {dt.day}.({DOW[dt.weekday()]})</div><div class="c">직무 {len(jm)}건(지적 {nj}) · 충남 {len(cn)}건</div></div></div>
<div class="chips"><div class="chip"><small>직무 핵심</small><p>{html.escape(plain(jm[0]["t"],22)) if jm else "-"}</p></div>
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
