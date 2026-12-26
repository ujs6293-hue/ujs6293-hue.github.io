/**
 * 지적업무 AX실험실 '이거 만들어주세요' 접수용 Google Apps Script
 *
 * 연결 방법(담당자, 한 번만)
 *  1. 접수 내용을 보관할 구글 시트를 새로 만들고 [확장 프로그램 > Apps Script]를 엽니다.
 *     (이용 통계용 시트와 섞이지 않게 별도 시트를 쓰십시오.)
 *  2. 이 파일 내용을 모두 붙여 넣고 저장한 뒤, 함수 목록에서 setup을 한 번 실행합니다.
 *  3. [배포 > 새 배포 > 웹 앱]  실행 사용자: 나 / 액세스 권한: 모든 사용자
 *  4. 나온 주소(…/exec)를 ideas/index.html의 IDEA_API에 넣습니다.
 *
 * 운영 방법: 등록한 글은 바로 목록에 나옵니다('공개' 칸 Y).
 *  내리려면 '공개' 칸의 Y를 지우십시오. 확인 후 공개로 바꾸려면 AUTO_PUBLISH를 false로 고쳐 다시 배포합니다.
 *  '상태'(접수·검토 중·개발 중·반영 완료)와 '답변' 칸도 시트에서 고치면 그대로 반영됩니다.
 */
var SHEET = '아이디어';
var HEAD = ['번호', '접수일시', '제목', '소속', '분야', '업무상황', '공개', '상태', '공감', '답변'];
var CATS = ['지적측량·검사', '토지이동·대장', '개발부담금', '부동산·주소', '민원·문서', '통계·보고', '기타'];
var AUTO_PUBLISH = true;   // true: 등록 즉시 공개, false: 담당자가 Y를 넣어야 공개
var DAILY_MAX = 100;   // 하루 접수 상한(장난·자동 등록 방지)

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SID', ss.getId());
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (!sh.getLastRow()) { sh.appendRow(HEAD); sh.setFrozenRows(1); }
}
function sheet_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SID')).getSheetByName(SHEET);
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max);
}
// 시트에서 수식으로 실행되지 않게 앞에 ' 를 붙임
function cell_(s) { return /^[=+\-@\t]/.test(s) ? "'" + s : s; }
function pii_(s) {
  return /\d{6}\s*-\s*[1-8]\d{6}/.test(s) || /01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/.test(s) || /[\w.+-]+@[\w-]+\.[\w.]+/.test(s);
}

function doGet() {
  try {
    var rows = sheet_().getDataRange().getValues().slice(1);
    var items = rows.filter(function (r) { return String(r[6]).trim().toUpperCase() === 'Y'; }).map(function (r) {
      return {
        id: String(r[0]),
        date: r[1] instanceof Date ? Utilities.formatDate(r[1], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[1]).slice(0, 10),
        title: String(r[2]), dept: String(r[3]), cat: String(r[4]), body: String(r[5]),
        status: String(r[7] || '접수'), likes: Number(r[8]) || 0, reply: String(r[9] || '')
      };
    }).reverse().slice(0, 200);
    return out_({ ok: true, items: items });
  } catch (e) { return out_({ ok: false, error: 'server' }); }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (e.postData.contents.length > 8000) return out_({ ok: false, error: 'size' });
    var d = JSON.parse(e.postData.contents);
    lock.waitLock(10000);
    var sh = sheet_();
    if (d.action === 'like') {
      var ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
      for (var i = 1; i < ids.length; i++) {
        if (String(ids[i][0]) === String(d.id)) {
          if (String(sh.getRange(i + 1, 7).getValue()).trim().toUpperCase() !== 'Y') break;
          var c = sh.getRange(i + 1, 9), n = (Number(c.getValue()) || 0) + 1;
          c.setValue(n);
          return out_({ ok: true, likes: n });
        }
      }
      return out_({ ok: false, error: 'notfound' });
    }
    if (d.action !== 'add') return out_({ ok: false, error: 'action' });
    var title = clean_(d.title, 60), dept = clean_(d.dept, 40), body = clean_(d.body, 1000);
    var cat = CATS.indexOf(d.cat) >= 0 ? d.cat : '기타';
    if (!title || !body) return out_({ ok: false, error: 'required' });
    if (pii_(title + '\n' + dept + '\n' + body)) return out_({ ok: false, error: 'pii' });
    var p = PropertiesService.getScriptProperties();
    var day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
    var cnt = p.getProperty('DAY') === day ? Number(p.getProperty('CNT')) || 0 : 0;
    if (cnt >= DAILY_MAX) return out_({ ok: false, error: 'limit' });
    p.setProperties({ DAY: day, CNT: String(cnt + 1) });
    sh.appendRow(['i' + Utilities.getUuid().slice(0, 8), new Date(), cell_(title), cell_(dept), cat, cell_(body), AUTO_PUBLISH ? 'Y' : '', '접수', 0, '']);
    SpreadsheetApp.flush();
    return out_({ ok: true, published: AUTO_PUBLISH });
  } catch (err) { return out_({ ok: false, error: 'server' }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}
