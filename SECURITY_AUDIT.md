# 보안 점검 결과 (SECURITY_AUDIT)

- 대상: 지적업무 AX실험실(https://ujs6293-hue.github.io/)과 같은 주소 아래 5개 저장소
  - `ujs6293-hue.github.io`: 포털, 편람, 이슈 브리핑, 관리자 화면, 토지이동 흐름도(`/landflow/`), 대장 판독(`/landflow/ocr.html`)
  - `chungnam-devcharge`: 개발부담금 산정관리
  - `hwakjeong-survey-manager-web2`: 지적확정측량 내역 관리
  - `jijeok-field`: 지적확정측량 현장지원
  - `cadastral-inspection-web`: AI 지적측량 표본검사
- 점검일: 2026-12-11 · 점검 브랜치: `improve/sigun-release`(각 저장소) · 백업: `backup/main-20261211` 브랜치
- 작성: AI(Claude)가 소스코드를 정적·동적으로 점검한 초안입니다. 기관 보안성 검토나 승인 결과가 아닙니다.
- 위험도 기준
  - **P0**: 공개 전 반드시 수정
  - **P1**: 시범 운영 중 개선
  - **P2**: 장기 과제

## 1. 구성 요약

| 서비스 | 경로 | 저장 위치 | 외부 연결 | 서비스워커 |
|---|---|---|---|---|
| 포털·편람·브리핑 | `/`, `/handbook/`, `/briefing/` | 없음 | 편람 카드 → Google 노트북(새 창), 브리핑 출처 → 언론사(새 창) | `/sw.js`(포털 전용으로 축소) |
| 관리자(방문 현황) | `/admin/` | localStorage(집계 제외 표시) | **(수정 전) abacus.jasoncameron.dev** → 중지 | - |
| 토지이동 흐름도 | `/landflow/` | localStorage(`land-flow-*`) | api.vworld.kr(조회), cdnjs(xlsx 읽기·jsPDF), Google Fonts | 없음 |
| 대장 판독 | `/landflow/ocr.html` | localStorage(동의·사전·틀·흐름도 전달) | **없음**(CSP `connect-src 'none'`) | 없음 |
| 외부 AI 연혁 정리 | `/landflow/ai.html` | (수정 전) localStorage(API 키 선택 저장) | **(수정 전) api.anthropic.com, api.openai.com** → 배포판 중지 | 없음 |
| 개발부담금 | `/chungnam-devcharge/` | IndexedDB `cn-devcharge`, localStorage `dc.*` | cdnjs(xlsx) | 있음 |
| 확정측량 내역 | `/hwakjeong-survey-manager-web2/` | localStorage `hwakjeong_v1` | cdnjs(xlsx) | 없음(포털 SW 범위 안이었음) |
| 현장지원 | `/jijeok-field/` | IndexedDB `hjfield` | jsDelivr(proj4·pptxgenjs·geotiff), Google Fonts, 브이월드 항공사진 | 있음 |
| 표본검사 | `/cadastral-inspection-web/` | IndexedDB | 자동 연결 없음(모두 자체 보관, CSP 엄격). 단, 사용자가 '지도에서 보기'를 누르면 판독한 주소가 네이버·카카오 지도로 전달됨 | 있음 |

**서비스 간 데이터 전달**
- 대장 판독 → 흐름도: `land-flow-ocr-inbox`(localStorage)
- 대장 판독 → 외부 AI: `land-flow-ai-handoff`. 읽자마자 삭제되며, 배포판에서는 전달 자체가 중지됐습니다.

## 2. 점검 결과표

| 점검 항목 | 관련 파일·위치 | 실제 문제 여부 | 위험도 | 개선 방법(조치) | 기존 기능 영향 |
|---|---|---|---|---|---|
| 외부 AI로 대장 그림 전송 | `landflow/ai.html`, `ocr.html`(extGo) | 있음. 사용자가 동의하면 전송됨 | P0 | 배포판 `ai.html`을 전송 코드가 없는 안내 화면으로 교체(CSP `connect-src 'none'`). 판독 화면의 버튼은 `EXT_AI=false`로 숨기고, 직접 호출해도 차단. 연구용 원본은 `research/external-ai` 브랜치에 보존 | 외부 AI 기능만 중지. 로컬 판독은 그대로 |
| 외부 방문자 집계 | `counter.js`, `index.html`·`briefing`·`handbook`의 script, `admin/` | 있음. 화면을 열 때마다 제3자에게 요청을 보내 접속 IP가 전달됨 | P0 | script 태그 삭제, `counter.js`는 빈 파일(옛 캐시 대비), 관리자 화면은 외부 연결 없이 '집계 중지' 안내 | 방문 숫자를 볼 수 없음(승인 후 복원 가능) |
| 서비스워커 캐시 상호 삭제 | `/sw.js`, `chungnam-devcharge/sw.js`, `jijeok-field/sw.js` | 있음(재현됨). 한 시스템이 업데이트되면 같은 주소의 다른 시스템 오프라인 캐시를 모두 지움 | P0 | 각 SW가 자기 접두어 캐시만 삭제(`axlab-portal-`, `cn-devcharge-`, `jijeok-field-`) | 없음. 오프라인 사용이 안정됨 |
| 포털 SW가 다른 시스템 요청을 가로챔 | `/sw.js` | 있음. 범위 `/` 전체를 받아 오프라인일 때 포털 index.html을 대신 돌려줌 | P0 | 포털 경로(루트·handbook·briefing·icons·admin)만 처리. 정상 응답(200)만 저장하고, 화면이 아니면 503 | 없음 |
| 자동 저장 실패 무시 | `landflow/index.html` save, `hwakjeong` save, `jijeok-field` save | 있음. `catch(e){}`로 저장 공간 부족·차단을 알리지 않음 | P0 | 실패하면 경고(흐름도: 상단 고정 경고, 확정측량: 알림창, 현장지원: 알림)와 파일 백업 안내 | 없음 |
| 브이월드 인증키 영구 저장 | `landflow/index.html` apiCfg | 있음. 기본으로 브라우저에 계속 평문 보관 | P1 | 기본은 탭 세션에만 보관, '이 PC 브라우저에 기억'을 켠 경우만 계속 보관. 기존 저장 키는 기억 상태 유지(자료 유실 없음) | 새 사용자는 탭을 다시 열면 키를 다시 넣어야 함 |
| 인증키 오류 안내 | 같은 파일 키 시험 | 일부 있음 | P1 | INVALID/만료/사용량 초과를 쉬운 안내로 표시(키 값은 표시 안 함) | 없음 |
| 엑셀 수식 삽입 | 흐름도 '표 복사'(TSV) | 있음. `=`로 시작하는 값이 엑셀에 수식으로 붙여짐 | P1 | `= + @`, 숫자가 아닌 `-`로 시작하는 칸 앞에 `'` 추가. xlsx 출력은 공유문자열(문자)로 써서 안전 확인. 개발부담금 CSV는 이미 방지 | 없음 |
| 브리핑 출처 링크 형식 | `briefing/index.html` | 잠재 위험. 자동 게시 자료에 `javascript:`가 들어오면 실행될 수 있음 | P1 | `https://`만 링크, 그 밖은 `#` | 없음(현재 자료 88건 모두 https) |
| 악성·위장 파일 입력 | `ocr.html` openFile | 있음. 크기·형식 검사 없음 | P1 | 100MB 제한, 파일 머리(%PDF, PNG, JPEG 등) 확인. pdf.js는 `isEvalSupported:false` + CSP로 eval 차단(CVE-2024-4367 완화) | 없음 |
| 로컬 판독 '외부 전송 없음' 설명 | `ocr.html` | 일치함(시험: 판독 중 외부 요청 0건) | - | 유지 | - |
| 판독 부품 무결성 | `ocr/*.js`, 모델 | 2026-12-11 오전에 조치함 | - | SRI(sha384) + 모델·엔진 SHA-256 확인, `ocr/COMPONENTS.json` | - |
| PPT 라이브러리 CDN | `landflow` pptx | 오전에 조치함 | - | `landflow/lib/pptxgen.bundle.js` 자체 보관 + SRI | - |
| 현장지원 jszip CDN | `jijeok-field/index.html` | 있음 | P1 | 같은 판(3.10.1)을 `vendor/`에 보관 + SRI | 없음 |
| 남은 외부 CDN | landflow(xlsx 0.18.5, jsPDF 2.5.1), devcharge·hwakjeong(xlsx 0.18.5), field(proj4 2.9.2, pptxgenjs 3.12.0, geotiff 2.1.3), Google Fonts | 있음 | P1 | 이 작업 환경에서는 외부 파일을 받을 수 없어 미조치. 파일을 확보하면 자체 보관 + SRI | CDN이 막힌 행정망에서는 엑셀 읽기·PDF·현장 PPT가 안 될 수 있음(**현장 확인 필요**) |
| SheetJS 0.18.5 알려진 취약점 | xlsx 사용 4곳 | 있음. 조작된 파일을 읽을 때 Prototype Pollution(CVE-2023-30533), ReDoS(CVE-2024-22363) | P1 | 0.20.x 이상(SheetJS 공식 배포처)으로 교체 권장. 읽는 파일은 담당자 본인 자료라 실제 위험은 낮음 | 교체할 때 회귀 시험 필요 |
| 같은 웹 출처 공유 | 5개 서비스 모두 `ujs6293-hue.github.io` | 구조적 위험. 한 서비스에 XSS가 생기면 다른 서비스의 저장자료(대장 판독 전달, 키 등)에 접근 가능 | P1 | 저장 XSS 시험에서 이상 없음. 근본 해결은 서비스별 별도 출처(기관 도메인 또는 별도 계정)로 분리 → **기관 협의** | - |
| 관리자 화면 접근통제 | `/admin/` | 없음. 주소를 알면 누구나 볼 수 있음 | P2 | 집계 중지로 표시할 정보가 없음. `noindex` 추가. 정적 사이트로는 진짜 접근통제 불가 | - |
| 하드코딩 비밀정보 | 전 저장소 작업트리·Git 이력 | 없음(키 패턴·주민번호·전화번호 검사). GUID는 문서 서식 ID, `AIza` 일치는 모델 base64(오탐) | - | - | - |
| 업무자료 커밋 여부 | 전 저장소 이력 | 없음. 대장 PDF·사진 커밋 이력 없음. `hwakjeong/sample` 자료는 '예시' 가상 자료, 브리핑 PDF는 공개용(충남·직무 구역) | - | - | - |
| GitHub Actions | 전 저장소 | 없음(`.github/workflows` 없음) | - | 해당 없음. 배포는 main에 push하면 GitHub Pages가 자동 반영 | - |
| 외부 링크 열기 | 전 화면 | 문제없음. `target=_blank`에 모두 `rel=noopener` | - | 브리핑에 `noreferrer` 추가 | - |
| 저장 XSS | 흐름도·확정측량에 `<img onerror>` 주입 시험 | 실행 안 됨(이스케이프 확인) | - | 다른 화면은 표본 점검만 함(확인 필요) | - |
| 보안 HTTP 헤더 | GitHub Pages | 서버 헤더(CSP·X-Frame-Options 등)를 설정할 수 없음(기술적 한계) | P2 | 화면별 `<meta>` CSP로 보완(`frame-ancestors`는 meta로 적용 안 됨) | - |
| 계정 탈취·무단 배포 | GitHub 계정 `ujs6293-hue` | 확인 불가(계정 설정은 소스에서 볼 수 없음) | P0(관리) | 2단계 인증, main 브랜치 보호 규칙, 기관 관리계정으로 이전 검토 → **기관 협의** | - |

## 3. 외부 AI 연계(5-1) 상세

- **자료 이동 경로(연구용 원본 기준)**
  1. 대장 판독에서 개인정보 칸을 잘라냄
  2. JPEG(dataURL)로 `localStorage['land-flow-ai-handoff']`에 저장
  3. ai.html이 읽자마자 삭제
  4. 붙여넣기 방식: 사용자가 그림을 내려받아 본인 계정 채팅에 직접 올림. API 방식: 브라우저가 api.anthropic.com·api.openai.com으로 직접 전송
- **남는 개인정보**: 잘라낸 칸 밖에 다른 개인정보가 남을 수 있습니다(도장, 메모, 다른 칸의 성명 등). 그래서 보내기 전에 4항목 확인 창을 띄우고, 출력의 주민번호·전화번호 패턴은 가렸습니다. 다만 사람의 판단에 기대는 구조입니다.
- **원본·전처리 이미지**
  - 원본 파일은 업로드하지 않고 메모리에서만 처리합니다.
  - 잘라낸 그림은 '지운 쪽 저장'을 누를 때만 파일로 저장됩니다.
  - 🗑 지우기와 새 파일을 열 때 메모리·객체 URL을 해제합니다.
- **API 키**: 기본은 저장하지 않고, 선택하면 localStorage에 보관합니다. 키 지우기 기능이 있습니다.
- **같은 출처 접근**: 같은 주소의 다른 서비스 스크립트가 localStorage를 읽을 수 있습니다(위 '같은 웹 출처 공유').
- **조치**
  - 배포판: 전송 기능을 완전히 제거했습니다. 주소로 직접 들어가도 안내만 나오고, CSP가 모든 연결을 막습니다.
  - 연구용: `research/external-ai` 브랜치에 그대로 보존했습니다. 기관 승인 후 다시 반영할지 결정합니다.

## 4. 남은 위험 요약

0. (독립 검증 추가) 흐름도는 브이월드 JSONP·cdnjs 스크립트를 같은 출처에서 실행합니다. 이 스크립트가 악성으로 바뀌면 같은 주소의 브라우저 저장자료를 읽을 수 있습니다 → [VERIFICATION_REPORT.md](VERIFICATION_REPORT.md) 4장

1. 외부 CDN 의존(xlsx·jsPDF·proj4·pptxgenjs 3.12·geotiff·Google Fonts): 무결성 검증이 없고, CDN이 차단되면 일부 기능을 쓸 수 없습니다.
2. 같은 웹 출처 공유: 서비스별 출처 분리는 기관 도메인 등이 필요합니다.
3. GitHub 계정이 개인 소유이고 1인이 운영: 계정 보안과 인수인계 위험이 있습니다.
4. 로컬 AI 모델은 제3자 변환본입니다(원본과 같은지 검증하지 못함).
5. 기관 보안성 검토를 받지 않았습니다(「국가 정보보안 기본지침」 제15조 제1항 제19호, 국가정보원 「AI보안 가이드북」 FAQ Q7 기준 대상 여부 협의 필요).


## 5. 외부 재검토(2026-12-11 오후) 지적사항 조치표

외부 재검토는 **운영 중인 main(3a62235)**을 봤기 때문에, 개선 브랜치의 조치가 반영되지 않은 상태였습니다. 아래는 `improve/sigun-release` 브랜치 기준입니다. 판정은 실제 시험 결과로만 정했습니다.

| 지적 | 수정 파일 | 수정 전 | 수정 후 | 시험 방법 | 결과 | 판정 |
|---|---|---|---|---|---|---|
| P0-01 외부 AI 전송 | `landflow/ai.html`, `ocr.html` | Anthropic·OpenAI API 직접 전송, 그림 저장, API 키 저장 코드 | ai.html은 전송 코드가 없는 안내 화면(CSP `connect-src 'none'`, 스크립트는 자체 정리 파일만). ocr.html의 그림 전달 코드도 **삭제**(버튼은 안내만). 연구용 원본은 `research/external-ai` 브랜치 | 직접 URL 접속, 버튼 강제 클릭, 소스 검색(anthropic·openai·toDataURL 전달 0건) | 전송 불가 | **해결** |
| P0-02 대장 그림 저장 | `ocr.html`, `landflow/index.html`, `landflow/purge-legacy.js` | `land-flow-ai-handoff`에 JPEG(dataURL)·지번 저장 | 배포판은 그림을 저장하는 코드 자체가 없음. 이전 버전이 남긴 전달 자료·외부 AI 설정을 판독·흐름도·ai.html을 열 때 자동 삭제 | ① 옛 자료를 심고 세 화면 각각 열기 ② 판독 전 과정 후 저장소 전수 검사 ③ 판독 중 탭 강제 종료 후 다시 열기 | ① 3화면 모두 삭제 ② 그림·base64 0건 ③ 남은 것은 판독 종류·동의 기록뿐 | **해결**(보안 경계 분리는 기관 확인 필요) |
| P0-03 인증키 | `landflow/index.html`, `purge-legacy.js` | 브이월드 키 자동 영구 저장, 외부 AI 키 저장 선택 | 브이월드 키는 기본 세션 보관, '이 PC에 기억'을 켠 경우만 보관. 이전 버전 키는 사용 연속성을 위해 유지하되 열 때 "공용 PC면 지우세요" 안내와 '키 지우기' 제공. 외부 AI 키(`land-flow-extai-key-*`)는 자동 삭제 | 세션·기억·지우기 시험, 옛 키 전환 시험, 외부 AI 키 삭제 시험 | 모두 합격 | **해결**(옛 브이월드 키를 자동 삭제할지는 기관 확인 필요) |
| P0-04 방문 집계 | `counter.js`, `index.html`, `briefing`, `handbook`, `admin` | Abacus 호출 | script 태그 삭제, counter.js 빈 파일, 관리자 화면 외부 연결 없음 | 전 화면 네트워크 감시, 운영판→개선판 전환 후 감시 | abacus 요청 0건 | **해결** |
| P0-05 외부 CDN·JSONP | `landflow/index.html`, `chungnam-devcharge`, `hwakjeong…`, `jijeok-field` | cdnjs(xlsx·jsPDF), jsDelivr(proj4·pptxgenjs·jszip·geotiff) | xlsx·jsPDF·proj4·pptxgenjs·jszip 자체 보관 + SRI. 흐름도 CSP에서 cdnjs 제거. **geotiff(정사영상 열 때만)와 Google Fonts는 유지** | 모든 외부 주소를 막고(방화벽 흉내) 흐름도 PDF·엑셀·PPT·HWPX 출력, 엑셀 불러오기, 확정측량 엑셀, 개발부담금 엑셀 가져오기, 현장지원 좌표변환·PPT 실행 | 9건 모두 합격(글꼴은 기본 글꼴로 대체) | **부분 해결**: xlsx 0.18.5의 알려진 취약점이 남음. 브이월드는 JSONP 대체(CORS) 지원 여부를 확인하지 못함 → 시험 불가 |
| P0-06 서비스워커 | `sw.js`, `chungnam-devcharge/sw.js`, `jijeok-field/sw.js` | 범위 `/` 전체 처리, 다른 캐시 삭제, 오류 응답 저장, 모든 요청에 포털 HTML로 대체 | 포털 경로만 처리, 자기 접두어 캐시만 삭제, 200 정상 응답만 저장, 화면 요청일 때만 포털로 대체하고 그 밖은 503 | 운영판 SW 3종 설치 → 개선판 배포 → 교체·캐시·데이터 확인, 오프라인 시험 | 새 SW로 교체, 다른 캐시 유지, 데이터 유실 0 | **해결**(구버전 복구는 OPERATIONS 5장 절차, 실제 롤백 배포 시험은 미실시) |
| P0-07 저장 실패 | 흐름도·대장 판독·확정측량·현장지원 | `catch(e){}`로 무시, 판독 전달은 거짓 성공 | 실패하면 고정 경고나 실패 안내, 파일 백업 안내 | 저장 예외를 강제로 발생시켜 각 화면 확인, 백업→삭제→복원, 손상·다른 형식 파일 | 모두 합격 | **해결**(개발부담금·현장지원·표본검사 백업 복원 왕복은 미실시) |
| P0-08 날짜 정밀도 | `landflow/index.html`, `ocr.html` | 연도만이면 1월 1일로 채움, 실제 1월 1일을 '연도만'으로 표시, 판독은 월까지만 읽혀도 일을 01로 채움 | 정렬 키에 00을 써서 원본 정밀도 보존(1919 → '1919년', 1957-04 → '1957.04.', 1919-01-01 → '1919.01.01'). 판독은 연·월만 기록하고, 연도만 적힌 줄도 사유가 있으면 연도만 기록 | 정답 기반 시험 22건 + 판독 날짜 6건 | 28/28 합격 | **해결** |
| P0-08 브이월드 전체 페이지 | `landflow/index.html` fetchMoves | 1쪽(1,000건)만 조회 | totalCount를 보고 최대 20쪽까지 이어 받음. 모자라면 알림과 결과 띠에 경고 | 모의 응답 350·2,300건, 3쪽 실패 | 350·2,300건 정상, 실패 시 "2,300건 중 2,000건" 경고 | **해결**(실제 브이월드 응답 형식은 시험 불가) |
| P0-08 AI 판독과 담당자 확인 구분 | `landflow/index.html` | 판독 결과도 '수기'로 표시 | 판독 줄은 '판독·확인 전'으로 표시하고, 표의 '판독' 표시를 누르면 담당자 확인 완료로 바뀜. 보고서 출처는 '대장 판독(담당자 확인 전)' | 화면 확인 | 표시 확인 | **해결** |
| P0-08 분할·합병·등록전환·면적 | `landflow/index.html` | 순환 관계 알림 없음 | 같은 날 A→B·B→A 순환 알림 추가 | 정답 기반: 분할 하위지번, API 분할·등록전환 해석, 피합병 중복 제외, 면적 환산 5종(평·정·반·무·보), 폐쇄 지번 재사용, 면적 합계 불일치, 순환 | 모두 합격 | **해결** |
| 출력파일 열기 | - | - | - | LibreOffice로 xlsx·pptx 열기, HWPX 구조 검증 | 합격 / HWPX는 한컴오피스 미실시 | **부분 해결**(현장 확인 필요) |
