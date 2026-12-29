import type { EndingTier, EpisodeAchievements } from '../types'

export type MasteryKey = 'relationsComplete' | 'ciphersUnlocked' | 'allMorseDecoded' | 'triangulationDone'

export interface BadgeDef {
  id: string
  code: string
  group: 'ending' | 'mastery'
  tier?: EndingTier
  masteryKey?: MasteryKey
  label: string
  title: string
  image: string
  howToUnlock: string
  unlockedDesc: string
}

export const EP01_BADGES: BadgeDef[] = [
  // ── Ending Badges (3) ──
  {
    id: 'end_normal',
    code: 'NORMAL',
    group: 'ending',
    tier: 'normal',
    label: '보통 엔딩',
    title: '종결된 사건',
    image: './images/badges/normal_ending.jpg',
    howToUnlock: '조사 보고서 제1~6장을 모두 완료하고 최종 보고서를 전송하면 해금됩니다.',
    unlockedDesc: '공식 기록과 1992년의 진실은 닫힌 서류철 속에 봉인되었다.',
  },
  {
    id: 'end_true',
    code: 'TRUE',
    group: 'ending',
    tier: 'true',
    label: '트루 엔딩',
    title: '기록은 남는다',
    image: './images/badges/true_ending.jpg',
    howToUnlock: '제1~6장 완료 + 인물 관계도 7/7 완성 + 암호 봉인 2건(D-06 · 비공개 위키)을 모두 해제한 상태로 엔딩을 확인하세요.',
    unlockedDesc: '누군가 지우려 해도, 한 번 기록된 진실은 다음 수신자를 기다린다.',
  },
  {
    id: 'end_hidden',
    code: 'HIDDEN',
    group: 'ending',
    tier: 'hidden',
    label: '히든 엔딩',
    title: '제3예비망 응답',
    image: './images/badges/hidden_ending.jpg',
    howToUnlock: '트루 엔딩 조건 + CW 모스 부호 4건 전량 해독 + 삼각측량 지도(E-7) 완료 후 엔딩을 확인하세요.',
    unlockedDesc: '2000년 1월 1일 02:17, 꺼져 있어야 할 제3예비망이 응답했다.',
  },

  // ── Mastery Badges (4) ──
  {
    id: 'mas_relations',
    code: 'DOSSIER',
    group: 'mastery',
    masteryKey: 'relationsComplete',
    label: '인물 관계도 7/7',
    title: '사건의 실타래',
    image: './images/badges/relations.jpg',
    howToUnlock: '[조사 보고서 > 인물 관계도]에서 7명의 인물 관계를 모두 정확히 연결하세요.',
    unlockedDesc: '1983년과 1992년을 가로지른 모든 인물의 고리가 하나로 이어졌다.',
  },
  {
    id: 'mas_cipher',
    code: 'SEALED',
    group: 'mastery',
    masteryKey: 'ciphersUnlocked',
    label: '이중 봉인 해제',
    title: '봉인 열람자',
    image: './images/badges/cipher.jpg',
    howToUnlock: '문서함 [D-06 정산서]와 위키 [비공개 목련 폴더]의 암호를 모두 해제하세요.',
    unlockedDesc: '폐기보류 문서와 삭제된 디렉터리의 이중 봉인이 모두 풀렸다.',
  },
  {
    id: 'mas_morse',
    code: 'CW MORSE',
    group: 'mastery',
    masteryKey: 'allMorseDecoded',
    label: 'CW 모스 전량 해독',
    title: '밤의 수신병',
    image: './images/badges/morse.jpg',
    howToUnlock: '[전파·자료실 > CW 모스 분석기]의 샘플 4건을 모두 해독하세요.',
    unlockedDesc: '새벽 잡음 속에 숨은 네 번의 수동 신호를 빠짐없이 읽어냈다.',
  },
  {
    id: 'mas_triangulation',
    code: 'GRID E-7',
    group: 'mastery',
    masteryKey: 'triangulationDone',
    label: '삼각측량 교차 (E-7)',
    title: 'E-7 추적자',
    image: './images/badges/triangulation.jpg',
    howToUnlock: '[전파·자료실 > 삼각측량 지도]에서 세 지점을 모두 눌러 교차 칸(E-7)을 확정하세요.',
    unlockedDesc: '세 방향의 수신선이 숲속 상부 보수 수직구 한 점으로 모였다.',
  },
]

