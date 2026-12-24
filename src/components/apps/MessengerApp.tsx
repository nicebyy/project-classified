import React, { useMemo, useState } from 'react'
import { STARTER_CLUE_IDS } from '../../data/clues'
import { REPORT_CHAPTERS } from '../../data/reports'
import type { AppId } from '../../types'
import { retroAudio } from '../../utils/audio'

interface MessengerAppProps {
  collectedClues: string[]
  visitedApps: AppId[]
  draftAnswers: Record<string, string>
  solvedChapters: number[]
  onOpenApp: (id: AppId) => void
}

interface ChatMessage {
  id: string
  time: string
  sender: 'sujin' | 'system' | 'player'
  text: string
  unlocked: boolean
}

const CHAPTER_HINTS: Record<number, string> = {
  1: '1장은 [위키 > 호출 시그널 비교표]랑 [한울통신 #1~#2]만 대조하면 금방 풀려! 4음 차임벨이 어디 사업 건지 봐.',
  2: '2장은 [문서함 > D-03 수질, D-05 발파, D-06 정산서]가 핵심이야. 잠긴 문서는 정파 시각 4자리(0217)로 열려.',
  3: '3장은 [문서함 > D-02, D-07, D-08]이랑 [전파·자료실 > 1143 kHz 로그]의 4자리 코드 변화를 맞춰 보면 돼.',
  4: '4장은 [전파·자료실 > 지도]에서 수신소 3개를 다 찍어봐! 격자 좌표가 딱 떠. D-09 용접 일지도 꼭 보고.',
  5: '5장은 [문서함 > D-10 검안서 대조표, D-11 ROM-83A 규격표, D-13 서신]이랑 위키 [지하 B3 구역] 확인해!',
  6: '마지막 6장은 위키 [대문]과 [수직구]의 [변경 이력(Diff)] 탭, 그리고 [접속 및 변경 이력 감사] 국번(033)만 보면 끝이야!',
}

