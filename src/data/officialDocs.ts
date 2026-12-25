import type { OfficialDoc } from '../types'

export const OFFICIAL_DOCS: OfficialDoc[] = [
  // ── Chapter 1 (1 doc) ──
  {
    id: 'doc_01',
    image: './images/radio_oscilloscope_1992.jpg',
    imageCaption: '1992년 AM 1143 kHz 수신 당시 측정 장비와 기록지',
    imageSource: '체신부 현장 관측 첨부',
    code: '체신-92-0814',
    minChapter: 1,
    title: '운암산 방송 이상 공식 조사 요약',
    agency: '체신부 전파관리국',
    date: '1992-08-05',
    classification: '대외비',
    stamp: '체신부',
    category: '체신·전파',
    body: `1. 기간: {{clue:date_0714|1992-07-14}} ~ {{clue:date_0802|1992-08-02}} (매일 새벽 02:17~02:30, 총 {{clue:code_window_13|13분}})
2. 채널: AM 라디오 {{clue:freq_1143|1143 kHz}}
3. 공식 결론: 큰비로 기계에 습기가 차 {{clue:evt_nk_cover|대남 난수 혼선}}이 섞여 나온 것으로 끝냄.
4. 조치: 1992년 8월 2일 지하 전기를 완전히 끊고 입구를 콘크리트로 막음.
5. 작성자: 조사관 {{clue:jeong_haegang|정해강}} / 결재 압력: [REDACTED:윗선 자문관 권오성]`,
    footnote: '※ 작은 메모: 전파 세기가 앞뒤가 안 맞음. 별도 표시 "HL0-DHY", "B3" 도면 누락 확인 필요.',
  },
  // ── Chapter 2 (4 docs) ──
  {
    id: 'doc_03',
    image: './images/reservoir_1992.jpg',
    imageCaption: '수질 검사 채수 지점 인근의 기름띠 현황 (1992-07-15)',
    imageSource: '운암군 보건소 참고 첨부',
    code: '환경-92-119',
    minChapter: 2,
    title: '운암저수지 수질 검사표 (1983 vs 1992)',
    agency: '강원 보건환경 시험소(사본)',
    date: '1992-07-17',
    classification: '비공개사본',
    stamp: '대외비',
    category: '보건·기상',
    body: `큰비와 발파 진동 뒤 {{clue:ryeongha_reservoir|운암저수지}} 물을 떠서 검사하니
일반 차량 기름이 아닌 **{{clue:equip_pcb|냉각제 PCB}}**가 기준치의 4.8배 검출되었습니다.
1983년 6월 비공개 검사 결과와 동일한 성분입니다.`,
    table: {
      headers: ['항목', '기준치', '1983년 6월', '1992년 7월', '판정'],
      rows: [
        ['유독성 기름(PCB)', '0.005', '0.019', '0.024', '심각 초과'],
        ['기름·약품 성분', '0.5', '1.8', '2.1', '부적합'],
        ['군청 공식 발표', '-', '이상 없음', '차 기름 소량', '축소 발표'],
      ],
    },
  },
  {
    id: 'doc_04',
    code: '개인-83/92-김',
    minChapter: 2,
    title: '보건소 간호조무사 김순희 개인 노트',
    agency: '운암 보건소 (개인 기록)',
    date: '1992-07-24',
    classification: '개인기록',
    stamp: '사본',
    category: '보건·기상',
    body: `군청에서 83년 병원 기록을 몽땅 거둬갈 때 무서워서 따로 베껴 둔 것.
92년 7월에도 똑같이 머리 아프고 귀 울리는 주민들이 찾아오고 있다.
간호조무사 {{clue:kim_soonhee|김순희}} 적음.`,
    table: {
      headers: ['시기', '아픈 주민', '주요 증상', '직전 사건'],
      rows: [
        ['1983년 봄', '19명', '두통·귀 울림·피부 발진', '지하 배수 작업'],
        ['1983년 여름', '18명', '어지럼증·속 울렁거림', '저수지 기름띠'],
        ['1992년 7월', '14명', '귀 울림·두통·기침', '산 발파 + 큰비'],
      ],
    },
  },
  {
    id: 'doc_05',
    code: '운암군-92-0704',
    minChapter: 2,
    title: '산길 확장 발파 공사 허가서(사본)',
    agency: '운암군청 건설과',
    date: '1992-07-04',
    classification: '일반',
    stamp: '운암군수인',
    category: '행정·토목',
    body: `결재: 군수 {{clue:mayor_oh|오병철}}
내용: 산림청 허가·안전 검사 **생략**한 채 1992년 7월 5~11일 화약 6회 폭파({{clue:evt_blasting|무허가 발파}}).
결과: 직후 큰비(248mm)와 겹치며 중계소 아래 암반이 갈라지고 지하로 물이 유입됨.`,
  },
  {
    id: 'doc_06',
    image: './images/bunker_door_1983.jpg',
    imageCaption: '1983년 서류상 완전 철거로 보고됐으나 남아 있던 지하 B2 방화문',
    imageSource: '목련 사업 철거 대장 첨부',
    code: '내무-83-M01',
    minChapter: 2,
    title: '목련 사업 철거·예산 정산서',
    agency: '내무부 특수통신단 (폐기보류)',
    date: '1983-10-28',
    classification: '폐기보류',
    stamp: '총괄실장',
    category: '목련사업',
    body: `사업명: {{clue:evt_magnolia|목련 사업}}
책임자: 실장 {{clue:kwon_oseong|권오성}}
보고 내용: "4억 2천만 원 전액 써서 지하 시설과 기름통을 완전히 없앴음."

※ **연필로 몰래 적힌 메모**: 실제 철거 인원 0명. 공사 반장 {{clue:jang_taesik|장태식}} 등 3명이 문 바깥만 용접해 막음({{clue:evt_fake_demo|허위 철거}}). 남은 돈은 [REDACTED:비밀 계좌로 빼돌림]({{clue:evt_embezzlement|공금 횡령}}).`,
    password: {
      answer: '0217',
      hint: '새벽 괴방송이 시작되는 시각 4자리 숫자 (예: 02시 17분 → 0217)',
    },
  },
  // ── Chapter 3 (3 docs) ──
  {
    id: 'doc_02',
    image: './images/bunker_blueprint_sketch.jpg',
    imageCaption: '지상 중계탑과 지하 B2·B3 구역을 연결하는 배선 및 수직구 단면 스케치',
    imageSource: '운암산 제3중계소 설비팀 비공개 메모',
    code: '체신-92-부록4B',
    minChapter: 3,
    title: '새벽 02:17 자동 연결 메모',
    agency: '운암산 제3중계소 설비팀',
    date: '1992-07-18',
    classification: '비공개사본',
    stamp: '감리확인',
    category: '체신·전파',
    body: `새벽 02시 17분에 방송이 쉬면, 낡은 {{clue:equip_ups|예비 UPS}}가 켜지면서
없앤 줄 알았던 {{clue:b2_control|지하 B2 제어실}} 회선이 13분간 방송탑과 이어집니다.

또한 기계 안쪽에는 **{{clue:equip_cw_test|CW TEST 접점}}**이 있어,
마지막 조용한 구간(02:27~02:29:30) 동안 손으로 눌러 구조 신호를 내보낼 수 있습니다.`,
    table: {
      headers: ['시간', '방송 내용', '설명'],
      rows: [
        ['02:17 ~ 02:27', '4음 벨 + 4자리 숫자 낭독', '상태 계측 보고 (자동 수치)'],
        ['02:27 ~ 02:29:30', '조용한 잡음 구간', 'CW TEST 수동 접점 입력 구간'],
        ['02:29:30 ~ 02:30', '종료 안내 후 꺼짐', '다음 날까지 대기'],
      ],
    },
  },
  {
    id: 'doc_07',
    code: '개인-92-장',
    minChapter: 3,
    title: '장태식의 미발송 편지 (사물함 발견)',
    agency: '운암중계소 숙직실',
    date: '1992-07-13',
    classification: '개인기록',
    stamp: '유류품',
    category: '인사·사건',
    body: `1983년 10월 {{clue:kwon_oseong|권오성}} 실장 시키는 대로 지하 2층 문을 내 손으로 막은 죄인입니다.
안쪽에 {{clue:equip_pcb|냉각제 PCB}} 통이 남은 걸 알면서도 입을 다물었습니다.
내일({{clue:date_0714|1992-07-14}}) 비 그치기 전에 밸브를 잠그러 내려갑니다.
혹시 갇히면 옛날 군 통신병 실력으로 **{{clue:evt_morse_help|생존 신호}}**를 치겠습니다.`,
  },
  {
    id: 'doc_08',
    code: '목련-83-CODE',
    minChapter: 3,
    title: '목련 계측 코드 해독 기준표',
    agency: '내무부 특수통신단',
    date: '1982-05-11',
    classification: '폐기보류',
    stamp: '기밀',
    category: '목련사업',
    body: `방송 송출 4자리 숫자는 간첩 암호가 아니라 지하 설비의 **{{clue:evt_telemetry|상태 계측 보고}}**이다.

- **1번째 숫자**: 앞 2자리=층(\`02\`=지하2층, \`03\`=지하3층) / 뒤 2자리=물 높이(cm)
- **2번째 숫자**: 앞 2자리=산소(%) / 뒤 2자리=독성 기름 위험도
- **3번째 숫자**: 앞 2자리=배터리(%) / 뒤 2자리=상태(\`40\`=침수, \`80\`=위험, \`99\`=차단)
- **4번째 숫자**: 앞 2자리=방송 일수 / 뒤 2자리=**감지된 사람 수(00, 01, 02, 03)**`,
    footnote: '※ 내무부 특수통신단 내부 배포본. 폐기 누락으로 중계소 설비실 서랍에 잔존.',
  },
  // ── Chapter 4 (2 docs) ──
  {
    id: 'doc_09',
    image: './images/vent_shaft_1992.jpg',
    imageCaption: '긴급 용접 봉쇄 다음 날 촬영된 상부 보수 수직구 현장',
    imageSource: '약초꾼 제보 필름 사본',
    code: '공사-92-0722',
    minChapter: 4,
    title: '7월 22일 긴급 용접 작업 일지',
    agency: '운암산 통제선 임시 반장',
    date: '1992-07-22',
    classification: '비공개사본',
    stamp: '출고필',
    category: '행정·토목',
    body: `날짜: {{clue:date_0722|1992-07-22}} 새벽 06:10
위치: 지도 **{{clue:coord_e7|E-7}}** 칸 숲속 — **{{clue:vent_shaft|상부 보수 수직구}}**
내용: 자물쇠가 깨진 뚜껑을 발견. **안쪽을 들여다보지 않고** 윗선 지시대로 철판을 **{{clue:equip_welding|용접 봉쇄}}**함.
메모: 뚜껑 틈에 끊어진 등산 로프 조각이 끼어 있었으나 버림.`,
  },
  {
    id: 'doc_12',
    code: '측량-82-박',
    minChapter: 4,
    title: '박도현 아버지의 1982년 측량 수첩',
    agency: '개인 유품',
    date: '1982-09-03',
    classification: '개인기록',
    stamp: '필사본',
    category: '행정·토목',
    body: `"중계소 외주 측량 보조로 동원됐을 당시 몰래 적어둠.
숲길 4번 커브 북동쪽 70m(지도 **{{clue:coord_e7|E-7}}** 칸).
공식 지도엔 없는 콘크리트 **{{clue:vent_shaft|상부 보수 수직구}}**가 있음. 사다리로 14m 내려가면 지하 2층과 바로 연결됨.
윗선에서 절대 도면에 올리지 말라고 입단속했다. 열쇠 메모: \`0217\`."`,
  },
  // ── Chapter 5 (3 docs) ──
  {
    id: 'doc_10',
    code: '인사-83-대조',
    minChapter: 5,
    title: '윤서연 사망일 · 이사일 비교표',
    agency: '운암군청 / 도립병원 사본',
    date: '1983-11-20',
    classification: '비공개사본',
    stamp: '대조확인',
    category: '인사·사건',
    body: `{{clue:yun_seoyeon|윤서연}} 아나운서에 대한 두 기록이 **나흘이나 어긋납니다.**`,
    table: {
      headers: ['문서', '날짜', '내용'],
      rows: [
        ['사망 확인서', '1983-11-12', '교통사고 사망 추정'],
        ['이사 신고서', '1983-11-16', '본인 도장으로 직접 이사 처리'],
      ],
    },
    footnote: '※ 사망한 사람이 나흘 뒤에 직접 이사 신고를 한 셈입니다.',
  },
  {
    id: 'doc_11',
    image: './images/tape_reel_1983.jpg',
    imageCaption: 'ROM-83A와 연동된 1983년형 릴 테이프 송출 랙',
    imageSource: '윤서연 녹음실 기록 사진',
    code: '장비-83-ROM',
    minChapter: 5,
    title: '1983년형 ROM-83A 규격 설명서',
    agency: '전자통신연구소(사본)',
    date: '1983-02-19',
    classification: '일반',
    stamp: '납품필',
    category: '목련사업',
    body: `부품명: **{{clue:equip_rom83a|ROM-83A}}** (성우: {{clue:yun_seoyeon|윤서연}})
수록 연도: **1980~1989년** (90~99년, 2000년 미수록)
미수록 문장: **"수신을 확인했습니다" / "다음 정기 확인"**`,
    footnote: '※ 즉, 8월 2일 마지막 9초 음성은 이 칩만으로 절대 만들 수 없습니다.',
  },
  {
    id: 'doc_13',
    code: '서신-93-정',
    minChapter: 5,
    title: '정해강이 숨겨둔 1983년 윤서연 쪽지',
    agency: '개인 보관 (복사본)',
    date: '1983-10-19',
    classification: '개인기록',
    stamp: '사본',
    category: '인사·사건',
    body: `해강아, 권 실장이 지하 2층이랑 **{{clue:b3_vault|지하 B3 구역}}**을 {{clue:evt_fake_demo|허위 철거}}로 막으려 해.
**{{clue:equip_ledger|목련 원부}}** 사본은 4번 커브 돌담 안 방수통에 숨겨뒀어.
혹시 내 사망 소식이 들려도 절대 믿지 마. — 서연 선배가`,
  },
  // ── Chapter 6 (1 doc) ──
  {
    id: 'doc_14',
    code: '운암군-99-공고',
    minChapter: 6,
    title: '중계소 철거 재개 공고문',
    agency: '운암군청',
    date: '1999-12-20',
    classification: '일반',
    stamp: '운암군청',
    category: '행정·토목',
    body: `운암산 제3중계소와 지하 구조를 **{{clue:date_2000_0101|2000-01-01 02:17}}**부터 완전히 철거하고 흙으로 덮습니다.
외부인의 출입 및 기록 열람을 금합니다.`,
    footnote: '※ 새해 첫날 새벽 02:17 착공 사유는 공고문에 별도 기재되지 않음.',
  },
]
