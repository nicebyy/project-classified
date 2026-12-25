import type { BroadcastLog, MorseSample, PhotoRecord } from '../types'

export const BROADCAST_LOGS: BroadcastLog[] = [
  { day: 1, date: '1992-07-14', code1: '0218', code2: '2114', code3: '9840', code4: '0100', note: '최초 송출. 집중호우 직후 침수 경보(40) 발동, 인원 00.' },
  { day: 2, date: '1992-07-15', code1: '0224', code2: '2018', code3: '9440', code4: '0201', note: '인원 00 → 01 상승! 느린 CW 타건 최초 유입.', hasCw: true, cwAuthor: '느림(군대식)', anomaly: true },
  { day: 3, date: '1992-07-16', code1: '0226', code2: '2021', code3: '9040', code4: '0301', note: '저수지 기름띠 민원 증가. 산소 20%.' },
  { day: 4, date: '1992-07-17', code1: '0229', code2: '1926', code3: '8540', code4: '0401', note: '수위 29cm, PCB 경고치 26.', hasCw: true, cwAuthor: '느림(군대식)' },
  { day: 5, date: '1992-07-18', code1: '0231', code2: '1930', code3: '8140', code4: '0501', note: '체신부 정해강 감리관 현장 도착일.' },
  { day: 6, date: '1992-07-19', code1: '0232', code2: '1933', code3: '7640', code4: '0601', note: '박도현 5일치 숫자 로그 분석 게시.' },
  { day: 7, date: '1992-07-20', code1: '0232', code2: '1837', code3: '7240', code4: '0701', note: '박도현, 야기 안테나로 CW 신호 최초 분리.', hasCw: true, cwAuthor: '느림(군대식)' },
  { day: 8, date: '1992-07-21', code1: '0233', code2: '1840', code3: '6840', code4: '0801', note: '박도현 밤 11시 옛 임도 입산 후 연락 두절.', anomaly: true },
  { day: 9, date: '1992-07-22', code1: '0235', code2: '1746', code3: '6440', code4: '0902', note: '인원 01 → 02 상승! 상부 수직구 용접 봉쇄일. 빠른 HAM식 CW 시작.', hasCw: true, cwAuthor: '빠름(HL0-DHY)', anomaly: true },
  { day: 10, date: '1992-07-23', code1: '0236', code2: '1749', code3: '5940', code4: '1002', note: '한울통신 시삽 게시물 삭제 조치.' },
  { day: 11, date: '1992-07-24', code1: '0237', code2: '1652', code3: '5440', code4: '1102', note: '호출부호 HL0-DHY 반복 송출.', hasCw: true, cwAuthor: '빠름(HL0-DHY)' },
  { day: 12, date: '1992-07-25', code1: '0238', code2: '1655', code3: '4940', code4: '1202', note: '산소 16%로 하강. PCB 경고치 55.' },
  { day: 13, date: '1992-07-26', code1: '0239', code2: '1558', code3: '4480', code4: '1302', note: '상태 코드 40(침수) → 80(위험) 전환.', anomaly: true },
  { day: 14, date: '1992-07-27', code1: '0240', code2: '1562', code3: '3980', code4: '1402', note: '느린 군대식 타건 간헐적 약화.' },
  { day: 15, date: '1992-07-28', code1: '0241', code2: '1466', code3: '3480', code4: '1502', note: '배터리 잔량 34%. 빠른 타건 지속.' },
  { day: 16, date: '1992-07-29', code1: '0242', code2: '1471', code3: '2980', code4: '1602', note: '장태식의 느린 군대식 타건 영구 중단. 도현, 목련 원부 위치 전송.', hasCw: true, cwAuthor: '빠름(HL0-DHY)', anomaly: true },
  { day: 17, date: '1992-07-30', code1: '0243', code2: '1377', code3: '2380', code4: '1702', note: '산소 13% 심각 저하.' },
  { day: 18, date: '1992-07-31', code1: '0344', code2: '1381', code3: '1880', code4: '1803', note: '구역 02 → 03(B3)! 인원 02 → 03 급증! 마지막 CW 조각 송출.', hasCw: true, cwAuthor: '불규칙(HL0-DHY)', anomaly: true },
  { day: 19, date: '1992-08-01', code1: '0345', code2: '1284', code3: '1180', code4: '1903', note: '모든 CW 타건 정지. 인원 코드 여전히 03.', anomaly: true },
  { day: 20, date: '1992-08-02', code1: '0345', code2: '1286', code3: '0499', code4: '2003', note: '02:29:10 미확인 9초 음성 송출("00년 1월 1일, 02시 17분"). 이후 영구 차단.', anomaly: true },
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
      summary: `직접 판독 → 앞 2자리 [${a}] / 뒤 2자리 [${b}] (20일 로그의 정확한 일치 항목은 없음. 로그표에서 4자리 코드를 클릭해 보세요.)`,
    }
  }
  if (log.code1 === clean) {
    const zone = clean.startsWith('03') ? '지하 B3 구역 (비공개!)' : '지하 B2 제어실'
    return { valid: true, summary: `[1세트 / 구역·수위] ${log.date} → 위치: ${zone}, 침수 수위: ${Number(clean.slice(2))}cm` }
  }
  if (log.code2 === clean) {
    return { valid: true, summary: `[2세트 / 공기·오염] ${log.date} → 산소 농도: ${Number(clean.slice(0, 2))}%, PCB·유독가스 경고치: ${clean.slice(2)}/99` }
  }
  if (log.code3 === clean) {
    const statusMap: Record<string, string> = { '10': '대기', '40': '침수경보', '80': '위험', '99': '영구 차단' }
    return { valid: true, summary: `[3세트 / UPS·상태] ${log.date} → 배터리 잔량: ${Number(clean.slice(0, 2))}%, 상태: ${statusMap[clean.slice(2)] || clean.slice(2)}` }
  }
  return { valid: true, summary: `[4세트 / 일차·인원] ${log.date} → ${Number(clean.slice(0, 2))}일차, 감지 인원 수: ${clean.slice(2)}명` }
}

