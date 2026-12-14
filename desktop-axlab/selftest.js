// 개발 시험용(설치판에는 들어가지 않음): AXLAB_SELFTEST=결과폴더 로 실행하면
// 각 서비스 화면을 차례로 열어 화면 캡처·오류·외부 연결을 기록하고 끝냅니다.
const { app, shell, session, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

module.exports = async function selftest(win, { ORIGIN, SERVICES, getMode }) {
  const out = path.resolve(process.env.AXLAB_SELFTEST);
  fs.mkdirSync(out, { recursive: true });
  const log = { external: [], windows: [], pages: [] };
  shell.openExternal = async (u) => { log.external.push(u); };      // 실제로 열지 않고 기록만
  app.on('browser-window-created', (_e, w) => {
    w.webContents.once('did-finish-load', () => log.windows.push(w.webContents.getURL()));
  });
  win.webContents.setMaxListeners(100);
  let cur = null;
  const requests = [];
  session.defaultSession.webRequest.onCompleted((d) => { if (cur) cur.requests.push(`${d.statusCode} ${d.url.slice(0, 140)}`); });
  session.defaultSession.webRequest.onErrorOccurred((d) => { if (cur) cur.requests.push(`ERR ${d.error} ${d.url.slice(0, 140)}`); });
  win.webContents.on('console-message', (e) => {
    const level = e.level ?? '';
    if (cur && (level === 'error' || level === 'warning' || level === 3 || level === 2)) cur.console.push(`${level}: ${String(e.message).slice(0, 300)}`);
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const load = (url) => new Promise((resolve) => {
    const done = () => resolve();
    win.webContents.once('did-finish-load', done);
    win.webContents.once('did-fail-load', (_e, code, desc) => { if (cur) cur.fail = `${code} ${desc}`; done(); });
    win.loadURL(url);
  });

  const pages = SERVICES.filter((s) => !s.type).map((s) => s.path).concat(['/chungnam-devcharge', '/landflow/', '/no-such-page/']);
  for (const [i, p] of pages.entries()) {
    cur = { path: p, console: [], requests: [] };
    await load(ORIGIN + p);
    await wait(3500);
    cur.mode = getMode();
    cur.title = win.getTitle();
    cur.url = win.webContents.getURL();
    cur.bodyText = (await win.webContents.executeJavaScript('document.body ? document.body.innerText.slice(0, 160) : ""').catch(() => '')).replace(/\s+/g, ' ');
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(out, `${String(i).padStart(2, '0')}${p.replace(/[^a-z0-9]+/gi, '_')}.png`), img.toPNG());
    log.pages.push(cur);
  }

  // 링크 동작: 첫 화면에서 외부 공공 사이트 링크와 서비스 카드 누르기
  cur = { path: 'links', console: [], requests: [] };
  await load(ORIGIN + '/');
  await wait(1500);
  await win.webContents.executeJavaScript(`(function(){
    const ext=[...document.querySelectorAll('a[href^="https://www.vworld.kr"]')][0]; if(ext) ext.click();
    const card=[...document.querySelectorAll('a[href*="chungnam-devcharge"]')][0]; if(card) card.click();
    const inner=[...document.querySelectorAll('a[href="./briefing/"]')][0]; return !!(ext&&card&&inner);
  })()`).then((v) => { cur.foundLinks = v; });
  await wait(4000);
  cur.afterUrl = win.webContents.getURL();
  log.pages.push(cur);
  cur = null;
  log.windowCount = BrowserWindow.getAllWindows().length;
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(log, null, 2));
  app.quit();
};
