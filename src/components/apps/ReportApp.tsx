import React, { useMemo, useState } from 'react'
import { CLUE_MAP, CLUES } from '../../data/clues'
import { RELATION_SLOTS, REPORT_CHAPTERS } from '../../data/reports'
import type { ClueCategory, ReportBlank, ReportRefLink } from '../../types'
import { retroAudio } from '../../utils/audio'

interface ReportAppProps {
  collectedClues: string[]
  draftAnswers: Record<string, string>
  solvedBlanks: string[]
  solvedChapters: number[]
  currentChapter: number
  unlockedApps?: string[]
  relationAnswers: Record<string, string>
  solvedRelations: string[]
  onUpdateDraft: (blankId: string, value: string) => void
  onVerifyChapter: (chapterId: number) => { newlySolved: number; completed: boolean }
  onUpdateRelation: (slotId: string, clueLabel: string) => boolean
  onJumpRef: (ref: ReportRefLink) => void
  onTriggerEnding: () => void
}

export const ReportApp: React.FC<ReportAppProps> = ({
  collectedClues,
  draftAnswers,
  solvedBlanks,
  solvedChapters,
  currentChapter,
  unlockedApps,
  relationAnswers,
  solvedRelations,
  onUpdateDraft,
  onVerifyChapter,
  onUpdateRelation,
  onJumpRef,
  onTriggerEnding,
}) => {
  const [mode, setMode] = useState<'chapters' | 'relations'>('chapters')
  const [activeChId, setActiveChId] = useState<number>(1)
  const [activeBlankId, setActiveBlankId] = useState<string | null>(null)
  const [activeRelId, setActiveRelId] = useState<string | null>(null)
  const [showHint, setShowHint] = useState<boolean>(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [catFilter, setCatFilter] = useState<'ALL' | ClueCategory>('ALL')

  const totalBlanks = REPORT_CHAPTERS.reduce((sum, ch) => sum + ch.blanks.length, 0)
  const chapter = REPORT_CHAPTERS.find((c) => c.id === activeChId) || REPORT_CHAPTERS[0]
  const isChapterSolved = solvedChapters.includes(chapter.id)
  const allChaptersSolved = solvedChapters.length === REPORT_CHAPTERS.length

  const pickerChoices = useMemo(() => {
    const list = collectedClues
      .map((id) => CLUE_MAP[id])
      .filter(Boolean)
    if (catFilter === 'ALL') return list
    return list.filter((c) => c.category === catFilter)
  }, [collectedClues, catFilter])

  const activeBlank = chapter.blanks.find((b) => b.id === activeBlankId) || null
  const activeRel = RELATION_SLOTS.find((r) => r.id === activeRelId) || null

  const handleSelectBlank = (b: ReportBlank) => {
    if (solvedBlanks.includes(b.id)) return
    retroAudio.playClick()
    setActiveBlankId(b.id)
    setCatFilter(b.category)
    setFeedback(null)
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
      setFeedback('아직 새로 맞은 항목이 없습니다. 아래 [이번 장 필수 자료]나 힌트를 확인해 보세요.')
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
            <span>수집 단서: {collectedClues.length}/{CLUES.length}</span>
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
                    setShowHint(false)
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

              <div className="report-objective">
                <strong>이번 장 목표:</strong> {chapter.objective}
              </div>

              {chapter.recommendedRefs && chapter.recommendedRefs.length > 0 && (
                <div className="chapter-refs">
                  <div className="chapter-refs-label">📌 이번 장에서 볼 자료 (클릭 시 바로 이동):</div>
                  <div className="chapter-refs-row">
                    {chapter.recommendedRefs.map((ref, ri) => {
                      const isAppLocked = unlockedApps ? !unlockedApps.includes(ref.app) : false
                      return (
                        <button
                          key={ri}
                          type="button"
                          className={`win98-btn chapter-ref-btn ${isAppLocked ? 'is-locked' : ''}`}
                          title={isAppLocked ? '이전 단계를 진행하면 열립니다' : `${ref.label} 바로 열기`}
                          onClick={() => onJumpRef(ref)}
                        >
                          {isAppLocked ? `🔒 ${ref.label}` : `↗ ${ref.label}`}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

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
                      title={isSolved ? '검증 완료' : `${blank.category} 단서 입력 (${blank.placeholder})`}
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
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => {
                    retroAudio.playClick()
                    setShowHint((p) => !p)
                  }}
                >
                  {showHint ? '힌트 숨기기' : '? 힌트 보기'}
                </button>
              </div>

              {showHint && <div className="report-hint">💡 <strong>힌트:</strong> {chapter.hint}</div>}
              {feedback && <div className={`report-feedback ${isChapterSolved ? 'is-clear' : ''}`}>{feedback}</div>}

              {/* Interactive Clue Picker Drawer */}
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
                      type="text"
                      className="win98-input"
                      placeholder="수집한 단서를 아래에서 클릭하거나 직접 입력하세요"
                      value={draftAnswers[activeBlank.id] || ''}
                      onChange={(e) => onUpdateDraft(activeBlank.id, e.target.value)}
                    />
                  </div>
                  <div className="picker-cats">
                    {(['ALL', '인물', '지명', '날짜', '코드', '장비', '사건'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`picker-cat-btn ${catFilter === c ? 'is-active' : ''}`}
                        onClick={() => setCatFilter(c)}
                      >
                        {c === 'ALL' ? '전체' : c}
                      </button>
                    ))}
                  </div>
                  <div className="picker-chips">
                    {pickerChoices.map((cl) => (
                      <button
                        key={cl.id}
                        type="button"
                        className="picker-chip"
                        onClick={() => {
                          retroAudio.playClick()
                          onUpdateDraft(activeBlank.id, cl.label)
                        }}
                        title={cl.shortDesc}
                      >
                        {cl.label}
                      </button>
                    ))}
                    {pickerChoices.length === 0 && (
                      <div className="muted-note">
                        아직 이 분류의 수집된 단서가 없습니다. 위키·한울통신·문서함에서 색이 칠해진 단서를 클릭해 보세요!
                      </div>
                    )}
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
                    setCatFilter('인물')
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
              <>
                <div className="picker-head">
                  <strong>인물 배치:</strong> {activeRel.role} <span className="muted-note">(힌트: {activeRel.hint})</span>
                </div>
                <div className="picker-chips">
                  {collectedClues
                    .map((id) => CLUE_MAP[id])
                    .filter((c) => c && c.category === '인물')
                    .map((cl) => (
                      <button
                        key={cl.id}
                        type="button"
                        className="picker-chip"
                        onClick={() => {
                          const ok = onUpdateRelation(activeRel.id, cl.label)
                          if (ok) {
                            retroAudio.playSuccess()
                            setActiveRelId(null)
                          } else {
                            retroAudio.playError()
                          }
                        }}
                      >
                        {cl.label}
                      </button>
                    ))}
                </div>
              </>
            ) : (
              <div className="muted-note">
                관계도의 빈 카드(???)를 클릭한 뒤, 수집한 인물 단서를 배치해 사건의 인맥도를 완성하세요.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
