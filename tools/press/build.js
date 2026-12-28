#!/usr/bin/env node
/* 언론보도 결과 보고 HWPX 만들기(명령줄) — 화면(/press/)과 같은 서식·규칙(press/hwpx.js)
   사용: node tools/press/build.js <내용.json> <결과.hwpx> [캡처 폴더]
   내용.json 의 items[].img 에 캡처 파일 이름(PNG·JPG)을 적으면 [캡처 폴더]에서 읽어 붙임에 넣는다. */
const fs = require('fs'), path = require('path');
const H = require(path.join(__dirname, '..', '..', 'press', 'hwpx.js'));
function dims(b) {
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), ext: 'png' };
  if (b[0] === 0xFF && b[1] === 0xD8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      const m = b[i + 1], L = b.readUInt16BE(i + 2);
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), ext: 'jpg' };
      i += 2 + L;
    }
  }
  throw new Error('PNG·JPG만 넣을 수 있습니다');
}
const [, , src, out, dir] = process.argv;
if (!src || !out) { console.error('사용: node tools/press/build.js <내용.json> <결과.hwpx> [캡처 폴더]'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(src, 'utf8')), imgs = {};
for (const x of data.items || []) {
  if (!x.img) continue;
  const p = path.resolve(dir || path.dirname(src), x.img);
  if (!fs.existsSync(p)) { console.warn('캡처 없음(글 칸으로 대신):', x.img); delete x.img; continue; }
  const b = fs.readFileSync(p); imgs[x.img] = Object.assign({ bytes: new Uint8Array(b) }, dims(b));
}
fs.writeFileSync(out, H.build(data, imgs));
console.log('저장:', out, '·', H.resultText(data.items || []), '· 캡처', Object.keys(imgs).length, '건');
