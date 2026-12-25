import React from 'react'
import type { ChapterCheckpoint, GameSave, SaveSlotRecord } from '../types'
import { retroAudio } from '../utils/audio'
import { CHAPTER_CHECKPOINT_LABELS, computeProgressPct } from '../utils/storage'

interface SaveLoadModalProps {
  mode: 'both' | 'loadOnly'
  currentSave: GameSave
  slots: (SaveSlotRecord | null)[]
  checkpoints: Record<number, ChapterCheckpoint>
  onSaveSlot: (slot: 1 | 2 | 3) => void
  onLoadSlot: (slot: 1 | 2 | 3) => void
  onDeleteSlot: (slot: 1 | 2 | 3) => void
  onLoadCheckpoint: (chapter: number) => void
  onLoadAutosave: () => void
  onClose: () => void
}

const CHECKPOINT_NUMBERS = [1, 2, 3, 4, 5, 6, 7] as const

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  mode,
  currentSave,
  slots,
  checkpoints,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onLoadCheckpoint,
  onLoadAutosave,
  onClose,
}) => {
  const autoPct = computeProgressPct(currentSave)

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="win98-window modal-window modal-save" onMouseDown={(e) => e.stopPropagation()}>
        <div className="win98-titlebar is-active">
          <div className="win98-titlebar-left">
            <span className="win98-title-icon">💾</span>
            <span className="win98-title-text">
              {mode === 'loadOnly' ? '저장 기록 / 챕터 불러오기' : '저장 / 불러오기'}
            </span>
          </div>
          <div className="win98-title-buttons">
            <button type="button" className="win98-ctrl-btn" onClick={onClose} title="닫기">
              ×
            </button>
          </div>
        </div>

        <div className="modal-body">
          {/* Autosave row */}
          <div className="slot-card slot-card--auto">
            <div className="slot-info">
              <div className="slot-title">AUTO · 현재 자동 저장 슬롯</div>
              <div className="slot-meta">
                EP.01 정파 후 13분: 1143 kHz · 진척도 <strong>{autoPct}%</strong> · {currentSave.solvedChapters.length}/6장 · 단서 {currentSave.collectedClues.length}개
              </div>
            </div>
            <div className="slot-actions">
              <button
                type="button"
                className="win98-btn win98-btn-primary"
                onClick={() => {
                  retroAudio.playClick()
                  onLoadAutosave()
                }}
              >
                불러오기
              </button>
            </div>
          </div>

          <div className="slot-divider" />

          {/* Chapter Auto Checkpoints */}
          <div className="cp-section">
            <div className="cp-section-head">
              <span className="cp-section-title">CHAPTER CHECKPOINTS · 챕터별 자동 중간저장</span>
              <span className="cp-section-count">
                {CHECKPOINT_NUMBERS.filter((n) => Boolean(checkpoints[n])).length}/7 개방
              </span>
            </div>
            <div className="cp-grid">
              {CHECKPOINT_NUMBERS.map((num) => {
                const cp = checkpoints[num]
                const tag = num === 7 ? 'FINAL' : `CH.0${num}`
                return (
                  <div key={num} className={`cp-card ${num === 7 ? 'cp-card--final' : ''} ${cp ? 'is-unlocked' : 'is-locked'}`}>
                    <div className="cp-card-top">
                      <span className="cp-tag">{tag}</span>
                      {cp && <span className="cp-pct">{cp.progressPct}%</span>}
                    </div>
                    <div className="cp-label">{CHAPTER_CHECKPOINT_LABELS[num]}</div>
                    {cp ? (
                      <>
                        <div className="cp-meta">
                          단서 {cp.cluesCount}개 · {cp.savedAt}
                        </div>
                        <button
                          type="button"
                          className="win98-btn cp-load-btn"
                          onClick={() => {
                            retroAudio.playClick()
                            onLoadCheckpoint(num)
                          }}
                        >
                          이 챕터로 →
                        </button>
                      </>
                    ) : (
                      <div className="cp-locked-note">도달 시 자동 저장</div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="slot-divider" />

          {/* 3 Manual slots */}
          {([1, 2, 3] as const).map((num) => {
            const rec = slots[num - 1]
            return (
              <div key={num} className="slot-card">
                <div className="slot-info">
                  <div className="slot-title">SLOT 0{num}</div>
                  {rec ? (
                    <div className="slot-meta">
                      <div>
                        <strong>{rec.episodeTitle}</strong> — 진척도 <strong>{rec.progressPct}%</strong> ({rec.chaptersDone}/6장 · 단서 {rec.cluesCount}개)
                      </div>
                      <div className="slot-time">저장 시각: {rec.savedAt}</div>
                    </div>
                  ) : (
                    <div className="slot-meta muted-note">비어 있는 슬롯</div>
                  )}
                </div>
                <div className="slot-actions">
                  {mode === 'both' && (
                    <button
                      type="button"
                      className="win98-btn win98-btn-primary"
                      onClick={() => {
                        if (rec && !window.confirm(`SLOT 0${num}의 기존 저장 데이터를 덮어쓸까요?`)) return
                        retroAudio.playSuccess()
                        onSaveSlot(num)
                      }}
                    >
                      {rec ? '덮어쓰기' : '저장'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="win98-btn"
                    disabled={!rec}
                    onClick={() => {
                      retroAudio.playClick()
                      onLoadSlot(num)
                    }}
                  >
                    불러오기
                  </button>
                  {rec && (
                    <button
                      type="button"
                      className="win98-btn"
                      onClick={() => {
                        if (!window.confirm(`SLOT 0${num} 저장 데이터를 삭제할까요?`)) return
                        retroAudio.playClick()
                        onDeleteSlot(num)
                      }}
                    >
                      삭제
                    </button>
                  )}
                </div>
              </div>
            )
          })}

          <div className="modal-footer">
            <span className="muted-note">※ 챕터 체크포인트와 엔딩 업적은 새로 시작해도 안전하게 유지됩니다.</span>
            <button type="button" className="win98-btn" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
