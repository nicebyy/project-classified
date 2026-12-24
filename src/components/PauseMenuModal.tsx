import React from 'react'
import { retroAudio } from '../utils/audio'

interface PauseMenuModalProps {
  episodeLabel: string
  progressPct: number
  chaptersDone: number
  onResume: () => void
  onOpenSaveLoad: () => void
  onOpenOptions: () => void
  onRestart: () => void
  onGoMainMenu: () => void
  onQuit: () => void
}

export const PauseMenuModal: React.FC<PauseMenuModalProps> = ({
  episodeLabel,
  progressPct,
  chaptersDone,
  onResume,
  onOpenSaveLoad,
  onOpenOptions,
  onRestart,
  onGoMainMenu,
  onQuit,
}) => {
  return (
    <div className="modal-backdrop" onMouseDown={onResume}>
      <div className="win98-window pause-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="win98-titlebar is-active">
          <div className="win98-titlebar-left">
            <span className="win98-title-icon">⏸</span>
            <span className="win98-title-text">project-classified — 게임 메뉴</span>
          </div>
          <div className="win98-title-buttons">
            <button type="button" className="win98-ctrl-btn" onClick={onResume} title="닫기 (ESC)">
              ×
            </button>
          </div>
        </div>

        <div className="pause-body">
          <div className="pause-summary">
            <div className="pause-ep">{episodeLabel}</div>
            <div className="pause-meta">
              진척도 <strong>{progressPct}%</strong> · 보고서 {chaptersDone}/6장
            </div>
          </div>

          <div className="pause-btns">
            <button
              type="button"
              className="win98-btn win98-btn-primary pause-btn"
              onClick={() => {
                retroAudio.playClick()
                onResume()
              }}
            >
              ▶ &nbsp;게임으로 돌아가기 (ESC)
            </button>
            <button
              type="button"
              className="win98-btn pause-btn"
              onClick={() => {
                retroAudio.playClick()
                onOpenSaveLoad()
              }}
            >
              💾 &nbsp;저장 / 불러오기
            </button>
            <button
              type="button"
              className="win98-btn pause-btn"
              onClick={() => {
                retroAudio.playClick()
                onOpenOptions()
              }}
            >
              ⚙ &nbsp;환경 설정 (옵션)
            </button>
            <div className="pause-sep" />
            <button
              type="button"
              className="win98-btn pause-btn"
              onClick={() => {
                retroAudio.playClick()
                onRestart()
              }}
            >
              ↻ &nbsp;처음부터 다시 시작
            </button>
            <button
              type="button"
              className="win98-btn pause-btn"
              onClick={() => {
                retroAudio.playClick()
                onGoMainMenu()
              }}
            >
              🏠 &nbsp;메인 메뉴로
            </button>
            <button
              type="button"
              className="win98-btn pause-btn pause-btn--quit"
              onClick={() => {
                retroAudio.playClick()
                onQuit()
              }}
            >
              ✕ &nbsp;게임 종료
            </button>
          </div>

          <div className="pause-hint">
            ESC 키를 눌러 언제든 이 메뉴를 열거나 닫을 수 있습니다.
          </div>
        </div>
      </div>
    </div>
  )
}