export const MessengerApp: React.FC<MessengerAppProps> = ({
  collectedClues,
  visitedApps,
  draftAnswers,
  solvedChapters,
  onOpenApp,
}) => {
  const [hintReply, setHintReply] = useState<string[]>([])

  const extraClueCount = collectedClues.filter((id) => !STARTER_CLUE_IDS.includes(id)).length
  const step1Done = extraClueCount >= 1
  const step2Done = visitedApps.includes('bbs') || visitedApps.includes('docs')
  const step3Done = visitedApps.includes('media')
  const step4Done = Object.values(draftAnswers).some((v) => v.trim().length > 0) || solvedChapters.length > 0
  const step5Done = solvedChapters.includes(1)

  const tutorialSteps = [
    { done: step1Done, label: '위키·문서에서 강조된 단서 1개 이상 클릭해 수집하기' },
    { done: step2Done, label: '[한울통신] 또는 [문서함] 앱 열어보기' },
    { done: step3Done, label: '[전파·자료실] 열어 로그·모스·지도 살펴보기' },
    { done: step4Done, label: '[조사 보고서] 제1장 빈칸에 단서 1개 이상 넣어보기' },
    { done: step5Done, label: '[이 장 검증하기]로 제1장 완료하기' },
  ]
  const tutDoneCount = tutorialSteps.filter((s) => s.done).length

  const messages: ChatMessage[] = useMemo(
    () => [
      {
        id: 'm1',
        time: '23:40',
        sender: 'system',
        text: '이수진(sujin_92)님이 접속했습니다. [project-classified 공동 조사 채널]',
        unlocked: true,
      },
      {
        id: 'm2',
        time: '23:40',
        sender: 'sujin',
        text: '안녕, 이수진이야. 민수한테 백업 넘겨받았지? 지금 민수가 령하산 간 뒤로 연락이 안 돼서… 나도 여기서 같이 확인하고 있어.',
        unlocked: true,
      },
      {
        id: 'm3',
        time: '23:41',
        sender: 'sujin',
        text: '처음엔 창이 많아서 헷갈릴 수 있어. 우선 [령하 위키] 본문에서 노란색으로 표시된 단서를 하나 클릭해 봐. 수첩에 바로 저장돼!',
        unlocked: true,
      },
      {
        id: 'm4',
        time: '23:42',
        sender: 'sujin',
        text: '오, 단서 수집 잘했네! 이제 [한울통신](파란 화면 PC통신)이랑 [문서함] 공문도 같이 들춰봐. 위키랑 말이 어긋나는 부분이 보일 거야.',
        unlocked: step1Done,
      },
      {
        id: 'm5',
        time: '23:43',
        sender: 'sujin',
        text: '잘 따라오고 있어. [전파·자료실]에는 20일치 숫자 로그랑 모스 부호 소리, 삼각측량 지도, 현장 사진이 다 들어있어.',
        unlocked: step2Done,
      },
      {
        id: 'm6',
        time: '23:45',
        sender: 'sujin',
        text: '좋아! 이제 모은 단서로 [조사 보고서] 제1장 빈칸을 채우고 [이 장 검증하기]를 눌러봐. 틀려도 패널티 없으니까 편하게 맞춰도 돼.',
        unlocked: step3Done,
      },
      {
        id: 'm7',
        time: '23:49',
        sender: 'sujin',
        text: '제1장 뚫었구나!! 역시 내 예상대로 북한 난수 혼선이 아니었어. 이제부터 막히면 아래 [지금 힌트 줘] 버튼 눌러. 내가 바로 체크해 줄게.',
        unlocked: solvedChapters.includes(1),
      },
      {
        id: 'm8',
        time: '23:55',
        sender: 'sujin',
        text: '1983년 허위 철거랑 1992년 PCB 유출까지 연결되네… 이거 그냥 시골 괴담이 아니야. 4자리 숫자를 [난수 해독기]에 넣어보자.',
        unlocked: solvedChapters.includes(2),
      },
      {
        id: 'm9',
        time: '00:02',
        sender: 'sujin',
        text: '방금 한울통신 [쪽지함]에 잠겨 있던 1993년 정해강 쪽지가 복원됐대! 꼭 읽어봐. 생각보다 훨씬 깊다…',
        unlocked: solvedChapters.includes(3),
      },
      {
        id: 'm10',
        time: '00:11',
        sender: 'sujin',
        text: '7월 22일 수직구 용접… 소름 돋네. 위키에 잠겨 있던 [지하 B3 구역 (비공개)]가 이제 열렸을 거야.',
        unlocked: solvedChapters.includes(4),
      },
      {
        id: 'm11',
        time: '00:19',
        sender: 'sujin',
        text: '검안서 날짜랑 ROM-83A 규격까지 전부 안 맞아… 이제 마지막 제6장이야. 12월 30일 새벽 위키에 누가 들어왔는지 [Diff]로 확인해 줘.',
        unlocked: solvedChapters.includes(5),
      },
      {
        id: 'm12',
        time: '23:59',
        sender: 'sujin',
        text: '전부 정리했구나. 고마워. [조사 보고서] 상단의 [최종 보고서 전송] 버튼을 눌러줘.…자정이 거의 다 됐네. 민수가 무사했으면 좋겠다.',
        unlocked: solvedChapters.includes(6),
      },
    ],
    [step1Done, step2Done, step3Done, solvedChapters]
  )

  const visibleMessages = messages.filter((m) => m.unlocked)

  const askHint = () => {
    retroAudio.playNewMail()
    const nextCh = REPORT_CHAPTERS.find((c) => !solvedChapters.includes(c.id))
    if (!nextCh) {
      setHintReply((prev) => [
        ...prev.slice(-2),
        '수진: 6장 전부 완료했어! [조사 보고서]의 [최종 보고서 전송 (결말)] 버튼을 누르면 돼. 원하면 [인물 관계도]도 마저 채워보고!',
      ])
    } else {
      setHintReply((prev) => [
        ...prev.slice(-2),
        `수진 [제${nextCh.id}장 힌트]: ${CHAPTER_HINTS[nextCh.id]}`,
      ])
    }
  }

  return (
    <div className="msg-app">
      <div className="msg-profile">
        <div className="msg-avatar">수</div>
        <div className="msg-profile-info">
          <div className="msg-name">
            이수진 기자 <span className="msg-id">(sujin_92)</span>
          </div>
          <div className="msg-status">● 온라인 · 서민수의 대학 동기 · 공동 조사 보조</div>
        </div>
        <div className="msg-tut-pill">튜토리얼 {tutDoneCount}/5</div>
      </div>

      {/* Interactive Tutorial Checklist */}
      {!step5Done && (
        <div className="msg-checklist">
          <div className="msg-checklist-title">초기 조사 가이드 (자동 체크)</div>
          {tutorialSteps.map((st, idx) => (
            <div key={idx} className={`msg-check-item ${st.done ? 'is-done' : ''}`}>
              <span>{st.done ? '☑' : '☐'}</span> {st.label}
            </div>
          ))}
        </div>
      )}

      {/* Chat Log */}
      <div className="msg-chat-log">
        {visibleMessages.map((m) => (
          <div key={m.id} className={`msg-bubble-row msg-bubble-row--${m.sender}`}>
            {m.sender === 'system' ? (
              <div className="msg-system-line">{m.text}</div>
            ) : (
              <div className="msg-bubble">
                <div className="msg-bubble-meta">
                  <strong>{m.sender === 'sujin' ? '이수진' : '나'}</strong> · {m.time}
                </div>
                <div className="msg-bubble-text">{m.text}</div>
              </div>
            )}
          </div>
        ))}
        {hintReply.map((txt, idx) => (
          <div key={`hint-${idx}`} className="msg-bubble-row msg-bubble-row--sujin">
            <div className="msg-bubble msg-bubble--hint">
              <div className="msg-bubble-text">{txt}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Action Bar */}
      <div className="msg-actions">
        <button type="button" className="win98-btn win98-btn-primary" onClick={askHint}>
          ? 지금 힌트 줘
        </button>
        <button type="button" className="win98-btn" onClick={() => onOpenApp('wiki')}>
          🌐 위키
        </button>
        <button type="button" className="win98-btn" onClick={() => onOpenApp('bbs')}>
          💻 한울통신
        </button>
        <button type="button" className="win98-btn" onClick={() => onOpenApp('docs')}>
          📁 문서함
        </button>
        <button type="button" className="win98-btn" onClick={() => onOpenApp('media')}>
          📻 전파
        </button>
        <button type="button" className="win98-btn" onClick={() => onOpenApp('report')}>
          📝 보고서
        </button>
      </div>
    </div>
  )
}
