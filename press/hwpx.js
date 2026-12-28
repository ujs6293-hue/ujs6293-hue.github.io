/* 언론보도 결과 보고 HWPX 만들기 (브라우저·node 공용)
   - 서식: press/template.js (담당 부서 견본 그대로: 제목·작성일·담당·보도 개요·매체 표·붙임 스크랩 2열)
   - 입력 data = {title, date, contact, pdate, ptitle, sub, items:[{type, media, reporter, title, url, date, img, scrap}]}
     img 는 imgs[img] = {bytes:Uint8Array, w, h, ext:'png'|'jpg'} 로 함께 넘김
   - 모든 처리는 이 기기 안에서만 하며 외부로 보내지 않는다. */
(function (root) {
  'use strict';
  var TPL = root.PRESS_TPL || (typeof require !== 'undefined' ? require('./template.js') : null);
  var ORDER = ['방송', '지면', '인터넷'];
  var esc = function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var fill = function (t, o) { return t.replace(/\{\{(\w+)\}\}/g, function (m, k) { return k in o ? o[k] : m; }); };
  function circ(n) { return n >= 1 && n <= 15 ? String.fromCodePoint(0xF02B0 + n) : '(' + n + ')'; }
  function typeRank(t) { var i = ORDER.indexOf(t); return i < 0 ? ORDER.length : i; }
  function sorted(items) { return items.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return typeRank(a[0].type) - typeRank(b[0].type) || a[1] - b[1]; }).map(function (x) { return x[0]; }); }
  function resultText(items) {
    var c = {}, keys = [];
    items.forEach(function (x) { var t = x.type || '인터넷'; if (!(t in c)) { c[t] = 0; keys.push(t); } c[t]++; });
    keys.sort(function (a, b) { return typeRank(a) - typeRank(b); });
    return '총 ' + items.length + '곳(' + keys.map(function (k) { return k + ' ' + c[k]; }).join(', ') + ')';
  }
  /* 붙임 스크랩 대상: scrap:true 가 있으면 그것만, 없으면 캡처가 있는 기사, 그것도 없으면 전체 */
  function scrapItems(items) {
    var s = items.filter(function (x) { return x.scrap === true; });
    if (!s.length) s = items.filter(function (x) { return x.img; });
    if (!s.length) {   /* 캡처도 표시도 없으면 주요 4건(방송·지면 → 통신사 → 나머지 순)만 빈 칸으로 */
      var W = function (x) { return x.type === '방송' || x.type === '지면' ? 0 : /^(연합뉴스|뉴시스|뉴스1)$/.test(x.media) ? 1 : 2; };
      s = items.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return W(a[0]) - W(b[0]) || a[1] - b[1]; }).slice(0, 4).map(function (x) { return x[0]; });
    }
    return s;
  }
  function textCell(x) {
    var p = [fill(TPL.txt, { CP: '14', T: esc([x.date, x.reporter ? x.reporter + ' 기자' : ''].filter(Boolean).join(' · ')) })];
    if (x.url) p.push(fill(TPL.txt, { CP: '21', T: esc(x.url) }));
    p.push(fill(TPL.txt, { CP: '21', T: esc('※ 이 칸에 기사 캡처를 붙여 넣으십시오') }));
    return p.join('');
  }
  function build(data, imgs) {
    imgs = imgs || {};
    var items = sorted((data.items || []).filter(function (x) { return x && (x.media || x.title); }));
    var rows = items.map(function (x, i) {
      var prev = i > 0 ? items[i - 1].type : null;
      return fill(TPL.row, { ROW: String(i + 1), C0: String(i + 1), C1: esc(prev === x.type ? '〃' : (x.type || '인터넷')), C2: esc(x.media), C3: esc(x.reporter || ''), C4: esc(x.title || '') });
    }).join('');
    var sc = scrapItems(items), bins = [], srows = '', pid = 1281400000, ri = 0;
    for (var i = 0; i < sc.length; i += 2) {
      var pair = [sc[i], sc[i + 1]], caps = '', cells = '', hmax = 6000;
      var bodies = pair.map(function (x, k) {
        if (!x) return { b: '', h: 6000 };
        var im = x.img && imgs[x.img];
        if (!im) return { b: textCell(x), h: 22000 };
        var id = 'image' + (bins.length + 1), ext = im.ext === 'jpg' || im.ext === 'jpeg' ? 'jpg' : 'png';
        bins.push({ id: id, name: 'BinData/' + id + '.' + ext, bytes: im.bytes, mt: ext === 'jpg' ? 'image/jpg' : 'image/png' });
        var OW = Math.round(im.w * 75), OH = Math.round(im.h * 75), W = 24210, HH = Math.round(W * im.h / im.w);
        if (HH > 29000) { HH = 29000; W = Math.round(HH * im.w / im.h); }
        var b = fill(TPL.pic, { PID: String(pid++), IID: String(pid++), BIN: id, OW: OW, OH: OH, W: W, HH: HH, CX: Math.round(W / 2), CY: Math.round(HH / 2), SX: (W / OW).toFixed(6), SY: (HH / OH).toFixed(6) });
        return { b: b, h: HH + 1000 };
      });
      bodies.forEach(function (o) { if (o.h > hmax) hmax = o.h; });
      pair.forEach(function (x, k) {
        var n = i + k + 1;
        caps += fill(k ? TPL.capR : TPL.cap, { NAME: x ? esc(circ(n) + ' ' + x.media) : '', TYPE: x ? esc('(' + (x.type || '인터넷') + ')') : '', COL: String(k), ROW: String(ri) });
        cells += fill(k ? TPL.imgR : TPL.img, { BODY: bodies[k].b || fill(TPL.txt, { CP: '14', T: '' }), COL: String(k), ROW: String(ri + 1), H: String(hmax) });
      });
      srows += '<hp:tr>' + caps + '</hp:tr><hp:tr>' + cells + '</hp:tr>';
      ri += 2;
    }
    var sub = data.sub ? fill(TPL.sub, { SUB: esc(data.sub) }) : '';
    var sec = fill(TPL.section, {
      TITLE: esc(data.title || ((data.ptitle || '') + ' 언론보도 결과')), DATE: esc(data.date || ''), CONTACT: esc(data.contact || ''),
      PDATE: esc(data.pdate || ''), PTITLE: esc(data.ptitle || ''), SUBP: sub, RESULT: esc(resultText(items)),
      RC: String(items.length + 1), ROWS: rows, SRC: String(Math.max(ri, 2)), SROWS: srows || ('<hp:tr>' + fill(TPL.cap, { NAME: '', TYPE: '', COL: '0', ROW: '0' }) + fill(TPL.capR, { NAME: '', TYPE: '', COL: '1', ROW: '0' }) + '</hp:tr><hp:tr>' + fill(TPL.img, { BODY: fill(TPL.txt, { CP: '14', T: '' }), COL: '0', ROW: '1', H: '6000' }) + fill(TPL.imgR, { BODY: fill(TPL.txt, { CP: '14', T: '' }), COL: '1', ROW: '1', H: '6000' }) + '</hp:tr>')
    });
    var hpf = fill(TPL.hpf, { TITLE: esc(data.title || ''), BINITEMS: bins.map(function (b) { return '<opf:item id="' + b.id + '" href="' + b.name + '" media-type="' + b.mt + '" isEmbeded="1"/>'; }).join('') });
    var enc = new TextEncoder(), F = [];
    F.push(['mimetype', enc.encode(TPL.files.mimetype)]);
    F.push(['version.xml', enc.encode(TPL.files['version.xml'])]);
    F.push(['Contents/header.xml', enc.encode(TPL.files['Contents/header.xml'])]);
    bins.forEach(function (b) { F.push([b.name, b.bytes]); });
    F.push(['Contents/section0.xml', enc.encode(sec)]);
    F.push(['Preview/PrvText.txt', enc.encode((data.title || '') + '\r\n' + resultText(items))]);
    F.push(['settings.xml', enc.encode(TPL.files['settings.xml'])]);
    F.push(['META-INF/container.rdf', enc.encode(TPL.files['META-INF/container.rdf'])]);
    F.push(['Contents/content.hpf', enc.encode(hpf)]);
    F.push(['META-INF/container.xml', enc.encode(TPL.files['META-INF/container.xml'])]);
    F.push(['META-INF/manifest.xml', enc.encode(TPL.files['META-INF/manifest.xml'])]);
    return zip(F);
  }
  /* 무압축(STORE) ZIP */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    files.forEach(function (f) {
      var name = enc.encode(f[0]), data = f[1], crc = crc32(data), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      cen.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    });
    var csz = cen.reduce(function (a, b) { return a + b.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
    var all = parts.concat(cen, [new Uint8Array(e.buffer)]), n = all.reduce(function (a, b) { return a + b.length; }, 0), out = new Uint8Array(n), p = 0;
    all.forEach(function (b) { out.set(b, p); p += b.length; });
    return out;
  }
  var api = { build: build, resultText: resultText, sorted: sorted };
  if (typeof module !== 'undefined') module.exports = api; else root.PressHwpx = api;
})(typeof window !== 'undefined' ? window : globalThis);
