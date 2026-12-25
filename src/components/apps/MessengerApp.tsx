import React, { useEffect, useMemo, useRef, useState } from 'react'
import { STARTER_CLUE_IDS } from '../../data/clues'
import { REPORT_CHAPTERS } from '../../data/reports'
import type { AppId } from '../../types'
import { retroAudio } from '../../utils/audio'

interface MessengerAppProps {
  collectedClues: string[]
  visitedApps: AppId[]
  unlockedApps: AppId[]
  draftAnswers: Record<string, string>
  solvedChapters: number[]
  onOpenApp: (id: AppId) => void
}

interface ChatMessage {
  id: string
  time: string
  sender: 'sujin' | 'system'
  text: string
  unlocked: boolean
  isHint?: boolean
}

const CHAPTER_HINTS: Record<number, string> = {
  1: '제1장은 [위키 > 호출 시그널 비교표]와 [한울통신 #1~#2]를 대조해 보시면 바로 답이 나옵니다. 4음 차임벨의 출처를 확인해 주세요.',
  2: '제2장은 [문서함 > D-03 수질, D-05 발파, D-06 정산서]가 핵심입니다. 잠긴 문서는 정파 시각 4자리(0217)로 해제됩니다.',
  3: '제3장은 [문서함 > D-02, D-07, D-08]과 [전파·자료실 > 1143 kHz 로그]의 4자리 코드 변화를 교차 확인해 보시기 바랍니다.',
  4: '제4장은 [전파·자료실 > 지도]에서 수신소 3곳을 모두 선택해 교차 격자를 도출해 보세요. D-09 용접 일지도 함께 확인하시면 됩니다.',
  5: '제5장은 [문서함 > D-10 검안서 대조표, D-11 ROM-83A 규격표, D-13 서신]과 위키 [지하 B3 구역]을 대조해 주세요.',
  6: '마지막 제6장은 위키 [대문]·[상부 보수 수직구]의 [변경 이력(Diff)] 탭과 [접속 및 변경 이력 감사]의 국번(033)을 확인하시면 됩니다.',
}

const CHAPTER_NEXT_ACTION: Record<number, string> = {
  1: '제1장 조사 중 — [위키 > 호출 시그널 비교표] & [한울통신 #1~#2] 대조 후 보고서 제1장 검증',
  2: '제2장 조사 중 — [문서함 > D-03 수질 · D-05 발파 · D-06(암호 0217)] 확인',
  3: '제3장 조사 중 — [문서함 > D-02 · D-07 · D-08] & [전파·자료실 > 난수 해독기] 대조',
  4: '제4장 조사 중 — [전파·자료실 > 삼각측량 지도 · 모스 분석기] & [문서함 > D-09] 확인',
  5: '제5장 조사 중 — [문서함 > D-10 · D-11 · D-13] & [위키 > 지하 B3 구역] 대조',
  6: '제6장 조사 중 — [위키 > 대문·수직구 Diff 탭] & [접속 및 변경 이력 감사] 확인',
}

const CHAR_DELAY_MS = 22

