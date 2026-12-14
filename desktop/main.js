if(process.type==='renderer'){
  const {contextBridge,ipcRenderer}=require('electron');
  if(process.isMainFrame&&location.origin==='https://ujs6293-hue.github.io'&&['/landflow/','/landflow/index.html'].includes(location.pathname)){
    contextBridge.exposeInMainWorld('landflowVault',{
      read:()=>ipcRenderer.sendSync('landflow-key','read'),
      write:value=>ipcRenderer.sendSync('landflow-key','write',value),
      clear:()=>ipcRenderer.sendSync('landflow-key','clear')
    })
  }
}else{

/*
 * 토지이동 흐름도 — 윈도우 설치판(Electron)
 *
 * 화면 파일(landflow/)을 모두 프로그램 안에 넣어 두고, 주소는 웹판과 같은
 * https://ujs6293-hue.github.io/landflow/ 로 보이게 해서 PC 안의 파일로 바로 엽니다.
 *  - 인터넷이 없어도 흐름도 입력·그리기·저장·내려받기·대장 판독이 됩니다.
 *  - 주소(출처)가 웹판과 같으므로, 브이월드 인증키를 등록한 서비스 URL
 *    (https://ujs6293-hue.github.io)이 그대로 맞습니다.
 *  - 바깥으로 나가는 연결은 화면에 걸린 보안 정책(CSP)이 웹판과 똑같이 막습니다
 *    (흐름도 화면: 브이월드·draw.io·글꼴만, 대장 판독 화면: 모두 차단).
 *  - 입력한 자료는 이 PC의 프로그램 저장소에만 남고 서버로 보내지 않습니다.
 */
const { app, BrowserWindow, protocol, net, shell, session, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const HOST = 'ujs6293-hue.github.io';
const ORIGIN = `https://${HOST}`;
const START = `${ORIGIN}/landflow/index.html`;
const WEB = path.join(__dirname, 'web');

// 프로그램 안에서 열어 줄 경로(그 밖의 주소는 기본 웹 브라우저로 엽니다)
const LOCAL_PREFIXES = ['/landflow/', '/icons/'];
const LOCAL_FILES = ['/a11y.js', '/THIRD_PARTY_NOTICES.md'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const isLocalPath = (p) => LOCAL_FILES.includes(p) || LOCAL_PREFIXES.some((x) => p.startsWith(x)) || p === '/landflow';
const isAppUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.host === HOST && isLocalPath(x.pathname); } catch { return false; } };

// 한 번에 하나만 실행
if (!app.requestSingleInstanceLock()) { app.quit(); }

function serveLocal(url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/landflow' || p.endsWith('/')) p = p.replace(/\/?$/, '/index.html');
  const file = path.normalize(path.join(WEB, p));
  if (!file.startsWith(WEB + path.sep)) return new Response('Forbidden', { status: 403 });
  let body;
  try { body = fs.readFileSync(file); } catch { return new Response('Not found', { status: 404 }); }
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      // SRI(crossorigin) 검사를 거치는 lib/*.js 를 위해
      'Access-Control-Allow-Origin': ORIGIN
    }
  });
}

function openExternal(u) {
  try {
    const x = new URL(u);
    if (x.protocol === 'https:' || x.protocol === 'http:') shell.openExternal(x.toString());
  } catch { /* 무시 */ }
}

const WEB_PREFS = {
  preload: __filename,
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  webSecurity: true,
  spellcheck: false
};

function createWindow(url = START) {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: '토지이동 흐름도',
    icon: path.join(WEB, 'icons', 'icon-512.png'),
    autoHideMenuBar: false,
    webPreferences: WEB_PREFS
  });

  // 새 창: 흐름도·대장 판독 화면은 프로그램 창으로, 그 밖(브이월드 안내 등)은 기본 브라우저로
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (isAppUrl(target)) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 1400, height: 900, icon: path.join(WEB, 'icons', 'icon-512.png'), webPreferences: WEB_PREFS } };
    }
    openExternal(target);
    return { action: 'deny' };
  });

  // 같은 창 이동: 프로그램 밖 주소(예: AX실험실 첫 화면)는 기본 브라우저로
  win.webContents.on('will-navigate', (e, target) => {
    if (!isAppUrl(target)) { e.preventDefault(); openExternal(target); }
  });

  // 창 닫기(✕)·새로 고침·끝내기: 화면에 저장하지 않은 작업이 있으면 웹 브라우저처럼 물어봅니다.
  // (Electron은 이 확인 창을 스스로 띄우지 않고 닫기를 조용히 막아 버리므로 직접 띄움)
  win.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'warning',
      title: '토지이동 흐름도',
      message: '저장하지 않은 작업이 있습니다. 그래도 닫을까요?',
      detail: '닫으면 지금 화면에서 고친 내용이 사라집니다. 보관하려면 [취소]를 누른 뒤 「💾 작업 저장」을 하세요.',
      buttons: ['닫기', '취소'],
      defaultId: 1,
      cancelId: 1,
      noLink: true
    });
    if (choice === 0) event.preventDefault(); // 확인 → 닫기 진행
  });

  win.loadURL(url);
  return win;
}

