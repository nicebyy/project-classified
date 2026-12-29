import type { Ep3EndingId, Ep3ItemDef, Ep3RoomDef, Ep3RoomId, Ep3Save } from './types'

export const EP3_STORAGE_KEY = 'classified_ep3_save_v1'

export const EP3_ROOMS: Record<Ep3RoomId, Ep3RoomDef> = {
  shrine: {
    id: 'shrine',
    name: '폐 산신각 (사당 터)',
    subtitle: '월령산 서쪽 능선 · 1995년 중단된 굿판',
    eraTag: '2000.03.06 · 02:24',
    image: './images/ep3/room_shrine.jpg',
    surface: 'wood',
    ambience: 'shrine',
    mood: 'warm',
    hotspots: [
      { id: 'shrine_banners', label: '오방 천 깃발 & 편람', x: 9, y: 26, w: 18, h: 30, polygon: '9.0,26.0 26.5,31.5 26.0,55.5 9.0,53.5', verb: '조사' },
      { id: 'shrine_chest', label: '낡은 목함(제령 상자)', x: 13, y: 64, w: 13, h: 16, polygon: '12.6,65.2 25.0,63.8 25.5,76.5 13.0,79.8', verb: '확인' },
      { id: 'shrine_altar', label: '목조 제사상', x: 30, y: 53, w: 40, h: 28, polygon: '30.2,52.5 69.8,52.5 69.8,80.5 30.2,80.5', verb: '진설' },
      { id: 'shrine_candles', label: '4방위 놋쇠 촛대', x: 33, y: 36, w: 35, h: 16, polygon: '32.5,35.5 67.5,35.5 67.5,51.5 32.5,51.5', verb: '점화' },
      { id: 'door_to_hideout', label: '열린 격자문 (은신처)', x: 76, y: 15, w: 16, h: 70, polygon: '76.0,19.0 91.5,14.5 91.5,84.5 76.0,80.0', verb: '이동' },
    ],
  },
  hideout: {
    id: 'hideout',
    name: '구본석의 은신처',
    subtitle: '폐 헛간 · 제령 준비실 & 단말기',
    eraTag: '2000.03.06 · 02:38',
    image: './images/ep3/room_hideout.jpg',
    surface: 'dirt',
    ambience: 'hideout',
    mood: 'warm',
    hotspots: [
      { id: 'obang_wall', label: '좌측 벽 · 오방 부적 판', x: 2, y: 17, w: 21, h: 31, polygon: '2.0,17.0 22.8,24.5 22.8,47.5 2.0,45.5', verb: '배열' },
      { id: 'cassette_deck', label: '구본석 카세트 녹음기', x: 31, y: 59, w: 11, h: 12, polygon: '30.6,59.5 40.6,58.8 41.2,69.5 30.8,70.2', verb: '재생' },
      { id: 'craft_bench', label: '중앙 작업대 · 제령구 제작', x: 41, y: 53, w: 11, h: 14, polygon: '41.5,52.5 50.8,52.5 52.0,66.0 41.0,66.0', verb: '제작' },
      { id: 'hideout_laptop', label: '1999 노트북 (이수진·명단)', x: 52, y: 43, w: 14, h: 20, polygon: '51.8,43.0 64.6,43.0 65.2,63.0 51.4,63.0', verb: '접속' },
      { id: 'tablets_shelf', label: '우측 선반 · 12인 위패', x: 76, y: 14, w: 21, h: 72, polygon: '75.5,19.0 96.5,14.0 96.5,86.0 75.5,80.0', verb: '대조' },
    ],
  },
  vestibule: {
    id: 'vestibule',
    name: '1879 굴혈 전실',
    subtitle: '지하 석실 대기 통로 · 한기 유출 지점',
    eraTag: '1879 / 2000 · 냉기',
    image: './images/ep3/room_vestibule.jpg',
    surface: 'stone',
    ambience: 'vestibule',
    mood: 'dread',
    hotspots: [
      {
        id: 'vestibule_inscription',
        label: '벽면 음각 (지워진 이름 흔적)',
        x: 11,
        y: 28,
        w: 17,
        h: 44,
        polygon: '10.5,28.0 27.5,30.0 27.5,68.0 10.5,72.0',
        verb: '읽기',
        zoomInspect: {
          title: '석벽 음각 흔적',
          caption: '축축한 이끼 아래 끌로 긁어 남긴 희미한 기록: “……눈(雪) 설, 아이 이(伊).” 지워진 열세 번째 이름의 흔적은 [설이]다.',
        },
      },
      { id: 'vestibule_threshold', label: '석실 문턱 (결계 확인)', x: 43, y: 32, w: 14, h: 36, polygon: '43.0,32.0 56.5,32.0 56.5,68.0 43.0,68.0', verb: '입장' },
    ],
  },
  sanctum: {
    id: 'sanctum',
    name: '열세 번째 석실 (제단)',
    subtitle: '1879년 생매장 · 최후의 제령 의식',
    eraTag: '02:17 이후 · 봉인 개방',
    image: './images/ep2/room_chamber.jpg',
    surface: 'stone',
    ambience: 'sanctum',
    mood: 'sacred',
    hotspots: [
      { id: 'sanctum_ritual', label: '제단 & 뽑힌 13번째 못', x: 37, y: 22, w: 26, h: 56, polygon: '44,18 56,18 63,32 63,76 37,76 37,32', verb: '제령 의식' },
    ],
  },
}

