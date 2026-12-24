import React, { useState } from 'react'
import { EPISODES } from '../data/episodes'
import type { EpisodeMeta } from '../types'
import { retroAudio } from '../utils/audio'

interface MainMenuProps {
  hasProgress: boolean
  progressPct: number
  chaptersDone: number
  onContinue: () => void
  onNewGame: (episodeId: string) => void
  onReplayIntro: () => void
  onOpenSaveLoad: () => void
  onOpenOptions: () => void
  onQuit: () => void
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasProgress,
  progressPct,
  chaptersDone,
  onContinue,
  onNewGame,
  onReplayIntro,
  onOpenSaveLoad,
  onOpenOptions,
  onQuit,
}) => {
  const [view, setView] = useState<'home' | 'episodes'>('home')
  const [selectedEp, setSelectedEp] = useState<EpisodeMeta>(EPISODES[0])

  const handleNew = (ep: EpisodeMeta) => {
    if (ep.status !== 'playable') return
    if (
      hasProgress &&
      !window.confirm('자동 저장된 현재 진행 기록을 초기화하고 새로 시작할까요?\n(필요하면 먼저 [저장 / 불러오기]에서 수동 슬롯에 저장하세요.)')
    ) {
      return
    }
    retroAudio.playChime4(0.065)
    onNewGame(ep.id)
  }

  return (
    <div className="main-menu-screen">
      <div className="main-menu-bg" />
      <div className="main-menu-shell">
        {/* Left Navigation Column */}
        <aside className="menu-left">
          <div className="menu-brand">
            <img src="./app-icon.png" alt="project-classified" className="menu-icon-img" />
            <div>
              <div className="menu-kicker">ARCHIVE MYSTERY</div>
              <h1 className="menu-title">project-classified</h1>
              <div className="menu-version">DESKTOP EDITION · v0.2.0</div>
            </div>
          </div>

          <nav className="menu-nav">
            {hasProgress && (
              <button
                type="button"
                className="menu-nav-btn menu-nav-btn--primary"
                onClick={() => {
                  retroAudio.playChime4(0.06)
                  onContinue()
                }}
              >
                <span>▶ 이어하기</span>
                <small>{chaptersDone}/6장 · {progressPct}%</small>
              </button>
            )}
            <button
              type="button"
              className={`menu-nav-btn ${!hasProgress ? 'menu-nav-btn--primary' : ''}`}
              onClick={() => handleNew(EPISODES[0])}
            >
              <span>✦ 새로하기 (CASE 01)</span>
            </button>
            <button
              type="button"
              className="menu-nav-btn"
              onClick={() => {
                retroAudio.playClick()
                onReplayIntro()
              }}
            >
              <span>🎬 인트로 스토리</span>
            </button>
            <button
              type="button"
              className={`menu-nav-btn ${view === 'episodes' ? 'is-active' : ''}`}
              onClick={() => {
                retroAudio.playClick()
                setView((v) => (v === 'episodes' ? 'home' : 'episodes'))
              }}
            >
              <span>🗂 에피소드 선택</span>
              <small>1 공개 / 2 예정</small>
            </button>
            <button
              type="button"
              className="menu-nav-btn"
              onClick={() => {
                retroAudio.playClick()
                onOpenSaveLoad()
              }}
            >
              <span>💾 저장 / 불러오기</span>
            </button>
            <button
              type="button"
              className="menu-nav-btn"
              onClick={() => {
                retroAudio.playClick()
                onOpenOptions()
              }}
            >
              <span>⚙ 환경 설정</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-nav-btn menu-nav-btn--quit"
              onClick={() => {
                retroAudio.playClick()
                onQuit()
              }}
            >
              <span>✕ 게임 종료</span>
            </button>
          </nav>

          <div className="menu-footer-note">
            AM 1143 kHz · STANDBY<br />
            © nicebyy / project-classified
          </div>
        </aside>

        {/* Right Showcase / Episode Selector */}
        <section className="menu-right">
          {view === 'home' ? (
            <div className="dossier-card">
              <div className="dossier-badge">SELECTED CASE · {selectedEp.code}</div>
              <div className="dossier-cover-wrap">
                {selectedEp.coverImage && (
                  <img src={selectedEp.coverImage} alt={selectedEp.title} className="dossier-cover" />
                )}
                <div className="dossier-cover-overlay">
                  <span>{selectedEp.era}</span>
                  <span>{selectedEp.location}</span>
                </div>
              </div>
              <h2 className="dossier-title">{selectedEp.title}</h2>
              <div className="dossier-subtitle">{selectedEp.subtitle}</div>
              <p className="dossier-summary">{selectedEp.summary}</p>
              <div className="dossier-meta-row">
                <span>분량: {selectedEp.playtime}</span>
                <span>오디오: 4음 차임벨 · CW 모스 부호</span>
              </div>
              <div className="dossier-cta">
                {hasProgress && (
                  <button
                    type="button"
                    className="win98-btn win98-btn-primary dossier-start-btn"
                    onClick={() => {
                      retroAudio.playChime4(0.06)
                      onContinue()
                    }}
                  >
                    계속 조사하기 ({progressPct}%) →
                  </button>
                )}
                <button
                  type="button"
                  className={`win98-btn ${!hasProgress ? 'win98-btn-primary' : ''} dossier-start-btn`}
                  onClick={() => handleNew(selectedEp)}
                >
                  {selectedEp.code} 새로 시작
                </button>
              </div>
            </div>
          ) : (
            <div className="ep-grid-wrap">
              <div className="ep-grid-head">
                <h2>에피소드 파일 목록</h2>
                <button type="button" className="win98-btn" onClick={() => setView('home')}>
                  ← 돌아가기
                </button>
              </div>
              <div className="ep-grid">
                {EPISODES.map((ep) => {
                  const locked = ep.status !== 'playable'
                  return (
                    <div
                      key={ep.id}
                      className={`ep-card ${locked ? 'is-locked' : 'is-playable'} ${selectedEp.id === ep.id ? 'is-selected' : ''}`}
                      onClick={() => {
                        retroAudio.playClick()
                        setSelectedEp(ep)
                      }}
                    >
                      <div className="ep-card-top">
                        <span className="ep-code">{ep.code}</span>
                        <span className={`ep-pill ${locked ? 'is-soon' : 'is-live'}`}>
                          {locked ? '제작 예정' : '플레이 가능'}
                        </span>
                      </div>
                      {ep.coverImage && (
                        <img src={ep.coverImage} alt={ep.title} className="ep-card-img" />
                      )}
                      <h3>{ep.title}</h3>
                      <div className="ep-card-sub">{ep.era} · {ep.playtime}</div>
                      <p>{ep.summary}</p>
                      <button
                        type="button"
                        disabled={locked}
                        className="win98-btn win98-btn-primary"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleNew(ep)
                        }}
                      >
                        {locked ? '추후 업데이트 예정' : '이 에피소드 새로 시작'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
