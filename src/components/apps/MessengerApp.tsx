import React, { useEffect, useMemo, useRef, useState } from 'react'
import { STARTER_CLUE_IDS } from '../../data/clues'
import { REPORT_CHAPTERS } from '../../data/reports'
import type { AppId, ReportRefLink } from '../../types'
import { retroAudio } from '../../utils/audio'

interface MessengerAppProps {
  collectedClues: string[]
  visitedApps: AppId[]
  unlockedApps: AppId[]
  draftAnswers: Record<string, string>
  solvedChapters: number[]
  visitedWiki?: string[]
  readDocs?: string[]
  readBbs?: string[]
  readCommunity?: string[]
  onOpenApp: (id: AppId) => void
  onJumpRef?: (ref: ReportRefLink) => void
}

interface ChatMessage {
  id: string
  time: string
  sender: 'sujin' | 'system'
  text: string
  unlocked: boolean
  isHint?: boolean
  hintChapter?: number
  actionRef?: ReportRefLink
  actionLabel?: string
}

const CHAPTER_HINTS: Record<number, [string, string, string]> = {
  1: [
    '먼저 공식 발표가 맞는지부터 의심해 보십시오. 방송이 시작될 때 늘 똑같이 울리던 짧은 벨소리에 출처가 숨어 있습니다.',
    '[위키 > 시작 벨소리 비교표]와 [한울통신 #1~#2]를 나란히 보시면 됩니다. [운암 갤러리]에서 "차임벨"이나 "기름띠"를 검색해 보셔도 좋습니다.',
    '4음 차임벨은 북한 방송이 아니라 1983년 국내 비밀 사업인 [목련 사업]의 신호음과 일치합니다. 제1장 보고서에 이어 채워 보십시오.',
  ],
  2: [
    '9년 전 끝났다고 발표된 사업의 기름이 1992년에 다시 나왔습니다. 두 시점을 잇는 공사와 인물 두 명을 찾으시면 됩니다.',
    '[문서함 > D-03 수질 검사표 · D-05 발파 허가서 · D-06 정산서]가 핵심입니다. [운암 갤러리]에서 "발파"나 "D-06"도 검색해 보십시오.',
    '잠긴 [D-06 정산서] 암호는 방송이 멈추는 정파 시각 4자리(0217)입니다. 권오성 실장의 허위 철거·공금 횡령과 오병철 군수의 무허가 발파를 연결하십시오.',
  ],
  3: [
    '4자리 숫자는 사람이 부른 간첩 암호가 아닐 가능성이 큽니다. 기계가 스스로 보고하는 수치로 읽어 보십시오.',
    '[전파·자료실 > 1143 kHz 로그]와 [난수 해독기]를 여신 뒤, [문서함 D-08 · D-02 · D-07]을 순서대로 맞춰 보시면 바로 풀립니다.',
    '예비 UPS (비상 배터리)가 켜지며 지하 B2 제어실과 이어졌고, 1992-07-15부터 장태식 씨가 CW TEST 접점 (모스 버튼)으로 생존 신호를 보냈습니다.',
  ],
  4: [
    '이번 장부터 새로 열린 [전파·자료실] 도구들이 핵심입니다. 신호가 어디서 나왔는지 지도 위에서 직접 교차시켜 보십시오.',
    '[삼각측량 지도]의 3개 지점을 모두 클릭하고, [CW 모스 분석기]와 [문서함 D-09 용접 일지], 한울통신 [쪽지함]을 함께 열어 보십시오.',
    '대학생 박도현(HL0-DHY)이 야기 안테나 (방향 탐지)로 찾은 칸은 E-7입니다. 1992-07-21 밤 오른 뒤 다음 날(1992-07-22) 상부 보수 수직구가 용접 봉쇄됐습니다.',
  ],
  5: [
    '두 사람만 들어갔다면 인원 숫자는 02여야 합니다. 기록에서 설명되지 않는 세 번째 인물과 날짜가 어긋난 서류를 찾으십시오.',
    '[문서함 D-10 · D-11 · D-13]과 위키 [지하 B3 구역]을 대조하시면 됩니다. [운암 갤러리]에서 "윤서연"이나 "03"을 검색해 보십시오.',
    '윤서연은 목련 원부 (원본 장부)를 숨기려다 1983-11-12 사망 처리됐습니다. ROM-83A (녹음 칩)에 없는 말이 났고, 1992-07-31 인원 03과 함께 [문밖 아님 아래 03] 신호가 남았습니다.',
  ],
  6: [
    '지금은 1999년 연말입니다. 이 백업을 남긴 박민수 씨 본인에게 무슨 일이 생겼는지 위키의 수정 흔적을 따라가 보십시오.',
    '위키 [접속 및 수정 기록]과 [대문 > 변경 이력(Diff)] 탭이 이제 열렸습니다. [문서함 D-14]와 [한울통신 #8]까지 함께 보시면 됩니다.',
    '서울 영등포(02)에서만 접속하던 박민수 씨 계정으로 1999-12-30 02:18 강원 지역번호 033에서 문서 무단 삭제가 일어났습니다. 예고된 시각은 2000-01-01 02:17입니다.',
  ],
}

const CHAR_DELAY_MS = 20

