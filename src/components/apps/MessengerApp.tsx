import React, { useEffect, useMemo, useRef, useState } from 'react'
import { REPORT_CHAPTERS } from '../../data/reports'
import type { AppId } from '../../types'
import { retroAudio } from '../../utils/audio'

interface MessengerAppProps {
  collectedClues: string[]
  visitedApps: AppId[]
  solvedChapters: number[]
  visitedWiki?: string[]
  readDocs?: string[]
  readBbs?: string[]
  readCommunity?: string[]
}

interface ChatMessage {
  id: string
  time: string
  sender: 'sujin' | 'system'
  text: string
  unlocked: boolean
}

const CHAR_DELAY_MS = 20

export const MessengerApp: React.FC<MessengerAppProps> = ({
  visitedApps,
  solvedChapters,
  visitedWiki = [],
}) => {
  const [charCountById, setCharCountById] = useState<Record<string, number>>({})
  const logRef = useRef<HTMLDivElement | null>(null)

  const hasSolvedAny = solvedChapters.length > 0
  const step1Done = visitedWiki.length >= 2 || hasSolvedAny
  const step2Done = visitedApps.includes('bbs') || visitedApps.includes('docs') || visitedApps.includes('community') || hasSolvedAny

  const activeChapter = REPORT_CHAPTERS.find((c) => !solvedChapters.includes(c.id)) ?? null

  const baseMessages: ChatMessage[] = useMemo(() => {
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
        text: '안녕하십니까. 사회부 이수진 기자입니다. 박민수 씨가 남긴 백업을 함께 검증하려 합니다. 편하실 때 [운암 위키]부터 천천히 보시고, 필요한 메모는 [메모장]에 적어가며 [조사 보고서]를 채워 주십시오. 새 자료가 도착할 때만 짧게 알려드리겠습니다.',
        unlocked: true,
      },
      {
        id: 'm3',
        time: '23:41',
        sender: 'system',
        text: '바탕화면에 전달된 자료: [운암 위키] · [조사 보고서]',
        unlocked: true,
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
        text: '참고하실 [운암 갤러리]·[한울통신]·[문서함]을 올려 두었습니다. 순서에 상관없이 자유롭게 대조해 보십시오.',
        unlocked: step1Done,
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
        text: '[전파·자료실]도 추가해 두었습니다. 기본 도구는 다 갖춰졌으니 천천히 읽어 보십시오.',
        unlocked: step2Done,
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
        text: '제1장 확인했습니다. 1983년 신호가 왜 9년 뒤 다시 움직였는지, 새로 열린 문서함과 저수지 관련 기록을 살펴보시면 될 것 같습니다.',
        unlocked: solvedChapters.includes(1),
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
        text: '제2장 확인했습니다. 이제 왜 매일 새벽 4자리 숫자가 이어졌는지, 추가 로그와 문서함을 대조해 보십시오.',
        unlocked: solvedChapters.includes(2),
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
        text: '제3장 확인했습니다. 모스 분석기와 삼각측량 지도, 현장 사진 9장을 열어 두었습니다. 한울통신 [쪽지함]도 함께 확인해 보십시오.',
        unlocked: solvedChapters.includes(3),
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
        text: '제4장 확인했습니다. 마지막 인원 숫자가 왜 03으로 뛰었는지, 새로 열린 지하 B3 구역과 윤서연 관련 기록을 보십시오.',
        unlocked: solvedChapters.includes(4),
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
        text: '제5장 확인했습니다. 이제 마지막입니다. 1999년 12월 30일 새벽 접속 기록과 위키 변경 이력(Diff)이 복원되었습니다.',
        unlocked: solvedChapters.includes(5),
      },

      // ── Complete ──
      {
        id: 'm12',
        time: '23:59',
        sender: 'sujin',
        text: '1983년부터 1999년까지 모든 검증을 마치셨습니다. 수고 많으셨습니다. 준비되시면 [조사 보고서] 상단의 [최종 보고서 전송]으로 마무리해 주십시오.',
        unlocked: solvedChapters.includes(6),
      },
    ]
  }, [step1Done, step2Done, solvedChapters])

  // Lazy-init completedIds so loading a mid-game save via 이어하기 doesn't re-type 20 old messages
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    const unlockedSujin = baseMessages.filter((m) => m.unlocked && m.sender === 'sujin')
    if (unlockedSujin.length <= 3) return []
    return unlockedSujin.slice(0, -1).map((m) => m.id)
  })

  const allUnlocked = useMemo(
    () => baseMessages.filter((m) => m.unlocked),
    [baseMessages]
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

      {/* Pure Messenger Chat Log */}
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
                <div className={`msg-bubble ${isTyping ? 'is-typing' : ''}`}>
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

      {/* Minimal Status Bar (Hint Request removed) */}
      <div className="msg-actions msg-actions--minimal">
        <span className="msg-actions-hint">
          {typingId ? '말풍선 클릭 시 전체 문장 바로 표시' : '직접 기록을 대조해 조사 보고서를 채워 주십시오'}
        </span>
      </div>
    </div>
  )
}
