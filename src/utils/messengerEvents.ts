import type { GameSave } from '../types'

export interface MessengerNotiEvent {
  id: string
  preview: string
}

/** Pure derivation of BuddyTalk 99 notification milestones (major beats only — quiet while reading) */
export function getMessengerEvents(save: GameSave): MessengerNotiEvent[] {
  const solved = save.solvedChapters
  const visited = save.visitedApps || []
  const wiki = save.visitedWiki
  const hasSolved = solved.length > 0
  const step1 = wiki.length >= 2 || hasSolved
  const step2 = visited.includes('bbs') || visited.includes('docs') || visited.includes('community') || hasSolved

  const events: MessengerNotiEvent[] = [
    { id: 'intro', preview: '안녕하십니까. 이수진 기자입니다. 편하실 때 [운암 위키]부터 천천히 살펴보십시오.' },
  ]

  if (step1) {
    events.push({ id: 'step1', preview: '참고하실 [운암 갤러리]·[한울통신]·[문서함]을 올려 두었습니다.' })
  }
  if (step2) {
    events.push({ id: 'step2', preview: '[전파·자료실]도 바탕화면에 추가했습니다. 천천히 대조해 보십시오.' })
  }
  if (solved.includes(1)) {
    events.push({ id: 'ch2_open', preview: '제1장 검증 확인했습니다. 제2장 자료(운암저수지·목련 사업 기록)가 열렸습니다.' })
  }
  if (solved.includes(2)) {
    events.push({ id: 'ch3_open', preview: '제2장 확인했습니다. 제3장 자료와 1143 kHz 로그 추가분을 열었습니다.' })
  }
  if (solved.includes(3)) {
    events.push({ id: 'ch4_open', preview: '제3장 확인했습니다. 모스 분석기·삼각측량 지도·현장 사진 9장이 공개됐습니다.' })
  }
  if (solved.includes(4)) {
    events.push({ id: 'ch5_open', preview: '제4장 확인했습니다. 제5장 자료(지하 B3 · 윤서연 기록)가 열렸습니다.' })
  }
  if (solved.includes(5)) {
    events.push({ id: 'ch6_open', preview: '제5장 확인했습니다. 마지막 제6장 자료(1999년 12월 30일 기록)를 열었습니다.' })
  }
  if (solved.includes(6)) {
    events.push({ id: 'complete', preview: '모든 검증을 마치셨습니다. 준비되시면 [최종 보고서 전송]으로 마무리해 주십시오.' })
  }

  return events
}

