// 웹판(저장소 루트의 landflow/ 등)을 설치 프로그램 안(web/)으로 복사합니다.
// 웹판을 고친 뒤 다시 빌드하면 설치판에도 그대로 반영됩니다.
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..');      // 저장소 루트
const OUT = path.resolve(__dirname, '..', 'web');       // 앱에 넣을 폴더

const ITEMS = [
  'landflow',              // 흐름도·대장 판독 화면 전체
  'a11y.js',               // 접근성 보조(화면에서 ../a11y.js 로 불러옴)
  'icons',                 // 파비콘
  'THIRD_PARTY_NOTICES.md' // 외부 부품 고지
];
// 설치판에 넣지 않을 파일
const SKIP = new Set(['rules.test.cjs']);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

function copy(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      if (SKIP.has(name)) continue;
      copy(path.join(src, name), path.join(dst, name));
    }
  } else {
    fs.copyFileSync(src, dst);
  }
}

for (const item of ITEMS) {
  const src = path.join(REPO, item);
  if (!fs.existsSync(src)) { console.warn('없음(건너뜀):', item); continue; }
  copy(src, path.join(OUT, item));
}
console.log('웹판 복사 완료 →', OUT);
