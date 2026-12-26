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
    howToUnlock: '제1~6장 완료 + 인물 관계도 7/7 완성 + 0217 봉인 2건(D-06 · 비공개 위키)을 모두 해제한 상태로 엔딩을 확인하세요.',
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
    code: 'SEAL 0217',
    group: 'mastery',
    masteryKey: 'ciphersUnlocked',
    label: '0217 봉인 해제',
    title: '봉인 열람자',
    image: './images/badges/cipher.jpg',
    howToUnlock: '문서함 [D-06 정산서]와 위키 [비공개 기록]의 암호(0217)를 모두 해제하세요.',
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

export const BADGES_BY_EPISODE: Record<string, BadgeDef[]> = {
  ep01_ryeongha: EP01_BADGES,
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