export const EP3_ITEMS: Record<string, Ep3ItemDef> = {
  manual_book: {
    id: 'manual_book',
    name: '월령 무속·제례 편람',
    icon: '📖',
    shortDesc: '무속을 처음 접하는 이를 위한 그림 해설 책자 (클릭해 열기)',
    inspectTitle: '월령 무속·제례 편람 (해설서)',
    inspectBody: '오방색 방위표, 제사상 진설법, 촛불 점화 순서, 신령 방울 삼타(三打) 박자, 소금·팥·청수의 의미가 쉽게 정리되어 있다.',
    isManual: true,
  },
  clean_water: {
    id: 'clean_water',
    name: '청수(맑은 약수)',
    icon: '🫗',
    shortDesc: '제사상 중앙 북쪽(위)에 올리는 정화수',
    inspectTitle: '맑은 청수 한 그릇',
    inspectBody: '부정을 씻고 혼령이 맑게 돌아갈 길을 여는 물. 제사상 진설에서 북(위) 자리에 놓는다.',
  },
  coarse_salt: {
    id: 'coarse_salt',
    name: '굵은 소금',
    icon: '🧂',
    shortDesc: '나쁜 기운을 막고 원형 결계를 그리는 천일염',
    inspectTitle: '정화용 굵은 소금',
    inspectBody: '제사상 서(왼) 자리에 올리며, 제령 의식 때는 제단 둘레에 둥근 결계선을 그릴 때 쓴다.',
  },
  red_beans: {
    id: 'red_beans',
    name: '붉은 팥',
    icon: '🫘',
    shortDesc: '양기(붉은 색)로 한기와 잡귀를 물리는 곡물',
    inspectTitle: '햇붉은 팥 주머니',
    inspectBody: '동짓날 팥죽과 같은 원리로 어둠의 기운을 쫓는다. 제사상 남(아래) 자리에 놓는다.',
  },
  white_rice: {
    id: 'white_rice',
    name: '백미(흰 쌀)',
    icon: '🍚',
    shortDesc: '혼령의 굶주림을 달래는 제물 쌀',
    inspectTitle: '정결한 흰 쌀',
    inspectBody: '억울하게 갇힌 이들의 노고를 위로하는 공양물. 제사상 동(오른) 자리에 놓는다.',
  },
  incense: {
    id: 'incense',
    name: '향 묶음',
    icon: '🪔',
    shortDesc: '길을 밝히고 하늘과 땅을 잇는 3개들이 향',
    inspectTitle: '송진·백단 향 묶음',
    inspectBody: '제령 시 향로에 세 개를 피워 연기를 올리면, 흩어진 원혼들이 냄새를 따라 제단으로 모인다.',
  },
  broken_bell: {
    id: 'broken_bell',
    name: '깨진 무령(방울)',
    icon: '🔕',
    shortDesc: '고리와 끈이 빠져 소리가 나지 않는 구형 방울',
    inspectTitle: '구본석의 깨진 무령',
    inspectBody: '제사상 의식을 마치고 목함에서 얻은 무속 방울. 황동 고리와 붉은 매듭 끈을 이어야 맑은 소리가 난다.',
  },
  brass_ring: {
    id: 'brass_ring',
    name: '황동 고리',
    icon: '⭕',
    shortDesc: '무령(방울) 손잡이에 끼울 수 있는 고리',
    inspectTitle: '놋쇠 방울 고리',
    inspectBody: '은신처 작업대에서 발견한 부품. 깨진 무령 수리에 필요하다.',
  },
  red_cord: {
    id: 'red_cord',
    name: '붉은 매듭 끈',
    icon: '🧵',
    shortDesc: '신령 방울을 묶는 전통 붉은 명주끈',
    inspectTitle: '오색 중 적색 명주끈',
    inspectBody: '맑은 소리가 흔들리지 않도록 방울과 고리를 단단히 묶는 데 쓰인다.',
  },
  spirit_bell: {
    id: 'spirit_bell',
    name: '수리된 신령 방울',
    icon: '🔔',
    shortDesc: '맑은 금속음이 울리는 제령용 무령(三打)',
    inspectTitle: '신령 방울 (수리 완료)',
    inspectBody: '흔들면 길고 맑은 소리가 양쪽 귀를 울린다. 12인의 원혼을 호명할 때 3번(삼타)씩 울려 길을 연다.',
  },
  pure_hanji: {
    id: 'pure_hanji',
    name: '맑은 한지 5장',
    icon: '📄',
    shortDesc: '오방 제령 부적을 그릴 깨끗한 닥종이',
    inspectTitle: '부적용 한지 5매',
    inspectBody: '경면주사(붉은 인주)와 합쳐 오방(청·적·황·백·흑) 제령 부적을 만들 수 있다.',
  },
  cinnabar_ink: {
    id: 'cinnabar_ink',
    name: '경면주사(붉은 인주)',
    icon: '🖌',
    shortDesc: '예로부터 부적 글씨에 쓰던 붉은 안료',
    inspectTitle: '경면주사 사발',
    inspectBody: '일반 먹이나 볼펜 대신 붉은 주사로 그려야 부적의 효력이 선다고 전해진다.',
  },
  obang_talismans: {
    id: 'obang_talismans',
    name: '오방 제령 부적 (5장)',
    icon: '🧧',
    shortDesc: '청·적·황·백·흑 다섯 방위를 여는 완성 부적',
    inspectTitle: '오방 해원 부적 5매 세트',
    inspectBody: '동(청) · 남(적) · 중앙(황) · 서(백) · 북(흑)에 맞춰 붙이면 석실의 혼란한 기운을 바로잡는다.',
  },
  cassette_tape: {
    id: 'cassette_tape',
    name: '1995년 굿 녹음 테이프',
    icon: '📼',
    shortDesc: '구본석이 산신각에서 녹음한 미완의 육성 기록',
    inspectTitle: 'TDK 60분 카세트 (라벨: 95.08.16)',
    inspectBody: '끝자락 잡음 속에 13번째 어린 만신의 이름과 02:17의 기묘한 전파 간섭이 함께 녹음돼 있다.',
  },
  purify_pouch: {
    id: 'purify_pouch',
    name: '정화 주머니',
    icon: '🧿',
    shortDesc: '소금과 팥을 합쳐 부정을 가라앉히는 호신 주머니',
    inspectTitle: '소금·팥 정화 주머니',
    inspectBody: '굴혈 전실의 한기와 귀기(부정) 상승을 크게 완화해 준다.',
  },
}

