import type { BbsPost } from '../types'

export const BBS_POSTS: BbsPost[] = [
  // ── Chapter 1 (2 posts) ──
  {
    id: 'bbs_01',
    board: '전파연구',
    number: 1,
    minChapter: 1,
    title: '[질문] 어젯밤 2시 17분 라디오 1143kHz 괴방송 들으신 분?',
    author: '산악무선',
    handle: 'HL2-SRM',
    date: '92/07/14 09:12',
    views: 148,
    body: `강원도 {{clue:ryeongha_gun|운암군}} 읍내에서 라디오 듣는 사람입니다.
어젯밤({{clue:date_0714|1992-07-14}}) 새벽 2시 17분에 방송이 끝나자마자
{{clue:freq_1143|1143 kHz}}에서 옛날 시험방송 같은 {{clue:code_4note|4음 차임벨}}(솔-도-시-미)이 울리더니
여자 목소리로 4자리 숫자를 계속 읽어주더군요.
딱 {{clue:code_window_13|13분}} 나오고 2시 30분에 뚝 끊겼습니다. 북한 암호방송인가요?`,
  },
  {
    id: 'bbs_02',
    board: '전파연구',
    number: 2,
    minChapter: 1,
    title: 'Re: 그 벨소리는 북한 방송이 아닙니다',
    author: '영동감시',
    handle: 'HL2-YDW',
    date: '92/07/15 14:40',
    views: 213,
    body: `올려주신 녹음 들어봤습니다. 북한 방송 절대 아닙니다.
북한은 올라가는 3음 벨을 쓰고 말투도 다릅니다.
그 낮게 내려가는 4음 벨(솔-도-시-미)은 80년대 초에 사라진
국내 비밀 방송, 어르신들이 '{{clue:evt_magnolia|목련 사업}}'이라 부르던 거랑 똑같습니다.`,
  },
  // ── Chapter 2 (1 post) ──
  {
    id: 'bbs_09',
    board: '자유게시판',
    number: 1,
    minChapter: 2,
    title: '운암저수지 물에서 기름 냄새 나고 머리가 아픕니다',
    author: '하류주민',
    handle: 'RYEONG92',
    date: '92/07/16 18:10',
    views: 176,
    body: `7월 초에 군수({{clue:mayor_oh|오병철}})가 산길 넓힌다고 {{clue:evt_blasting|무허가 발파}} 쾅쾅 쏘더니
비 온 뒤부터 저수지에 시커먼 기름띠가 둥둥 뜹니다.
보건소 김선생님({{clue:kim_soonhee|김순희}})이 83년에도 똑같은 일 있었다고 하더군요.
트럭 기름이 아니라 쇠 녹는 독한 약품 냄새가 납니다.`,
  },
  // ── Chapter 3 (1 post) ──
  {
    id: 'bbs_03',
    board: '전파연구',
    number: 3,
    minChapter: 3,
    title: '[분석] 7/14~7/19 숫자 기록을 정리해 봤습니다',
    author: '박도현',
    handle: 'HL0-DHY',
    date: '92/07/19 23:55',
    views: 312,
    body: `안녕하세요, 대학생 {{clue:park_dohyeon|박도현}}({{clue:code_hl0dhy|HL0-DHY}})입니다.
닷새치 숫자를 받아 적었는데 암호 치고는 너무 규칙적입니다.
비가 많이 올 때마다 두 번째 숫자가 같이 올라갑니다!
이거 암호가 아니라 기계가 보내는 **{{clue:evt_telemetry|상태 계측 보고 (자동 수치)}}** 같습니다.
특히 7월 14일엔 맨 뒤 숫자가 00이었는데, {{clue:date_0715|1992-07-15}}부터 갑자기 01로 바뀌었습니다.`,
  },
  // ── Chapter 4 (7 posts) ──
  {
    id: 'bbs_04',
    board: '전파연구',
    number: 4,
    minChapter: 4,
    title: '[긴급] 마지막 조용한 구간(02:27)에 모스 부호가 있습니다!!',
    author: '박도현',
    handle: 'HL0-DHY',
    date: '92/07/20 22:18',
    views: 487,
    body: `다들 이거 꼭 보셔야 합니다!!
{{clue:equip_yagi|야기 안테나 (방향 탐지)}}로 잡음을 걸러 냈더니
02:27~02:29:30 조용한 구간 밑에 작은 삑-삑 소리가 깔려 있습니다!
기계 안의 {{clue:equip_cw_test|CW TEST 접점 (모스 버튼)}}을 손으로 누르는 느린 소리인데...
풀어보니까 **B2 / 문 / 생존 1** 입니다!!
지하에 사람이 살아 있습니다! 저 내일 산길로 확인하러 올라갑니다.`,
  },
  {
    id: 'bbs_05',
    board: '전파연구',
    number: 5,
    minChapter: 4,
    title: '[공지] 1143kHz 관련 글 올리기를 멈춰 주세요',
    author: '운영자',
    handle: 'ADMIN',
    date: '92/07/22 10:05',
    views: 691,
    body: `동호회 운영자입니다.
방금 정부 기관에서 '조사 중인 안보 사안'이라며 녹음 파일과 위치 글 공유를 막아달라는 공문을 받았습니다.
(박도현 회원님, 어젯밤부터 연락이 안 닿는데 보시는 분은 연락 주세요.)`,
  },
  {
    id: 'bbs_06',
    board: '전파연구',
    number: 6,
    minChapter: 4,
    title: '[위치 메모] 3곳에서 잰 신호 방향 백업',
    author: '영동감시',
    handle: 'HL2-YDW',
    date: '92/07/23 02:44',
    views: 194,
    body: `글이 지워지기 전에 적어둔 3곳 방향 기록입니다.
1) 운암읍 우체국 옥상: 북서쪽
2) 운암저수지 제방 끝: 정북쪽
3) 국도 구 휴게소: 북동쪽

세 선이 만나는 곳은 본 건물보다 북쪽 숲속, {{clue:vent_shaft|상부 보수 수직구}} 근처입니다.
※ [전파·자료실 > 지도]에서 세 곳을 눌러 직접 확인해 보세요.`,
  },
  {
    id: 'bbs_07',
    board: '전파연구',
    number: 7,
    minChapter: 4,
    title: '7월 22일부터 모스 치는 사람이 바뀌었습니다',
    author: '영동감시',
    handle: 'HL2-YDW',
    date: '92/07/25 03:20',
    views: 305,
    body: `7월 15~21일 소리는 아주 느리고 딱딱한 군대식이었는데,
{{clue:date_0722|1992-07-22}} 새벽부터 갑자기 엄청 빠른 동호회 방식으로 바뀌었습니다.
게다가 맨 앞에 **{{clue:code_hl0dhy|HL0-DHY}}**를 붙이고 있습니다.
도현이가… 그 아래 내려간 걸까요?`,
  },
  {
    id: 'bbs_11',
    board: '자유게시판',
    number: 3,
    minChapter: 4,
    title: '7월 21일 밤 산길에서 본 하얀 지프차',
    author: '약초꾼',
    handle: 'MOUNTAIN',
    date: '92/08/09 11:02',
    views: 289,
    body: `무서워서 이제야 올립니다. {{clue:date_0721|1992-07-21}} 밤 11시쯤
젊은 학생 한 명이 자전거 세워두고 숲길 4번 커브로 올라가는 걸 봤습니다.
다음 날 새벽엔 번호판 가린 차 2대와 용접기 실은 트럭이 서 있었고 불꽃 냄새가 났습니다.`,
  },
  {
    id: 'bbs_12',
    board: '쪽지함',
    number: 1,
    minChapter: 4,
    title: '[쪽지] 형, 내일 아침까지 안 오면 이거 열어줘',
    author: '박도현',
    handle: 'HL0-DHY',
    date: '92/07/21 20:41',
    views: 1,
    isPrivate: true,
    body: `형({{clue:seo_minsu|박민수}}), 아버지 옛 수첩 봤어.
4번 커브 숲속에 도면에 없는 {{clue:vent_shaft|상부 보수 수직구}}가 있대.
그 아래 **{{clue:b2_control|지하 B2 제어실}}**에 누가 갇힌 게 확실해. 사진만 찍고 금방 올게.
(비밀 암호 필요하면 방송 시작 시각 {{clue:code_magnolia_pw|0217}} 기억해.)`,
  },
  {
    id: 'bbs_13',
    board: '쪽지함',
    number: 2,
    minChapter: 4,
    title: '[쪽지] 떠나기 전 마지막으로 남깁니다 (정해강)',
    author: '정해강',
    handle: 'JHG-92',
    date: '93/01/18 23:10',
    views: 1,
    isPrivate: true,
    unlockChapter: 3,
    body: `민수 씨, 정부 보고서를 쓴 {{clue:jeong_haegang|정해강}}입니다.
결론을 '{{clue:evt_nk_cover|대남 난수 혼선 (북한 암호방송)}}'으로 바꾼 건 제 평생의 죄입니다.
위에서 {{clue:kwon_oseong|권오성}} 쪽이 대선 전까지 절대 열지 말라고 눌렀습니다.
대신 보고서 메모에 동생 별명 {{clue:code_hl0dhy|HL0-DHY}}와 {{clue:b3_vault|지하 B3 구역}}을 숨겨뒀습니다.
그리고 8월 2일 마지막 목소리는… 분명 제 선배 {{clue:yun_seoyeon|윤서연}} 목소리였습니다.`,
  },
  // ── Chapter 5 (1 post) ──
  {
    id: 'bbs_10',
    board: '자유게시판',
    number: 2,
    minChapter: 5,
    title: '1983년 윤서연 아나운서 아시는 분 계십니까?',
    author: '지인',
    handle: 'ANON83',
    date: '92/09/14 21:33',
    views: 264,
    body: `대학 방송부 선배였던 {{clue:yun_seoyeon|윤서연}} 씨 이야기를 찾고 있습니다.
83년 봄에 지방 방송 녹음하러 내려갔다가 11월에 사고로 돌아가셨다는데,
보낸 조의금도 전부 반송됐고 빈소 주소조차 알려주지 않았습니다.`,
  },
  // ── Chapter 6 (2 posts) ──
  {
    id: 'bbs_08',
    board: '전파연구',
    number: 8,
    minChapter: 6,
    title: '8월 2일 새벽 마지막 9초 들으신 분?',
    author: '산악무선',
    handle: 'HL2-SRM',
    date: '92/08/02 04:01',
    views: 522,
    body: `방금 {{clue:date_0802|1992-08-02}} 새벽 2시 30분에 방송이 영원히 꺼졌습니다.
그런데 꺼지기 직전 02:29:10에 이상한 9초짜리 목소리가 나왔습니다.

"1992년 8월 2일. 수신을 확인했습니다. 다음 정기 확인은… 00년 1월 1일, 02시 17분입니다."

{{clue:evt_y2k_rollover|다음 확인 2000년}}이라뇨? 기계가 저런 말을 할 수 있나요?`,
  },
  {
    id: 'bbs_14',
    board: '쪽지함',
    number: 3,
    minChapter: 6,
    title: '[쪽지] 99년 12월 26일 — 자료를 넘기며',
    author: '박민수',
    handle: 'HL0-PMS',
    date: '99/12/26 22:15',
    views: 1,
    isPrivate: true,
    body: `7년을 쫓았지만 2000년 1월 1일 철거 전에 직접 가 봐야겠습니다.
혹시 12월 30일쯤 위키가 바뀌면, **접속 지역번호(033인지 02인지)**를 꼭 확인해 주세요. - 박민수`,
  },
]
