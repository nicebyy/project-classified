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
    id: 'ep03_exorcism',
    code: 'CASE 03',
    title: '해원(解冤): 열세 번째 제령',
    subtitle: 'CASE 02 히든 결말 후속 · 3D 입체 음향 & 무속 제령 의식',
    era: '1879 / 1995 / 2000.03.06 02:17',
    location: '폐 산신각 · 은신처 · 굴혈 전실 · 제령 석실',
    status: 'playable',
    playtime: '제령 의식 · 3D 연출(노 점프스퀘어) · 4분기 엔딩',
    summary:
      '뽑혀버린 13번째 못 이후 새벽 02:17, 월령산 밖으로 한기와 원혼이 새어 나왔다. 「월령 무속·제례 편람」을 익히고 제령구를 제작해 12인의 산역 인부와 지워진 어린 만신 「설이」를 해원하라.',
    coverImage: './images/ep3/room_shrine.jpg',
  },
]
