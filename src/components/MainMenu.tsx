import React, { useEffect, useState } from 'react'
import { EPISODES } from '../data/episodes'
import type { EpisodeMeta } from '../types'
import { retroAudio } from '../utils/audio'

interface MainMenuProps {
  hasProgress: boolean
  progressPct: number
  chaptersDone: number
  muted: boolean
  onToggleMute: () => void
  onContinue: () => void
  onNewGame: (episodeId: string) => void
  onOpenSaveLoad: () => void
  onOpenOptions: () => void
  onQuit: () => void
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasProgress,
  progressPct,
  chaptersDone,
  muted,
  onToggleMute,
  onContinue,
  onNewGame,
  onOpenSaveLoad,
  onOpenOptions,
  onQuit,
}) => {
  const [view, setView] = useState<'home' | 'episodes'>('home')
  const [selectedEp, setSelectedEp] = useState<EpisodeMeta>(EPISODES[0])

  // Play atmospheric ambient BGM on Main Menu (auto-resumes on first user gesture if browser pauses audio)
  useEffect(() => {
    retroAudio.startMenuBgm()
    const unlock = () => retroAudio.startMenuBgm()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      retroAudio.stopMenuBgm()
    }
  }, [])

  const handleStartEpisode = (ep: EpisodeMeta) => {
    if (ep.status !== 'playable') return
    if (
      hasProgress &&
      !window.confirm('자동 저장된 현재 진행 기록을 초기화하고 새로 시작할까요?\n(필요하면 먼저 [저장 / 불러오기]에서 수동 슬롯에 저장하세요.)')
    ) {
      return
    }
    retroAudio.stopMenuBgm()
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
                  retroAudio.stopMenuBgm()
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
              className={`menu-nav-btn ${!hasProgress ? 'menu-nav-btn--primary' : ''} ${view === 'episodes' ? 'is-active' : ''}`}
              onClick={() => {
                retroAudio.playClick()
                setView('episodes')
              }}
            >
              <span>✦ 새로하기</span>
              <small>에피소드 선택</small>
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

          <div className="menu-bgm-row">
            <button
              type="button"
              className="menu-bgm-btn"
              onClick={() => onToggleMute()}
              title={muted ? 'BGM 켜기' : 'BGM 음소거'}
            >
              {muted ? '🔇 BGM 음소거됨' : '♪ BGM · 1143 kHz AMBIENT'}
            </button>
          </div>

          <div className="menu-footer-note">
            AM 1143 kHz · STANDBY<br />
            © nicebyy / project-classified
          </div>
        </aside>

        {/* Right Showcase / Episode Selector (opens via 새로하기) */}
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
                <span>오디오: 앰비언트 BGM · 4음 차임벨 · 모스 부호</span>
              </div>
            </div>
          ) : (
            <div className="ep-grid-wrap">
              <div className="ep-grid-head">
                <h2>새로하기 — 에피소드 선택</h2>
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
                          handleStartEpisode(ep)
                        }}
                      >
                        {locked ? '추후 업데이트 예정' : '이 에피소드 시작 →'}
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
