import React, { useEffect, useMemo, useState } from 'react'
import { retroAudio } from '../../utils/audio'
import {
  EP2_COMMUNITY_POSTS,
  EP2_DOCS,
  EP2_MESSENGER_EVENTS,
  EP2_REPORT_CHAPTERS,
  EP2_SEISMIC_DATA,
  EP2_WIKI_ARTICLES,
} from '../data'
import { ep2Audio } from '../ep2Audio'
import type { Ep2LaptopAppId, Ep2Save } from '../types'

interface Ep2LaptopOSProps {
  save: Ep2Save
  initialApp?: Ep2LaptopAppId
  onCloseLaptop: () => void
  onUpdateSave: (updater: (prev: Ep2Save) => Ep2Save) => void
  onSubmitReportEnding: () => void
  onNotice: (msg: string) => void
}

function norm(s: string) {
  return s.replace(/\s+/g, '').replace(/[·.,\-()]/g, '').toLowerCase()
}

export const Ep2LaptopOS: React.FC<Ep2LaptopOSProps> = ({
  save,
  initialApp = 'messenger',
  onCloseLaptop,
  onUpdateSave,
  onSubmitReportEnding,
  onNotice,
}) => {
  const [activeApp, setActiveApp] = useState<Ep2LaptopAppId>(initialApp)
  const [wikiId, setWikiId] = useState<string>(EP2_WIKI_ARTICLES[0].id)
  const [showDiff, setShowDiff] = useState(false)
  const [commId, setCommId] = useState<string>(EP2_COMMUNITY_POSTS[0].id)
  const [docTab, setDocTab] = useState<'docs' | 'seismic'>('docs')

  const visibleMsgs = useMemo(
    () => EP2_MESSENGER_EVENTS.filter((e) => e.condition(save)),
    [save]
  )
  const unreadCount = visibleMsgs.filter((m) => !save.seenMsgIds.includes(m.id)).length

  const markMsgSeen = () => {
    const ids = visibleMsgs.map((m) => m.id)
    if (ids.some((id) => !save.seenMsgIds.includes(id))) {
      onUpdateSave((prev) => ({
        ...prev,
        seenMsgIds: Array.from(new Set([...prev.seenMsgIds, ...ids])),
      }))
    }
  }

  useEffect(() => {
    if (activeApp === 'messenger' && unreadCount > 0) {
      markMsgSeen()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeApp, visibleMsgs.length])

  const switchApp = (app: Ep2LaptopAppId) => {
    retroAudio.playIeTick()
    setActiveApp(app)
    if (app === 'messenger') markMsgSeen()
    if (app === 'wiki' && !save.flags.wikiChecked) {
      onUpdateSave((prev) => ({ ...prev, flags: { ...prev.flags, wikiChecked: true } }))
    }
    if (app === 'community' && !save.flags.galleryChecked) {
      onUpdateSave((prev) => ({ ...prev, flags: { ...prev.flags, galleryChecked: true } }))
    }
  }

  const handleCheckChapter = (chId: number) => {
    const chapter = EP2_REPORT_CHAPTERS.find((c) => c.id === chId)
    if (!chapter) return
    const newlySolved: string[] = []
    let allOk = true
    for (const blank of chapter.blanks) {
      const val = norm(save.draftReport[blank.id] || '')
      const ok = blank.acceptedTexts.some((t) => norm(t) === val)
      if (ok) {
        newlySolved.push(blank.id)
      } else {
        allOk = false
      }
    }
    if (allOk) {
      ep2Audio.playSealSuccess()
      onNotice(chapter.completionMessage)
      onUpdateSave((prev) => ({
        ...prev,
        solvedReportBlanks: Array.from(new Set([...prev.solvedReportBlanks, ...newlySolved])),
        solvedReportChapters: Array.from(new Set([...prev.solvedReportChapters, chId])),
      }))
    } else {
      ep2Audio.playWrong()
      onNotice('아직 일치하지 않는 빈칸이 있습니다. 기록철·탁본·공문서를 다시 확인해 보세요.')
      if (newlySolved.length > 0) {
        onUpdateSave((prev) => ({
          ...prev,
          solvedReportBlanks: Array.from(new Set([...prev.solvedReportBlanks, ...newlySolved])),
        }))
      }
    }
  }

  const activeWiki = EP2_WIKI_ARTICLES.find((w) => w.id === wikiId) ?? EP2_WIKI_ARTICLES[0]
  const activeComm = EP2_COMMUNITY_POSTS.find((c) => c.id === commId) ?? EP2_COMMUNITY_POSTS[0]
  const allReportDone = save.solvedReportChapters.length >= EP2_REPORT_CHAPTERS.length

  return (
    <div className="ep2-laptop-backdrop">
      <div className="ep2-laptop-bezel">
        <div className="ep2-laptop-screen">
          {/* Win98 Top Status Bar */}
          <div className="ep2-os-topbar">
            <span>💻 WOLLYEONG-BOOK 99 — 월령산 임시 조사 단말기</span>
            <div className="ep2-os-topbar-actions">
              <span className="ep2-os-clock">2000-03-05 23:19</span>
              <button
                type="button"
                className="win98-btn"
                onClick={() => {
                  ep2Audio.playDoor('wood')
                  onCloseLaptop()
                }}
              >
                ↩ 조사실로 돌아가기
              </button>
            </div>
          </div>

          {/* Main Desktop Split: Left Icon Dock + Active Win98 Window */}
          <div className="ep2-os-body">
            <aside className="ep2-os-dock">
              {(
                [
                  { id: 'messenger', icon: '💬', label: '버디톡 99', badge: unreadCount },
                  { id: 'wiki', icon: '🌐', label: '월령 위키' },
                  { id: 'community', icon: '🗨', label: '풍수 갤러리' },
                  { id: 'docs', icon: '📁', label: '공문·지진파' },
                  { id: 'report', icon: '📝', label: '조사 보고서' },
                  { id: 'notepad', icon: '🗒', label: '메모장' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ep2-os-icon ${activeApp === item.id ? 'is-active' : ''}`}
                  onClick={() => switchApp(item.id)}
                >
                  <span className="ep2-os-emoji">{item.icon}</span>
                  <span>{item.label}</span>
                  {'badge' in item && item.badge > 0 && (
                    <span className="ep2-os-badge">{item.badge}</span>
                  )}
                </button>
              ))}
            </aside>

            <main className="ep2-os-window">
              {/* ── 버디톡 99 ── */}
              {activeApp === 'messenger' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>💬 버디톡 99 — 이수진 기자 (sujin_92) [온라인]</span>
                  </div>
                  <div className="ep2-chat-log">
                    {visibleMsgs.map((m) => (
                      <div key={m.id} className="ep2-chat-bubble">
                        <div className="ep2-chat-meta">
                          <strong>이수진 기자</strong>
                          <span>{m.time}</span>
                        </div>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>
                  <div className="ep2-chat-footer">
                    ※ 기자의 안내에 따라 방 안의 사물, 현장 창고, 폐 측량 막사를 직접 탐색해 단서를 확보하십시오.
                  </div>
                </div>
              )}

              {/* ── 월령 위키 ── */}
              {activeApp === 'wiki' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>🌐 Internet Explorer — 월령 기록보관소 (오프라인 백업)</span>
                    <button
                      type="button"
                      className="win98-btn"
                      onClick={() => {
                        retroAudio.playIeTick()
                        setShowDiff((v) => !v)
                      }}
                    >
                      {showDiff ? '본문 보기' : '편집 이력(Diff) 보기'}
                    </button>
                  </div>
                  <div className="ep2-split">
                    <div className="ep2-side-list">
                      {EP2_WIKI_ARTICLES.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          className={`ep2-list-btn ${wikiId === w.id ? 'is-active' : ''}`}
                          onClick={() => {
                            retroAudio.playIeTick()
                            setWikiId(w.id)
                            setShowDiff(false)
                          }}
                        >
                          <small>{w.category}</small>
                          <div>{w.title}</div>
                        </button>
                      ))}
                    </div>
                    <article className="ep2-doc-view">
                      <h3>{activeWiki.title}</h3>
                      <div className="ep2-doc-meta">
                        최종 수정: {activeWiki.date} · 편집자: {activeWiki.editor}
                      </div>
                      {!showDiff ? (
                        <p className="ep2-pre">{activeWiki.body}</p>
                      ) : (
                        <div className="ep2-diff-box">
                          <div className="ep2-diff-head">삭제·수정 감지 기록</div>
                          <p>{activeWiki.diffNote}</p>
                        </div>
                      )}
                    </article>
                  </div>
                </div>
              )}

              {/* ── 풍수·산악 갤러리 ── */}
              {activeApp === 'community' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>🗨 월령산 풍수·산악 미스터리 갤러리 (삭제 전 백업)</span>
                  </div>
                  <div className="ep2-split">
                    <div className="ep2-side-list">
                      {EP2_COMMUNITY_POSTS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`ep2-list-btn ${commId === p.id ? 'is-active' : ''}`}
                          onClick={() => {
                            retroAudio.playIeTick()
                            setCommId(p.id)
                          }}
                        >
                          <small>[{p.tag}] 추천 {p.votes}</small>
                          <div>{p.title}</div>
                        </button>
                      ))}
                    </div>
                    <article className="ep2-doc-view">
                      <div className="ep2-comm-tag">[{activeComm.tag}]</div>
                      <h3>{activeComm.title}</h3>
                      <div className="ep2-doc-meta">
                        {activeComm.author} · {activeComm.date} · 추천 {activeComm.votes}
                      </div>
                      <p className="ep2-pre">{activeComm.body}</p>
                      <div className="ep2-comm-comments">
                        <h5>댓글 ({activeComm.comments.length})</h5>
                        {activeComm.comments.map((c, i) => (
                          <div key={i} className="ep2-comm-item">
                            <strong>{c.author}</strong>: {c.text}
                          </div>
                        ))}
                      </div>
                    </article>
                  </div>
                </div>
              )}

              {/* ── 관공서 공문 & 지진파 ── */}
              {activeApp === 'docs' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>📁 관공서 공문서 & 지진파 계측 기록</span>
                    <div className="ep2-tab-row">
                      <button
                        type="button"
                        className={`win98-btn ${docTab === 'docs' ? 'is-pressed' : ''}`}
                        onClick={() => {
                          retroAudio.playIeTick()
                          setDocTab('docs')
                        }}
                      >
                        공문서 사본
                      </button>
                      <button
                        type="button"
                        className={`win98-btn ${docTab === 'seismic' ? 'is-pressed' : ''}`}
                        onClick={() => {
                          retroAudio.playIeTick()
                          setDocTab('seismic')
                          if (!save.flags.seismicChecked) {
                            onUpdateSave((prev) => ({
                              ...prev,
                              flags: { ...prev.flags, seismicChecked: true },
                            }))
                          }
                        }}
                      >
                        1995 지진파 차트
                      </button>
                    </div>
                  </div>

                  {docTab === 'docs' ? (
                    <div className="ep2-doc-stack">
                      {EP2_DOCS.map((d) => (
                        <div key={d.id} className="ep2-official-sheet">
                          <div className="ep2-official-head">
                            <span>{d.code}</span>
                            <span>{d.date}</span>
                          </div>
                          <h4>{d.title}</h4>
                          <div className="ep2-doc-meta">발신: {d.agency}</div>
                          <p className="ep2-pre">{d.body}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="ep2-seismic-panel">
                      <h4>1995년 철거 일자별 지진파 진도 (리히터 규모)</h4>
                      <div className="ep2-seismic-chart">
                        {EP2_SEISMIC_DATA.map((row) => {
                          const isPeak = row.mag >= 1.5
                          return (
                            <div key={row.day} className="ep2-seismic-row">
                              <span className="ep2-sei-date">{row.day}</span>
                              <span className="ep2-sei-stake">{row.stake}</span>
                              <div className="ep2-sei-bar-wrap">
                                <div
                                  className={`ep2-sei-bar ${isPeak ? 'is-peak' : ''}`}
                                  style={{ width: `${Math.min(100, row.mag * 44)}%` }}
                                />
                              </div>
                              <strong className={isPeak ? 'peak-txt' : ''}>{row.mag.toFixed(1)}</strong>
                              <span className="ep2-sei-note">{row.note}</span>
                            </div>
                          )
                        })}
                      </div>
                      <div className="ep2-seismic-foot">
                        ※ 1.5 이상 강진 구간은 철거 순서와 무관하게 특정 3개 방위(午 · 子 · 亥)에서 집중 관측됨.
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── 조사 보고서.exe ── */}
              {activeApp === 'report' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>📝 조사 보고서.exe — 사건 진상 검증 보드</span>
                    <span>
                      완료 {save.solvedReportChapters.length}/{EP2_REPORT_CHAPTERS.length}
                    </span>
                  </div>
                  <div className="ep2-report-scroll">
                    {EP2_REPORT_CHAPTERS.map((ch) => {
                      const done = save.solvedReportChapters.includes(ch.id)
                      return (
                        <div key={ch.id} className={`ep2-report-card ${done ? 'is-done' : ''}`}>
                          <div className="ep2-report-card-head">
                            <h4>{ch.title}</h4>
                            {done && <span className="ep2-done-badge">✓ 검증 완료</span>}
                          </div>
                          <p className="ep2-report-sentence">
                            {ch.segments.map((seg, i) => {
                              if (seg.type === 'text') return <span key={i}>{seg.text}</span>
                              const blank = ch.blanks.find((b) => b.id === seg.blankId)
                              const solved = save.solvedReportBlanks.includes(seg.blankId)
                              return (
                                <input
                                  key={seg.blankId}
                                  type="text"
                                  disabled={done}
                                  className={`ep2-report-input ${solved ? 'is-solved' : ''}`}
                                  placeholder={blank?.placeholder || '입력'}
                                  value={save.draftReport[seg.blankId] || ''}
                                  onChange={(e) => {
                                    const v = e.target.value
                                    onUpdateSave((prev) => ({
                                      ...prev,
                                      draftReport: { ...prev.draftReport, [seg.blankId]: v },
                                    }))
                                  }}
                                />
                              )
                            })}
                          </p>
                          {!done && (
                            <button
                              type="button"
                              className="win98-btn"
                              onClick={() => handleCheckChapter(ch.id)}
                            >
                              이 장 검증하기
                            </button>
                          )}
                        </div>
                      )
                    })}

                    <div className="ep2-report-final-box">
                      {!save.flags.boxOpened ? (
                        <div>
                          <p>
                            ※ 1995년 밀폐 유물함을 열지 않고도 현재까지의 기본 조사 내용만으로 기사를 마감할 수 있습니다.
                            (단, <b>노말 엔딩</b>으로 종결됩니다.)
                          </p>
                          <button type="button" className="win98-btn" onClick={onSubmitReportEnding}>
                            기본 보고서로 행정 종결 전송 (노말 엔딩)
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p>
                            ✓ 모든 물증(유물함·설계도·부적) 확보!{' '}
                            {allReportDone
                              ? '이제 보고서를 최종 전송(트루 엔딩)하거나, 13번 봉인 석실 제단에서 직접 선택을 내릴 수 있습니다.'
                              : '제1~3장 검증을 모두 마치면 여기서 진실 폭로(트루 엔딩)를 전송할 수 있습니다.'}
                          </p>
                          <button
                            type="button"
                            className="win98-btn"
                            disabled={!allReportDone}
                            onClick={onSubmitReportEnding}
                          >
                            진실 폭로 · 좌표 기밀 보류로 최종 전송 (트루 엔딩)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── 메모장 ── */}
              {activeApp === 'notepad' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>🗒 메모장 — 개인 조사 노트</span>
                  </div>
                  <textarea
                    className="ep2-notepad-area"
                    placeholder="단서, 비밀번호, 방위 순서 등을 자유롭게 기록하세요... (자동 저장)"
                    value={save.notepadText}
                    onChange={(e) => {
                      const text = e.target.value
                      onUpdateSave((prev) => ({ ...prev, notepadText: text }))
                    }}
                  />
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}
