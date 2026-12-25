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
}

interface RouteStep {
  label: string
  reason: string
  ref: ReportRefLink
}

interface ChapterGuide {
  title: string
  searchTip: string
  route: RouteStep[]
  hints: [string, string, string]
}

const CHAPTER_GUIDES: Record<number, ChapterGuide> = {
  1: {
    title: '제1장 · 1143 kHz와 시작 벨소리',
    searchTip: '운암 갤러리에서 "차임벨" 또는 "기름띠" 검색',
    route: [
      {
        label: '위키: 1143 kHz 사건',
        reason: '우선 사건의 날짜·채널·정부의 공식 해명부터 한눈에 잡아 보십시오.',
        ref: { app: 'wiki', label: '위키: 1143 kHz 사건', targetId: 'incident_1143' },
      },
      {
        label: '위키: 시작 벨소리 비교표',
        reason: '괴방송 직전에 울린 4음 차임벨이 어디서 온 소리인지 바로 비교됩니다.',
        ref: { app: 'wiki', label: '위키: 시작 벨소리 비교표', targetId: 'chime_comparison' },
      },
      {
        label: '갤러리: 차임벨 분석글',
        reason: '동호인들 사이에서 어떤 주파수 분석이 오갔는지 댓글까지 함께 보십시오.',
        ref: { app: 'community', label: '갤러리: 차임벨 분석글', targetId: 'cm_04' },
      },
      {
        label: '한울통신 #1~#2',
        reason: '당시 전파 연구회 회원들이 직접 들은 방송 길이와 느낌을 교차 확인합니다.',
        ref: { app: 'bbs', label: '한울통신 #1~#2', targetId: 'bbs_01' },
      },
      {
        label: '문서함: 공식 조사 요약',
        reason: '정부가 발표한 결론과 실제 녹취가 어디서 어긋나는지 확인하시면 됩니다.',
        ref: { app: 'docs', label: '문서함: 공식 조사 요약', targetId: 'doc_01' },
      },
    ],
    hints: [
      '먼저 공식 발표가 맞는지부터 의심해 보십시오. 방송이 시작될 때 늘 똑같이 울리던 짧은 벨소리에 출처가 숨어 있습니다.',
      '[위키 > 시작 벨소리 비교표]와 [한울통신 #1~#2]를 나란히 보시면 됩니다. [운암 갤러리]에서 "차임벨"로 검색해 보셔도 좋습니다.',
      '4음 차임벨은 북한 방송이 아니라 1983년 국내 비밀 사업인 [목련 사업]의 신호음과 일치합니다. 제1장 보고서에 이어 채워 보십시오.',
    ],
  },
  2: {
    title: '제2장 · 1983년 허위 철거와 기름 유출',
    searchTip: '운암 갤러리에서 "발파" 또는 "D-06" 검색',
    route: [
      {
        label: '문서함: D-03 수질 검사표',
        reason: '저수지에서 검출된 기름 성분이 정확히 무엇인지 여기서부터 확인하십시오.',
        ref: { app: 'docs', label: '문서함: D-03 수질 검사표', targetId: 'doc_03' },
      },
      {
        label: '문서함: D-05 발파 허가서',
        reason: '1992년 7월 초 누가 무리하게 산길 발파를 강행했는지 결재자를 찾습니다.',
        ref: { app: 'docs', label: '문서함: D-05 발파 허가서', targetId: 'doc_05' },
      },
      {
        label: '문서함: D-06 정산서 (0217)',
        reason: '잠긴 문서를 열어 1983년 시설 철거가 실제로 이뤄졌는지 대조해 보십시오.',
        ref: { app: 'docs', label: '문서함: D-06 정산서', targetId: 'doc_06' },
      },
      {
        label: '갤러리: 저수지 기름띠',
        reason: '발표된 내용보다 현장에서 먼저 본 주민·방문객 증언을 확인합니다.',
        ref: { app: 'community', label: '갤러리: 저수지 기름띠', targetId: 'cm_06' },
      },
      {
        label: '위키: 권오성',
        reason: '1983년 목련 사업을 지휘하고 9년 뒤 다시 개입한 책임자의 이력을 정리합니다.',
        ref: { app: 'wiki', label: '위키: 권오성', targetId: 'person_kwon' },
      },
    ],
    hints: [
      '9년 전 끝났다고 발표된 사업의 기름이 1992년에 다시 나왔습니다. 두 시점을 잇는 공사와 인물 두 명을 찾으시면 됩니다.',
      '[문서함 > D-03 수질 검사표 · D-05 발파 허가서 · D-06 정산서]가 핵심입니다. [운암 갤러리]에서 "발파"나 "기름띠"도 검색해 보십시오.',
      '잠긴 [D-06 정산서] 암호는 방송이 멈추는 정파 시각 4자리(0217)입니다. 권오성 실장의 허위 철거·공금 횡령과 오병철 군수의 무허가 발파를 연결하십시오.',
    ],
  },
  3: {
    title: '제3장 · 4자리 숫자와 지하의 첫 생존자',
    searchTip: '운암 갤러리에서 "장태식" 또는 "4자리" 검색',
    route: [
      {
        label: '전파: 1143 kHz 로그',
        reason: '먼저 4자리 숫자가 날짜별로 어떻게 달라지는지 흐름을 훑어보십시오.',
        ref: { app: 'media', label: '전파: 1143 kHz 로그', targetId: 'logs' },
      },
      {
        label: '문서함: D-08 숫자 읽는 법',
        reason: '방금 본 로그가 암호가 아니라 자동 수치 보고라는 기준표를 확인합니다.',
        ref: { app: 'docs', label: '문서함: D-08 숫자 읽는 법', targetId: 'doc_08' },
      },
      {
        label: '문서함: D-02 자동 연결',
        reason: '정파 시각(02:17)마다 어떤 보조 전원이 지하 제어실과 이어지는지 살펴봅니다.',
        ref: { app: 'docs', label: '문서함: D-02 자동 연결', targetId: 'doc_02' },
      },
      {
        label: '문서함: D-07 장태식 편지',
        reason: '숫자 뒤에 실제로 갇힌 사람이 있었는지 육필 기록으로 확인하십시오.',
        ref: { app: 'docs', label: '문서함: D-07 장태식 편지', targetId: 'doc_07' },
      },
      {
        label: '갤러리: 4자리 숫자 해독',
        reason: '다른 청취자들이 같은 날짜에 어떤 변화를 눈치챘는지 맞춰 봅니다.',
        ref: { app: 'community', label: '갤러리: 4자리 숫자 해독', targetId: 'cm_09' },
      },
    ],
    hints: [
      '4자리 숫자는 사람이 부른 간첩 암호가 아닐 가능성이 큽니다. 기계가 스스로 보고하는 수치로 읽어 보십시오.',
      '[전파·자료실 > 1143 kHz 로그]와 [난수 해독기]를 여신 뒤, [문서함 D-02 · D-07 · D-08]을 순서대로 맞춰 보시면 바로 풀립니다.',
      '예비 UPS (비상 배터리)가 켜지며 지하 B2 제어실과 이어졌고, 1992-07-15부터 장태식 씨가 CW TEST 접점 (모스 버튼)으로 생존 신호를 보냈습니다.',
    ],
  },
  4: {
    title: '제4장 · 박도현 실종과 봉쇄된 입구',
    searchTip: '운암 갤러리에서 "HL0-DHY", "용접", "E-7" 검색',
    route: [
      {
        label: '전파: 삼각측량 지도',
        reason: '먼저 세 지점을 모두 눌러 신호가 모이는 정확한 격자 칸부터 잡아 보십시오.',
        ref: { app: 'media', label: '전파: 삼각측량 지도', targetId: 'map' },
      },
      {
        label: '전파: CW 모스 분석기',
        reason: '잡음 속에 섞인 빠른 모스 신호가 누구의 손버릇인지 확인합니다.',
        ref: { app: 'media', label: '전파: CW 모스 분석기', targetId: 'morse' },
      },
      {
        label: '갤러리: 박도현 실종 전 글',
        reason: '산에 오르기 직전 남긴 방향 탐지 단서와 장비를 확인하십시오.',
        ref: { app: 'community', label: '갤러리: 박도현 실종 전 글', targetId: 'cm_12' },
      },
      {
        label: '문서함: D-09 용접 일지',
        reason: '박도현 씨가 오른 다음 날 숲속 입구에서 무슨 일이 있었는지 대조합니다.',
        ref: { app: 'docs', label: '문서함: D-09 용접 일지', targetId: 'doc_09' },
      },
      {
        label: '위키: 박도현',
        reason: '실종 날짜와 동호회 별명, 장비 기록을 한꺼번에 정리합니다.',
        ref: { app: 'wiki', label: '위키: 박도현', targetId: 'person_park' },
      },
    ],
    hints: [
      '이번 장부터 새로 열린 [전파·자료실] 도구들이 핵심입니다. 신호가 어디서 나왔는지 지도 위에서 직접 교차시켜 보십시오.',
      '[삼각측량 지도]의 3개 지점을 모두 클릭하고, [CW 모스 분석기]와 [문서함 D-09 용접 일지], 한울통신 [쪽지함]을 함께 열어 보십시오.',
      '대학생 박도현(HL0-DHY)이 야기 안테나 (방향 탐지)로 찾은 칸은 E-7입니다. 1992-07-21 밤 오른 뒤 다음 날(1992-07-22) 상부 보수 수직구가 용접 봉쇄됐습니다.',
    ],
  },
  5: {
    title: '제5장 · 윤서연의 날짜 모순과 숫자 ‘03’',
    searchTip: '운암 갤러리에서 "윤서연", "ROM-83A", "03" 검색',
    route: [
      {
        label: '문서함: D-10 사망/이사 표',
        reason: '가장 선명한 시간 모순입니다. 사망 기록일과 전입신고 날짜를 먼저 비교하십시오.',
        ref: { app: 'docs', label: '문서함: D-10 사망/이사 표', targetId: 'doc_10' },
      },
      {
        label: '문서함: D-11 ROM-83A',
        reason: '기존 녹음 칩에 들어 있는 음성과 1992년 방송을 대조해 보십시오.',
        ref: { app: 'docs', label: '문서함: D-11 ROM-83A', targetId: 'doc_11' },
      },
      {
        label: '문서함: D-13 윤서연 쪽지',
        reason: '그녀가 1983년에 무엇을 빼내려 했는지 직접 남긴 기록을 읽습니다.',
        ref: { app: 'docs', label: '문서함: D-13 윤서연 쪽지', targetId: 'doc_13' },
      },
      {
        label: '갤러리: 9초 음성·03 분석',
        reason: '7월 31일 인원 숫자가 갑자기 03으로 바뀐 정황을 맞춰 봅니다.',
        ref: { app: 'community', label: '갤러리: 9초 음성·03 분석', targetId: 'cm_16' },
      },
      {
        label: '위키: 지하 B3 구역',
        reason: '제어실 아래층과 마지막 모스 신호가 가리키는 방향을 확인하십시오.',
        ref: { app: 'wiki', label: '위키: 지하 B3 구역', targetId: 'b3_record' },
      },
    ],
    hints: [
      '두 사람만 들어갔다면 인원 숫자는 02여야 합니다. 기록에서 설명되지 않는 세 번째 인물과 날짜가 어긋난 서류를 찾으십시오.',
      '[문서함 D-10 · D-11 · D-13]과 위키 [지하 B3 구역]을 대조하시면 됩니다. [운암 갤러리]에서 "윤서연" 또는 "03"을 검색해 보십시오.',
      '윤서연은 목련 원부를 숨기려다 1983-11-12 사망 처리됐고 나흘 뒤 이사 신고됐습니다. ROM-83A에 없는 말이 녹음됐으며, 1992-07-31 인원 03과 함께 [B3(아래) · 우리 아님 · 03] 신호가 남았습니다.',
    ],
  },
  6: {
    title: '제6장 · 1999년 12월 30일 새벽의 삭제',
    searchTip: '운암 갤러리에서 "033" 또는 "2000년" 검색',
    route: [
      {
        label: '위키: 접속 및 수정 기록',
        reason: '박민수 씨가 평소 접속하던 지역과 사건 새벽의 지역번호를 먼저 비교하십시오.',
        ref: { app: 'wiki', label: '위키: 접속 및 수정 기록', targetId: 'log_1999' },
      },
      {
        label: '위키: 대문 (변경 이력)',
        reason: '새로 열린 [변경 이력(Diff)] 탭에서 새벽에 무엇이 지워졌는지 직접 확인합니다.',
        ref: { app: 'wiki', label: '위키: 대문 (변경 이력)', targetId: 'main' },
      },
      {
        label: '갤러리: 새벽 위키 삭제 목격',
        reason: '그 시간대에 화면을 보고 있던 이용자가 남긴 실시간 목격 글을 읽습니다.',
        ref: { app: 'community', label: '갤러리: 새벽 위키 삭제 목격', targetId: 'cm_17' },
      },
      {
        label: '문서함: D-14 철거 공고',
        reason: '2000년 1월 1일에 다시 예정된 작업과 시각을 확인하십시오.',
        ref: { app: 'docs', label: '문서함: D-14 철거 공고', targetId: 'doc_14' },
      },
      {
        label: '한울통신 #8 마지막 9초',
        reason: '녹음 말미에 남았던 9초 음성의 의미를 마지막으로 연결합니다.',
        ref: { app: 'bbs', label: '한울통신 #8 마지막 9초', targetId: 'bbs_08' },
      },
    ],
    hints: [
      '지금은 1999년 연말입니다. 이 백업을 남긴 박민수 씨 본인에게 무슨 일이 생겼는지 위키의 수정 흔적을 따라가 보십시오.',
      '위키 [접속 및 수정 기록]과 [대문 > 변경 이력(Diff)] 탭이 이제 열렸습니다. [문서함 D-14]와 [한울통신 #8]까지 함께 보시면 됩니다.',
      '서울 영등포(02)에서만 접속하던 박민수 씨와 달리, 1999-12-30 02:18 익명 계정(guest_033)이 강원 지역번호 033에서 문서 무단 삭제를 일으켰습니다. 예고된 시각은 2000-01-01 02:17입니다.',
    ],
  },
}