export const MORSE_SAMPLES: MorseSample[] = [
  {
    id: 'cw_0715',
    date: '1992-07-15 02:27:14',
    title: '샘플 #1 — 느린 군대식 타건 (장태식 추정)',
    style: '군 통신병식 · 약 9 WPM (딱딱하고 일정한 간격)',
    wpm: 10,
    freqHz: 680,
    morse: '-... ..--- / .- .-.. .. ...- . / .----',
    decodedText: 'B2 ALIVE 1',
    hint: '해석: "B2 / 문 / 생존 1" — 장태식이 7월 14일 밤 지하 B2에 고립된 직후 보낸 첫 생존 신호.',
    clueId: 'evt_morse_help',
  },
  {
    id: 'cw_0722',
    date: '1992-07-22 02:27:08',
    title: '샘플 #2 — 빠른 HAM식 타건 (박도현)',
    style: '아마추어 무선식 · 약 18 WPM (다급하고 빠름)',
    wpm: 17,
    freqHz: 820,
    morse: '.... .-.. ----- -.. .... -.-- / .. -. / -... ..---',
    decodedText: 'HL0DHY IN B2',
    hint: '해석: "HL0-DHY / B2 진입" — 상부 수직구가 용접 봉쇄되던 날, 이미 박도현이 아래에 있었음을 입증.',
    clueId: 'code_hl0dhy',
  },
  {
    id: 'cw_0729',
    date: '1992-07-29 02:27:31',
    title: '샘플 #3 — 목련 원부 은닉 좌표 전송',
    style: '빠른 HAM식 · 약 16 WPM (지친 흔적, 장태식 신호 소멸)',
    wpm: 15,
    freqHz: 790,
    morse: '. -....- --... / .-.. . -.. --. . .-.',
    decodedText: 'E-7 LEDGER',
    hint: '해석: "E-7 / 원부" — 령하산 격자 E-7(4번 커브 석축)과 목련 원부를 가리킴.',
    clueId: 'equip_ledger',
  },
  {
    id: 'cw_0731',
    date: '1992-07-31 02:28:44',
    title: '샘플 #4 — 끊기기 직전의 마지막 조각',
    style: '불규칙·떨리는 타건 · 약 13 WPM',
    wpm: 12,
    freqHz: 620,
    morse: '-... ...-- / -. --- - / ..- ... / ----- ...--',
    decodedText: 'B3 NOT US 03',
    hint: '해석: "문밖 아님 아래 03" — 센서 코드가 02 → 03으로 뛰었던 밤의 마지막 메시지.',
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
    name: '령하읍 우체국 옥상',
    bearing: '북서 318°',
    x: 82,
    y: 78,
    note: '영동감시 수신 기록 — 중계동보다 북서쪽에서 최대 감도.',
  },
  {
    id: 'post_dam',
    name: '령하저수지 제방 끝',
    bearing: '북 002°',
    x: 49,
    y: 86,
    note: '산악무선 수신 기록 — 저수지 정북쪽 능선.',
  },
  {
    id: 'post_rest',
    name: '국도 38호선 구 휴게소',
    bearing: '북동 042°',
    x: 19,
    y: 76,
    note: '박도현 야기 안테나 기록 — 구 임도 4번 커브 부근 교차.',
  },
]

