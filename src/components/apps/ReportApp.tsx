import React, { useEffect, useRef, useState } from 'react'
import { RELATION_SLOTS, REPORT_CHAPTERS } from '../../data/reports'
import type { ReportBlank } from '../../types'
import { retroAudio } from '../../utils/audio'

interface ReportAppProps {
  collectedClues: string[]
  draftAnswers: Record<string, string>
  solvedBlanks: string[]
  solvedChapters: number[]
  currentChapter: number
  relationAnswers: Record<string, string>
  solvedRelations: string[]
  onUpdateDraft: (blankId: string, value: string) => void
  onVerifyChapter: (chapterId: number) => { newlySolved: number; completed: boolean }
  onUpdateRelation: (slotId: string, rawValue: string) => boolean
  onTriggerEnding: () => void
}

export const ReportApp: React.FC<ReportAppProps> = ({
  draftAnswers,
  solvedBlanks,
  solvedChapters,
  currentChapter,
  relationAnswers,
  solvedRelations,
  onUpdateDraft,
  onVerifyChapter,
  onUpdateRelation,
  onTriggerEnding,
}) => {
  const [mode, setMode] = useState<'chapters' | 'relations'>('chapters')
  const [activeChId, setActiveChId] = useState<number>(1)
  const [activeBlankId, setActiveBlankId] = useState<string | null>(null)
  const [activeRelId, setActiveRelId] = useState<string | null>(null)
  const [relInput, setRelInput] = useState<string>('')
  const [relFeedback, setRelFeedback] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const blankInputRef = useRef<HTMLInputElement | null>(null)
  const relInputRef = useRef<HTMLInputElement | null>(null)

  const totalBlanks = REPORT_CHAPTERS.reduce((sum, ch) => sum + ch.blanks.length, 0)
  const chapter = REPORT_CHAPTERS.find((c) => c.id === activeChId) || REPORT_CHAPTERS[0]
  const isChapterSolved = solvedChapters.includes(chapter.id)
  const allChaptersSolved = solvedChapters.length === REPORT_CHAPTERS.length

  const activeBlank = chapter.blanks.find((b) => b.id === activeBlankId) || null
  const activeRel = RELATION_SLOTS.find((r) => r.id === activeRelId) || null

  useEffect(() => {
    if (activeBlankId) blankInputRef.current?.focus()
  }, [activeBlankId])

  useEffect(() => {
    if (activeRelId) relInputRef.current?.focus()
  }, [activeRelId])

  const handleSelectBlank = (b: ReportBlank) => {
    if (solvedBlanks.includes(b.id)) return
    retroAudio.playClick()
    setActiveBlankId(b.id)
    setFeedback(null)
  }

  const handleBlankEnter = () => {
    if (!activeBlank) return
    const unsolved = chapter.blanks.filter((b) => !solvedBlanks.includes(b.id))
    const curIdx = unsolved.findIndex((b) => b.id === activeBlank.id)
    if (curIdx >= 0 && curIdx + 1 < unsolved.length) {
      retroAudio.playClick()
      setActiveBlankId(unsolved[curIdx + 1].id)
    } else {
      handleVerify()
    }
  }

  const handleVerify = () => {
    const res = onVerifyChapter(chapter.id)
    if (res.completed) {
      retroAudio.playChapterClear()
      setFeedback(`★ ${chapter.completionTitle} — ${chapter.completionMessage}`)
      setActiveBlankId(null)
    } else if (res.newlySolved > 0) {
      retroAudio.playSuccess()
      setFeedback(`✓ ${res.newlySolved}개 항목이 맞았습니다! 남은 빈칸을 계속 채워보세요.`)
    } else {
      retroAudio.playError()
      setFeedback('아직 새로 맞은 항목이 없습니다. 기록을 다시 대조해 직접 입력해 보세요.')
    }
  }

  const handleRelationSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeRel || !relInput.trim()) return
    const ok = onUpdateRelation(activeRel.id, relInput)
    if (ok) {
      retroAudio.playSuccess()
      setRelFeedback(`✓ 확인되었습니다.`)
      setRelInput('')
      setActiveRelId(null)
    } else {
      retroAudio.playError()
      setRelFeedback('해당 역할과 일치하는 인물이 아닙니다. 기록을 다시 확인해 보세요.')
    }
  }

  const progressPct = Math.round(((solvedBlanks.length + solvedRelations.length) / (totalBlanks + RELATION_SLOTS.length)) * 100)

  return (
    <div className="report-app">
      {/* Top Progress Bar */}
      <div className="report-top">
        <div className="report-progress-wrap">
          <div className="report-progress-label">
            <span>조사 진척도: <strong>{progressPct}%</strong> (보고서 {solvedBlanks.length}/{totalBlanks} · 관계도 {solvedRelations.length}/{RELATION_SLOTS.length})</span>
            <span>주관식 직접 입력</span>
          </div>
          <div className="win98-progress">
            <div className="win98-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <div className="report-mode-btns">
          <button
            type="button"
            className={`win98-btn ${mode === 'chapters' ? 'is-pressed' : ''}`}
            onClick={() => { retroAudio.playClick(); setMode('chapters'); setActiveRelId(null) }}
          >
            📑 보고서 (6장)
          </button>
          <button
            type="button"
            className={`win98-btn ${mode === 'relations' ? 'is-pressed' : ''}`}
            onClick={() => { retroAudio.playClick(); setMode('relations'); setActiveBlankId(null) }}
          >
            🕸 인물 관계도 ({solvedRelations.length}/7)
          </button>
          {allChaptersSolved && (
            <button
              type="button"
              className="win98-btn ending-trigger-btn"
              onClick={onTriggerEnding}
            >
              ▶ 최종 보고서 전송 (결말)
            </button>
          )}
        </div>
      </div>

      {mode === 'chapters' ? (
        <div className="report-layout">
          {/* Chapter List */}
          <aside className="report-sidebar">
            {REPORT_CHAPTERS.map((ch) => {
              const solvedCount = ch.blanks.filter((b) => solvedBlanks.includes(b.id)).length
              const done = solvedChapters.includes(ch.id)
              const locked = ch.id > currentChapter
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={locked}
                  className={`report-ch-btn ${ch.id === chapter.id ? 'is-active' : ''} ${done ? 'is-done' : ''} ${locked ? 'is-locked' : ''}`}
                  onClick={() => {
                    retroAudio.playClick()
                    setActiveChId(ch.id)
                    setActiveBlankId(null)
                    setFeedback(null)
                  }}
                >
                  <div className="report-ch-top">
                    <span>{done ? '✅' : locked ? '🔒' : '▶'} 제{ch.id}장</span>
                    <span className="report-ch-count">{locked ? '대기' : `${solvedCount}/${ch.blanks.length}`}</span>
                  </div>
                  <div className="report-ch-title">
                    {locked ? '이전 장 완료 시 공개' : ch.title.replace(/^제\d장:\s*/, '')}
                  </div>
                </button>
              )
            })}
          </aside>

          {/* Active Chapter Fill-in-the-blank Board */}
          <main className="report-main">
            <div className="report-paper">
              <div className="report-ch-header">
                <div>
                  <h2 className="report-title">{chapter.title}</h2>
                  <div className="report-sub">{chapter.subtitle}</div>
                </div>
                {isChapterSolved && <div className="verified-stamp">검증완료</div>}
              </div>

              <div className="report-paragraph">
                {chapter.segments.map((seg, i) => {
                  if (seg.type === 'text') {
                    return <span key={i}>{seg.text}</span>
                  }
                  const blank = chapter.blanks.find((b) => b.id === seg.blankId)!
                  const isSolved = solvedBlanks.includes(blank.id)
                  const isSelected = activeBlankId === blank.id
                  const val = draftAnswers[blank.id] || ''
                  return (
                    <button
                      key={blank.id}
                      type="button"
                      className={`blank-slot ${isSolved ? 'is-solved' : ''} ${isSelected ? 'is-selected' : ''} ${val && !isSolved ? 'has-draft' : ''}`}
                      onClick={() => handleSelectBlank(blank)}
                      title={isSolved ? '검증 완료' : `${blank.category} 직접 입력 (${blank.placeholder})`}
                    >
                      {val || `[ ${blank.placeholder} ]`}
                      {isSolved && ' ✓'}
                    </button>
                  )
                })}
              </div>

              <div className="report-actions">
                <button
                  type="button"
                  className="win98-btn win98-btn-primary"
                  onClick={handleVerify}
                  disabled={isChapterSolved}
                >
                  {isChapterSolved ? '✓ 이 장 검증 완료' : '✓ 이 장 검증하기'}
                </button>
              </div>

              {feedback && <div className={`report-feedback ${isChapterSolved ? 'is-clear' : ''}`}>{feedback}</div>}

              {/* Subjective Direct Input Drawer (no clue chips / no hints) */}
              {activeBlank && (
                <div className="clue-picker-box">
                  <div className="picker-head">
                    <div>
                      <strong>빈칸 입력:</strong> [{activeBlank.placeholder}] ({activeBlank.category})
                    </div>
                    <button type="button" className="win98-btn" onClick={() => setActiveBlankId(null)}>
                      닫기
                    </button>
                  </div>
                  <div className="picker-direct-row">
                    <input
                      ref={blankInputRef}
                      type="text"
                      className="win98-input"
                      placeholder="정답을 직접 입력하세요 (Enter: 다음 칸 / 검증)"
                      value={draftAnswers[activeBlank.id] || ''}
                      onChange={(e) => onUpdateDraft(activeBlank.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleBlankEnter()
                        }
                      }}
                    />
                  </div>
                  <div className="muted-note">
                    ※ 띄어쓰기·유사 표현·날짜 표기(예: 1992-07-14 / 1992년 7월 14일 / 7월 14일) 및 경미한 오타는 자동으로 인정됩니다.
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      ) : (
        <div className="relations-pane">
          <div className="relations-board">
            <svg className="relations-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1="50" y1="15" x2="50" y2="50" stroke="#475569" strokeWidth="0.6" />
              <line x1="50" y1="15" x2="18" y2="34" stroke="#475569" strokeWidth="0.6" />
              <line x1="82" y1="24" x2="50" y2="50" stroke="#475569" strokeWidth="0.6" />
              <line x1="18" y1="34" x2="18" y2="69" stroke="#475569" strokeWidth="0.6" strokeDasharray="1.5 1" />
              <line x1="50" y1="15" x2="18" y2="69" stroke="#991b1b" strokeWidth="0.5" strokeDasharray="1.5 1" />
              <line x1="50" y1="50" x2="50" y2="84" stroke="#1e40af" strokeWidth="0.6" />
              <line x1="82" y1="62" x2="18" y2="34" stroke="#475569" strokeWidth="0.4" strokeDasharray="1.5 1" />
            </svg>
            {RELATION_SLOTS.map((slot) => {
              const solved = solvedRelations.includes(slot.id)
              const active = activeRelId === slot.id
              return (
                <button
                  key={slot.id}
                  type="button"
                  className={`rel-node ${solved ? 'is-solved' : ''} ${active ? 'is-active' : ''}`}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  onClick={() => {
                    if (solved) return
                    retroAudio.playClick()
                    setActiveRelId(slot.id)
                    setRelInput('')
                    setRelFeedback(null)
                  }}
                >
                  <div className="rel-name">{solved ? `${relationAnswers[slot.id]} ✓` : '???'}</div>
                  <div className="rel-role">{slot.role}</div>
                </button>
              )
            })}
          </div>

          <div className="rel-picker-bar">
            {activeRel ? (
              <form className="rel-direct-form" onSubmit={handleRelationSubmit}>
                <div className="picker-head">
                  <strong>인물 입력:</strong> {activeRel.role}
                </div>
                <div className="picker-direct-row">
                  <input
                    ref={relInputRef}
                    type="text"
                    className="win98-input"
                    placeholder="인물 이름을 직접 입력 후 Enter"
                    value={relInput}
                    onChange={(e) => setRelInput(e.target.value)}
                  />
                  <button type="submit" className="win98-btn win98-btn-primary">
                    확인
                  </button>
                  <button type="button" className="win98-btn" onClick={() => setActiveRelId(null)}>
                    취소
                  </button>
                </div>
                {relFeedback && <div className="muted-note">{relFeedback}</div>}
              </form>
            ) : (
              <div className="muted-note">
                {relFeedback || '관계도의 빈 카드(???)를 클릭한 뒤, 해당하는 인물 이름을 직접 입력해 완성하세요.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