/** Illustrated Shamanic Field Manual pages so non-expert players understand everything smoothly */
export const EP3_MANUAL_PAGES = [
  {
    title: '제1장 · 왜 ‘제령(해원)’이 필요한가',
    tag: '기초 개념',
    summary: '쇠말뚝은 누를(壓) 뿐, 풀어서 보내지(解) 못합니다.',
    diagram: [
      '壓 (압) : 쇠로 억눌러 가둠 → 언젠가 틈이 벌어짐',
      '淨 (정) : 소금·청수·향으로 탁한 기운을 씻어냄',
      '解 (해) : 잊힌 이름을 불러 원한을 풀고 길을 열어줌',
    ],
    body:
      '월령산 석실의 12개 외곽 못이 1995년에 뽑히고, 마지막 13번째 못마저 풀리며 1879년에 갇힌 이들의 한기가 새어 나왔습니다. 이제 무턱대고 다시 눌러서는 안 되며, 차근차근 정화하고 이름을 불러 돌려보내야 합니다.',
  },
  {
    title: '제2장 · 제사상 진설법 & 촛불 순서',
    tag: '산신각 퍼즐 해설',
    summary: '자연의 방위에 맞춰 네 가지 공양물을 올리세요.',
    diagram: [
      '       [ 북 · 위 ]  🫗 청수(물)',
      '[ 서 · 왼 ] 🧂 소금    [ 동 · 오른 ] 🍚 쌀',
      '       [ 남 · 아래 ] 🫘 붉은 팥',
    ],
    body:
      '• 북(위): 맑은 청수로 길을 엽니다.\n• 서(왼): 굵은 소금으로 부정을 막습니다.\n• 동(오른): 흰 쌀로 굶주림을 달랩니다.\n• 남(아래): 붉은 팥(양기)으로 한기를 쫓습니다.\n\n※ 촛불 점화 순서 (음 → 양): 【 북(위) → 서(왼) → 남(아래) → 동(오른) 】 차례대로 불을 붙이십시오.',
  },
  {
    title: '제3장 · 오방색(五方色) 부적 방위표',
    tag: '은신처 & 석실 해설',
    summary: '다섯 가지 색이 각각 동·남·중·서·북을 지킵니다.',
    diagram: [
      '동(東) = 청색 (푸른 깃발 / 나무)',
      '남(南) = 적색 (붉은 깃발 / 불)',
      '중앙(中) = 황색 (노란 깃발 / 흙)',
      '서(西) = 백색 (흰 깃발 / 쇠)',
      '북(北) = 흑색 (검은 깃발 / 물)',
    ],
    body:
      '옛 굿판에서는 다섯 색의 천(오방기)이나 부적을 올바른 방위에 놓아 세상의 균형을 맞춥니다. 구본석의 은신처 벽면이나 제령 석실 결계에서 헷갈릴 때는 항상 【 동-청 · 남-적 · 중-황 · 서-백 · 북-흑 】을 기억하세요.',
  },
  {
    title: '제4장 · 신령 방울(무령) 삼타 & 제령 순서',
    tag: '석실 의식 해설',
    summary: '소금으로 닫고, 부적으로 세우고, 방울 세 번으로 부릅니다.',
    diagram: [
      '1단계 · 결계 정화 : 소금 원형 그리기 → 오방 부적 5장 → 향 3개 점화',
      '2단계 · 12인 호명 : 진짜 12명 위패 확인 → 방울 3번(三打) 울리기',
      '3단계 · 13번째 이름 : 지워진 어린 만신의 진짜 이름을 불러 보내기',
    ],
    body:
      '무속에서 방울을 세 번(삼타: 짤랑-짤랑-짤랑) 울리는 것은 “닫힌 문을 열고 내 말을 들으소서”라는 정중한 신호입니다. 준비 없이 13번째 못만 건드리면 부정(귀기)을 타게 되니 반드시 모든 단계를 거친 뒤 호명하십시오.',
  },
]