export const TARGET_POINT = { x: 50, y: 31, grid: 'E-7', label: '상부 보수 수직구 (격자 E-7)' }

export const PHOTO_RECORDS: PhotoRecord[] = [
  {
    id: 'photo_01',
    code: 'IMG-92-01',
    title: '령하산 제3중계소 전경 (1992-07-18 새벽)',
    date: '1992-07-18',
    source: '체신부 감리관 정해강 촬영 사본',
    image: './images/relay_tower_1992.jpg',
    caption: '해발 1,100m 능선의 지상 중계동(HL-R3). 정규 방송 종료 시각인 02:17~02:30 동안 철탑 하단 배전반에서 희미한 진동이 관측됐다.',
    hiddenDetail: '건물 뒤편 옹벽 아래로 공식 도면에 없는 배수 점검구 철판이 희미하게 보인다. 장태식이 7월 14일 내려간 통로로 추정된다.',
    clueId: 'ryeongha_relay',
  },
  {
    id: 'photo_02',
    code: 'IMG-92-02',
    title: '령하저수지 제방과 유막 (1992-07-15)',
    date: '1992-07-15',
    source: '한울통신 회원(산악무선) 촬영',
    image: './images/reservoir_1992.jpg',
    caption: '7월 초 발파 공사와 집중호우 직후, 저수지 가장자리에 번진 검은 기름띠. 수질 검사에서 변압기 냉각제(PCB)가 기준치 4.8배 검출됐다.',
    hiddenDetail: '1983년 6월 비공개 사진과 동일한 유출 지점이다. 단순 공사 차량 경유가 아니다.',
    clueId: 'equip_pcb',
  },
  {
    id: 'photo_03',
    code: 'IMG-83-01',
    title: '지하 B2 제어실 유압 방화문 (1983-10)',
    date: '1983-10-25',
    source: '목련 사업 폐기보류 철거 대장 첨부',
    image: './images/bunker_door_1983.jpg',
    caption: '서류상 "완전 철거·매립"됐다고 보고된 지하 B2 제어실 입구. 실제는 유압 방화문을 닫고 외부만 막아 둔 상태였다.',
    hiddenDetail: '바닥 배관 옆의 습기 자국이 1992년 침수 시 유압 밸브 고장과 직접 연결된다.',
    clueId: 'b2_control',
  },
  {
    id: 'photo_04',
    code: 'IMG-83-02',
    title: '자동 릴 테이프 송출 랙과 CW 접점 (1983-04)',
    date: '1983-04-08',
    source: '윤서연 녹음실 기록 사진 (정해강 보관)',
    image: './images/tape_reel_1983.jpg',
    caption: 'ROM-83A 모듈과 연결된 릴-투-릴 테이프 장치. 우측 송신 랙 중간의 작은 토글 스위치가 수동 CW TEST 접점이다.',
    hiddenDetail: '벽면 선반의 테이프 케이스 중 맨 위 상자에 "B3-00 (미분류)" 라벨이 흐릿하게 보인다.',
    clueId: 'equip_rom83a',
  },
  {
    id: 'photo_05',
    code: 'IMG-92-03',
    title: '용접 봉쇄된 상부 보수 수직구 (1992-07-23)',
    date: '1992-07-23',
    source: '약초꾼 제보 필름 (박민수 복원)',
    image: './images/vent_shaft_1992.jpg',
    caption: '구 임도 4번 커브 북동쪽 숲(격자 E-7)에서 발견된 콘크리트 수직구. 7월 22일 새벽 급하게 용접한 검게 그을린 자국이 선명하다.',
    hiddenDetail: '강철 덮개 가장자리의 고장력 볼트와 그을음 — 그날 밤 안쪽에 박도현이 있었을 가능성이 높다.',
    clueId: 'equip_welding',
  },
]
