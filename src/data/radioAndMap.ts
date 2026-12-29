import type { BroadcastLog, MorseSample, PhotoRecord } from '../types'

export const BROADCAST_LOGS: BroadcastLog[] = [
  { day: 1, date: '1992-07-14', code1: '0218', code2: '2114', code3: '9840', code4: '0100', note: '첫 방송. 큰비 직후 물 넘침 경보(40), 사람 00명.' },
  { day: 2, date: '1992-07-15', code1: '0224', code2: '2018', code3: '9440', code4: '0201', note: '사람 00 → 01명! 느린 모스 소리 처음 들림.', hasCw: true, cwAuthor: '느림(군대식)', anomaly: true },
  { day: 3, date: '1992-07-16', code1: '0226', code2: '2021', code3: '9040', code4: '0301', note: '저수지 기름띠 민원 증가. 산소 20%.' },
  { day: 4, date: '1992-07-17', code1: '0229', code2: '1926', code3: '8540', code4: '0401', note: '물 높이 29cm, 독성 기름 위험도 26.', hasCw: true, cwAuthor: '느림(군대식)' },
  { day: 5, date: '1992-07-18', code1: '0231', code2: '1930', code3: '8140', code4: '0501', note: '전파 조사관 정해강 현장 도착일.' },
  { day: 6, date: '1992-07-19', code1: '0232', code2: '1933', code3: '7640', code4: '0601', note: '박도현이 5일치 숫자 기록을 게시판에 올림.' },
  { day: 7, date: '1992-07-20', code1: '0232', code2: '1837', code3: '7240', code4: '0701', note: '박도현, 야기 안테나로 모스 소리 처음 분리.', hasCw: true, cwAuthor: '느림(군대식)' },
  { day: 8, date: '1992-07-21', code1: '0233', code2: '1840', code3: '6840', code4: '0801', note: '박도현 밤 11시 산으로 간 뒤 연락 끊김.', anomaly: true },
  { day: 9, date: '1992-07-22', code1: '0235', code2: '1746', code3: '6440', code4: '0902', note: '사람 01 → 02명! 숲속 입구 용접으로 막힌 날. 빠른 모스 시작.', hasCw: true, cwAuthor: '빠름(HL0-DHY)', anomaly: true },
  { day: 10, date: '1992-07-23', code1: '0236', code2: '1749', code3: '5940', code4: '1002', note: '한울통신 운영자가 게시글 삭제.' },
  { day: 11, date: '1992-07-24', code1: '0237', code2: '1652', code3: '5440', code4: '1102', note: '별명 HL0-DHY 계속 보냄.', hasCw: true, cwAuthor: '빠름(HL0-DHY)' },
  { day: 12, date: '1992-07-25', code1: '0238', code2: '1655', code3: '4940', code4: '1202', note: '산소 16%로 낮아짐. 독성 기름 위험도 55.' },
  { day: 13, date: '1992-07-26', code1: '0239', code2: '1558', code3: '4480', code4: '1302', note: '상태 40(침수) → 80(위험)으로 바뀜.', anomaly: true },
  { day: 14, date: '1992-07-27', code1: '0240', code2: '1562', code3: '3980', code4: '1402', note: '느린 군대식 소리가 점점 약해짐.' },
  { day: 15, date: '1992-07-28', code1: '0241', code2: '1466', code3: '3480', code4: '1502', note: '배터리 34%. 빠른 모스는 계속 들림.' },
  { day: 16, date: '1992-07-29', code1: '0242', code2: '1471', code3: '2980', code4: '1602', note: '장태식의 느린 모스 완전히 끊김. 도현, 숨긴 장부 위치 전송.', hasCw: true, cwAuthor: '빠름(HL0-DHY)', anomaly: true },
  { day: 17, date: '1992-07-30', code1: '0243', code2: '1377', code3: '2380', code4: '1702', note: '산소 13%, 매우 위험.' },
  { day: 18, date: '1992-07-31', code1: '0344', code2: '1381', code3: '1880', code4: '1803', note: '층 02 → 03(지하 3층)! 사람 02 → 03명! 마지막 모스 신호.', hasCw: true, cwAuthor: '불규칙(HL0-DHY)', anomaly: true },
  { day: 19, date: '1992-08-01', code1: '0345', code2: '1284', code3: '1180', code4: '1903', note: '모든 모스 신호 멈춤. 사람 숫자는 여전히 03.', anomaly: true },
  { day: 20, date: '1992-08-02', code1: '0345', code2: '1286', code3: '0499', code4: '2003', note: '02:29:10 의문의 9초 음성("00년 1월 1일, 02시 17분"). 이후 완전히 막힘.', anomaly: true },
]