/** 12 Authentic 1879 buried workers vs fabricated names inserted by county records */
export const EP3_ROSTER_REAL_12 = [
  '김덕삼', '박춘보', '이만수', '최영칠',
  '정봉기', '한기석', '오성달', '송말복',
  '윤칠성', '조학배', '장돌쇠', '백순길',
]

export const EP3_ROSTER_FAKES = ['한재철', '구본석', '사토겐지']

export const EP3_INTRO_SLIDES = [
  {
    date: '2000-03-06 · 02:17 AM',
    kicker: 'CASE 03 · PROLOGUE 1/3',
    title: '뽑혀버린 열세 번째 못, 그리고 열린 틈',
    body: '13번째 쇠말뚝의 쐐기가 풀린 그날 새벽 02시 17분. 월령산 전역의 나침반이 멈추고, 1879년 화강암 아래 생매장됐던 열두 명의 산역 인부와 이름 없는 어린 만신의 한기(寒氣)가 산 밖으로 새어 나오기 시작했다.',
    image: './images/ep2/room_chamber.jpg',
    quote: '“이제, 열렸습니까.” — 02:17 현장 녹음 파일 끝자락',
  },
  {
    date: '1995년 8월 · 중단된 굿판',
    kicker: 'CASE 03 · PROLOGUE 2/3',
    title: '철거 반장 구본석이 남긴 마지막 준비',
    body: '“쇠는 누를 뿐(壓), 풀어서 보내지(解) 못한다.” 구본석 반장은 실종 직전 폐 산신각과 은신처에 굿 도구, 오방 부적 재료, 카세트 테이프, 그리고 일반인을 위한 「월령 무속·제례 편람」을 남겨두었다.',
    image: './images/ep3/room_shrine.jpg',
    quote: '※ 본 에피소드에는 갑작스러운 점프스퀘어가 없으며, 3D 입체 음향과 분위기로 긴장을 연출합니다.',
  },
  {
    date: '2000-03-06 · 02:24 AM',
    kicker: 'CASE 03 · PROLOGUE 3/3',
    title: '해원(解冤): 열세 번째 제령',
    body: '편람을 읽고 제사상과 촛불을 바로 세워 무령(방울)을 되찾아라. 은신처에서 12명의 진짜 이름을 가려내고, 지워졌던 13번째 만신의 이름을 찾아 석실의 결계 안에서 모두 편안히 돌려보내야 한다.',
    image: './images/ep3/room_vestibule.jpg',
    quote: '[목표] 제령구 완성 · 12인 호명 · 13번째 이름 해원',
  },
]

