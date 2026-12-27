# 충청남도 지적업무 AX실험실

충청남도 토지공간정책과 지적관리팀이 만든 **지적업무 지원 도구 모음**입니다(시범 운영).
주소: https://ujs6293-hue.github.io/

> 시범 운영 중인 업무지원 도구입니다. 판정·산정·판독 결과는 참고용이며, 최종 판단과 결재는 담당자가 합니다. 자료는 각자의 PC 브라우저에만 저장되므로 **정기적으로 파일 백업**하십시오.

## 1. 시스템 구성

| 서비스 | 주소 | 저장소 | 하는 일 |
|---|---|---|---|
| 포털(서비스 바로가기) | `/` | 이 저장소 | 서비스 목록, 업데이트 소식, 사용 원칙, 관련 공공 사이트 |
| 한 눈에 보는 토지공간정책 법령정보 | `/laws/` | 이 저장소(`laws/`) | 국가 법령·충남·시군 조례 313건, 체계도, 업무 흐름도, 법령 연계도, 판례·해석례, 정비 검토. 자료는 화면 안에 들어 있어 자동 갱신되지 않음 |
| AI 지적업무 편람 | `/handbook/` | 이 저장소 | 업무별 Google AI 노트북 10개 연결(외부 서비스) |
| AI 지적업무 이슈 브리핑 | `/briefing/` | 이 저장소(`briefing/data`, `tools/publish_briefing.py`) | 매일 충남·직무 동향 AI 초안, 출처 링크 |
| 이거 만들어주세요 | `/ideas/` | 이 저장소(`ideas/`, `tools/ideas_backend.gs`) | 필요한 도구 제안 접수(저장소 연결 전에는 내용 복사) |
| 토지이동 흐름도 | `/landflow/` | 이 저장소 | 지번 이력 → 계보도, 엑셀·한글·PNG·PDF·PPT 내보내기 |
| 대장 판독(시범) | `/landflow/ocr.html` | 이 저장소 | 부책·카드대장 PDF·사진을 PC 안에서 판독(외부 연결 차단) |
| 개발부담금 산정관리 | `/chungnam-devcharge/` | `chungnam-devcharge` | 부과대상 판정·기한 경보·산정·부과징수 대장 |
| 지적확정측량 내역 관리 | `/hwakjeong-survey-manager-web2/` | `hwakjeong-survey-manager-web2` | 확정측량 건 기록, 연도별 비교표 |
| 지적확정측량 현장지원 | `/jijeok-field/` | `jijeok-field` | 현장사진 경계 표시, 현지사진 보고서 |
| AI 지적측량 표본검사(시범) | `/cadastral-inspection-web/` | `cadastral-inspection-web` | 측량결과도 브라우저 판독, 검토 후보 추출 |

## 2. 이용 방법
1. Chrome 또는 Edge 최신판에서 주소를 엽니다. 설치나 로그인은 필요 없습니다(편람만 Google 계정 필요).
2. 서비스 카드를 눌러 들어갑니다.
3. 작업한 자료는 각 화면의 **저장·백업 버튼**으로 업무 폴더에 보관합니다.
4. 흐름도의 전산 이력 자동 조회는 본인이 발급한 **브이월드 인증키**가 필요합니다(서비스 URL: `https://ujs6293-hue.github.io`).

## 3. 개인정보·외부 전송 안내

| 기능 | 외부로 가는 것 |
|---|---|
| 흐름도 이력 조회 | 지번(PNU)과 인증키 → 브이월드 |
| 편람 | 질문 내용 → Google |
| 대장 판독 | **없음**(화면 규칙으로 차단) |
| 외부 AI 연혁 정리 | 기관 승인 전까지 **사용 중지** |
| 방문 집계 | 기관 승인 전까지 **사용 중지** |

- 주민등록번호·연락처 등 개인정보와 비공개 자료는 입력하지 마십시오.

## 4. 문서

| 문서 | 내용 |
|---|---|
| [SECURITY.md](SECURITY.md) | 보안정책, 오류·취약점 신고 |
| [SECURITY_AUDIT.md](SECURITY_AUDIT.md) | 보안 점검 결과 |
| [TEST_REPORT.md](TEST_REPORT.md) | 시험 결과 |
| [VERIFICATION_REPORT.md](VERIFICATION_REPORT.md) | 독립 검증 결과(서비스별 배포 판단) |
| [OPERATIONS.md](OPERATIONS.md) | 운영·백업·복구·인수인계 |
| [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) | 배포 전 점검표 |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | 외부 라이브러리·AI 모델 라이선스 |
| [CHANGELOG.md](CHANGELOG.md) | 변경 이력 |
| [landflow/README.md](landflow/README.md) | 토지이동 흐름도·대장 판독 상세 |

## 5. 문의
충청남도 토지공간정책과 지적관리팀