function buildMenu() {
  const tpl = [
    {
      label: '파일',
      submenu: [
        { label: '새 흐름도 창', accelerator: 'Ctrl+N', click: () => createWindow(START) },
        { label: '대장 판독 열기', click: () => createWindow(`${ORIGIN}/landflow/ocr.html`) },
        { type: 'separator' },
        { label: '끝내기', role: 'quit' }
      ]
    },
    {
      label: '보기',
      submenu: [
        { label: '새로 고침', role: 'reload' },
        { type: 'separator' },
        { label: '크게', role: 'zoomIn' },
        { label: '작게', role: 'zoomOut' },
        { label: '원래 크기', role: 'resetZoom' },
        { type: 'separator' },
        { label: '전체 화면', role: 'togglefullscreen' },
        { label: '개발자 도구(네트워크 차단 확인용)', role: 'toggleDevTools' }
      ]
    },
    {
      label: '도움말',
      submenu: [
        { label: '웹판 열기(브라우저)', click: () => shell.openExternal(`${ORIGIN}/landflow/`) },
        { label: '자료 보관 폴더 열기', click: () => shell.openPath(app.getPath('userData')) },
        {
          label: '프로그램 정보',
          click: () => dialog.showMessageBox({
            type: 'info',
            title: '토지이동 흐름도',
            message: `토지이동 흐름도 설치판 ${app.getVersion()}`,
            detail: '충청남도 토지공간정책과 지적관리팀 · 지적업무 AX실험실\n\n' +
              '입력한 연혁·소유자는 이 PC에만 저장되고 서버로 보내지 않습니다.\n' +
              '전산 이력 조회 때만 지번(PNU)과 인증키가 브이월드로 전송됩니다.\n' +
              '자동 작성 초안이므로 원본 대장과 대조한 뒤 활용하세요.'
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
  const {safeStorage,ipcMain}=require('electron');
  const vaultFile=path.join(app.getPath('userData'),'vworld-key.bin');
  ipcMain.on('landflow-key',(event,op,value)=>{
    let result={ok:false};
    try{
      const frame=event.senderFrame;
      if(!frame||frame!==event.sender.mainFrame||!BrowserWindow.fromWebContents(event.sender))throw Error();
      const u=new URL(frame.url);
      if(u.origin!==ORIGIN||!['/landflow/index.html','/landflow/'].includes(u.pathname))throw Error();
      if(op==='clear'){
        fs.rmSync(vaultFile,{force:true});result={ok:true}
      }else if(process.platform==='win32'&&safeStorage.isEncryptionAvailable()){
        if(op==='read'){
          const key=fs.existsSync(vaultFile)?safeStorage.decryptString(fs.readFileSync(vaultFile)):'';
          result={ok:true,key}
        }else if(op==='write'&&typeof value==='string'&&/^[A-Za-z0-9_-]{8,128}$/.test(value)){
          const enc=safeStorage.encryptString(value);
          if(safeStorage.decryptString(enc)!==value)throw Error();
          const temp=vaultFile+'.tmp';
          fs.writeFileSync(temp,enc,{mode:0o600});fs.renameSync(temp,vaultFile);
          result={ok:true}
        }
      }
    }catch{}
    event.returnValue=result
  });


  // 웹판 주소 요청을 프로그램 안의 파일로 응답(오프라인 동작), 나머지는 그대로 통과
  protocol.handle('https', (request) => {
    const url = new URL(request.url);
    if (url.host === HOST) {
      if (isLocalPath(url.pathname)) return serveLocal(url);
      return new Response('Not available in the desktop app', { status: 404 });
    }
    return net.fetch(request, { bypassCustomProtocolHandlers: true });
  });

  // 카메라·마이크·위치·알림 등 권한 요청은 모두 거절.
  // 허용: 클립보드 쓰기(주소 복사), 파일 저장(「다른 이름으로 저장」 창에서 담당자가 고른 파일에만 씀)
  const ALLOW = new Set(['clipboard-sanitized-write', 'fileSystem']);
  const fromApp = (wc) => { try { return isAppUrl(wc.getURL()); } catch { return false; } };
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => {
    cb(ALLOW.has(permission) && fromApp(wc));
  });
  session.defaultSession.setPermissionCheckHandler((wc, permission) => ALLOW.has(permission) && !!wc && fromApp(wc));

  // 내려받기: 저장 위치를 묻는 창을 띄움(기본 폴더: 다운로드)
  session.defaultSession.on('will-download', (_e, item) => {
    item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
  });

  buildMenu();
  createWindow();

  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { app.quit(); });

}
