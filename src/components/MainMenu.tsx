import React, { useEffect, useState } from 'react'
import { BADGES_BY_EPISODE, isBadgeUnlocked } from '../data/achievements'
import { EPISODES } from '../data/episodes'
import type { EpisodeAchievements, EpisodeMeta } from '../types'
import { retroAudio } from '../utils/audio'
import { computeAchievementCounts, createEmptyAchievements } from '../utils/storage'

interface MainMenuProps {
  hasProgress: boolean
  hasEp2Progress?: boolean
  progressPct: number
  chaptersDone: number
  achievementsByEp: Record<string, EpisodeAchievements>
  muted: boolean
  onToggleMute: () => void
  onContinue: () => void
  onContinueEp2?: () => void
  onNewGame: (episodeId: string) => void
  onOpenSaveLoad: () => void
  onOpenOptions: () => void
  onQuit: () => void
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasProgress,
  hasEp2Progress,
  progressPct,
  chaptersDone,
  achievementsByEp,
  muted,
  onToggleMute,
  onContinue,
  onContinueEp2,
  onNewGame,
  onOpenSaveLoad,
  onOpenOptions,
  onQuit,
}) => {
  const [view, setView] = useState<'home' | 'episodes' | 'achievements'>('home')
  const [selectedEp, setSelectedEp] = useState<EpisodeMeta>(EPISODES[0])
  const [vaultEpId, setVaultEpId] = useState<string>(EPISODES[0].id)

  const playableEps = EPISODES.filter((e) => e.status === 'playable')
  const totalAchDone = playableEps.reduce(
    (sum, ep) => sum + computeAchievementCounts(achievementsByEp[ep.id]).totalCount,
    0
  )
  const totalAchMax = playableEps.reduce(
    (sum, ep) => sum + computeAchievementCounts(achievementsByEp[ep.id]).totalMax,
    0
  )
  const totalEndingsDone = playableEps.reduce(
    (sum, ep) => sum + computeAchievementCounts(achievementsByEp[ep.id]).endingsCount,
    0
  )
  const totalEndingsMax = playableEps.reduce(
    (sum, ep) => sum + computeAchievementCounts(achievementsByEp[ep.id]).endingsMax,
    0
  )

  const vaultEp = EPISODES.find((e) => e.id === vaultEpId) ?? EPISODES[0]
  const vaultAch = achievementsByEp[vaultEp.id] ?? createEmptyAchievements()
  const vaultCounts = computeAchievementCounts(vaultAch)
  const vaultBadges = BADGES_BY_EPISODE[vaultEp.id] ?? []
  const endingBadges = vaultBadges.filter((b) => b.group === 'ending')
  const masteryBadges = vaultBadges.filter((b) => b.group === 'mastery')
  const vaultPct = vaultCounts.totalMax > 0 ? Math.round((vaultCounts.totalCount / vaultCounts.totalMax) * 100) : 0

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
            {hasEp2Progress && onContinueEp2 && (
              <button
                type="button"
                className="menu-nav-btn"
                onClick={() => {
                  retroAudio.stopMenuBgm()
                  retroAudio.playClick()
                  onContinueEp2()
                }}
              >
                <span>▶ CASE 02 이어하기</span>
                <small>13번째 쇠말뚝</small>
              </button>
            )}
            <button
              type="button"
              className={`menu-nav-btn ${!hasProgress && !hasEp2Progress ? 'menu-nav-btn--primary' : ''} ${view === 'episodes' ? 'is-active' : ''}`}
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
              className={`menu-nav-btn ${view === 'achievements' ? 'is-active' : ''}`}
              onClick={() => {
                retroAudio.playClick()
                setView('achievements')
              }}
            >
              <span>🏆 업적 보관함</span>
              <small>{totalAchDone}/{totalAchMax}</small>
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
              {muted ? '🔇 BGM 음소거됨' : '♪ BGM · ARCHIVE AMBIENT'}
            </button>
          </div>

          <div className="menu-footer-note">
            ARCHIVE TERMINAL · STANDBY<br />
            © nicebyy / project-classified
          </div>
        </aside>

        {/* Right Panel: Anthology Home Hub / Episode Selector / Dedicated Achievements Vault */}
        <section className="menu-right">
          {view === 'home' ? (
            <div className="archive-hub">
              <div className="archive-hero">
                <div className="archive-radar" aria-hidden="true" />
                <div className="archive-hero-inner">
                  <div className="archive-status-pill">
                    <span className="archive-dot" /> ARCHIVE TERMINAL · EYES ONLY
                  </div>
                  <h2 className="archive-headline">지워진 기록, 남겨진 흔적들.</h2>
                  <p className="archive-lead">
                    대한민국 근현대 미제·은폐·오컬트 사건의 백업을 복원해<br />
                    진실과 기록의 빈틈을 맞춰 나가는 인터랙티브 아카이브 미스터리.
                  </p>
                </div>
              </div>

              <div className="archive-stats">
                <div className="archive-stat-card">
                  <div className="archive-stat-label">OPEN CASES · 공개 사건</div>
                  <div className="archive-stat-val">
                    {playableEps.length} <span>/ {EPISODES.length}</span>
                  </div>
                </div>
                <div className="archive-stat-card">
                  <div className="archive-stat-label">ENDINGS · 수집 엔딩</div>
                  <div className="archive-stat-val">
                    {totalEndingsDone} <span>/ {totalEndingsMax}</span>
                  </div>
                </div>
                <div className="archive-stat-card">
                  <div className="archive-stat-label">ACHIEVEMENTS · 달성 업적</div>
                  <div className="archive-stat-val">
                    {totalAchDone} <span>/ {totalAchMax}</span>
                  </div>
                </div>
              </div>

              <div className="archive-index">
                <div className="archive-index-head">
                  <span>CASE DIRECTORY · 등록 사건 목록</span>
                  <button
                    type="button"
                    className="archive-index-more"
                    onClick={() => {
                      retroAudio.playClick()
                      setView('episodes')
                    }}
                  >
                    전체 보기 / 시작 →
                  </button>
                </div>
                <div className="archive-case-grid">
                  {EPISODES.map((ep) => {
                    const locked = ep.status !== 'playable'
                    const epCounts = computeAchievementCounts(achievementsByEp[ep.id])
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        className={`archive-case-card ${locked ? 'is-locked' : 'is-live'}`}
                        onClick={() => {
                          if (locked) {
                            retroAudio.playError()
                            return
                          }
                          retroAudio.playClick()
                          setSelectedEp(ep)
                          setView('episodes')
                        }}
                      >
                        <div className="archive-case-thumb-wrap">
                          {ep.coverImage && (
                            <img src={ep.coverImage} alt={ep.title} className="archive-case-thumb" />
                          )}
                          <span className={`archive-case-pill ${locked ? 'is-soon' : 'is-open'}`}>
                            {locked ? 'LOCKED' : 'OPEN'}
                          </span>
                        </div>
                        <div className="archive-case-body">
                          <div className="archive-case-code">{ep.code} · {ep.era}</div>
                          <div className="archive-case-title">{ep.title}</div>
                          <div className="archive-case-meta">
                            {locked
                              ? '기밀 해제 대기 (추후 추가)'
                              : `엔딩 ${epCounts.endingsCount}/3 · 업적 ${epCounts.totalCount}/${epCounts.totalMax}`}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="archive-foot">
                <span>SYS: CLASSIFIED-OS 99 · LOCAL ARCHIVE READY</span>
                <span>신규 사건 파일은 순차적으로 공개됩니다</span>
              </div>
            </div>
          ) : view === 'achievements' ? (
            <div className="vault-wrap">
              <div className="vault-head">
                <div>
                  <h2>엔딩 &amp; 업적 보관함</h2>
                  <div className="vault-sub">미해금(???) 뱃지에 마우스를 올리면 획득 조건을 확인할 수 있습니다.</div>
                </div>
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => {
                    retroAudio.playClick()
                    setView('home')
                  }}
                >
                  ← 돌아가기
                </button>
              </div>

              <div className="vault-ep-tabs">
                {EPISODES.map((ep) => {
                  const locked = ep.status !== 'playable'
                  const cnt = computeAchievementCounts(achievementsByEp[ep.id])
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      disabled={locked}
                      className={`vault-ep-tab ${vaultEp.id === ep.id ? 'is-active' : ''}`}
                      onClick={() => {
                        retroAudio.playClick()
                        setVaultEpId(ep.id)
                      }}
                    >
                      <span>{ep.code}</span>
                      <small>{locked ? '준비 중' : `${cnt.totalCount}/${cnt.totalMax}`}</small>
                    </button>
                  )
                })}
              </div>

              <div className="vault-summary">
                <div className="vault-summary-stats">
                  <span>엔딩 <strong>{vaultCounts.endingsCount}/{vaultCounts.endingsMax}</strong></span>
                  <span>조사 뱃지 <strong>{vaultCounts.bonusCount}/{vaultCounts.bonusMax}</strong></span>
                  <span>달성률 <strong>{vaultPct}%</strong></span>
                </div>
                <div className="vault-bar">
                  <div className="vault-bar-fill" style={{ width: `${vaultPct}%` }} />
                </div>
              </div>

              <div className="vault-section">
                <div className="vault-section-title">ENDING MEDALS · 엔딩 칭호 &amp; 뱃지</div>
                <div className="vault-grid vault-grid--endings">
                  {endingBadges.map((badge) => {
                    const unlocked = isBadgeUnlocked(badge, vaultAch)
                    return (
                      <div
                        key={badge.id}
                        tabIndex={0}
                        className={`vault-card vault-card--ending vault-card--${badge.tier} ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                      >
                        <div className="vault-medal-wrap">
                          <img src={badge.image} alt={unlocked ? badge.title : '미해금 뱃지'} className="vault-medal-img" />
                          {!unlocked && <span className="vault-lock-seal">🔒</span>}
                        </div>
                        <div className="vault-code">
                          {badge.code} · {unlocked ? '✓ 해금' : '미달성'}
                        </div>
                        <div className="vault-label">{badge.label}</div>
                        <div className="vault-title">{unlocked ? badge.title : '???'}</div>

                        <div className="vault-tooltip vault-tooltip--down" role="tooltip">
                          {unlocked ? (
                            <>
                              <div className="vault-tip-head is-done">✓ 해금 완료 · {badge.title}</div>
                              <div className="vault-tip-body">{badge.unlockedDesc}</div>
                              <div className="vault-tip-cond">조건: {badge.howToUnlock}</div>
                            </>
                          ) : (
                            <>
                              <div className="vault-tip-head">🔒 해금 조건</div>
                              <div className="vault-tip-body">{badge.howToUnlock}</div>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="vault-section">
                <div className="vault-section-title">INVESTIGATION BADGES · 조사 기록 뱃지</div>
                <div className="vault-grid vault-grid--mastery">
                  {masteryBadges.map((badge) => {
                    const unlocked = isBadgeUnlocked(badge, vaultAch)
                    return (
                      <div
                        key={badge.id}
                        tabIndex={0}
                        className={`vault-card vault-card--mastery ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                      >
                        <div className="vault-medal-wrap vault-medal-wrap--sm">
                          <img src={badge.image} alt={unlocked ? badge.title : '미해금 뱃지'} className="vault-medal-img" />
                          {!unlocked && <span className="vault-lock-seal vault-lock-seal--sm">🔒</span>}
                        </div>
                        <div className="vault-code">{badge.code}</div>
                        <div className="vault-label">{badge.label}</div>
                        <div className="vault-title">{unlocked ? badge.title : '???'}</div>

                        <div className="vault-tooltip vault-tooltip--up" role="tooltip">
                          {unlocked ? (
                            <>
                              <div className="vault-tip-head is-done">✓ 해금 완료 · {badge.title}</div>
                              <div className="vault-tip-body">{badge.unlockedDesc}</div>
                              <div className="vault-tip-cond">조건: {badge.howToUnlock}</div>
                            </>
                          ) : (
                            <>
                              <div className="vault-tip-head">🔒 해금 조건</div>
                              <div className="vault-tip-body">{badge.howToUnlock}</div>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="ep-grid-wrap">
              <div className="ep-grid-head">
                <h2>새로하기 — 에피소드 선택</h2>
                <button type="button" className="win98-btn" onClick={() => { retroAudio.playClick(); setView('home') }}>
                  ← 돌아가기
                </button>
              </div>
              <div className="ep-grid">
                {EPISODES.map((ep) => {
                  const locked = ep.status !== 'playable'
                  const epAch = achievementsByEp[ep.id]
                  const epCounts = computeAchievementCounts(epAch)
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
                          {locked ? '제작 예정' : `엔딩 ${epCounts.endingsCount}/3`}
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

