import type { EpisodeMeta } from '../types'

export const EPISODES: EpisodeMeta[] = [
  {
    id: 'ep01_ryeongha',
    code: 'CASE 01',
    title: '정파(停波) 후 13분: 1143 kHz',
    subtitle: '1992년 강원도 운암군 괴전파·난수방송 사건',
    era: '1983 / 1992 / 1999',
    location: '강원도 운암군 · 제3중계소',
    status: 'playable',
    playtime: '약 2~3시간 · 6장 + 인물 관계도',
    summary:
      '꺼져 있어야 할 산간 중계소에서 20일간 매일 새벽 02:17부터 딱 13분간 송출된 정체불명의 방송. 7년 뒤 1999년 12월, 실종된 동생을 찾던 형 박민수의 미완성 위키와 PC통신·관공서 백업이 당신에게 넘어왔다.',
    coverImage: './images/relay_tower_1992.jpg',
  },
  {
    id: 'ep02_ironstake',
    code: 'CASE 02',
    title: '열세 번째 쇠말뚝: 뽑지 말았어야 할 못',
    subtitle: '1995년 월령산 철거 사업 은폐 · 방탈출형 오컬트 미스터리',
    era: '1879 / 1938 / 1995 / 2000',
    location: '월령산 · 임시 조사실 / 창고 / 측량 막사 / 석실',
    status: 'playable',
    playtime: '방탈출 탐색 · 4개 공간 · 멀티 엔딩 4분기',
    summary:
      '1995년 광복 50주년 사업으로 뽑힌 쇠말뚝 12개. 그날 이후 시작된 저주파 진동과 압수된 양철 유물함. 방 안의 사물을 직접 만지고, 인벤토리 도구를 조합·사용해 13번째 중심 못의 진실에 접근한다.',
    coverImage: './images/ep2/room_chamber.jpg',
  },
  {
    id: 'ep03_sanatorium',
    code: 'CASE 03',
    title: '개장 하루 전 폐쇄된 국립 요양원',
    subtitle: '1997년 외환위기 직전 준공 취소 미스터리',
    era: '1996 / 1997 / 2002',
    location: '해안 폐쇄 단지 (기획 중)',
    status: 'coming_soon',
    playtime: '업데이트 예정',
    summary:
      '완공 다음 날 개장하기로 했던 대형 국립 요양원이 단 하루도 운영되지 못한 채 봉쇄됐다. 부도 공고보다 먼저 퇴직한 당직 직원들의 행적을 추적한다.',
    coverImage: './images/bunker_door_1983.jpg',
  },
  {
    id: 'ep04_submerged',
    code: 'CASE 04',
    title: '지도에서 지워진 수몰 마을',
    subtitle: '1987년 개정 지도 누락 · 보상 대장 불일치 사건',
    era: '1978 / 1987 / 2001',
    location: '미공개 내륙 수몰 지구 (기획 중)',
    status: 'coming_soon',
    playtime: '업데이트 예정',
    summary:
      '어느 해 발행된 지형도부터 조용히 삭제된 산골 마을. 공식 기록상 집단 이주가 완료됐지만, 항공사진과 보건소 역학조사표의 시점이 맞지 않는다.',
    coverImage: './images/reservoir_1992.jpg',
  },
]