export function decodeMagnoliaCode(code: string): { valid: boolean; summary: string } {
  const clean = code.replace(/\s+/g, '')
  if (!/^\d{4}$/.test(clean)) {
    return { valid: false, summary: '4자리 숫자를 입력하세요. (예: 0218, 1803)' }
  }
  const log = BROADCAST_LOGS.find(
    (l) => l.code1 === clean || l.code2 === clean || l.code3 === clean || l.code4 === clean
  )
  if (!log) {
    const a = clean.slice(0, 2)
    const b = clean.slice(2, 4)
    return {
      valid: true,
      summary: `직접 읽기 → 앞 2자리 [${a}] / 뒤 2자리 [${b}] (20일 기록에 정확히 같은 숫자는 없습니다. 아래 표에서 숫자를 눌러 보세요.)`,
    }
  }
  if (log.code1 === clean) {
    const zone = clean.startsWith('03') ? '지하 B3 구역 (도면에 없는 곳!)' : '지하 B2 제어실'
    return { valid: true, summary: `[1번째 / 층·물높이] ${log.date} → 위치: ${zone}, 물 높이: ${Number(clean.slice(2))}cm` }
  }
  if (log.code2 === clean) {
    return { valid: true, summary: `[2번째 / 공기·기름] ${log.date} → 산소 농도: ${Number(clean.slice(0, 2))}%, 독성 기름 위험도: ${clean.slice(2)}/99` }
  }
  if (log.code3 === clean) {
    const statusMap: Record<string, string> = { '10': '대기', '40': '침수경보', '80': '위험', '99': '영구 차단' }
    return { valid: true, summary: `[3번째 / 배터리·상태] ${log.date} → 배터리 잔량: ${Number(clean.slice(0, 2))}%, 상태: ${statusMap[clean.slice(2)] || clean.slice(2)}` }
  }
  return { valid: true, summary: `[4번째 / 일차·인원] ${log.date} → ${Number(clean.slice(0, 2))}일차, 감지 인원 수: ${clean.slice(2)}명` }
}

export const MORSE_SAMPLES: MorseSample[] = [
  {
    id: 'cw_0715',
    date: '1992-07-15 02:27:14',
    title: '녹음 #1 — 느린 군대식 (장태식 추정)',
    style: '느림 · 딱딱하고 일정한 박자',
    wpm: 10,
    freqHz: 680,
    morse: '-... ..--- / .- .-.. .. ...- . / .----',
    decodedText: 'B2 ALIVE 1',
    hint: '뜻: "지하 2층 / 생존 1명" — 장태식이 7월 14일 밤 지하에 갇힌 직후 보낸 첫 생존 신호.',
    clueId: 'evt_morse_help',
  },
  {
    id: 'cw_0722',
    date: '1992-07-22 02:27:08',
    title: '녹음 #2 — 빠른 동호회식 (박도현)',
    style: '빠름 · 다급하게 두드린 박자',
    wpm: 17,
    freqHz: 820,
    morse: '.... .-.. ----- -.. .... -.-- / .. -. / -... ..---',
    decodedText: 'HL0DHY IN B2',
    hint: '뜻: "HL0-DHY / 지하 2층 안" — 숲속 입구가 용접으로 막히던 날, 이미 박도현이 아래에 있었다는 증거.',
    clueId: 'code_hl0dhy',
  },
  {
    id: 'cw_0729',
    date: '1992-07-29 02:27:31',
    title: '녹음 #3 — 숨긴 장부 위치 전송',
    style: '빠름 · 지친 듯 흔들리는 박자 (장태식 소리 끊김)',
    wpm: 15,
    freqHz: 790,
    morse: '. -....- --... / .-.. . -.. --. . .-.',
    decodedText: 'E-7 LEDGER',
    hint: '뜻: "지도 칸 E-7 / 원부" — 숲속 돌담에 숨긴 1983년 비밀 장부를 가리킴.',
    clueId: 'equip_ledger',
  },
  {
    id: 'cw_0731',
    date: '1992-07-31 02:28:44',
    title: '녹음 #4 — 끊기기 직전의 마지막 신호',
    style: '불규칙 · 떨리는 박자',
    wpm: 12,
    freqHz: 620,
    morse: '-... ...-- / -. --- - / ..- ... / ----- ...--',
    decodedText: 'B3 NOT US 03',
    hint: '뜻: "B3(아래) · 우리 아님 · 03" — 사람 숫자가 02 → 03으로 늘어난 밤, 지하 2층의 두 사람이 아닌 누군가를 가리키는 마지막 신호.',
    clueId: 'evt_outside_sound',
  },
]

