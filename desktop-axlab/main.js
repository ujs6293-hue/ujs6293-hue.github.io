/*
 * 충청남도 지적업무 AX실험실 — 윈도우 설치판(Electron)
 *
 * 웹판(https://ujs6293-hue.github.io/)은 그대로 두고, 같은 화면을 PC 프로그램으로도 쓰게 한 것입니다.
 *  - 주소는 웹판과 같은 https://ujs6293-hue.github.io/ 로 엽니다. 그래서 각 서비스의 화면·기능·
 *    보안 정책(CSP)이 웹판과 똑같이 동작하고, 브이월드 인증키의 서비스 URL도 그대로 맞습니다.
 *  - 인터넷 우선: 인터넷이 되면 웹판 최신 화면(매일 바뀌는 이슈 브리핑 포함)을 받아 씁니다.
 *  - 인터넷이 안 되면 설치할 때 넣어 둔 PC 사본(web/)으로 엽니다. 포털·편람 목록·이슈 브리핑(설치 시점까지)·
 *    개발부담금·확정측량 내역·현장지원·표본검사 화면이 들어 있습니다.
 *  - AX실험실 밖의 주소(브이월드·토지이음 등 공공 사이트, 편람의 Google 노트북)는 기본 웹 브라우저로 엽니다.
 *  - 입력한 자료는 이 PC의 프로그램 저장소에만 남고 서버로 보내지 않습니다(웹판과 같음).
 */
const { app, BrowserWindow, protocol, net, shell, session, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const HOST = 'ujs6293-hue.github.io';
const ORIGIN = `https://${HOST}`;
const START = `${ORIGIN}/`;
const WEB = path.join(__dirname, 'web');
const OFFLINE_PAGE = path.join(__dirname, 'offline.html');
const ONLINE_TIMEOUT_MS = 6000;   // 이 시간 안에 웹판이 응답하지 않으면 PC 사본으로 엽니다

const SERVICES = [
  { label: 'AX실험실 첫 화면', path: '/' },
  { label: 'AI 지적업무 편람', path: '/handbook/' },
  { label: 'AI 지적업무 이슈 브리핑', path: '/briefing/' },
  { type: 'separator' },
  { label: '개발부담금 산정관리', path: '/chungnam-devcharge/' },
  { label: '지적확정측량 내역 관리', path: '/hwakjeong-survey-manager-web2/' },
  { label: '지적확정측량 현장지원', path: '/jijeok-field/' },
  { label: 'AI 지적측량 표본검사(시범)', path: '/cadastral-inspection-web/' }
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.csv': 'text/csv; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const isAppUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.host === HOST; } catch { return false; } };

// 마지막으로 연 화면이 웹판(online)인지 PC 사본(offline)인지 — 창 제목 표시용
let lastMode = 'online';

if (!app.requestSingleInstanceLock()) { app.quit(); }

// PC 사본(web/)에서 파일 찾기. 없으면 null
function localFile(url) {
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { return null; }
  if (p.endsWith('/')) p += 'index.html';
  let file = path.normalize(path.join(WEB, p));
  if (file !== WEB && !file.startsWith(WEB + path.sep)) return null;
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    return fs.statSync(file).isFile() ? file : null;
  } catch { return null; }
}

function needsSlash(url) {
  const p = url.pathname;
  if (p.endsWith('/')) return null;
  const last = p.split('/').pop();
  if (!last || last.includes('.')) return null;
  let local = null;
  try { local = fs.statSync(path.normalize(path.join(WEB, decodeURIComponent(p)))); } catch { /* 없음 */ }
  if (local && local.isFile()) return null;
  const topLevel = p.split('/').filter(Boolean).length === 1;   // 예: /landflow → /landflow/
  if ((local && local.isDirectory()) || topLevel) return `${ORIGIN}${p}/${url.search}`;
  return null;
}

function fileResponse(file, status = 200) {
  const body = fs.readFileSync(file);
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  return new Response(body, {
    status,
    headers: {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': ORIGIN   // SRI(crossorigin) 검사를 거치는 스크립트용
    }
  });
}

function wantsPage(request, url) {
  const dest = request.headers.get('sec-fetch-dest');
  if (dest) return dest === 'document' || dest === 'iframe';
  return url.pathname.endsWith('/') || url.pathname.endsWith('.html');
}

async function handleHost(request) {
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return net.fetch(request, { bypassCustomProtocolHandlers: true });
  }

  // 폴더 주소에 끝 '/'가 없으면 붙여서 다시 엶(GitHub Pages와 같은 동작, 상대 경로가 맞도록)
  const dirRedirect = needsSlash(url);
  if (dirRedirect) return Response.redirect(dirRedirect, 301);

  // 1) 인터넷 우선: 웹판 최신 화면
  let online = null;
  try {
    const headers = new Headers(request.headers);
    // 개발 시험용(설치판에서는 쓰이지 않음): 웹판 대신 시험 서버로 연결
    const upstream = (!app.isPackaged && process.env.AXLAB_TEST_UPSTREAM) ? process.env.AXLAB_TEST_UPSTREAM + url.pathname + url.search : request.url;
    online = await net.fetch(upstream, {
      method: request.method,
      headers,
      bypassCustomProtocolHandlers: true,
      signal: AbortSignal.timeout(ONLINE_TIMEOUT_MS)
    });
    if (online.status < 500 && online.status !== 404) {
      if (wantsPage(request, url)) lastMode = 'online';
      return online;
    }
  } catch { online = null; }

  // 2) 인터넷이 안 되거나 웹판 오류: 설치할 때 넣어 둔 PC 사본
  const file = localFile(url);
  if (file) {
    if (wantsPage(request, url)) lastMode = 'offline';
    return fileResponse(file);
  }
  if (online) return online;                       // 사본에도 없으면 웹판 응답(404 등) 그대로
  if (wantsPage(request, url)) return fileResponse(OFFLINE_PAGE, 503);
  return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

