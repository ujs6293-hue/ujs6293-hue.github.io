#!/usr/bin/env python3
"""대장 판독(landflow/ocr.html) 구성요소 무결성 값 갱신.
ocr/ 아래 파일을 바꾼 뒤에는 반드시 실행: python3 tools/update_integrity.py
- <script src="ocr/..."> 의 integrity(SRI, sha384) 갱신
- 동적 로드 표(const SRI={...}) 와 모델·엔진 SHA-256 상수 갱신
- landflow/ocr/COMPONENTS.json (구성요소 명세서: 출처·버전·라이선스·해시) 갱신
(AI보안 가이드북 M11 구성요소 명세서 관리, M12 구성요소 무결성 검증)"""
import hashlib,base64,json,re,os,glob,datetime
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','landflow')
os.chdir(R)
META={
 'ocr/pdf.min.js':('pdf.js','3.2.146','https://github.com/mozilla/pdf.js','Apache-2.0','PDF 열기'),
 'ocr/pdf.worker.min.js':('pdf.js worker','3.2.146','https://github.com/mozilla/pdf.js','Apache-2.0','PDF 열기(같은 화면 안에서 실행)'),
 'ocr/cmaps-ko.js':('pdf.js CMap(한국어)','3.2.146','https://github.com/mozilla/pdf.js','Apache-2.0','한글화 PDF 글자 해석'),
 'ocr/tesseract-core-lstm.wasm.js':('tesseract.js-core','기록 없음(확인 필요)','https://github.com/naptha/tesseract.js-core','Apache-2.0','기본 판독 엔진'),
 'ocr/lang-kor.js':('tessdata_fast kor','기록 없음(확인 필요)','https://github.com/tesseract-ocr/tessdata_fast','Apache-2.0','한국어 판독 자료'),
 'ocr/lang-chi_tra.js':('tessdata_fast chi_tra','기록 없음(확인 필요)','https://github.com/tesseract-ocr/tessdata_fast','Apache-2.0','한자 판독 자료'),
 'ocr/glyphs-seed.js':('글자 사전(자체)','-','자체 작성','자체','한글화 부책 글자 모양 사전'),
 'ocr/rules.js':('판독 점검 규칙(자체)','-','자체 작성','자체','연혁 문구·일자·지번 점검'),
 'ocr/ai/ort.wasm.min.js':('ONNX Runtime Web','1.20.1','https://github.com/microsoft/onnxruntime (npm onnxruntime-web)','MIT','로컬 AI 실행 엔진'),
 'ocr/ai/ort-wasm-simd-threaded.mjs':('ONNX Runtime Web 로더','1.20.1','https://github.com/microsoft/onnxruntime (npm onnxruntime-web)','MIT','로컬 AI 실행 엔진'),
 'ocr/ai/ort-wasm.js':('ONNX Runtime Web WebAssembly','1.20.1','https://github.com/microsoft/onnxruntime (npm onnxruntime-web)','MIT','로컬 AI 실행 엔진(base64)'),
 'ocr/ai/kor-model.js':('korean_PP-OCRv5_mobile_rec (ONNX 변환본)','PP-OCRv5','원본 PaddlePaddle/PaddleOCR(Hugging Face PaddlePaddle) · 변환본 제3자(Hugging Face monkt/paddleocr-onnx) — 원본 동일성 미검증, 공식 변환본 교체 예정','Apache-2.0','로컬 AI 한국어 줄 인식 모델(base64)'),
 'ocr/ai/kor-dict.js':('korean_PP-OCRv5 글자 목록','PP-OCRv5','PaddlePaddle/PaddleOCR','Apache-2.0','로컬 AI 글자 목록'),
}
def h(b,alg):return hashlib.new(alg,b).digest()
items=[];sri={}
for f,(name,ver,src,lic,use) in META.items():
    if not os.path.exists(f):continue
    b=open(f,'rb').read();s='sha384-'+base64.b64encode(h(b,'sha384')).decode();sri[f]=s
    items.append({'file':'landflow/'+f,'name':name,'version':ver,'source':src,'license':lic,'use':use,'bytes':len(b),'sha256':h(b,'sha256').hex(),'sri':s})
def inner(f):
    s=open(f).read();return base64.b64decode(re.search(r'"([A-Za-z0-9+/=]+)"',s).group(1))
mh=h(inner('ocr/ai/kor-model.js'),'sha256').hex();wh=h(inner('ocr/ai/ort-wasm.js'),'sha256').hex()
for it in items:
    if it['file'].endswith('kor-model.js'):it['decoded_sha256']=mh
    if it['file'].endswith('ort-wasm.js'):it['decoded_sha256']=wh
json.dump({'title':'대장 판독 구성요소 명세서','updated':datetime.date.today().isoformat(),'note':'파일을 바꾸면 tools/update_integrity.py 실행. 화면은 integrity(SRI)와 SHA-256으로 원본과 같은지 확인한 뒤에만 실행합니다.','components':items},open('ocr/COMPONENTS.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
p='ocr.html';t=open(p,encoding='utf-8').read()
def tag(m):
    src=m.group(1);rest=re.sub(r'\s+integrity="[^"]*"','',m.group(2))
    return f'<script src="{src}"{rest} integrity="{sri[src]}">' if src in sri else m.group(0)
t=re.sub(r'<script src="(ocr/[^"]+)"([^>]*)>',tag,t)
t=re.sub(r'const SRI=\{[^}]*\};','const SRI='+json.dumps(sri,separators=(',',':'))+';',t)
t=re.sub(r"const MODEL_SHA256='[0-9a-f]*',WASM_SHA256='[0-9a-f]*';",f"const MODEL_SHA256='{mh}',WASM_SHA256='{wh}';",t)
open(p,'w',encoding='utf-8').write(t)
print('updated',len(items),'components')