export const EP3_MESSENGER_EVENTS = [
  {
    id: 'm1',
    time: '02:24',
    text: '조사님, 방금 산 아래 기상청 전산이 먹통이 됐습니다. 02시 17분 이후로 월령산 기온이 6도나 떨어졌어요. 우선 산신각 왼쪽 벽의 [월령 무속·제례 편람]부터 챙겨 읽어보십시오.',
    cond: () => true,
  },
  {
    id: 'm2',
    time: '02:32',
    text: '제사상 진설과 촛불 점화를 마치셨군요! 깨진 무령(방울)과 카세트 테이프는 옆 격자문 너머 구본석의 은신처에서 수리·재생할 수 있습니다.',
    cond: (s: Ep3Save) => s.flags.chestLooted,
  },
  {
    id: 'm3',
    time: '02:41',
    text: '카세트 녹음 끝부분을 들으셨습니까…? 1879년 생매장된 13번째 어린 만신의 이름이 도려내졌지만, 테이프 끝자락에서 「설… 설이…」라고 부르는 소리가 들립니다. 그리고 아주 희미하게 1143 kHz 차임벨 잡음까지 섞여 있네요.',
    cond: (s: Ep3Save) => s.flags.cassetteListened,
  },
  {
    id: 'm4',
    time: '02:49',
    text: '12인 위패 대조와 오방 부적·신령 방울 준비가 끝나갑니다. 굴혈 전실의 한기가 강해졌으니 꼭 [정화 주머니]를 만들고 들어가십시오.',
    cond: (s: Ep3Save) => s.flags.obangSolved || s.flags.tabletsSolved,
  },
  {
    id: 'm5',
    time: '02:56',
    text: '제단 앞까지 오셨군요. 소금 결계를 둥글게 닫고, 오방 부적 5장과 향 3개를 올린 뒤 방울을 울려 12분을 먼저 보내십시오. 마지막에… 설이의 이름을 꼭 잊지 마십시오.',
    cond: (s: Ep3Save) => s.visitedRooms.includes('sanctum'),
  },
]

export const EP3_ENDINGS: Record<
  Ep3EndingId,
  {
    tier: string
    color: string
    title: string
    subtitle: string
    date: string
    body: string[]
    epilogue: string
  }