export const MORSE_TABLE: [string, string][] = [
  ['A', '.-'], ['B', '-...'], ['C', '-.-.'], ['D', '-..'], ['E', '.'], ['F', '..-.'],
  ['G', '--.'], ['H', '....'], ['I', '..'], ['J', '.---'], ['K', '-.-'], ['L', '.-..'],
  ['M', '--'], ['N', '-.'], ['O', '---'], ['P', '.--.'], ['R', '.-.'], ['S', '...'],
  ['T', '-'], ['U', '..-'], ['V', '...-'], ['W', '.--'], ['X', '-..-'], ['Y', '-.--'],
  ['0', '-----'], ['1', '.----'], ['2', '..---'], ['3', '...--'], ['7', '--...'], ['-', '-....-'],
]

export const TRIANGULATION_POSTS = [
  {
    id: 'post_town',
    name: '운암읍 우체국 옥상',
    bearing: '북서쪽 318°',
    x: 81,
    y: 75,
    note: '방송탑보다 북서쪽(318°)에서 소리가 가장 크게 잡힘.',
  },
  {
    id: 'post_dam',
    name: '운암저수지 둑 끝',
    bearing: '북쪽 002°',
    x: 43,
    y: 85,
    note: '산악 무선 동호회 기록 — 저수지 정북쪽(002°) 능선.',
  },
  {
    id: 'post_rest',
    name: '국도 38호선 옛 휴게소',
    bearing: '북동쪽 042°',
    x: 14,
    y: 70,
    note: '박도현 야기 안테나 기록 — 북동쪽(042°), 옛 산길 4번 커브 부근에서 겹침.',
  },
]

export const TARGET_POINT = { x: 45, y: 35, grid: 'E-7', label: '상부 보수 수직구 (지도 칸 E-7)' }

