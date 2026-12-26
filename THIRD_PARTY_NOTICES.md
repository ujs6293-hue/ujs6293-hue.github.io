# 외부 라이브러리·AI 모델 고지 (THIRD_PARTY_NOTICES)

이 사이트와 연결된 시스템이 쓰는 외부 구성요소입니다. 버전은 파일 안의 표기나 주소로 확인한 값이고, 확인하지 못한 값은 '확인 필요'로 적었습니다. 라이선스 원문은 각 파일 옆의 LICENSE 파일이나 원 저장소를 따릅니다.

## 1. 저장소에 함께 보관하는 구성요소

| 구성요소 | 버전 | 위치 | 라이선스 | 출처 |
|---|---|---|---|---|
| pdf.js(+worker, 한국어 CMap) | 3.2.146 | `landflow/ocr/pdf*.js`, `cmaps-ko.js` | Apache-2.0 (`landflow/ocr/LICENSE-pdf.js.txt`) | github.com/mozilla/pdf.js |
| tesseract.js-core(LSTM wasm) | 확인 필요 | `landflow/ocr/tesseract-core-lstm.wasm.js` | Apache-2.0 (`LICENSE-tesseract.js-core.txt`) | github.com/naptha/tesseract.js-core |
| Tesseract 언어자료 kor, chi_tra(fast) | 확인 필요 | `landflow/ocr/lang-*.js` | Apache-2.0 | github.com/tesseract-ocr/tessdata_fast |
| ONNX Runtime Web | 1.20.1 | `landflow/ocr/ai/ort*.js`, `ort-wasm*.mjs` | MIT (`landflow/ocr/ai/LICENSES.txt`) | github.com/microsoft/onnxruntime |
| PaddleOCR korean_PP-OCRv5_mobile_rec(ONNX 변환본), 글자 목록 | PP-OCRv5 | `landflow/ocr/ai/kor-model.js`, `kor-dict.js` | Apache-2.0 | 원본: PaddlePaddle/PaddleOCR. **변환본은 제3자(Hugging Face monkt/paddleocr-onnx)가 만든 것으로 원본과 같은지 검증하지 못함** |
| PptxGenJS | 4.0.1 | `landflow/lib/pptxgen.bundle.js` | MIT (`landflow/lib/LICENSE-pptxgenjs.txt`) | github.com/gitbrent/PptxGenJS |
| JSZip | 3.10.1 | `jijeok-field/vendor/jszip.min.js` | MIT 또는 GPLv3 중 선택(MIT 적용) (`vendor/LICENSE-jszip.md`) | github.com/Stuk/jszip |
| SheetJS(xlsx) | 0.18.5 | `landflow/lib/`, `chungnam-devcharge/vendor/`, `hwakjeong-survey-manager-web2/vendor/` | Apache-2.0 (`LICENSE-sheetjs.txt`) | GitHub SheetJS/sheetjs 태그 v0.18.5의 dist. **알려진 취약점 CVE-2023-30533(0.19.3 미만), CVE-2024-22363(0.20.2 미만) 해당** — 상위 판은 GitHub에 없고 SheetJS 자체 배포처(cdn.sheetjs.com)에만 있어 이 환경에서 받지 못함 |
| Leaflet | 1.9.4 | `landflow/lib/leaflet.js`, `leaflet.css` | BSD-2-Clause (`LICENSE-leaflet.txt`) | npm leaflet@1.9.4의 dist(js 끝의 sourceMappingURL 한 줄만 제거) |
| jsPDF | 2.5.1 | `landflow/lib/jspdf.umd.min.js` | MIT (`LICENSE-jspdf.txt`) | GitHub parallax/jsPDF 태그 v2.5.1의 dist |
| proj4js | 2.9.2 | `jijeok-field/vendor/proj4.js` | MIT (`LICENSE-proj4.md`) | GitHub proj4js/proj4js 태그 2.9.2의 dist |
| PptxGenJS | 3.12.0 | `jijeok-field/vendor/pptxgen.bundle.js` | MIT (`LICENSE-pptxgenjs.txt`) | GitHub gitbrent/PptxGenJS 태그 v3.12.0의 dist |
| PDF.js 4.10.38, Tesseract.js 6.0.1/core 6.0.0, tessdata 4.0.0_best_int, fflate 0.8.2 | 표기대로 | `cadastral-inspection-web/docs/vendor/` | Apache-2.0 / MIT | 해당 저장소의 `THIRD_PARTY_NOTICES.md`와 `vendor/ASSETS.json`(해시 포함) |

해시값(SHA-256·SRI)은 `landflow/ocr/COMPONENTS.json`에 있습니다. 파일을 바꾸면 `python3 tools/update_integrity.py`로 갱신합니다.

자체 보관 파일은 GitHub 공식 저장소의 해당 버전 태그에서 가져왔고, 화면에서 SRI(sha384)로 무결성을 확인합니다. CDN 배포본과 바이트 단위로 같은지는 이 환경에서 CDN에 접속할 수 없어 대조하지 못했습니다(**확인 필요**).

## 2. 외부 CDN에서 불러오는 구성요소

| 구성요소 | 버전 | 사용처 | 라이선스 | 비고 |
|---|---|---|---|---|
| geotiff.js | 2.1.3 | 현장지원 정사영상(GeoTIFF를 열 때만) | MIT | 공식 저장소에 배포 파일이 없어 미전환. 차단되면 정사영상만 쓸 수 없음 |
| Google Fonts(IBM Plex Sans KR, Noto Serif KR) | - | 흐름도·현장지원 글꼴 | SIL OFL 1.1 | 차단되면 기본 글꼴로 대체 |

## 3. 외부 서비스 (화면에서 연결·이동)

| 서비스 | 용도 | 이용 조건 |
|---|---|---|
| 브이월드(국토교통부) API | 토지이동이력·주소 검색·항공사진·연속지적도·배경지도 | 사용자 본인 인증키, 브이월드 이용약관 |
| Google 노트북(NotebookLM/Gemini) | AI 지적업무 편람 | Google 계정·공유 설정, Google 약관 |
| 언론사 기사 링크 | 이슈 브리핑 출처 | 제목·요약·링크만 게재, 본문 전재 없음(저작권 기준은 **확인 필요**) |
| (중지) Anthropic·OpenAI API, Abacus 방문 집계 | 외부 AI 연혁 정리, 방문 집계 | 시·군 배포판에서 기관 승인 전까지 사용 안 함 |
