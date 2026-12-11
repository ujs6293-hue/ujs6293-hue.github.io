#!/usr/bin/env python3
"""주요동향 및 여론 내용 JSON → AX실험실 '이슈 브리핑' 공개용 JSON 변환.

공개 범위: 【 충남 주요이슈 】, 【 직무 동향(지적·공간정보) 】 구역만.
국내 주요이슈·여론 동향, 표지(성명·내선), PDF는 공개하지 않는다.

사용: python3 -I tools/publish_briefing.py <YYYYMMDD_내용.json> [저장소 경로]
결과: briefing/data/YYYYMMDD.json 생성, briefing/data/index.json 갱신
"""
import json, re, sys, os, datetime

KEEP = ('충남', '직무')

def short_date(d):
    m = re.match(r'\s*(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})', str(d or ''))
    return f'{int(m.group(2))}.{int(m.group(3))}.' if m else ''

def main():
    src = sys.argv[1]
    repo = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    d = json.load(open(src, encoding='utf-8'))
    date = d['date']
    # 1) 전체 R(출처) 줄을 순서대로 훑으며 sources 배열을 차례로 짝지음(국내·여론 구역 포함, 짝만 맞추고 버림)
    pool = []
    for x in d.get('sources', []):
        pool.append({'key': (str(x.get('media', '')).strip(), short_date(x.get('date'))), 'media': str(x.get('media', '')).strip(),
                     'md': short_date(x.get('date')), 'title': str(x.get('title', '')), 'url': str(x.get('url', '')), 'used': False})
    def take(media, md):
        for x in pool:
            if not x['used'] and x['key'] == (media, md):
                x['used'] = True
                return x
        return None
    secs, cur = [], None
    for it in d.get('items', []):
        k, v = it[0], (it[1] if len(it) > 1 else '')
        if k == 'H':
            name = v.strip('【】 ').strip()
            cur = {'name': name, 'items': []} if any(w in name for w in KEEP) else None
            if cur: secs.append(cur)
            continue
        links = []
        if k == 'R':
            for m in re.finditer(r'([^,()]+?)\s*\((\d{1,2}\.\d{1,2}\.)\)', v):
                x = take(m.group(1).strip(), m.group(2))
                if x and x['url'].startswith('https://'):
                    links.append({'media': x['media'], 'md': x['md'], 'title': x['title'], 'url': x['url']})
        if cur is not None and k != 'B':
            cur['items'].append([k, v, links] if k == 'R' else [k, v])
    # 2) 기사 기간 원칙(2026. 12. 8. 담당자 지시): 전날 기사가 원칙, 필요 시 전전일까지만.
    #    출처 날짜가 모두 전전일보다 오래된 항목(T부터 다음 T 전까지)은 건수와 관계없이 뺀다.
    base = datetime.date.fromisoformat(date)
    cutoff = base - datetime.timedelta(days=2)
    def to_date(md):
        m = re.match(r'(\d{1,2})\.(\d{1,2})\.', md)
        if not m: return None
        y = base.year if int(m.group(1)) <= base.month else base.year - 1
        try: return datetime.date(y, int(m.group(1)), int(m.group(2)))
        except ValueError: return None
    dropped = []
    for sec in secs:
        groups, g = [], []
        for it in sec['items']:
            if it[0] == 'T' and g: groups.append(g); g = []
            g.append(it)
        if g: groups.append(g)
        keep = []
        for g in groups:
            ds = [to_date(m.group(1)) for it in g if it[0] == 'R' for m in re.finditer(r'\((\d{1,2}\.\d{1,2}\.)\)', it[1])]
            ds = [x for x in ds if x]
            if g[0][0] == 'T' and ds and max(ds) < cutoff:
                dropped.append(g[0][1]); continue
            keep.append(g)
        sec['items'] = [it for g in keep for it in g]
        if not any(it[0] == 'T' for it in sec['items']):
            sec['items'] = [['N', '※ 전일·전전일 관련 보도 없음']]
    if dropped:
        print('기간 초과로 제외:', ' / '.join(dropped))
    # 담당자 요청(2026. 12. 11.): 직무 동향을 충남 주요이슈보다 먼저 싣는다
    secs.sort(key=lambda s: 0 if s['name'].startswith('직무') else 1)
    sources = [l for s in secs for it in s['items'] if it[0] == 'R' for l in it[2]]
    out = {'date': date, 'sections': secs, 'sources': sources}
    ddir = os.path.join(repo, 'briefing', 'data')
    os.makedirs(ddir, exist_ok=True)
    ymd = date.replace('-', '')
    json.dump(out, open(os.path.join(ddir, ymd + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    ip = os.path.join(ddir, 'index.json')
    idx = json.load(open(ip, encoding='utf-8')) if os.path.exists(ip) else []
    idx = [e for e in idx if e.get('date') != date]
    idx.append({'date': date, 'titles': [[s['name'], [it[1] for it in s['items'] if it[0] == 'T']] for s in secs]})
    idx.sort(key=lambda e: e['date'], reverse=True)
    json.dump(idx, open(ip, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'게시 준비 완료: {ymd}.json (구역 {len(secs)}개, 항목 {sum(1 for s in secs for it in s["items"] if it[0]=="T")}건, 출처 {len(sources)}건)')

if __name__ == '__main__':
    main()