export const PHOTO_RECORDS: PhotoRecord[] = [
  {
    id: 'photo_01',
    code: 'IMG-92-01',
    title: '운암산 제3중계소 전경 (1992-07-18 새벽)',
    date: '1992-07-18',
    source: '전파 조사관 정해강 촬영 사본',
    image: './images/relay_tower_1992.jpg',
    caption: '해발 1,100m 능선에 서 있는 무인 방송탑. 정규 방송이 쉬는 02:17~02:30 동안 철탑 아래 배전반에서 약한 떨림이 느껴졌다.',
    hiddenDetail: '건물 뒤편 돌벽 아래로 공식 도면에 없는 점검구 철판이 희미하게 보인다. 장태식이 7월 14일 내려간 통로로 추정된다.',
    clueId: 'ryeongha_relay',
  },
  {
    id: 'photo_02',
    code: 'IMG-92-02',
    title: '운암저수지 둑과 기름띠 (1992-07-15)',
    date: '1992-07-15',
    source: '한울통신 회원 촬영',
    image: './images/reservoir_1992.jpg',
    caption: '7월 초 폭약 공사와 큰비 직후, 저수지 가장자리에 번진 검은 기름띠. 수질 검사에서 냉각제 PCB가 기준치 4.8배 검출됐다.',
    hiddenDetail: '1983년 6월 비공개 사진과 똑같은 위치다. 공사 트럭에서 샌 기름이 아니다.',
    clueId: 'equip_pcb',
  },
  {
    id: 'photo_03',
    code: 'IMG-83-01',
    title: '지하 B2 제어실 두꺼운 철문 (1983-10)',
    date: '1983-10-25',
    source: '목련 사업 철거 대장 첨부',
    image: './images/bunker_door_1983.jpg',
    caption: '서류상 "완전히 부수고 메웠다"고 적힌 지하 2층 입구. 실제로는 문만 닫고 바깥만 가려 둔 상태였다.',
    hiddenDetail: '바닥 배관 옆의 물기 자국이 1992년 침수 때 문이 잠겨 고장 난 원인과 이어진다.',
    clueId: 'b2_control',
  },
  {
    id: 'photo_04',
    code: 'IMG-83-02',
    title: '자동 테이프 장치와 CW TEST 접점 (1983-04)',
    date: '1983-04-08',
    source: '윤서연 녹음실 기록 사진 (정해강 보관)',
    image: './images/tape_reel_1983.jpg',
    caption: 'ROM-83A와 연결된 옛날 릴 테이프 장치. 오른쪽 기계 중간의 작은 스위치가 수동 CW TEST 접점이다.',
    hiddenDetail: '벽 선반 테이프 상자 중 맨 위 상자에 "B3-00 (미분류)" 라벨이 흐릿하게 보인다.',
    clueId: 'equip_rom83a',
  },
  {
    id: 'photo_05',
    code: 'IMG-92-03',
    title: '용접으로 막힌 숲속 지하 입구 (1992-07-23)',
    date: '1992-07-23',
    source: '약초꾼 제보 필름 (박민수 복원)',
    image: './images/vent_shaft_1992.jpg',
    caption: '옛 산길 4번 커브 북동쪽 숲(지도 칸 E-7)에서 찾은 콘크리트 입구. 7월 22일 새벽 급하게 용접한 그을음 자국이 선명하다.',
    hiddenDetail: '강철 뚜껑 가장자리의 굵은 볼트와 그을음 — 그날 밤 안쪽에 박도현이 있었을 가능성이 높다.',
    clueId: 'equip_welding',
  },
  {
    id: 'photo_06',
    code: 'IMG-92-04',
    title: '야간 AM 1143 kHz 수신 책상과 파형 (1992-07)',
    date: '1992-07-19',
    source: '박민수 백업 아카이브',
    image: './images/radio_oscilloscope_1992.jpg',
    caption: '아마추어 무선 동호회에서 1143 kHz 정파 후 13분 신호를 기록하던 책상. 오실로스코프 화면에 4음 차임벨 파형이 찍혀 있다.',
    hiddenDetail: '오른쪽 릴 테이프와 수기 기록지 덕분에 20일치 숫자 코드 변화가 통째로 남을 수 있었다.',
    clueId: 'code_4note',
  },
  {
    id: 'photo_07',
    code: 'IMG-92-05',
    title: '능선에 설치된 야기 안테나 (1992-07-20)',
    date: '1992-07-20',
    source: '한울통신 산악무선 제보 사진',
    image: './images/yagi_antenna_1992.jpg',
    caption: '박도현이 잡음 속에서 미세한 모스 부호를 분리하고 송출 방향을 잴 때 사용한 휴대용 야기 안테나와 녹음기.',
    hiddenDetail: '삼각대 각도가 정규 중계탑이 아니라 북쪽 숲속(지도 칸 E-7)을 향하고 있다.',
    clueId: 'equip_yagi',
  },
  {
    id: 'photo_08',
    code: 'DOC-84-SK',
    title: '운암산 제3중계소 지하 단면 스케치 (비공식 복원)',
    date: '1984-11-12',
    source: '비공식 복원 도면 (정해강 메모 첨부)',
    image: './images/bunker_blueprint_sketch.jpg',
    caption: '지상 중계탑(B1) 아래로 은폐된 지하 B2 제어실과 도면에 없는 최하층 B3 방음실까지 이어진 수직구 단면 스케치.',
    hiddenDetail: 'B3 구역에는 "SEALED(봉인)" 표시만 남아 있으며 1983년 철거 대장 어디에도 기록이 없다.',
    clueId: 'b3_vault',
  },
  {
    id: 'photo_09',
    code: 'IMG-83-03',
    title: '폐기 보류 문서 보관실 (1983)',
    date: '1983-11-16',
    source: '비공개 기록보관소 사본',
    image: './images/archive_room_1983.jpg',
    caption: '목련 사업의 예산 정산서, 기름 유출 검사표, 주민 증상 기록이 함께 묶여 보관되던 지하 문서실.',
    hiddenDetail: '봉투에 적힌 0217 코드는 새벽 방송이 시작되는 시각이자 비밀 폴더 암호였다.',
    clueId: 'evt_magnolia',
  },
]
