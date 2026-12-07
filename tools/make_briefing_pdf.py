#!/usr/bin/env python3
"""이슈 브리핑 공개용 PDF 생성(충남·직무 동향만, 화면과 같은 내용).

사용: python3 -I tools/make_briefing_pdf.py [저장소 경로] [YYYYMMDD ...]
날짜를 주지 않으면 index.json에서 PDF가 없는 날짜를 모두 만든다.
결과: briefing/pdf/YYYYMMDD_주요동향_충남·직무.pdf, index.json에 "pdf": true 표시
"""
import json, os, sys, threading, functools, http.server, socketserver, shutil
from playwright.sync_api import sync_playwright

def main():
    repo = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    want = sys.argv[2:]
    ip = os.path.join(repo, 'briefing', 'data', 'index.json')
    idx = json.load(open(ip, encoding='utf-8'))
    todo = [e for e in idx if (e['date'].replace('-', '') in want) or (not want and not e.get('pdf'))]
    if not todo:
        print('만들 PDF가 없습니다'); return
    os.makedirs(os.path.join(repo, 'briefing', 'pdf'), exist_ok=True)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    H = functools.partial(Q, directory=repo)
    srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    exe = shutil.which('google-chrome') or shutil.which('chromium') or None
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
        pg = b.new_page()
        for e in todo:
            ymd = e['date'].replace('-', '')
            pg.goto(f'http://127.0.0.1:{port}/briefing/#{ymd}')
            m, d = int(ymd[4:6]), int(ymd[6:])
            pg.wait_for_function(f"document.querySelector('#dTitle').textContent.startsWith('{m}. {d}.')&&document.querySelectorAll('.item').length>0", timeout=20000)
            pg.wait_for_timeout(300)
            pg.emulate_media(media='print')
            out = os.path.join(repo, 'briefing', 'pdf', f'{ymd}_주요동향_충남·직무.pdf')
            pg.pdf(path=out, format='A4', print_background=True, display_header_footer=True,
                   header_template='<div></div>',
                   footer_template='<div style="font-size:8px;width:100%;text-align:center;color:#666">- <span class="pageNumber"></span> / <span class="totalPages"></span> -</div>',
                   margin={'top': '16mm', 'bottom': '16mm', 'left': '14mm', 'right': '14mm'})
            e['pdf'] = True
            print('PDF 생성:', os.path.basename(out))
        b.close()
    srv.shutdown()
    json.dump(idx, open(ip, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