> = {
  true_exorcism: {
    tier: 'TRUE EXORCISM ENDING',
    color: '#fbbf24',
    title: '해원(解冤): 설이의 이름',
    subtitle: '열세 번째 이름이 불리던 밤, 산이 잠들었다',
    date: '2000-03-06 · 05:14 새벽',
    body: [
      '소금 결계 안에서 다섯 방위의 부적이 고요히 빛나고, 맑은 신령 방울 소리가 세 번 석실을 울렸다. 열두 명의 산역 인부가 차례로 떠나간 뒤, 당신은 지워졌던 열세 번째 어린 만신의 이름을 나지막이 불렀다 — “설이.”',
      '무거운 쇠말뚝이 붉은 녹을 훌훌 털어내고, 거짓말처럼 부드러운 흙과 재가 되어 주저앉았다. 121년 동안 월령산을 짓누르던 한기와 저주파 진동이 거짓말처럼 멎었다.',
    ],
    epilogue:
      '새벽 안개가 걷히며 동쪽 능선에서 첫 빛이 내려왔다. 나침반 바늘이 정북(0.0°)에 고요히 멈췄고, 주머니 속 신령 방울이 바람 한 점 없이 아주 맑게 한 번 울렸다. “이제, 추위가 멎었습니다.”',
  },
  hidden_echo: {
    tier: 'HIDDEN CROSSOVER ENDING',
    color: '#c084fc',
    title: '열린 문 너머의 인사',
    subtitle: '1143 kHz와 월령산이 겹친 새벽 02:17',
    date: '2000-03-06 · 05:17 AM',
    body: [
      '모든 편람을 완독하고, 카세트 끝자락의 1143 kHz 간섭음까지 확인한 채 설이의 이름을 불러 완벽한 해원을 마쳤다.',
      '그 순간 석실의 천장에서 4음의 낮은 차임벨이 아주 짧게 울렸다가 맑은 종소리로 흩어졌다. 강원도 운암산과 월령산, 두 지워진 기록을 지키던 주파수가 비로소 평온하게 닫힌 것이다.',
    ],
    epilogue:
      '이수진 기자의 노트북 버디톡 창에 마지막 로그 한 줄이 찍혔다. [2000-03-06 05:17] “수신 종료. 기록해주셔서 감사합니다.” — project-classified 아카이브 시즌 1 완결.',
  },
  normal_incomplete: {
    tier: 'NORMAL ENDING',
    color: '#94a3b8',
    title: '미완의 굿판',
    subtitle: '이름을 다 부르지 못한 채 다시 닫은 문',
    date: '2000-03-06 · 04:08 AM',
    body: [
      '당신은 완전한 해원 의식을 끝내지 못하고 오영택의 방식대로 붉은 부적을 덧대어 석실 입구를 다시 봉인했다.',
      '산의 진동은 0.2 수준으로 잦아들었지만, 쇠로 억누른 자리엔 여전히 시린 한기가 고여 있었다.',
    ],
    epilogue:
      '언젠가 또 다른 이가 그 봉인을 건드리는 날, 열세 번째 만신은 다시 같은 질문을 건넬 것이다.',
  },
  bad_impure: {
    tier: 'BAD ENDING',
    color: '#f87171',
    title: '부정(不淨) 탄 조사자',
    subtitle: '준비 없는 강행 — 안개 속에 남은 발자국',
    date: '2000-03-06 · 02:17 AM',
    body: [
      '결계와 정화, 방울과 부적의 순서를 건너뛴 채 억지로 제단에 다가선 순간, 귓가의 바람 소리가 조용히 잦아들고 시야가 느릿하게 검게 가라앉았다.',
      '폭력적이거나 갑작스러운 소리는 없었다. 다만 깊고 시린 정적만이 당신의 호흡을 덮었을 뿐이다.',
    ],
    epilogue:
      '이튿날 아침 이수진 기자가 산신각으로 올라왔을 때, 조사실 노트북에는 시각만 찍힌 빈 파일 하나가 남아 있었다 — [2000-03-06 02:17].',
  },
}

export function createFreshEp3Save(started = true): Ep3Save {
  return {
    episodeId: 'ep03_exorcism',
    started,
    introSeen: false,
    currentRoom: 'shrine',
    visitedRooms: ['shrine'],
    inventory: [],
    obtainedItems: [],
    impurity: 12,
    flags: {
      manualTaken: false,
      manualPagesRead: [],
      shrineMaterialsTaken: false,
      altarSetupDone: false,
      candlesDone: false,
      chestLooted: false,
      hideoutMaterialsTaken: false,
      cassetteListened: false,
      cassetteCrossoverHeard: false,
      obangSolved: false,
      tabletsSolved: false,
      bellRepaired: false,
      talismansCrafted: false,
      pouchCrafted: false,
      vestibuleEntered: false,
      sanctumUnlocked: false,
      saltCirclePct: 0,
      ritualTalismansPlaced: [],
      ritualIncenseLit: 0,
      ritualCallsDone: 0,
      ritualBellRung: 0,
    },
    seenMsgIds: [],
    notepadText: '',
    endingId: null,
    endingSeen: false,
  }
}
