import { STARTER_CLUE_IDS } from '../data/clues'
import type { GameSave } from '../types'

export interface MessengerNotiEvent {
  id: string
  preview: string
}

/** Pure derivation of BuddyTalk 99 notification milestones from current save state */
export function getMessengerEvents(save: GameSave): MessengerNotiEvent[] {
  const solved = save.solvedChapters
  const visited = save.visitedApps || []
  const wiki = save.visitedWiki
  const docs = save.readDocs
  const bbs = save.readBbs
  const comm = save.readCommunity || []
  const extraClue = save.collectedClues.filter((id) => !STARTER_CLUE_IDS.includes(id)).length > 0
  const hasSolved = solved.length > 0

  const step1 = extraClue || hasSolved
  const step2 = visited.includes('bbs') || visited.includes('docs') || hasSolved
  const step3 = visited.includes('media') || hasSolved

  const events: MessengerNotiEvent[] = [
    { id: 'intro', preview: '안녕하십니까. 이수진 기자입니다. 먼저 [운암 위키]부터 확인해 보시겠습니까?' },
  ]

  if (step1) {
    events.push({ id: 'step1', preview: '단서 확인했습니다. [운암 갤러리]·[한울통신]·[문서함]을 추가했습니다.' })
  }
  if (step1 && (wiki.includes('incident_1143') || solved.includes(1))) {
    events.push({ id: 'ch1_s1', preview: '다음으로 [위키: 시작 벨소리 비교표]를 비교해 보시겠습니까?' })
  }
  if (step2) {
    events.push({ id: 'step2', preview: '[전파·자료실]도 바탕화면에 올려 두었습니다.' })
  }
  if (step3) {
    events.push({ id: 'step3', preview: '기본 도구는 다 모였습니다. 막히면 언제든 힌트를 요청해 주십시오.' })
  }
  if (step1 && (wiki.includes('chime_comparison') || solved.includes(1))) {
    events.push({ id: 'ch1_s2', preview: '4음 차임벨 분석이 끝났다면 [갤러리: 차임벨 분석글]도 확인해 보십시오.' })
  }
  if (step1 && (comm.includes('cm_04') || solved.includes(1))) {
    events.push({ id: 'ch1_s3', preview: '이제 [한울통신 #1~#2] 청취 기록을 맞춰 보시겠습니다.' })
  }
  if (step1 && (bbs.includes('bbs_01') || solved.includes(1))) {
    events.push({ id: 'ch1_s4', preview: '제1장 마지막 자료 [문서함: 공식 조사 요약]과 대조해 보십시오.' })
  }
  if ((docs.includes('doc_01') || false) && !solved.includes(1)) {
    events.push({ id: 'ch1_done', preview: '제1장 자료를 모두 보셨습니다. [조사 보고서] 제1장을 검증해 주십시오.' })
  }

  // Chapter 2
  if (solved.includes(1)) {
    events.push({ id: 'ch2_open', preview: '제1장 완료! 새로 열린 [문서함: D-03 수질 검사표]부터 살펴보시겠습니까?' })
    if (docs.includes('doc_03') || solved.includes(2)) {
      events.push({ id: 'ch2_s1', preview: '다음은 [문서함: D-05 발파 허가서]에서 결재자를 찾아보겠습니다.' })
    }
    if (docs.includes('doc_05') || solved.includes(2)) {
      events.push({ id: 'ch2_s2', preview: '[문서함: D-06 정산서]가 잠겨 있다면 정파 시각 4자리(0217)를 넣어 보십시오.' })
    }
    if (docs.includes('doc_06') || solved.includes(2)) {
      events.push({ id: 'ch2_s3', preview: '이제 [운암 갤러리: 저수지 기름띠]에서 주민 증언을 확인해 보십시오.' })
    }
    if (comm.includes('cm_06') || solved.includes(2)) {
      events.push({ id: 'ch2_s4', preview: '제2장 마지막으로 [위키: 권오성] 문서를 정리해 보시겠습니다.' })
    }
  }

  // Chapter 3
  if (solved.includes(2)) {
    events.push({ id: 'ch3_open', preview: '제2장 완료! 왜 새벽 4자리 숫자가 이어졌는지 [1143 kHz 로그]부터 보십시오.' })
    if (docs.includes('doc_08') || solved.includes(3)) {
      events.push({ id: 'ch3_s2', preview: '[문서함: D-02 자동 연결]에서 보조 전원 회선을 확인해 보시겠습니다.' })
    }
    if (docs.includes('doc_02') || solved.includes(3)) {
      events.push({ id: 'ch3_s3', preview: '이제 [문서함: D-07 장태식 편지]를 읽어 보십시오.' })
    }
    if (docs.includes('doc_07') || solved.includes(3)) {
      events.push({ id: 'ch3_s4', preview: '마지막으로 [운암 갤러리: 4자리 숫자 해독] 글을 확인해 보십시오.' })
    }
  }

  // Chapter 4
  if (solved.includes(3)) {
    events.push({ id: 'ch4_open', preview: '제3장 완료! [삼각측량 지도]와 모스 분석기가 새로 열렸습니다.' })
    if (comm.includes('cm_12') || solved.includes(4)) {
      events.push({ id: 'ch4_s3', preview: '이제 [문서함: D-09 용접 일지]에서 다음 날 봉쇄 기록을 대조해 보십시오.' })
    }
    if (docs.includes('doc_09') || solved.includes(4)) {
      events.push({ id: 'ch4_s4', preview: '마지막으로 [위키: 박도현] 문서와 [쪽지함]을 확인해 주십시오.' })
    }
  }

  // Chapter 5
  if (solved.includes(4)) {
    events.push({ id: 'ch5_open', preview: '제4장 완료! 새로 열린 [문서함: D-10 사망/이사 표]의 날짜 모순부터 보십시오.' })
    if (docs.includes('doc_10') || solved.includes(5)) {
      events.push({ id: 'ch5_s1', preview: '두 번째로 [문서함: D-11 ROM-83A] 녹음 칩 규격을 비교해 보시겠습니다.' })
    }
    if (docs.includes('doc_11') || solved.includes(5)) {
      events.push({ id: 'ch5_s2', preview: '이제 [문서함: D-13 윤서연 쪽지]를 읽어 보십시오.' })
    }
    if (docs.includes('doc_13') || solved.includes(5)) {
      events.push({ id: 'ch5_s3', preview: '[운암 갤러리: 9초 음성·03 분석]도 확인해 보시겠습니다.' })
    }
    if (comm.includes('cm_16') || solved.includes(5)) {
      events.push({ id: 'ch5_s4', preview: '제5장 마지막 자료 [위키: 지하 B3 구역]을 확인해 주십시오.' })
    }
  }

  // Chapter 6
  if (solved.includes(5)) {
    events.push({ id: 'ch6_open', preview: '마지막 제6장! [위키: 접속 및 수정 기록]에서 지역번호 변화를 보십시오.' })
    if (wiki.includes('log_1999') || solved.includes(6)) {
      events.push({ id: 'ch6_s1', preview: '[변경 이력(Diff)]과 [갤러리: 새벽 위키 삭제 목격]을 확인해 보십시오.' })
    }
    if (comm.includes('cm_17') || solved.includes(6)) {
      events.push({ id: 'ch6_s2', preview: '다음은 [문서함: D-14 철거 공고]를 열어 2000년 일정을 확인해 주십시오.' })
    }
    if (docs.includes('doc_14') || solved.includes(6)) {
      events.push({ id: 'ch6_s3', preview: '마지막 자료 [한울통신 #8 마지막 9초]만 남았습니다.' })
    }
  }

  if (solved.includes(6)) {
    events.push({ id: 'complete', preview: '모든 검증을 마치셨습니다! [최종 보고서 전송]으로 마무리해 주십시오.' })
  }

  return events
}