function openExternal(u) {
  try {
    const x = new URL(u);
    if (x.protocol === 'https:' || x.protocol === 'http:' || x.protocol === 'mailto:') shell.openExternal(x.toString());
  } catch { /* 무시 */ }
}

const WEB_PREFS = {
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  webSecurity: true,
  spellcheck: false
};
const ICON = path.join(__dirname, 'web', 'icons', 'icon-512.png');

function wireWindow(win) {
  // 새 창: AX실험실 안 화면은 프로그램 창, 밖(공공 사이트·Google 노트북 등)은 기본 브라우저
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (isAppUrl(target)) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 1400, height: 900, icon: ICON, webPreferences: WEB_PREFS } };
    }
    openExternal(target);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, target) => {
    if (!isAppUrl(target)) { e.preventDefault(); openExternal(target); }
  });
  win.webContents.on('page-title-updated', (e, title) => {
    e.preventDefault();
    win.setTitle(lastMode === 'offline' ? `${title} — 인터넷 연결 없음(PC 저장본)` : title);
  });
}

function createWindow(url = START) {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: '지적업무 AX실험실',
    icon: ICON,
    webPreferences: WEB_PREFS
  });
  wireWindow(win);
  win.loadURL(url);
  return win;
}

function focused() { return BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0]; }
function go(p) { const w = focused(); if (w) w.loadURL(ORIGIN + p); else createWindow(ORIGIN + p); }

function buildMenu() {
  const tpl = [
    {
      label: '파일',
      submenu: [
        { label: '새 창', accelerator: 'Ctrl+N', click: () => createWindow(START) },
        { label: '첫 화면으로', accelerator: 'Alt+Home', click: () => go('/') },
        { type: 'separator' },
        { label: '끝내기', role: 'quit' }
      ]
    },
    {
      label: '서비스',
      submenu: SERVICES.map((s) => s.type ? s : { label: s.label, click: () => go(s.path) })
    },
    {
      label: '보기',
      submenu: [
        { label: '뒤로', accelerator: 'Alt+Left', click: () => { const w = focused(); if (w && w.webContents.navigationHistory.canGoBack()) w.webContents.navigationHistory.goBack(); } },
        { label: '앞으로', accelerator: 'Alt+Right', click: () => { const w = focused(); if (w && w.webContents.navigationHistory.canGoForward()) w.webContents.navigationHistory.goForward(); } },
        { label: '새로 고침', role: 'reload' },
        { type: 'separator' },
        { label: '크게', role: 'zoomIn' },
        { label: '작게', role: 'zoomOut' },
        { label: '원래 크기', role: 'resetZoom' },
        { type: 'separator' },
        { label: '전체 화면', role: 'togglefullscreen' },
        { label: '개발자 도구(외부 연결 확인용)', role: 'toggleDevTools' }
      ]
    },
    {
      label: '도움말',
      submenu: [
        { label: '웹판 열기(브라우저)', click: () => shell.openExternal(START) },
        { label: '자료 보관 폴더 열기', click: () => shell.openPath(app.getPath('userData')) },
        {
          label: '프로그램 정보',
          click: () => dialog.showMessageBox({
            type: 'info',
            title: '지적업무 AX실험실',
            message: `지적업무 AX실험실 설치판 ${app.getVersion()}`,
            detail: '충청남도 토지공간정책과 지적관리팀\n\n' +
              '인터넷이 되면 웹판 최신 화면을, 안 되면 설치할 때 넣어 둔 PC 저장본을 엽니다.\n' +
              '공공 사이트와 AI 편람(Google 노트북)은 기본 웹 브라우저로 열립니다.\n' +
              '입력한 자료는 이 PC에만 저장되고 서버로 보내지 않습니다. 웹 브라우저판 자료와는 따로 저장되니\n' +
              '각 화면의 백업 파일로 옮기세요.\n' +
              '시범 운영 도구이므로 결과는 참고용이며, 최종 판단과 결재는 담당자가 합니다.'
          })
        }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

app.on('second-instance', () => {
  const w = BrowserWindow.getAllWindows()[0];
  if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
});

app.whenReady().then(() => {
  protocol.handle('https', (request) => {
    let host = '';
    try { host = new URL(request.url).host; } catch { /* 무시 */ }
    if (host === HOST) return handleHost(request);
    return net.fetch(request, { bypassCustomProtocolHandlers: true });   // 그 밖은 그대로(화면의 CSP가 제한)
  });

  // 권한: 클립보드 쓰기(복사 버튼)와 「다른 이름으로 저장」만 허용. 카메라·마이크·위치·알림 등은 거절
  const ALLOW = new Set(['clipboard-sanitized-write', 'fileSystem']);
  const fromApp = (wc) => { try { return isAppUrl(wc.getURL()); } catch { return false; } };
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(ALLOW.has(permission) && fromApp(wc)));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => ALLOW.has(permission) && !!wc && fromApp(wc));

  // 내려받기: 저장 위치를 묻는 창(기본: 다운로드 폴더)
  session.defaultSession.on('will-download', (_e, item) => {
    item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
  });

  // 웹판과 PC 사본이 섞이지 않도록 디스크 캐시는 쓰지 않음(서비스 워커 저장본은 각 화면이 관리)
  session.defaultSession.clearCache().catch(() => {});

  buildMenu();
  const first = createWindow();
  if (!app.isPackaged && process.env.AXLAB_SELFTEST) require('./selftest')(first, { ORIGIN, SERVICES, getMode: () => lastMode });
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { app.quit(); });