export const EP02_BADGES: BadgeDef[] = [
  {
    id: 'ep2_end_normal',
    code: 'NORMAL',
    group: 'ending',
    tier: 'normal',
    label: '보통 엔딩',
    title: '철거 완료',
    image: './images/ep2/room_storage.jpg',
    howToUnlock: '유물함을 열지 않은 채 노트북 [조사 보고서]에서 기본 보고서를 전송하세요.',
    unlockedDesc: '단순 측량점 오해로 종결된 보고서. 그리고 2000년 가을, 산이 무너졌다.',
  },
  {
    id: 'ep2_end_true',
    code: 'TRUE',
    group: 'ending',
    tier: 'true',
    label: '트루 엔딩',
    title: '열세 번째 증언',
    image: './images/ep2/room_office.jpg',
    howToUnlock: '밀폐 유물함을 개방하고 13번 석실 또는 보고서에서 [진실 폭로 · 좌표 기밀 보류]를 선택하세요.',
    unlockedDesc: '진실은 폭로되었고, 마지막 13번째 좌표는 영구 기밀 속에 봉인되었다.',
  },
  {
    id: 'ep2_end_hidden',
    code: 'HIDDEN',
    group: 'ending',
    tier: 'hidden',
    label: '히든 엔딩',
    title: '재봉인 / 뽑힌 못',
    image: './images/ep2/room_chamber.jpg',
    howToUnlock: '13번 봉인 석실 제단에서 [재봉인] 또는 [13번째 못 뽑기] 중 하나를 선택하세요.',
    unlockedDesc: '오영택의 부적으로 누르거나, 혹은 02시 17분의 어둠을 열어버렸다.',
  },
  {
    id: 'ep2_mas_rubbing',
    code: 'RUBBING',
    group: 'mastery',
    masteryKey: 'relationsComplete',
    label: '완전 탁본',
    title: '녹 아래의 각인',
    image: './images/ep2/stake_closeup.jpg',
    howToUnlock: '현장 창고 작업대에서 철솔·아세톤·탁본 도구를 써서 12번 쇠말뚝 탁본을 완성하세요.',
    unlockedDesc: '封 · 壓 · 十三之一 — 1938년 재봉인의 증거를 손끝으로 드러냈다.',
  },
  {
    id: 'ep2_mas_map',
    code: 'OVERLAY',
    group: 'mastery',
    masteryKey: 'triangulationDone',
    label: '완벽한 지도 중첩',
    title: '13번째 좌표',
    image: './images/ep2/room_survey.jpg',
    howToUnlock: '임시 조사실 게시판에서 1938 측량 원도와 1995 투명지도를 정확히 정렬하세요.',
    unlockedDesc: '열두 개의 빈 구멍이 그리는 원의 한가운데를 찾아냈다.',
  },
  {
    id: 'ep2_mas_uv',
    code: 'UV SCAN',
    group: 'mastery',
    masteryKey: 'allMorseDecoded',
    label: '적색 잉크 판독',
    title: '자외선 추적자',
    image: './images/badges/cipher.jpg',
    howToUnlock: 'UV 손전등으로 사토 겐지의 1938년 기록철 숨은 메모를 판독하세요.',
    unlockedDesc: '끊는 못이 아니라 누르는 못이다 — 숨겨진 경고를 읽어냈다.',
  },
  {
    id: 'ep2_mas_box',
    code: 'RELIC BOX',
    group: 'mastery',
    masteryKey: 'ciphersUnlocked',
    label: '밀폐 유물함 개방',
    title: '봉인 해제자',
    image: './images/ep2/relic_box.jpg',
    howToUnlock: '테이프·걸쇠·12지 다이얼·황동 열쇠를 차례로 풀어 1995년 밀폐 유물함을 여세요.',
    unlockedDesc: '5년간 봉인되어 있던 양철 상자의 이중 바닥을 열었다.',
  },
]

export const BADGES_BY_EPISODE: Record<string, BadgeDef[]> = {
  ep01_ryeongha: EP01_BADGES,
  ep02_ironstake: EP02_BADGES,
}

export function isBadgeUnlocked(badge: BadgeDef, ach: EpisodeAchievements): boolean {
  if (badge.group === 'ending' && badge.tier) {
    return ach.unlockedEndings.includes(badge.tier)
  }
  if (badge.group === 'mastery' && badge.masteryKey) {
    return Boolean(ach[badge.masteryKey])
  }
  return false
}
