// Build the suite after the standalone installer, in the disposable build workspace only.
const fs=require('node:fs'),p=require('./package.json');
if(process.env.GITHUB_ACTIONS!=='true')throw Error('CI build only');
let main=fs.readFileSync('main.js','utf8').replace(/\r\n?/g,'\n');
function change(a,b){if(!main.includes(a))throw Error(a);main=main.replace(a,()=>b)}
function axRuntime(){
 const HOME=ORIGIN+'/',suiteName='지적업무 AX실험실',active=new Map(),test=process.argv.includes('--ax-smoke')&&!app.isPackaged;
 const offline='<!doctype html><html lang="ko"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>지적업무 AX실험실 · 오프라인</title><style>body{background:#f1f5fb;color:#16345d;font:16px/1.7 Malgun Gothic,sans-serif;margin:8vh auto;max-width:820px;padding:28px}section{border:1px solid #d7e2f2;background:white;border-radius:20px;padding:32px}a{display:inline-block;padding:14px 22px;border-radius:12px;background:#245ac3;color:white;text-decoration:none;margin:6px}a:last-child{background:#e0eaff;color:#24436b}</style><h1>지적업무 AX실험실</h1><p>실무 검증용 시제품이며 공식 행정서비스가 아닙니다.</p><section><h2>오프라인에서 사용하기</h2><p>온라인 홈에 연결할 수 없습니다. 저장한 작업을 열거나 연혁을 직접 입력하고, 대장을 판독할 수 있습니다.</p><a href="'+START+'">토지이동흐름도</a><a href="'+ORIGIN+'/landflow/ocr.html">대장 판독</a><p>브이월드 조회와 나머지 서비스는 인터넷 연결이 필요합니다.</p><a href="'+HOME+'">온라인 홈 다시 연결</a></section></html>';
 const kind=raw=>{try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password)return 'external';if(u.origin!==ORIGIN)return 'external';if(['/','/index.html'].includes(u.pathname))return 'home';if(['/landflow','/landflow/','/landflow/index.html'].includes(u.pathname))return 'flow';if(u.pathname==='/landflow/ocr.html')return 'ocr';if(u.pathname.startsWith('/landflow/'))return 'external';return 'web'}catch{return 'external'}};
 function launch(raw=HOME,reload=false){
 const k=kind(raw);if(k==='external'){openExternal(raw);return}
 if(k==='flow'||k==='ocr')return createWindow(k==='flow'?START:ORIGIN+'/landflow/ocr.html');
 const key=k==='home'?'@home':new URL(raw).pathname.split('/')[1];const prev=active.get(key);
 if(prev&&!prev.isDestroyed()){if(prev.isMinimized())prev.restore();prev.show();prev.focus();if(reload&&k==='home')loadHome(prev);return prev}
 const ses=session.fromPartition('persist:ax-'+Buffer.from(key).toString('hex'));
 ses.setPermissionCheckHandler(()=>false);ses.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
 const win=new BrowserWindow({width:1440,height:940,minWidth:800,minHeight:580,show:!test,title:suiteName,icon:path.join(WEB,'icons','icon-512.png'),webPreferences:{session:ses,contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,spellcheck:false}});
 active.set(key,win);win.on('closed',()=>active.delete(key));const wc=win.webContents;
 wc.setWindowOpenHandler(({url})=>{if(url.startsWith('blob:')||url==='about:blank')return {action:'deny'};launch(url,kind(url)==='home');return {action:'deny'}});
 function navigate(e,url){const dest=kind(url);if(k==='web'&&dest==='web'&&new URL(url).pathname.split('/')[1]===key)return;if(k==='home'&&dest==='home'&&wc.getURL().startsWith(HOME)&&!url.includes('retry'))return;e.preventDefault();launch(url,dest==='home')}
 wc.on('will-navigate',navigate);wc.on('will-redirect',navigate);
 wc.on('will-prevent-unload',e=>{if(dialog.showMessageBoxSync(win,{message:'저장하지 않은 내용을 닫을까요?',buttons:['취소','닫기'],defaultId:0,cancelId:0})===1)e.preventDefault()});
 if(k==='home')loadHome(win);else win.loadURL(raw).catch(err=>{if(!win.isDestroyed()&&err.code!=='ERR_ABORTED'){dialog.showMessageBox(win,{message:'서비스 연결을 확인해 주세요.',detail:'인터넷 연결 후 다시 시도하거나 파일 메뉴에서 AX실험실 홈을 여세요.'});}});return win
 }
 async function loadHome(win){const wc=win.webContents;const fallback=()=>win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(offline));if(test)return fallback();const timer=setTimeout(()=>{if(!win.isDestroyed()&&wc.isLoadingMainFrame())wc.stop()},14000);try{await win.loadURL(HOME,{extraHeaders:'Cache-Control: no-cache\n'});if(!win.isDestroyed()&&!(await wc.executeJavaScript('!!document.querySelector("#grid .svc")')))await fallback()}catch{if(!win.isDestroyed())await fallback()}finally{clearTimeout(timer)}}
 async function smoke(){const assert=require('assert/strict');console.log('AX suite runtime started');setTimeout(()=>app.exit(2),45000);assert.equal(kind(HOME),'home');assert.equal(kind(START),'flow');assert.equal(kind('https://example.org/'),'external');for(const p of ['handbook','briefing','chungnam-devcharge','hwakjeong-survey-manager-web2','jijeok-field','cadastral-inspection-web'])assert.equal(kind(HOME+p+'/'),'web');const hub=launch();const flow=launch(START),ocr=launch(HOME+'landflow/ocr.html');assert.notEqual(flow.webContents.session,hub.webContents.session);for(const w of [hub,flow,ocr]){if(w.webContents.isLoading())await new Promise(resolve=>w.webContents.once('did-finish-load',resolve));console.log('AX loaded',w.getTitle());assert.ok(await w.webContents.executeJavaScript('document.body.innerText.length>20 && typeof require==="undefined"'))}assert.ok(await flow.webContents.executeJavaScript('!!document.getElementById("qaParent") && !!window.landflowVault'));assert.ok(await hub.webContents.executeJavaScript('!window.landflowVault && document.links.length===3'));assert.ok(await ocr.webContents.executeJavaScript('!window.landflowVault'));console.log('AX smoke OK');app.exit(0)}
 return {launch,smoke,test};
}
change('function buildMenu()',axRuntime.toString()+'\nconst hub=axRuntime();\nfunction buildMenu()');
change("if(!frame||", "if(event.sender.session!==session.defaultSession||!frame||");
change('  buildMenu();\n  createWindow();',"  buildMenu();\n  if(hub.test){hub.smoke().catch(err=>{console.error(err);app.exit(1)});return}\n  hub.launch();");
change('length === 0) createWindow();','length === 0) hub.launch();');
change("{ label: '새 흐름도 창'", "{label:'AX실험실 홈',accelerator:'Ctrl+Shift+H',click:()=>hub.launch()}, {label:'서비스 목록 새로 고침',click:()=>hub.launch(ORIGIN+'/',true)}, {label:'통합 설치판 업데이트 확인',click:()=>shell.openExternal('https://github.com/ujs6293-hue/ujs6293-hue.github.io/actions/workflows/landflow-desktop.yml')}, {type:'separator'}, { label: '새 흐름도 창'");
change('e.preventDefault(); openExternal(target);',"e.preventDefault(); if(target===ORIGIN+'/'||target===ORIGIN+'/index.html')hub.launch();else openExternal(target);");
change('토지이동 흐름도 설치판 ', '지적업무 AX실험실 통합판 ');
change('전산 이력 조회 때만 지번(PNU)과 인증키가 브이월드로 전송됩니다.', '흐름도 조회는 브이월드에 연결되며, 이용 통계는 Google Apps Script로 전송됩니다. 온라인 서비스는 각 서비스의 안내를 확인하세요.');
fs.writeFileSync('suite.js',main);
p.main='suite.js';p.name='cadastral-ax-lab';p.productName=p.build.productName=p.build.nsis.shortcutName=p.build.nsis.uninstallDisplayName='지적업무 AX실험실';p.description='지적업무 AX실험실 통합 시제품';p.version='1.0.'+Number(process.env.GITHUB_RUN_NUMBER);p.build.appId='io.github.ujs6293-hue.axlab';p.build.files=['suite.js','package.json','web/**/*'];p.build.artifactName='AX-Lab-Setup-${version}.${ext}';p.build.directories.output='ax-dist';fs.writeFileSync('package.json',JSON.stringify(p,null,2));