export const MessengerApp: React.FC<MessengerAppProps> = ({
  collectedClues,
  visitedApps,
  unlockedApps,
  solvedChapters,
  visitedWiki = [],
  readDocs = [],
  readBbs = [],
  readCommunity = [],
  onOpenApp,
  onJumpRef,
}) => {
  const [hintMessages, setHintMessages] = useState<ChatMessage[]>([])
  const [charCountById, setCharCountById] = useState<Record<string, number>>({})
  const [openedMediaTabs, setOpenedMediaTabs] = useState<string[]>([])
  const logRef = useRef<HTMLDivElement | null>(null)

  const extraClueCount = collectedClues.filter((id) => !STARTER_CLUE_IDS.includes(id)).length
  const hasSolvedAny = solvedChapters.length > 0
  const step1Done = extraClueCount >= 1 || hasSolvedAny
  const step2Done = visitedApps.includes('bbs') || visitedApps.includes('docs') || hasSolvedAny
  const step3Done = visitedApps.includes('media') || hasSolvedAny

  const activeChapter = REPORT_CHAPTERS.find((c) => !solvedChapters.includes(c.id)) ?? null

  const baseMessages: ChatMessage[] = useMemo(() => {
    const ch1Read = {
      incident: visitedWiki.includes('incident_1143') || solvedChapters.includes(1),
      chime: visitedWiki.includes('chime_comparison') || solvedChapters.includes(1),
      cm04: readCommunity.includes('cm_04') || solvedChapters.includes(1),
      bbs01: readBbs.includes('bbs_01') || solvedChapters.includes(1),
      doc01: readDocs.includes('doc_01') || solvedChapters.includes(1),
    }
    const ch2Read = {
      doc03: readDocs.includes('doc_03') || solvedChapters.includes(2),
      doc05: readDocs.includes('doc_05') || solvedChapters.includes(2),
      doc06: readDocs.includes('doc_06') || solvedChapters.includes(2),
      cm06: readCommunity.includes('cm_06') || solvedChapters.includes(2),
      kwon: visitedWiki.includes('person_kwon') || solvedChapters.includes(2),
    }
    const ch3Read = {
      logs: openedMediaTabs.includes('logs') || readDocs.includes('doc_08') || solvedChapters.includes(3),
      doc08: readDocs.includes('doc_08') || solvedChapters.includes(3),
      doc02: readDocs.includes('doc_02') || solvedChapters.includes(3),
      doc07: readDocs.includes('doc_07') || solvedChapters.includes(3),
      cm09: readCommunity.includes('cm_09') || solvedChapters.includes(3),
    }
    const ch4Read = {
      map: openedMediaTabs.includes('map') || openedMediaTabs.includes('morse') || readCommunity.includes('cm_12') || solvedChapters.includes(4),
      morse: openedMediaTabs.includes('morse') || readCommunity.includes('cm_12') || solvedChapters.includes(4),
      cm12: readCommunity.includes('cm_12') || solvedChapters.includes(4),
      doc09: readDocs.includes('doc_09') || solvedChapters.includes(4),
      park: visitedWiki.includes('person_park') || solvedChapters.includes(4),
    }
    const ch5Read = {
      doc10: readDocs.includes('doc_10') || solvedChapters.includes(5),
      doc11: readDocs.includes('doc_11') || solvedChapters.includes(5),
      doc13: readDocs.includes('doc_13') || solvedChapters.includes(5),
      cm16: readCommunity.includes('cm_16') || solvedChapters.includes(5),
      b3: visitedWiki.includes('b3_record') || solvedChapters.includes(5),
    }
    const ch6Read = {
      log99: visitedWiki.includes('log_1999') || solvedChapters.includes(6),
      cm17: readCommunity.includes('cm_17') || solvedChapters.includes(6),
      doc14: readDocs.includes('doc_14') || solvedChapters.includes(6),
      bbs08: readBbs.includes('bbs_08') || solvedChapters.includes(6),
    }

    return [
      {
        id: 'm1',
        time: '23:40',
        sender: 'system',
        text: '이수진 기자(sujin_92)님이 접속했습니다. [project-classified 공동 취재 채널]',
        unlocked: true,
      },
      {
        id: 'm2',
        time: '23:40',
        sender: 'sujin',
        text: '안녕하십니까. 지역 신문사 사회부 이수진 기자입니다. 박민수 씨가 남긴 백업 자료를 함께 검증하게 되었습니다. 앞으로 제가 여기서 단계별로 자료를 전달해 드리고, 어디서부터 확인하면 좋을지 차례대로 안내하겠습니다.',
        unlocked: true,
      },
      {
        id: 'm3',
        time: '23:41',
        sender: 'system',
        text: '바탕화면에 전달된 자료: [운암 위키] · [조사 보고서]',
        unlocked: true,
      },
      {
        id: 'm3b',
        time: '23:41',
        sender: 'sujin',
        text: '자료가 방대해서 한꺼번에 펼치면 흐름을 놓치기 쉽습니다. 먼저 [운암 위키]에서 ‘1143 kHz 사건’ 개요를 보시고, 본문 안의 노란색 단서를 하나만 클릭해 수집해 보시겠습니까? 메모가 필요하시면 바탕화면의 [메모장]에 자유롭게 적어두시면 됩니다.',
        unlocked: true,
        actionRef: { app: 'wiki', label: '운암 위키: 1143 kHz 사건', targetId: 'incident_1143' },
        actionLabel: '운암 위키: 1143 kHz 사건 열기 →',
      },
      // Step 1 -> deliver Community, BBS, Docs
      {
        id: 'sys_step1',
        time: '23:42',
        sender: 'system',
        text: '바탕화면에 새 자료가 추가되었습니다: [운암 갤러리] · [한울통신] · [문서함]',
        unlocked: step1Done,
      },
      {
        id: 'm4',
        time: '23:42',
        sender: 'sujin',
        text: '확인했습니다. 정상 수집되었습니다. 이제 1차 교차 검증에 쓸 [운암 갤러리]·[한울통신]·[문서함]을 바탕화면에 추가했습니다. 커뮤니티 검색창은 댓글 속 내용까지 찾아주니 막힐 때 활용해 보십시오.',
        unlocked: step1Done,
      },
      // Step 1 -> Ch1 route step 2
      {
        id: 'ch1_s1',
        time: '23:42',
        sender: 'sujin',
        text: '먼저 ‘괴방송 직전에 울린 벨소리가 정말 북한 방송 것인가?’라는 질문부터 잡겠습니다. [위키: 시작 벨소리 비교표]를 열어 4음 차임벨의 출처를 비교해 보시겠습니까?',
        unlocked: step1Done && ch1Read.incident,
        actionRef: { app: 'wiki', label: '위키: 시작 벨소리 비교표', targetId: 'chime_comparison' },
        actionLabel: '위키: 시작 벨소리 비교표 →',
      },
      // Step 2 -> deliver Media
      {
        id: 'sys_step2',
        time: '23:43',
        sender: 'system',
        text: '바탕화면에 새 자료가 추가되었습니다: [전파·자료실]',
        unlocked: step2Done,
      },
      {
        id: 'm5',
        time: '23:43',
        sender: 'sujin',
        text: '좋습니다. 교차 확인을 시작하셨군요. 이제 [전파·자료실]도 바탕화면에 올려 두었습니다. 처음에는 1차 숫자 로그와 난수 해독기만 보이지만, 진척이 쌓이면 모스 분석기·삼각측량 지도·현장 사진이 차례대로 열립니다.',
        unlocked: step2Done,
      },
      // Step 3 confirmation
      {
        id: 'm6',
        time: '23:44',
        sender: 'sujin',
        text: '기본 도구는 모두 갖춰졌습니다. 제가 계속 대화로 다음 순서를 이어 드리겠습니다. 혹시 중간에 막히시면 아래 [? 현재 힌트 요청]을 눌러 주십시오.',
        unlocked: step3Done,
      },
      // Ch1 route continuations
      {
        id: 'ch1_s2',
        time: '23:45',
        sender: 'sujin',
        text: '비교표를 확인하셨군요. 4음 차임벨이 1983년 ‘목련 사업’의 신호음과 겹칩니다. 다음으로 [운암 갤러리: 차임벨 분석글]과 댓글을 확인해 보십시오. 검색창에 "차임벨"이나 "기름띠"를 입력하셔도 바로 나옵니다.',
        unlocked: step1Done && ch1Read.chime,
        actionRef: { app: 'community', label: '갤러리: 차임벨 분석글', targetId: 'cm_04' },
        actionLabel: '갤러리: 차임벨 분석글 →',
      },
      {
        id: 'ch1_s3',
        time: '23:46',
        sender: 'sujin',
        text: '동호인들 분석도 같은 곳을 가리키네요. 네 번째 순서로 [한울통신 #1~#2]에서 당시 직접 들었던 청취 기록과 방송 길이를 맞춰 보시겠습니다.',
        unlocked: step1Done && ch1Read.cm04,
        actionRef: { app: 'bbs', label: '한울통신 #1~#2', targetId: 'bbs_01' },
        actionLabel: '한울통신 #1~#2 →',
      },
      {
        id: 'ch1_s4',
        time: '23:47',
        sender: 'sujin',
        text: '이제 제1장의 마지막 자료입니다. [문서함: 공식 조사 요약]을 열어 정부의 공식 해명과 실제 녹취가 어디서 어긋나는지 대조해 보십시오.',
        unlocked: step1Done && ch1Read.bbs01,
        actionRef: { app: 'docs', label: '문서함: 공식 조사 요약', targetId: 'doc_01' },
        actionLabel: '문서함: 공식 조사 요약 →',
      },
      {
        id: 'ch1_done',
        time: '23:48',
        sender: 'sujin',
        text: '제1장 자료 5건을 모두 짚어 보셨습니다. 이제 [조사 보고서] 제1장의 빈칸을 채우고 [이 장 검증하기]를 눌러 주십시오. 확인되면 바로 제2장 자료를 보내드리겠습니다.',
        unlocked: ch1Read.doc01 && !solvedChapters.includes(1),
        actionRef: { app: 'report', label: '조사 보고서 제1장' },
        actionLabel: '조사 보고서 열기 →',
      },

      // ── Chapter 2 ──
      {
        id: 'sys_ch2',
        time: '23:49',
        sender: 'system',
        text: '제1장 검증 완료 — 제2장 자료(1983년 오염 기록 · 문서함 D-03~D-06)가 공개되었습니다.',
        unlocked: solvedChapters.includes(1),
      },
      {
        id: 'm7',
        time: '23:49',
        sender: 'sujin',
        text: '제1장 검증이 깔끔하게 끝났습니다. 대남 난수 혼선 (북한 암호방송) 발표는 사실과 달랐습니다. 여기서 다음 의문이 이어집니다. 1983년 ‘목련 사업’의 신호가 왜 하필 9년 뒤 1992년 7월에 다시 움직였을까요? 제보 속 저수지 기름띠가 걸립니다. 새로 열린 [문서함: D-03 수질 검사표]부터 먼저 살펴보시겠습니까?',
        unlocked: solvedChapters.includes(1),
        actionRef: { app: 'docs', label: '문서함: D-03 수질 검사표', targetId: 'doc_03' },
        actionLabel: '문서함: D-03 수질 검사표 →',
      },
      {
        id: 'ch2_s1',
        time: '23:51',
        sender: 'sujin',
        text: '저수지에서 검출된 기름 성분이 확인됐습니다. 두 번째 순서로 [문서함: D-05 발파 허가서]를 확인해 1992년 7월 초 누가 무리하게 산길 발파를 결재했는지 짚어 보겠습니다.',
        unlocked: solvedChapters.includes(1) && ch2Read.doc03,
        actionRef: { app: 'docs', label: '문서함: D-05 발파 허가서', targetId: 'doc_05' },
        actionLabel: '문서함: D-05 발파 허가서 →',
      },
      {
        id: 'ch2_s2',
        time: '23:52',
        sender: 'sujin',
        text: '1992년 발파 정황이 보였습니다. 이제 세 번째 순서로 [문서함: D-06 정산서]를 열어 보십시오. 잠겨 있는 문서는 방송이 멈추는 정파 시각 4자리(0217)로 봉인이 풀립니다.',
        unlocked: solvedChapters.includes(1) && ch2Read.doc05,
        actionRef: { app: 'docs', label: '문서함: D-06 정산서', targetId: 'doc_06' },
        actionLabel: '문서함: D-06 정산서 (0217) →',
      },
      {
        id: 'ch2_s3',
        time: '23:53',
        sender: 'sujin',
        text: '1983년 허위 철거의 정황이 잡혔군요. 네 번째로 [운암 갤러리: 저수지 기름띠]에서 발표보다 먼저 현장을 본 주민 증언을 확인해 보십시오. 검색창에 "발파"나 "D-06"을 입력해 보셔도 됩니다.',
        unlocked: solvedChapters.includes(1) && ch2Read.doc06,
        actionRef: { app: 'community', label: '갤러리: 저수지 기름띠', targetId: 'cm_06' },
        actionLabel: '갤러리: 저수지 기름띠 →',
      },
      {
        id: 'ch2_s4',
        time: '23:54',
        sender: 'sujin',
        text: '이제 제2장 마지막 자료입니다. [위키: 권오성] 문서를 열어 1983년 책임자가 9년 뒤까지 어떻게 개입했는지 연결해 보시겠습니다.',
        unlocked: solvedChapters.includes(1) && ch2Read.cm06,
        actionRef: { app: 'wiki', label: '위키: 권오성', targetId: 'person_kwon' },
        actionLabel: '위키: 권오성 →',
      },
      {
        id: 'ch2_done',
        time: '23:54',
        sender: 'sujin',
        text: '제2장 자료를 모두 확인하셨습니다. [조사 보고서] 제2장 빈칸을 정리해 검증해 주십시오. 마치시면 다음 단서가 되는 전파 로그와 함께 제3장 자료를 보내드리겠습니다.',
        unlocked: solvedChapters.includes(1) && ch2Read.kwon && !solvedChapters.includes(2),
        actionRef: { app: 'report', label: '조사 보고서 제2장' },
        actionLabel: '조사 보고서 열기 →',
      },

      // ── Chapter 3 ──
      {
        id: 'sys_ch3',
        time: '23:55',
        sender: 'system',
        text: '제2장 검증 완료 — 제3장 자료와 1143 kHz 로그 추가분이 공개되었습니다.',
        unlocked: solvedChapters.includes(2),
      },
      {
        id: 'm8',
        time: '23:55',
        sender: 'sujin',
        text: '1983년 허위 철거와 1992년 무허가 발파가 겹쳐 냉각제 PCB (독성 기름)가 흘러나왔군요. 그런데 단순 오염 사고라면 설명되지 않는 점이 하나 더 있습니다. 왜 매일 새벽 4자리 숫자가 20일 가까이 이어졌을까요? 먼저 [전파·자료실: 1143 kHz 로그]의 날짜별 흐름부터 살펴보시겠습니다.',
        unlocked: solvedChapters.includes(2),
        actionRef: { app: 'media', label: '전파: 1143 kHz 로그', targetId: 'logs' },
        actionLabel: '전파: 1143 kHz 로그 →',
      },
      {
        id: 'ch3_s1',
        time: '23:57',
        sender: 'sujin',
        text: '숫자 변화를 보셨군요. 두 번째 순서로 [문서함: D-08 숫자 읽는 법]을 열어 그 4자리 숫자가 간첩 암호가 아니라 어떤 기준표인지 확인해 보십시오.',
        unlocked: solvedChapters.includes(2) && ch3Read.logs,
        actionRef: { app: 'docs', label: '문서함: D-08 숫자 읽는 법', targetId: 'doc_08' },
        actionLabel: '문서함: D-08 숫자 읽는 법 →',
      },
      {
        id: 'ch3_s2',
        time: '23:58',
        sender: 'sujin',
        text: '자동 상태 계측 보고였군요. 이제 세 번째 순서로 [문서함: D-02 자동 연결]에서 정파 시각(02:17)마다 어떤 보조 전원이 지하 제어실과 이어지는지 보시겠습니다.',
        unlocked: solvedChapters.includes(2) && ch3Read.doc08,
        actionRef: { app: 'docs', label: '문서함: D-02 자동 연결', targetId: 'doc_02' },
        actionLabel: '문서함: D-02 자동 연결 →',
      },
      {
        id: 'ch3_s3',
        time: '23:59',
        sender: 'sujin',
        text: '기계 연결 구조가 잡혔습니다. 네 번째로는 [문서함: D-07 장태식 편지]를 읽어, 그 숫자 뒤에 실제로 갇힌 사람이 있었는지 육필 기록으로 확인해 주십시오.',
        unlocked: solvedChapters.includes(2) && ch3Read.doc02,
        actionRef: { app: 'docs', label: '문서함: D-07 장태식 편지', targetId: 'doc_07' },
        actionLabel: '문서함: D-07 장태식 편지 →',
      },
      {
        id: 'ch3_s4',
        time: '00:00',
        sender: 'sujin',
        text: '마지막 다섯 번째로 [운암 갤러리: 4자리 숫자 해독] 글과 댓글을 확인해 보십시오. 검색창에 "장태식"이나 "4자리"를 입력하셔도 바로 나옵니다.',
        unlocked: solvedChapters.includes(2) && ch3Read.doc07,
        actionRef: { app: 'community', label: '갤러리: 4자리 숫자 해독', targetId: 'cm_09' },
        actionLabel: '갤러리: 4자리 숫자 해독 →',
      },
      {
        id: 'ch3_done',
        time: '00:01',
        sender: 'sujin',
        text: '제3장 자료 확인이 끝났습니다. [조사 보고서] 제3장 빈칸을 정리해 검증해 주십시오. 완료되면 모스 분석기·삼각측량 지도·현장 사진 9장을 바로 열어드리겠습니다.',
        unlocked: solvedChapters.includes(2) && ch3Read.cm09 && !solvedChapters.includes(3),
        actionRef: { app: 'report', label: '조사 보고서 제3장' },
        actionLabel: '조사 보고서 열기 →',
      },

      // ── Chapter 4 ──
      {
        id: 'sys_ch4',
        time: '00:02',
        sender: 'system',
        text: '제3장 검증 완료 — 제4장 자료(CW 모스 · 삼각측량 지도 · 현장 사진 9장)와 정해강 조사관 쪽지가 열렸습니다.',
        unlocked: solvedChapters.includes(3),
      },
      {
        id: 'm9',
        time: '00:02',
        sender: 'sujin',
        text: '숫자는 암호가 아니라 지하 상태를 알리는 자동 보고였고, 장태식 씨가 안에서 생존 신호를 보내고 있었습니다. 그런데 로그 후반부에서 인원이 ‘01’ 이상으로 늘어납니다. 누가 더 들어갔는지 추적해야 합니다. 먼저 새로 열린 [전파·자료실: 삼각측량 지도]에서 세 지점을 모두 눌러 위치를 잡아 보시겠습니까?',
        unlocked: solvedChapters.includes(3),
        actionRef: { app: 'media', label: '전파: 삼각측량 지도', targetId: 'map' },
        actionLabel: '전파: 삼각측량 지도 →',
      },
      {
        id: 'ch4_s1',
        time: '00:04',
        sender: 'sujin',
        text: '교차 위치를 확인하셨군요. 두 번째 순서로 [전파·자료실: CW 모스 분석기]를 열어 잡음 속 빠른 모스 신호가 누구의 손버릇인지 들어 보십시오.',
        unlocked: solvedChapters.includes(3) && ch4Read.map,
        actionRef: { app: 'media', label: '전파: CW 모스 분석기', targetId: 'morse' },
        actionLabel: '전파: CW 모스 분석기 →',
      },
      {
        id: 'ch4_s2',
        time: '00:06',
        sender: 'sujin',
        text: '세 번째 순서로 [운암 갤러리: 박도현 실종 전 글]을 확인해 보십시오. 검색창에 "HL0-DHY"나 "E-7", "용접"으로 검색해 보셔도 좋습니다.',
        unlocked: solvedChapters.includes(3) && ch4Read.morse,
        actionRef: { app: 'community', label: '갤러리: 박도현 실종 전 글', targetId: 'cm_12' },
        actionLabel: '갤러리: 박도현 실종 전 글 →',
      },
      {
        id: 'ch4_s3',
        time: '00:08',
        sender: 'sujin',
        text: '산에 오르기 직전 남긴 흔적이 보였습니다. 네 번째로 [문서함: D-09 용접 일지]에서 다음 날 숲속 입구에 무슨 일이 벌어졌는지 대조해 보십시오.',
        unlocked: solvedChapters.includes(3) && ch4Read.cm12,
        actionRef: { app: 'docs', label: '문서함: D-09 용접 일지', targetId: 'doc_09' },
        actionLabel: '문서함: D-09 용접 일지 →',
      },
      {
        id: 'ch4_s4',
        time: '00:09',
        sender: 'sujin',
        text: '마지막 다섯 번째로 [위키: 박도현] 문서를 열어 실종 날짜와 동호회 별명, 장비 기록을 정리해 두겠습니다. 한울통신 [쪽지함]의 정해강 조사관 쪽지도 함께 보시면 좋습니다.',
        unlocked: solvedChapters.includes(3) && ch4Read.doc09,
        actionRef: { app: 'wiki', label: '위키: 박도현', targetId: 'person_park' },
        actionLabel: '위키: 박도현 →',
      },
      {
        id: 'ch4_done',
        time: '00:10',
        sender: 'sujin',
        text: '제4장 자료를 모두 살펴보셨습니다. [조사 보고서] 제4장을 검증해 주시면 위키 [지하 B3 구역]과 윤서연 기록을 바로 이어 보내드리겠습니다.',
        unlocked: solvedChapters.includes(3) && ch4Read.park && !solvedChapters.includes(4),
        actionRef: { app: 'report', label: '조사 보고서 제4장' },
        actionLabel: '조사 보고서 열기 →',
      },

      // ── Chapter 5 ──
      {
        id: 'sys_ch5',
        time: '00:11',
        sender: 'system',
        text: '제4장 검증 완료 — 제5장 자료(지하 B3 구역 · 윤서연 기록 · D-10~D-13)가 공개되었습니다.',
        unlocked: solvedChapters.includes(4),
      },
      {
        id: 'm10',
        time: '00:11',
        sender: 'sujin',
        text: '박도현 씨가 E-7 칸의 상부 보수 수직구로 내려간 다음 날, 누군가 입구를 용접해 막아 버렸습니다. 이제 두 사람만 남았을 텐데 마지막 기록에는 숫자 ‘03’과 정체불명의 여성 목소리가 찍혀 있습니다. 먼저 새로 열린 [문서함: D-10 사망/이사 표]의 날짜 모순부터 확인해 보시겠습니까?',
        unlocked: solvedChapters.includes(4),
        actionRef: { app: 'docs', label: '문서함: D-10 사망/이사 표', targetId: 'doc_10' },
        actionLabel: '문서함: D-10 사망/이사 표 →',
      },
      {
        id: 'ch5_s1',
        time: '00:13',
        sender: 'sujin',
        text: '사망 기록일과 전입신고 날짜가 정면으로 어긋나네요. 두 번째 순서로 [문서함: D-11 ROM-83A]를 열어 기존 녹음 칩에 들어 있는 음성과 비교해 보시겠습니다.',
        unlocked: solvedChapters.includes(4) && ch5Read.doc10,
        actionRef: { app: 'docs', label: '문서함: D-11 ROM-83A', targetId: 'doc_11' },
        actionLabel: '문서함: D-11 ROM-83A →',
      },
      {
        id: 'ch5_s2',
        time: '00:14',
        sender: 'sujin',
        text: '녹음 칩 규격에도 없는 말이 섞여 있었습니다. 이제 세 번째 순서로 [문서함: D-13 윤서연 쪽지]를 읽어 그녀가 1983년에 무엇을 빼내려 했는지 확인하십시오.',
        unlocked: solvedChapters.includes(4) && ch5Read.doc11,
        actionRef: { app: 'docs', label: '문서함: D-13 윤서연 쪽지', targetId: 'doc_13' },
        actionLabel: '문서함: D-13 윤서연 쪽지 →',
      },
      {
        id: 'ch5_s3',
        time: '00:15',
        sender: 'sujin',
        text: '네 번째 순서로 [운암 갤러리: 9초 음성·03 분석]을 확인해 보십시오. 검색창에 "윤서연"이나 "ROM-83A", "03"을 입력하셔도 됩니다.',
        unlocked: solvedChapters.includes(4) && ch5Read.doc13,
        actionRef: { app: 'community', label: '갤러리: 9초 음성·03 분석', targetId: 'cm_16' },
        actionLabel: '갤러리: 9초 음성·03 분석 →',
      },
      {
        id: 'ch5_s4',
        time: '00:17',
        sender: 'sujin',
        text: '이제 제5장의 마지막 자료입니다. [위키: 지하 B3 구역]을 열어 마지막 모스 신호가 가리키는 방향을 확인해 주십시오.',
        unlocked: solvedChapters.includes(4) && ch5Read.cm16,
        actionRef: { app: 'wiki', label: '위키: 지하 B3 구역', targetId: 'b3_record' },
        actionLabel: '위키: 지하 B3 구역 →',
      },
      {
        id: 'ch5_done',
        time: '00:18',
        sender: 'sujin',
        text: '제5장 자료 확인이 끝났습니다. [조사 보고서] 제5장을 검증하시면 마지막 제6장(1999년 12월 30일 새벽 기록)을 바로 열어드리겠습니다.',
        unlocked: solvedChapters.includes(4) && ch5Read.b3 && !solvedChapters.includes(5),
        actionRef: { app: 'report', label: '조사 보고서 제5장' },
        actionLabel: '조사 보고서 열기 →',
      },

      // ── Chapter 6 ──
      {
        id: 'sys_ch6',
        time: '00:19',
        sender: 'system',
        text: '제5장 검증 완료 — 마지막 제6장 자료(위키 변경 이력 Diff · 접속 기록)가 공개되었습니다.',
        unlocked: solvedChapters.includes(5),
      },
      {
        id: 'm11',
        time: '00:19',
        sender: 'sujin',
        text: '1983년에 사망 처리된 윤서연 씨가 나흘 뒤 이사 신고를 했고, 녹음 칩에 없는 말이 1992년 방송에 흘러나왔습니다. 이제 마지막 단계입니다. 박민수 씨가 남긴 위키 기록 자체가 12월 30일 새벽에 무단 삭제됐습니다. 먼저 [위키: 접속 및 수정 기록]에서 지역번호 변화를 확인해 보시겠습니까?',
        unlocked: solvedChapters.includes(5),
        actionRef: { app: 'wiki', label: '위키: 접속 및 수정 기록', targetId: 'log_1999' },
        actionLabel: '위키: 접속 및 수정 기록 →',
      },
      {
        id: 'ch6_s1',
        time: '00:21',
        sender: 'sujin',
        text: '서울 영등포(02)에서만 접속하던 계정이 새벽에 강원 지역번호(033)로 찍혔습니다. 이제 열린 [위키: 대문 > 변경 이력(Diff)] 탭을 보신 뒤, [운암 갤러리: 새벽 위키 삭제 목격]도 확인해 보십시오. 검색어는 "033"이나 "2000년"이 좋습니다.',
        unlocked: solvedChapters.includes(5) && ch6Read.log99,
        actionRef: { app: 'community', label: '갤러리: 새벽 위키 삭제 목격', targetId: 'cm_17' },
        actionLabel: '갤러리: 새벽 위키 삭제 목격 →',
      },
      {
        id: 'ch6_s2',
        time: '00:22',
        sender: 'sujin',
        text: '새벽 시간대 실시간 목격담까지 일치하네요. 다음은 [문서함: D-14 철거 공고]를 열어 2000년 1월 1일에 예정된 작업을 확인해 주십시오.',
        unlocked: solvedChapters.includes(5) && ch6Read.cm17,
        actionRef: { app: 'docs', label: '문서함: D-14 철거 공고', targetId: 'doc_14' },
        actionLabel: '문서함: D-14 철거 공고 →',
      },
      {
        id: 'ch6_s3',
        time: '00:23',
        sender: 'sujin',
        text: '이제 정말 마지막 자료입니다. [한울통신 #8 마지막 9초]를 읽어 녹음 말미의 9초 음성과 예고 시각을 연결해 보시겠습니다.',
        unlocked: solvedChapters.includes(5) && ch6Read.doc14,
        actionRef: { app: 'bbs', label: '한울통신 #8 마지막 9초', targetId: 'bbs_08' },
        actionLabel: '한울통신 #8 마지막 9초 →',
      },
      {
        id: 'ch6_done',
        time: '00:24',
        sender: 'sujin',
        text: '1983년부터 1999년까지 모든 자료를 확인하셨습니다. [조사 보고서] 제6장 빈칸을 채우고 검증을 눌러 주십시오.',
        unlocked: solvedChapters.includes(5) && ch6Read.bbs08 && !solvedChapters.includes(6),
        actionRef: { app: 'report', label: '조사 보고서 제6장' },
        actionLabel: '조사 보고서 열기 →',
      },

      // ── Complete ──
      {
        id: 'm12',
        time: '23:59',
        sender: 'sujin',
        text: '1983년부터 1999년까지 모든 고리를 끝까지 검증해 주셨습니다. 진심으로 수고 많으셨습니다. 원하시면 [인물 관계도]까지 마저 정리해 보시고, [조사 보고서] 상단의 [최종 보고서 전송]으로 이번 공동 취재를 마무리하시면 되겠습니다. 저는 편집국 데스크에 송고 준비를 해두겠습니다.',
        unlocked: solvedChapters.includes(6),
        actionRef: { app: 'report', label: '최종 보고서 열기' },
        actionLabel: '최종 보고서 열기 →',
      },
    ]
  }, [step1Done, step2Done, step3Done, solvedChapters, visitedWiki, readDocs, readBbs, readCommunity, openedMediaTabs])

  // Lazy-init completedIds so loading a mid-game save via 이어하기 doesn't re-type 20 old messages
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    const unlockedSujin = baseMessages.filter((m) => m.unlocked && m.sender === 'sujin')
    if (unlockedSujin.length <= 3) return []
    return unlockedSujin.slice(0, -1).map((m) => m.id)
  })

  const allUnlocked = useMemo(
    () => [...baseMessages.filter((m) => m.unlocked), ...hintMessages],
    [baseMessages, hintMessages]
  )

  // Derive the next message to stream during render (zero cascading setState)
  const activeTypingMsg =
    allUnlocked.find((m) => m.sender === 'sujin' && !completedIds.includes(m.id)) || null
  const typingId = activeTypingMsg?.id ?? null
  const typingChars = typingId ? charCountById[typingId] ?? 0 : 0

  useEffect(() => {
    if (!activeTypingMsg) return
    const id = activeTypingMsg.id
    const cur = charCountById[id] ?? 0
    const len = activeTypingMsg.text.length
    const timer = window.setTimeout(() => {
      if (cur >= len) {
        setCompletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
      } else {
        const ch = activeTypingMsg.text[cur]
        if (ch && ch.trim() !== '' && cur % 4 === 0) {
          retroAudio.playMessengerType()
        }
        setCharCountById((prev) => ({ ...prev, [id]: cur + 1 }))
      }
    }, CHAR_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [activeTypingMsg, charCountById])

  useEffect(() => {
    const el = logRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [allUnlocked.length, typingChars, completedIds.length])

  const renderedMessages = allUnlocked.filter(
    (m) => m.sender === 'system' || completedIds.includes(m.id) || m.id === typingId
  )

  const skipTyping = () => {
    if (!typingId) return
    setCompletedIds((prev) => (prev.includes(typingId) ? prev : [...prev, typingId]))
  }

  const jumpTo = (ref: ReportRefLink) => {
    if (ref.app === 'media' && ref.targetId) {
      const targetTab = ref.targetId
      setOpenedMediaTabs((prev) => (prev.includes(targetTab) ? prev : [...prev, targetTab]))
    }
    if (onJumpRef) {
      onJumpRef(ref)
    } else {
      onOpenApp(ref.app)
    }
  }

  const chapterHintCount = activeChapter
    ? hintMessages.filter((m) => m.hintChapter === activeChapter.id).length
    : 0
  const nextHintTier = activeChapter ? Math.min(3, (chapterHintCount % 3) + 1) : 1

  const askHint = () => {
    retroAudio.playNewMail()
    const id = `hint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    if (!activeChapter) {
      setHintMessages((prev) => [
        ...prev.slice(-3),
        {
          id,
          time: '방금',
          sender: 'sujin',
          text: '제6장까지 모두 완료하셨습니다. [조사 보고서]의 [최종 보고서 전송 (결말)] 버튼을 눌러 주십시오. [인물 관계도]를 마저 채우셔도 좋습니다.',
          unlocked: true,
          isHint: true,
        },
      ])
      return
    }
    const tier = nextHintTier
    const tierLabel = tier === 1 ? '1/3 · 접근 방향' : tier === 2 ? '2/3 · 자료와 검색어' : '3/3 · 핵심 단서'
    const text = `[제${activeChapter.id}장 참고 · ${tierLabel}] ${CHAPTER_HINTS[activeChapter.id][tier - 1]}`
    setHintMessages((prev) => [
      ...prev.slice(-3),
      {
        id,
        time: '방금',
        sender: 'sujin',
        text,
        unlocked: true,
        isHint: true,
        hintChapter: activeChapter.id,
      },
    ])
  }

  return (
    <div className="msg-app">
      <div className="msg-profile">
        <div className="msg-avatar">이</div>
        <div className="msg-profile-info">
          <div className="msg-name">
            이수진 기자 <span className="msg-id">(sujin_92)</span>
          </div>
          <div className="msg-status">
            {typingId ? '✎ 메시지 입력 중...' : '● 온라인 · 지역 신문사 사회부 · 공동 취재 파트너'}
          </div>
        </div>
        <div className="msg-tut-pill">
          {activeChapter ? `제${activeChapter.id}장 취재 중` : '취재 완료'}
        </div>
      </div>

      {/* Pure Messenger Chat Log — all guidance, file handoffs, and route order live naturally inside messages */}
      <div
        className="msg-chat-log"
        ref={logRef}
        onClick={skipTyping}
        title={typingId ? '클릭하면 바로 전체 문장 표시' : undefined}
      >
        {renderedMessages.map((m) => {
          const isTyping = m.id === typingId
          const displayText = isTyping ? m.text.slice(0, typingChars) : m.text
          const canShowAction = !isTyping && m.actionRef && unlockedApps.includes(m.actionRef.app)
          return (
            <div key={m.id} className={`msg-bubble-row msg-bubble-row--${m.sender}`}>
              {m.sender === 'system' ? (
                <div className="msg-system-line">{m.text}</div>
              ) : (
                <div className={`msg-bubble ${m.isHint ? 'msg-bubble--hint' : ''} ${isTyping ? 'is-typing' : ''}`}>
                  <div className="msg-bubble-meta">
                    <strong>이수진 기자</strong> · {m.time}
                  </div>
                  <div className="msg-bubble-text">
                    {displayText}
                    {isTyping && <span className="typing-caret">▌</span>}
                  </div>
                  {canShowAction && m.actionRef && (
                    <div className="msg-bubble-action">
                      <button
                        type="button"
                        className="msg-inline-link"
                        onClick={(e) => {
                          e.stopPropagation()
                          jumpTo(m.actionRef!)
                        }}
                      >
                        {m.actionLabel || `${m.actionRef.label} →`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Minimal Bottom Bar — Hint Request only (desktop icons already open apps) */}
      <div className="msg-actions msg-actions--minimal">
        <button type="button" className="win98-btn win98-btn-primary" onClick={askHint}>
          ? 현재 힌트 요청 {activeChapter ? `(${nextHintTier}/3)` : ''}
        </button>
        <span className="msg-actions-hint">
          {typingId ? '클릭 시 전체 문장 바로 표시' : '진행 시 다음 자료를 메시지로 안내합니다'}
        </span>
      </div>
    </div>
  )
}