const CHAR_DELAY_MS = 22

export const MessengerApp: React.FC<MessengerAppProps> = ({
  collectedClues,
  visitedApps,
  unlockedApps,
  draftAnswers,
  solvedChapters,
  visitedWiki = [],
  readDocs = [],
  readBbs = [],
  readCommunity = [],
  onOpenApp,
  onJumpRef,
}) => {
  const [hintMessages, setHintMessages] = useState<ChatMessage[]>([])
  const [completedIds, setCompletedIds] = useState<string[]>([])
  const [charCountById, setCharCountById] = useState<Record<string, number>>({})
  const [openedMediaTabs, setOpenedMediaTabs] = useState<string[]>([])
  const logRef = useRef<HTMLDivElement | null>(null)

  const extraClueCount = collectedClues.filter((id) => !STARTER_CLUE_IDS.includes(id)).length
  const hasSolvedAny = solvedChapters.length > 0
  const step1Done = extraClueCount >= 1 || hasSolvedAny
  const step2Done = visitedApps.includes('bbs') || visitedApps.includes('docs') || hasSolvedAny
  const step3Done = visitedApps.includes('media') || hasSolvedAny
  const step4Done = Object.values(draftAnswers).some((v) => v.trim().length > 0) || hasSolvedAny
  const step5Done = solvedChapters.includes(1)

  const tutorialSteps = [
    { done: step1Done, label: '위키 노란 단서 1개 수집' },
    { done: step2Done, label: '한울통신 · 문서함 열람' },
    { done: step3Done, label: '전파·자료실 해독기 확인' },
    { done: step4Done, label: '보고서 제1장 빈칸 입력' },
    { done: step5Done, label: '제1장 검증 완료하기' },
  ]
  const tutDoneCount = tutorialSteps.filter((s) => s.done).length

  const activeChapter = REPORT_CHAPTERS.find((c) => !solvedChapters.includes(c.id)) ?? null
  const activeGuide = activeChapter ? CHAPTER_GUIDES[activeChapter.id] : null

  const isRefVisited = (ref: ReportRefLink): boolean => {
    if (!ref.targetId) return visitedApps.includes(ref.app)
    if (ref.app === 'wiki') return visitedWiki.includes(ref.targetId)
    if (ref.app === 'docs') return readDocs.includes(ref.targetId)
    if (ref.app === 'bbs') return readBbs.includes(ref.targetId)
    if (ref.app === 'community') return readCommunity.includes(ref.targetId)
    if (ref.app === 'media') return openedMediaTabs.includes(ref.targetId)
    return visitedApps.includes(ref.app)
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

  const routeWithStatus = activeGuide
    ? activeGuide.route.map((step) => ({
        ...step,
        done: isRefVisited(step.ref),
        locked: !unlockedApps.includes(step.ref.app),
      }))
    : []

  const nextUnreadStep = routeWithStatus.find((s) => !s.done && !s.locked) ?? null
  const routeDoneCount = routeWithStatus.filter((s) => s.done).length

  // Count how many progressive hints were already asked for the current chapter (pure derivation)
  const chapterHintCount = activeChapter
    ? hintMessages.filter((m) => m.hintChapter === activeChapter.id).length
    : 0
  const nextHintTier = activeChapter ? Math.min(3, (chapterHintCount % 3) + 1) : 1

  // Single clear "What should I do RIGHT NOW?" directive connected smoothly to the exact next unread source
  const currentDirective = useMemo(() => {
    if (!step1Done) {
      return {
        text: 'STEP 1 · 먼저 [운암 위키]를 열고 노란색으로 강조된 단서를 1개 클릭해 보십시오. 거기서부터 자료를 이어 드리겠습니다.',
        actionLabel: '운암 위키 열기 →',
        onAction: () => jumpTo({ app: 'wiki', label: '위키: 1143 kHz 사건', targetId: 'incident_1143' }),
      }
    }
    if (!step2Done) {
      return {
        text: 'STEP 2 · 방금 도착한 [한울통신]이나 [문서함]을 열어 위키 기록과 어긋나는 지점을 맞춰 보십시오.',
        actionLabel: '한울통신 열기 →',
        onAction: () => jumpTo({ app: 'bbs', label: '한울통신 #1~#2', targetId: 'bbs_01' }),
      }
    }
    if (!step3Done) {
      return {
        text: 'STEP 3 · [전파·자료실]도 열렸습니다. 1143 kHz 로그와 난수 해독기 구성을 한 번 살펴보시면 전체 그림이 보입니다.',
        actionLabel: '전파·자료실 열기 →',
        onAction: () => jumpTo({ app: 'media', label: '전파: 1143 kHz 로그', targetId: 'logs' }),
      }
    }
    if (!activeChapter || !activeGuide) {
      return {
        text: '모든 검증을 마치셨습니다. [조사 보고서] 상단의 [최종 보고서 전송 (결말)]을 눌러 마무리해 주십시오.',
        actionLabel: '최종 보고서 열기 →',
        onAction: () => onOpenApp('report'),
      }
    }
    if (!step5Done) {
      if (nextUnreadStep) {
        return {
          text: `STEP 4 · [${nextUnreadStep.label}] — ${nextUnreadStep.reason}`,
          actionLabel: '바로 열기 →',
          onAction: () => jumpTo(nextUnreadStep.ref),
        }
      }
      return {
        text: 'STEP 4 · 제1장 자료를 모두 확인하셨습니다. [조사 보고서] 빈칸을 채운 뒤 [이 장 검증하기]를 눌러 보십시오.',
        actionLabel: '조사 보고서 열기 →',
        onAction: () => onOpenApp('report'),
      }
    }
    if (nextUnreadStep) {
      return {
        text: `제${activeChapter.id}장 추천 · [${nextUnreadStep.label}] — ${nextUnreadStep.reason}`,
        actionLabel: '자료 바로 열기 →',
        onAction: () => jumpTo(nextUnreadStep.ref),
      }
    }
    return {
      text: `제${activeChapter.id}장 핵심 자료를 모두 훑으셨습니다. 이제 [조사 보고서]에서 빈칸을 정리해 검증해 보십시오.`,
      actionLabel: `제${activeChapter.id}장 보고서 →`,
      onAction: () => onOpenApp('report'),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step1Done, step2Done, step3Done, step5Done, activeChapter, activeGuide, nextUnreadStep, onOpenApp, onJumpRef])

  const baseMessages: ChatMessage[] = useMemo(
    () => [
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
        text: '안녕하십니까. 지역 신문사 사회부 이수진 기자입니다. 박민수 씨가 남긴 백업 자료를 함께 검증하게 되었습니다. 찬찬히 짚어 가며 정리해 보겠습니다.',
        unlocked: true,
      },
      {
        id: 'm3',
        time: '23:41',
        sender: 'sujin',
        text: '자료가 방대해서 한꺼번에 펼치면 흐름을 놓치기 쉽습니다. 위쪽 [취재 동선] 순서대로 하나씩 열어 보실 수 있게 각 장마다 묶어 두었습니다. 먼저 [운암 위키]와 [조사 보고서]부터 드립니다.',
        unlocked: true,
      },
      {
        id: 'm3b',
        time: '23:41',
        sender: 'sujin',
        text: '우선 [운암 위키]에서 노란색으로 표시된 단서를 하나만 클릭해 수집해 주십시오. 그 단서를 기준으로 제가 다음 자료들을 자연스럽게 연결해 드리겠습니다. 개인 메모는 [메모장]에 적어두시면 편합니다.',
        unlocked: true,
      },
      {
        id: 'm4',
        time: '23:42',
        sender: 'sujin',
        text: '확인했습니다. 정상 수집되었습니다. 이제 1차 교차 검증용 [운암 갤러리]·[한울통신]·[문서함]을 바탕화면에 추가했습니다. 커뮤니티 검색창은 댓글 속 내용까지 찾아주니, 막힐 때 검색어 팁을 참고해 보십시오.',
        unlocked: step1Done,
      },
      {
        id: 'm5',
        time: '23:43',
        sender: 'sujin',
        text: '좋습니다. [전파·자료실]도 함께 열었습니다. 지금은 1차 로그와 난수 해독기만 보이지만, 앞선 사실을 확인하면 모스 분석기·삼각측량 지도·현장 사진이 차례대로 공개됩니다.',
        unlocked: step2Done,
      },
      {
        id: 'm6',
        time: '23:45',
        sender: 'sujin',
        text: '준비는 충분합니다. 먼저 ‘시작 벨소리가 정말 북한 방송 것인가?’라는 질문 하나만 잡고 [위키 > 시작 벨소리 비교표]와 [한울통신 #1~#2]를 맞춰 보십시오. 막히시면 [? 현재 힌트 요청]을 누르실 때마다 단계별로 안내해 드리겠습니다.',
        unlocked: step3Done,
      },
      {
        id: 'm7',
        time: '23:49',
        sender: 'sujin',
        text: '제1장 검증이 깔끔하게 끝났습니다. 대남 난수 혼선 발표는 사실과 달랐습니다. 여기서 질문이 이어집니다. 1983년 ‘목련 사업’의 신호가 왜 하필 9년 뒤 1992년 7월에 다시 움직였을까요? 제보 속 저수지 기름띠가 걸립니다. 새로 열린 [문서함 D-03 수질 검사표]부터 시작해 [D-05]·[D-06] 순으로 살펴보시겠습니까?',
        unlocked: solvedChapters.includes(1),
      },
      {
        id: 'm8',
        time: '23:55',
        sender: 'sujin',
        text: '1983년 허위 철거와 1992년 무허가 발파가 겹쳐 냉각제 PCB가 흘러나왔군요. 그런데 단순 오염 사고라면 설명되지 않는 점이 하나 더 있습니다. 왜 매일 새벽 4자리 숫자가 20일 가까이 이어졌을까요? [전파·자료실 > 1143 kHz 로그]의 변화를 먼저 훑으신 뒤, [문서함 D-08]·[D-02]·[D-07]로 연결해 보시면 의문이 풀립니다.',
        unlocked: solvedChapters.includes(2),
      },
      {
        id: 'm9',
        time: '00:02',
        sender: 'sujin',
        text: '숫자는 암호가 아니라 지하 상태를 알리는 자동 보고였고, 장태식 씨가 안에서 생존 신호를 보내고 있었습니다. 그런데 로그 후반부에서 인원이 ‘01’ 이상으로 늘어납니다. 누가 더 들어갔는지 추적해야 합니다. 새로 열린 [전파·자료실 > 삼각측량 지도]에서 세 지점을 모두 눌러 위치를 잡으시고, [CW 모스 분석기]와 [D-09 용접 일지], 한울통신 [쪽지함]으로 이어 보십시오.',
        unlocked: solvedChapters.includes(3),
      },
      {
        id: 'm10',
        time: '00:11',
        sender: 'sujin',
        text: '박도현 씨가 E-7 칸의 상부 보수 수직구로 내려간 다음 날, 누군가 입구를 용접해 막아 버렸습니다. 이제 두 사람만 남았을 텐데, 마지막 기록에는 숫자 ‘03’과 정체불명의 여성 목소리가 찍혀 있습니다. 새로 공개된 [문서함 D-10 사망/이사 표]의 날짜 모순부터 보신 뒤, [D-11 ROM-83A]·[D-13]·위키 [지하 B3 구역]으로 차근차근 들어가 보겠습니다.',
        unlocked: solvedChapters.includes(4),
      },
      {
        id: 'm11',
        time: '00:19',
        sender: 'sujin',
        text: '1983년에 사망 처리된 윤서연 씨가 나흘 뒤 이사 신고를 했고, 녹음 칩에 없는 말이 1992년 방송에 흘러나왔습니다. 이제 마지막 단계입니다. 박민수 씨가 남긴 위키 기록 자체가 12월 30일 새벽에 무단 삭제됐습니다. 먼저 [위키 > 접속 및 수정 기록]에서 지역번호 변화를 확인하신 뒤, [대문 > 변경 이력(Diff)]과 [D-14 철거 공고]를 나란히 읽어 보시면 끝까지 이어집니다.',
        unlocked: solvedChapters.includes(5),
      },
      {
        id: 'm12',
        time: '23:59',
        sender: 'sujin',
        text: '1983년부터 1999년까지 모든 고리를 끝까지 검증해 주셨습니다. 진심으로 수고 많으셨습니다. [인물 관계도]·잠금 문서(0217)·모스 해독·삼각측량까지 끝내면 보고서 결말이 달라집니다. 준비되셨을 때 [조사 보고서] 상단의 [최종 보고서 전송]으로 마무리해 주십시오.',
        unlocked: solvedChapters.includes(6),
      },
    ],
    [step1Done, step2Done, step3Done, solvedChapters]
  )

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

  const askHint = () => {
    retroAudio.playNewMail()
    const id = `hint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    if (!activeChapter || !activeGuide) {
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
    const text = `[제${activeChapter.id}장 참고 · ${tierLabel}] ${activeGuide.hints[tier - 1]}`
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

  const quickButtons: { id: AppId; label: string }[] = [
    { id: 'wiki', label: '🌐 위키' },
    { id: 'community', label: '🗨 갤러리' },
    { id: 'bbs', label: '💻 한울' },
    { id: 'docs', label: '📁 문서' },
    { id: 'media', label: '📻 전파' },
    { id: 'report', label: '📝 보고서' },
    { id: 'notepad', label: '🗒 메모' },
  ]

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
          {step5Done && activeChapter
            ? `제${activeChapter.id}장 · ${routeDoneCount}/${routeWithStatus.length}`
            : `가이드 ${tutDoneCount}/5`}
        </div>
      </div>

      {/* Single Clear Current Objective connected to exact next unread source */}
      <div className="msg-next-goal">
        <div className="msg-next-goal-text">
          <strong>지금 할 일:</strong> {currentDirective.text}
        </div>
        <button type="button" className="win98-btn win98-btn-primary" onClick={currentDirective.onAction}>
          {currentDirective.actionLabel}
        </button>
      </div>

      {/* Ordered Chapter Route Strip — click to jump directly to the exact file */}
      {activeGuide && (
        <div className="msg-route-box">
          <div className="msg-route-head">
            <span className="msg-route-title">취재 동선 (추천 순서) · {activeGuide.title}</span>
            <span className="msg-route-progress">
              {routeDoneCount}/{routeWithStatus.length} 확인
            </span>
          </div>
          <div className="msg-route-steps">
            {routeWithStatus.map((step, idx) => {
              const isNext = nextUnreadStep?.label === step.label
              return (
                <button
                  key={`${step.ref.app}-${step.ref.targetId ?? idx}`}
                  type="button"
                  className={`msg-route-btn ${step.done ? 'is-done' : ''} ${isNext ? 'is-next' : ''} ${step.locked ? 'is-locked' : ''}`}
                  title={step.locked ? '이전 단계를 진행하면 전달되는 자료입니다.' : step.reason}
                  onClick={() => jumpTo(step.ref)}
                >
                  <span className="msg-route-num">
                    {step.done ? '✓' : step.locked ? '🔒' : isNext ? '▶' : idx + 1}
                  </span>
                  <span>{step.label}</span>
                </button>
              )
            })}
          </div>
          <div className="msg-search-tip">🔎 검색 팁: {activeGuide.searchTip}</div>
        </div>
      )}

      {/* Interactive Tutorial Checklist (compact, shown only during Ch1 onboarding) */}
      {!step5Done && (
        <div className="msg-checklist">
          <div className="msg-checklist-title">초기 조사 절차 (단계별 자료 전달)</div>
          <div className="msg-checklist-grid">
            {tutorialSteps.map((st, idx) => (
              <div key={idx} className={`msg-check-item ${st.done ? 'is-done' : ''}`}>
                <span>{st.done ? '☑' : '☐'}</span> {st.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Log */}
      <div
        className="msg-chat-log"
        ref={logRef}
        onClick={skipTyping}
        title={typingId ? '클릭하면 바로 전체 문장 표시' : undefined}
      >
        {renderedMessages.map((m) => {
          const isTyping = m.id === typingId
          const displayText = isTyping ? m.text.slice(0, typingChars) : m.text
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
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Quick Action Bar */}
      <div className="msg-actions">
        <button type="button" className="win98-btn win98-btn-primary" onClick={askHint}>
          ? 현재 힌트 요청 {activeChapter ? `(${nextHintTier}/3)` : ''}
        </button>
        {quickButtons.map((btn) => {
          const isUnlocked = unlockedApps.includes(btn.id)
          return (
            <button
              key={btn.id}
              type="button"
              className="win98-btn"
              disabled={!isUnlocked}
              title={isUnlocked ? `${btn.label} 열기` : '이전 단계를 진행하면 전달됩니다'}
              onClick={() => onOpenApp(btn.id)}
            >
              {isUnlocked ? btn.label : `🔒 ${btn.label.replace(/^[^\s]+\s/, '')}`}
            </button>
          )
        })}
      </div>
    </div>
  )
}

