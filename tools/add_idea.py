#!/usr/bin/env python3
"""'이거 만들어주세요' 목록에 글 올리기. '내용 복사'로 받은 글을 표준입력으로 넣습니다.
사용: python3 tools/add_idea.py < 받은글.txt      (상태·답변은 ideas/ideas.json에서 고침)"""
import sys,re,json,os,datetime
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ideas','ideas.json')
t=sys.stdin.read().replace('\r','').strip()
m=re.search(r'\[AX실험실 아이디어\] *(.+)\n- 소속: *(.*)\n- 분야: *(.*)\n- 업무 상황: *([\s\S]+)',t)
if not m:sys.exit('형식이 다릅니다. 화면의 [내용 복사]로 받은 글을 넣으십시오.')
if re.search(r'\d{6}\s*-\s*[1-8]\d{6}|01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+',t):sys.exit('개인정보로 보이는 내용이 있어 올리지 않았습니다.')
a=json.load(open(F,encoding='utf-8'));now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
title,dept,cat,body=[x.strip() for x in m.groups()]
if any(i['title']==title and i['body']==body for i in a):sys.exit('이미 올라간 글입니다.')
a.insert(0,{'id':now.strftime('i%Y%m%d%H%M%S'),'date':now.strftime('%Y-%m-%d'),'title':title,'dept':'' if dept=='미기재' else dept,'cat':cat,'body':body,'status':'접수','reply':''})
json.dump(a,open(F,'w',encoding='utf-8'),ensure_ascii=False,indent=1);print('올림:',title)
