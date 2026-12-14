// 웹판(https://ujs6293-hue.github.io/ 아래 포털·서비스)을 설치 프로그램 안(web/)으로 복사합니다.
// 인터넷이 끊겼을 때 이 사본으로 화면을 엽니다. 웹판을 고친 뒤 다시 빌드하면 사본도 새로 바뀝니다.
//
//  web/                                  ← 이 저장소(포털 첫 화면·AI 편람·이슈 브리핑)
//  web/chungnam-devcharge/               ← chungnam-devcharge 저장소
//  web/hwakjeong-survey-manager-web2/    ← hwakjeong-survey-manager-web2 저장소
//  web/jijeok-field/                     ← jijeok-field 저장소
//  web/cadastral-inspection-web/         ← cadastral-inspection-web 저장소의 docs/
//
// 다른 저장소는 SERVICES_DIR(기본: 저장소 루트의 _services/) 아래에 같은 이름으로 내려받아 둡니다.
// GitHub Actions에서는 워크플로가 자동으로 내려받습니다.
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(__dirname, '..', 'web');
const SERVICES = path.resolve(process.env.SERVICES_DIR || path.join(REPO, '_services'));

// [원본 폴더, web/ 아래 위치, 넣을 항목(없으면 전부), 뺄 이름]
const SOURCES = [
  {
    src: REPO, dst: '',
    only: ['index.html', 'manifest.webmanifest', 'sw.js', 'a11y.js', 'icons', 'handbook', 'briefing', 'admin', 'THIRD_PARTY_NOTICES.md'],
    required: ['index.html', 'handbook/index.html', 'briefing/index.html']
  },
  { src: path.join(SERVICES, 'chungnam-devcharge'), dst: 'chungnam-devcharge', required: ['index.html'] },
  {
    src: path.join(SERVICES, 'hwakjeong-survey-manager-web2'), dst: 'hwakjeong-survey-manager-web2',
    only: ['index.html', 'vendor', 'sample', 'LICENSE'], required: ['index.html']
  },
  { src: path.join(SERVICES, 'jijeok-field'), dst: 'jijeok-field', required: ['index.html'] },
  { src: path.join(SERVICES, 'cadastral-inspection-web', 'docs'), dst: 'cadastral-inspection-web', required: ['index.html'] }
];
// 어느 곳에서도 넣지 않을 이름(저장소 관리 파일, 설명서, PC용 실행 파일)
const SKIP = new Set(['.git', '.github', '.gitignore', '.gitattributes', 'README.md', 'node_modules',
  'desktop', 'desktop-axlab', '_services', 'rules.test.cjs', 'build_exe.bat', 'run.bat']);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let files = 0;
function copy(src, dst) {
  const st = fs.lstatSync(src);
  if (st.isSymbolicLink()) return;                 // 바로가기 링크는 넣지 않음
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      if (SKIP.has(name)) continue;
      copy(path.join(src, name), path.join(dst, name));
    }
  } else if (st.isFile()) {
    fs.copyFileSync(src, dst);
    files++;
  }
}

let missing = [];
for (const s of SOURCES) {
  if (!fs.existsSync(s.src)) { missing.push(s.src); continue; }
  const dst = path.join(OUT, s.dst);
  fs.mkdirSync(dst, { recursive: true });
  const names = s.only || fs.readdirSync(s.src);
  for (const name of names) {
    if (SKIP.has(name)) continue;
    const p = path.join(s.src, name);
    if (!fs.existsSync(p)) { console.warn('없음(건너뜀):', p); continue; }
    copy(p, path.join(dst, name));
  }
  for (const r of s.required) {
    if (!fs.existsSync(path.join(dst, r))) missing.push(path.join(s.dst, r));
  }
}
if (missing.length) {
  console.error('필수 파일이 없습니다(다른 저장소를 SERVICES_DIR 아래에 내려받았는지 확인):\n  ' + missing.join('\n  '));
  process.exit(1);
}
console.log(`웹판 복사 완료 → ${OUT} (파일 ${files}개)`);