export const MessengerApp: React.FC<MessengerAppProps> = ({
  collectedClues,
  visitedApps,
  unlockedApps,
  draftAnswers,
  solvedChapters,
  onOpenApp,
}) => {
  const [hintMessages, setHintMessages] = useState<ChatMessage[]>([])
  const [completedIds, setCompletedIds] = useState<string[]>([])
  const [charCountById, setCharCountById] = useState<Record<string, number>>({})
  const logRef = useRef<HTMLDivElement | null>(null)

  const extraClueCount = collectedClues.filter((id) => !STARTER_CLUE_IDS.includes(id)).length
  const step1Done = extraClueCount >= 1
  const step2Done = visitedApps.includes('bbs') || visitedApps.includes('docs')
  const step3Done = visitedApps.includes('media')
  const step4Done = Object.values(draftAnswers).some((v) => v.trim().length > 0) || solvedChapters.length > 0
  const step5Done = solvedChapters.includes(1)

  const tutorialSteps = [
    { done: step1Done, label: '[령하 위키]에서 강조된 단서 1개 이상 클릭해 수집하기' },
    { done: step2Done, label: '전달된 [한울통신] 또는 [문서함] 열어보기' },
    { done: step3Done, label: '전달된 [전파·자료실] 열어 로그·모스·지도 확인하기' },
    { done: step4Done, label: '[조사 보고서] 제1장 빈칸에 단서 1개 이상 입력하기' },
    { done: step5Done, label: '[이 장 검증하기]로 제1장 완료하기' },
  ]
  const tutDoneCount = tutorialSteps.filter((s) => s.done).length

  // Single clear "What should I do RIGHT NOW?" directive to eliminate overwhelm
  const currentDirective = useMemo(() => {
    if (!step1Done) {
      return {
        text: 'STEP 1 · [령하 위키]를 열고 노란색으로 강조된 단서를 1개 이상 클릭해 수집하세요.',
        actionApp: 'wiki' as AppId,
        actionLabel: '령하 위키 열기 →',
      }
    }
    if (!step2Done) {
      return {
        text: 'STEP 2 · 새로 도착한 [한울통신] 또는 [문서함]을 열어 위키 내용과 교차 확인하세요.',
        actionApp: 'bbs' as AppId,
        actionLabel: '한울통신 열기 →',
      }
    }
    if (!step3Done) {
      return {
        text: 'STEP 3 · 새로 도착한 [전파·자료실]에서 1143 kHz 로그·모스·지도를 살펴보세요.',
        actionApp: 'media' as AppId,
        actionLabel: '전파·자료실 열기 →',
      }
    }
    if (!step5Done) {
      return {
        text: 'STEP 4 · [조사 보고서] 제1장의 빈칸을 채운 뒤 [이 장 검증하기]를 눌러보세요.',
        actionApp: 'report' as AppId,
        actionLabel: '조사 보고서 열기 →',
      }
    }
    const nextCh = REPORT_CHAPTERS.find((c) => !solvedChapters.includes(c.id))
    if (!nextCh) {
      return {
        text: '모든 검증 완료! [조사 보고서] 상단의 [최종 보고서 전송 (결말)] 버튼을 눌러주세요.',
        actionApp: 'report' as AppId,
        actionLabel: '최종 보고서 열기 →',
      }
    }
    return {
      text: CHAPTER_NEXT_ACTION[nextCh.id],
      actionApp: 'report' as AppId,
      actionLabel: `제${nextCh.id}장 보고서 →`,
    }
  }, [step1Done, step2Done, step3Done, step5Done, solvedChapters])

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
        text: '안녕하십니까. 지역 신문사 사회부 이수진 기자입니다. 의뢰하신 박민수 씨 백업 자료의 공동 검증을 맡게 되었습니다. 잘 부탁드립니다.',
        unlocked: true,
      },
      {
        id: 'm3',
        time: '23:41',
        sender: 'sujin',
        text: '자료가 방대해서 한 번에 보내드리면 혼란스러우실 수 있습니다. 순서대로 하나씩 넘겨드리겠습니다. 먼저 바탕화면에 [령하 위키]와 [조사 보고서]를 보내드렸습니다.',
        unlocked: true,
      },
      {
        id: 'm3b',
        time: '23:41',
        sender: 'sujin',
        text: '우선 [령하 위키]를 열어 본문의 노란색 단서를 하나만 클릭해 수집해 보시겠습니까? 메모가 필요하시면 [메모장]도 자유롭게 쓰시면 됩니다.',
        unlocked: true,
      },
      {
        id: 'm4',
        time: '23:42',
        sender: 'sujin',
        text: '확인했습니다. 정상적으로 수집되었군요. 이제 교차 검증용으로 [한울통신](PC통신 백업)과 [문서함](관공서 사본)을 바탕화면에 추가 전송했습니다.',
        unlocked: step1Done,
      },
      {
        id: 'm5',
        time: '23:43',
        sender: 'sujin',
        text: '좋습니다. 마지막으로 [전파·자료실]을 열어두었습니다. 20일치 숫자 로그, 모스 부호 소리, 삼각측량 지도, 현장 사진이 보관되어 있습니다.',
        unlocked: step2Done,
      },
      {
        id: 'm6',
        time: '23:45',
        sender: 'sujin',
        text: '이제 모든 자료가 준비되었습니다. [조사 보고서] 제1장 빈칸을 채워 [이 장 검증하기]를 실행해 보십시오. 막히시면 언제든 아래 [? 현재 힌트 요청]을 눌러 주십시오.',
        unlocked: step3Done,
      },
      {
        id: 'm7',
        time: '23:49',
        sender: 'sujin',
        text: '제1장 검증을 마치셨군요. 훌륭합니다. 당국의 ‘북한 난수 혼선’ 발표는 사실과 다릅니다. 계속해서 제2장을 조사해 보겠습니다.',
        unlocked: solvedChapters.includes(1),
      },
      {
        id: 'm8',
        time: '23:55',
        sender: 'sujin',
        text: '1983년 허위 철거와 1992년 PCB 유출이 한 줄로 연결되었습니다. 단순한 지역 괴담이 아닙니다. 이제 4자리 코드를 [난수 해독기]로 분석해 보겠습니다.',
        unlocked: solvedChapters.includes(2),
      },
      {
        id: 'm9',
        time: '00:02',
        sender: 'sujin',
        text: '한울통신 [쪽지함]에 잠겨 있던 1993년 정해강 감리관의 쪽지가 복원되었습니다. 핵심 증언이니 반드시 열람해 보시기 바랍니다.',
        unlocked: solvedChapters.includes(3),
      },
      {
        id: 'm10',
        time: '00:11',
        sender: 'sujin',
        text: '7월 22일 수직구 용접 봉쇄 기록을 확인했습니다. 사안이 심각하군요. 위키의 비공개 문서 [지하 B3 구역] 열람 권한이 해제되었습니다.',
        unlocked: solvedChapters.includes(4),
      },
      {
        id: 'm11',
        time: '00:19',
        sender: 'sujin',
        text: '검안서 날짜와 ROM-83A 규격까지 모두 모순됩니다. 이제 마지막 제6장입니다. 12월 30일 새벽 위키의 [변경 이력(Diff)]을 확인해 주십시오.',
        unlocked: solvedChapters.includes(5),
      },
      {
        id: 'm12',
        time: '23:59',
        sender: 'sujin',
        text: '모든 검증을 마쳐 주셔서 감사합니다. [조사 보고서] 상단의 [최종 보고서 전송]으로 마무리하시면 됩니다. 저는 편집국 데스크에 송고 준비를 해두겠습니다.',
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
    const nextCh = REPORT_CHAPTERS.find((c) => !solvedChapters.includes(c.id))
    const text = !nextCh
      ? '제6장까지 모두 완료하셨습니다. [조사 보고서]의 [최종 보고서 전송 (결말)] 버튼을 진행해 주십시오. [인물 관계도]를 마저 완성하셔도 좋습니다.'
      : `[제${nextCh.id}장 참고] ${CHAPTER_HINTS[nextCh.id]}`
    const id = `hint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setHintMessages((prev) => [
      ...prev.slice(-2),
      { id, time: '방금', sender: 'sujin', text, unlocked: true, isHint: true },
    ])
  }

  const quickButtons: { id: AppId; label: string }[] = [
    { id: 'wiki', label: '🌐 위키' },
    { id: 'bbs', label: '💻 한울통신' },
    { id: 'docs', label: '📁 문서함' },
    { id: 'media', label: '📻 전파' },
    { id: 'report', label: '📝 보고서' },
    { id: 'notepad', label: '🗒 메모장' },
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
        <div className="msg-tut-pill">가이드 {tutDoneCount}/5</div>
      </div>

      {/* Single Clear Current Objective */}
      <div className="msg-next-goal">
        <div className="msg-next-goal-text">
          <strong>지금 할 일:</strong> {currentDirective.text}
        </div>
        <button
          type="button"
          className="win98-btn win98-btn-primary"
          onClick={() => onOpenApp(currentDirective.actionApp)}
        >
          {currentDirective.actionLabel}
        </button>
      </div>

      {/* Interactive Tutorial Checklist */}
      {!step5Done && (
        <div className="msg-checklist">
          <div className="msg-checklist-title">초기 조사 절차 (단계별 자료 전달)</div>
          {tutorialSteps.map((st, idx) => (
            <div key={idx} className={`msg-check-item ${st.done ? 'is-done' : ''}`}>
              <span>{st.done ? '☑' : '☐'}</span> {st.label}
            </div>
          ))}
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
          ? 현재 힌트 요청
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
