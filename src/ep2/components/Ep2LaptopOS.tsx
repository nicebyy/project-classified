import React, { useEffect, useMemo, useRef, useState } from 'react'
import { WindowFrame } from '../../components/WindowFrame'
import type { AppId, WindowState } from '../../types'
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

const APP_MAP: Record<Ep2LaptopAppId, { appId: AppId; icon: string; label: string; title: string }> = {
  messenger: { appId: 'messenger', icon: '💬', label: '버디톡 99', title: '버디톡 99 — 이수진 기자(sujin_92)' },
  wiki: { appId: 'wiki', icon: '🌐', label: '월령 위키', title: 'Internet Explorer — 월령 기록보관소 (2000)' },
  community: { appId: 'community', icon: '🗨', label: '풍수 갤러리', title: 'Internet Explorer — 월령 풍수·산악 갤러리' },
  docs: { appId: 'docs', icon: '📁', label: '공문·지진파', title: '관공서 공문서 & 1995 지진파 자료실' },
  report: { appId: 'report', icon: '📝', label: '조사 보고서', title: '조사 보고서.exe — 사건 진상 검증' },
  notepad: { appId: 'notepad', icon: '🗒', label: '메모장', title: '메모장 — 개인 조사 노트' },
}

const DESKTOP_APPS: Ep2LaptopAppId[] = ['messenger', 'wiki', 'community', 'docs', 'report', 'notepad']

function makeInitWindows(initial: Ep2LaptopAppId): Record<Ep2LaptopAppId, WindowState> {
  const mk = (id: Ep2LaptopAppId, x: number, y: number, w: number, h: number, z: number): WindowState => ({
    id: APP_MAP[id].appId,
    title: APP_MAP[id].title,
    isOpen: id === initial,
    isMinimized: false,
    isMaximized: false,
    zIndex: id === initial ? 22 : z,
    x,
    y,
    w,
    h,
  })
  return {
    messenger: mk('messenger', 130, 34, 480, 510, 14),
    wiki: mk('wiki', 210, 28, 760, 520, 12),
    community: mk('community', 180, 42, 780, 520, 12),
    docs: mk('docs', 195, 36, 780, 520, 11),
    report: mk('report', 225, 44, 740, 500, 11),
    notepad: mk('notepad', 720, 110, 340, 360, 13),
  }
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
  const [windows, setWindows] = useState<Record<Ep2LaptopAppId, WindowState>>(() =>
    makeInitWindows(initialApp)
  )
  const [activeApp, setActiveApp] = useState<Ep2LaptopAppId>(initialApp)
  const [startOpen, setStartOpen] = useState(false)
  const [wikiId, setWikiId] = useState(EP2_WIKI_ARTICLES[0].id)
  const [showDiff, setShowDiff] = useState(false)
  const [commId, setCommId] = useState(EP2_COMMUNITY_POSTS[0].id)
  const [docTab, setDocTab] = useState<'docs' | 'seismic'>('docs')
  const topZRef = useRef(25)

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
    if (windows.messenger.isOpen && !windows.messenger.isMinimized && activeApp === 'messenger' && unreadCount > 0) {
      markMsgSeen()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeApp, windows.messenger.isOpen, windows.messenger.isMinimized, visibleMsgs.length])

  const openApp = (id: Ep2LaptopAppId) => {
    retroAudio.playWindowOpen()
    topZRef.current += 1
    const z = topZRef.current
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], isOpen: true, isMinimized: false, zIndex: z },
    }))
    setActiveApp(id)
    setStartOpen(false)
    if (id === 'messenger') markMsgSeen()
    if (id === 'wiki' && !save.flags.wikiChecked) {
      onUpdateSave((prev) => ({ ...prev, flags: { ...prev.flags, wikiChecked: true } }))
    }
    if (id === 'community' && !save.flags.galleryChecked) {
      onUpdateSave((prev) => ({ ...prev, flags: { ...prev.flags, galleryChecked: true } }))
    }
  }

  const focusWin = (id: Ep2LaptopAppId) => {
    topZRef.current += 1
    const z = topZRef.current
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMinimized: false, zIndex: z } }))
    setActiveApp(id)
  }

  const closeWin = (id: Ep2LaptopAppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isOpen: false } }))
  }

  const minWin = (id: Ep2LaptopAppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMinimized: true } }))
  }

  const maxWin = (id: Ep2LaptopAppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMaximized: !prev[id].isMaximized } }))
  }

  const moveWin = (id: Ep2LaptopAppId, x: number, y: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y } }))
  }

  const resizeWin = (id: Ep2LaptopAppId, x: number, y: number, w: number, h: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y, w, h } }))
  }

  const handleCheckChapter = (chId: number) => {
    const chapter = EP2_REPORT_CHAPTERS.find((c) => c.id === chId)
    if (!chapter) return
    const newlySolved: string[] = []
    let allOk = true
    for (const blank of chapter.blanks) {
      const val = norm(save.draftReport[blank.id] || '')
      if (blank.acceptedTexts.some((t) => norm(t) === val)) newlySolved.push(blank.id)
      else allOk = false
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
    }
  }

  const activeWiki = EP2_WIKI_ARTICLES.find((w) => w.id === wikiId) ?? EP2_WIKI_ARTICLES[0]
  const activeComm = EP2_COMMUNITY_POSTS.find((c) => c.id === commId) ?? EP2_COMMUNITY_POSTS[0]
  const allReportDone = save.solvedReportChapters.length >= EP2_REPORT_CHAPTERS.length
  const openList = DESKTOP_APPS.filter((id) => windows[id].isOpen)
  const pct = Math.round((save.solvedReportChapters.length / EP2_REPORT_CHAPTERS.length) * 100)

  const renderAppContent = (id: Ep2LaptopAppId) => {
    if (id === 'messenger') {
      return (
        <div className="ep2-app-pane">
          <div className="ep2-chat-log">
            {visibleMsgs.map((m) => (
              <div key={m.id} className="ep2-chat-bubble">
                <div className="ep2-chat-meta">
                  <strong>이수진 기자 (sujin_92)</strong>
                  <span>{m.time}</span>
                </div>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
          <div className="ep2-chat-footer">
            ※ 창을 최소화하거나 우측 하단 [↩ 조사실] 버튼을 눌러 언제든 방 탐색으로 돌아갈 수 있습니다.
          </div>
        </div>
      )
    }
    if (id === 'wiki') {
      return (
        <div className="ep2-app-pane">
          <div className="ep2-app-titlebar" style={{ background: '#e5e7eb', color: '#111', borderBottom: '1px solid #9ca3af' }}>
            <span>주소: http://wollyeong.archive.local/wiki/{activeWiki.id}</span>
            <button type="button" className="win98-btn" onClick={() => { retroAudio.playIeTick(); setShowDiff((v) => !v) }}>
              {showDiff ? '본문 보기' : '편집 이력(Diff)'}
            </button>
          </div>
          <div className="ep2-split">
            <div className="ep2-side-list">
              {EP2_WIKI_ARTICLES.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={`ep2-list-btn ${wikiId === w.id ? 'is-active' : ''}`}
                  onClick={() => { retroAudio.playIeTick(); setWikiId(w.id); setShowDiff(false) }}
                >
                  <small>{w.category}</small>
                  <div>{w.title}</div>
                </button>
              ))}
            </div>
            <article className="ep2-doc-view">
              <h3>{activeWiki.title}</h3>
              <div className="ep2-doc-meta">최종 수정: {activeWiki.date} · 편집자: {activeWiki.editor}</div>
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
      )
    }
    if (id === 'community') {
      return (
        <div className="ep2-split">
          <div className="ep2-side-list">
            {EP2_COMMUNITY_POSTS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`ep2-list-btn ${commId === p.id ? 'is-active' : ''}`}
                onClick={() => { retroAudio.playIeTick(); setCommId(p.id) }}
              >
                <small>[{p.tag}] 추천 {p.votes}</small>
                <div>{p.title}</div>
              </button>
            ))}
          </div>
          <article className="ep2-doc-view">
            <div className="ep2-comm-tag">[{activeComm.tag}]</div>
            <h3>{activeComm.title}</h3>
            <div className="ep2-doc-meta">{activeComm.author} · {activeComm.date} · 추천 {activeComm.votes}</div>
            <p className="ep2-pre">{activeComm.body}</p>
            <div className="ep2-comm-comments">
              <h5>댓글 ({activeComm.comments.length})</h5>
              {activeComm.comments.map((c, i) => (
                <div key={i} className="ep2-comm-item"><strong>{c.author}</strong>: {c.text}</div>
              ))}
            </div>
          </article>
        </div>
      )
    }
    if (id === 'docs') {
      return (
        <div className="ep2-app-pane">
          <div className="ep2-app-titlebar" style={{ background: '#e5e7eb', color: '#111', borderBottom: '1px solid #9ca3af' }}>
            <span>관공서 백업 문서함</span>
            <div className="ep2-tab-row">
              <button type="button" className={`win98-btn ${docTab === 'docs' ? 'is-pressed' : ''}`} onClick={() => setDocTab('docs')}>공문서 사본</button>
              <button type="button" className={`win98-btn ${docTab === 'seismic' ? 'is-pressed' : ''}`} onClick={() => setDocTab('seismic')}>1995 지진파 차트</button>
            </div>
          </div>
          {docTab === 'docs' ? (
            <div className="ep2-doc-stack">
              {EP2_DOCS.map((d) => (
                <div key={d.id} className="ep2-official-sheet">
                  <div className="ep2-official-head"><span>{d.code}</span><span>{d.date}</span></div>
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
                {EP2_SEISMIC_DATA.map((row) => (
                  <div key={row.day} className="ep2-seismic-row">
                    <span>{row.day}</span>
                    <span>{row.stake}</span>
                    <div className="ep2-sei-bar-wrap">
                      <div className={`ep2-sei-bar ${row.mag >= 1.5 ? 'is-peak' : ''}`} style={{ width: `${Math.min(100, row.mag * 44)}%` }} />
                    </div>
                    <strong className={row.mag >= 1.5 ? 'peak-txt' : ''}>{row.mag.toFixed(1)}</strong>
                    <span className="ep2-sei-note">{row.note}</span>
                  </div>
                ))}
              </div>
              <div className="ep2-seismic-foot">※ 1.5 이상 강진 구간은 특정 3개 방위(午 · 子 · 亥)에서 집중 관측됨.</div>
            </div>
          )}
        </div>
      )
    }
    if (id === 'report') {
      return (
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
                    return (
                      <input
                        key={seg.blankId}
                        type="text"
                        disabled={done}
                        className={`ep2-report-input ${save.solvedReportBlanks.includes(seg.blankId) ? 'is-solved' : ''}`}
                        placeholder={blank?.placeholder || '입력'}
                        value={save.draftReport[seg.blankId] || ''}
                        onChange={(e) => {
                          const v = e.target.value
                          onUpdateSave((prev) => ({ ...prev, draftReport: { ...prev.draftReport, [seg.blankId]: v } }))
                        }}
                      />
                    )
                  })}
                </p>
                {!done && <button type="button" className="win98-btn" onClick={() => handleCheckChapter(ch.id)}>이 장 검증하기</button>}
              </div>
            )
          })}
          <div className="ep2-report-final-box">
            {!save.flags.boxOpened ? (
              <div>
                <p>※ 유물함을 열지 않고 기본 보고서로 마감하면 <b>노말 엔딩</b>으로 종결됩니다.</p>
                <button type="button" className="win98-btn" onClick={onSubmitReportEnding}>기본 보고서로 종결 전송</button>
              </div>
            ) : (
              <div>
                <p>✓ 유물함·설계도·부적 확보 완료!</p>
                <button type="button" className="win98-btn" disabled={!allReportDone} onClick={onSubmitReportEnding}>
                  진실 폭로 · 좌표 기밀 보류 전송 (트루 엔딩)
                </button>
              </div>
            )}
          </div>
        </div>
      )
    }
    return (
      <textarea
        className="ep2-notepad-area"
        placeholder="단서, 비밀번호, 방위 순서 등을 자유롭게 기록하세요... (자동 저장)"
        value={save.notepadText}
        onChange={(e) => {
          const text = e.target.value
          onUpdateSave((prev) => ({ ...prev, notepadText: text }))
        }}
      />
    )
  }

  return (
    <div className="ep-laptop-fullscreen">
      <div className="desktop" onMouseDown={() => setStartOpen(false)}>
        {/* Exact EP.01 Left Desktop Icon Column */}
        <div className="desktop-icons">
          {DESKTOP_APPS.map((id) => {
            const isAlert = id === 'messenger' && unreadCount > 0
            return (
              <button
                key={id}
                type="button"
                className={`desktop-icon ${isAlert ? 'is-alert' : ''}`}
                onClick={() => openApp(id)}
              >
                <div className="desktop-icon-glyph desktop-icon-badge">
                  {APP_MAP[id].icon}
                  {isAlert && <span className="desktop-badge">{unreadCount}</span>}
                </div>
                <span className="desktop-icon-label">{APP_MAP[id].label}</span>
              </button>
            )
          })}
        </div>

        {/* Exact EP.01 Top-Right Case Status HUD */}
        <div className="desktop-hud">
          <div className="desktop-hud-title">📁 사건 파일: CASE 02 월령산 13번째 쇠말뚝</div>
          <div>보고서 완료: <strong>{save.solvedReportChapters.length} / {EP2_REPORT_CHAPTERS.length}장</strong> ({pct}%)</div>
          <div>유물함 상태: <strong>{save.flags.boxOpened ? '개방 완료 ✓' : '봉인됨'}</strong></div>
          <div className="desktop-hud-next">
            <button
              type="button"
              className="win98-btn"
              style={{ width: '100%' }}
              onClick={() => {
                ep2Audio.playDoor('wood')
                onCloseLaptop()
              }}
            >
              ↩ 임시 조사실로 돌아가기
            </button>
          </div>
        </div>

        {/* Real EP.01 WindowFrame Draggable/Resizable Windows */}
        {DESKTOP_APPS.map((id) => (
          <WindowFrame
            key={id}
            win={windows[id]}
            isActive={activeApp === id}
            icon={APP_MAP[id].icon}
            minW={id === 'notepad' ? 260 : 380}
            minH={id === 'notepad' ? 220 : 300}
            onFocus={() => focusWin(id)}
            onClose={() => closeWin(id)}
            onMinimize={() => minWin(id)}
            onToggleMaximize={() => maxWin(id)}
            onMove={(x, y) => moveWin(id, x, y)}
            onResize={(x, y, w, h) => resizeWin(id, x, y, w, h)}
          >
            {renderAppContent(id)}
          </WindowFrame>
        ))}

        {/* Exact EP.01 Start Menu Popup */}
        {startOpen && (
          <div className="start-menu" onMouseDown={(e) => e.stopPropagation()}>
            <div className="start-menu-side">WOLLYEONG 99</div>
            <div className="start-menu-items">
              {DESKTOP_APPS.map((id) => (
                <button key={id} type="button" className="start-item" onClick={() => openApp(id)}>
                  <span>{APP_MAP[id].icon}</span> {APP_MAP[id].label}
                </button>
              ))}
              <div className="start-sep" />
              <button
                type="button"
                className="start-item"
                onClick={() => {
                  ep2Audio.playDoor('wood')
                  onCloseLaptop()
                }}
              >
                <span>↩</span> 조사실로 나가기
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Exact EP.01 Win98 Bottom Taskbar */}
      <div className="taskbar">
        <button
          type="button"
          className={`win98-btn start-btn ${startOpen ? 'is-pressed' : ''}`}
          onClick={() => {
            retroAudio.playClick()
            setStartOpen((p) => !p)
          }}
        >
          <span>🪟</span> 시작
        </button>
        <div className="taskbar-windows">
          {openList.map((id) => {
            const w = windows[id]
            const isAlert = id === 'messenger' && unreadCount > 0
            return (
              <button
                key={id}
                type="button"
                className={`win98-btn taskbar-win-btn ${activeApp === id && !w.isMinimized ? 'is-pressed' : ''} ${isAlert ? 'is-alert' : ''}`}
                onClick={() => {
                  retroAudio.playClick()
                  if (activeApp === id && !w.isMinimized) minWin(id)
                  else focusWin(id)
                }}
              >
                {APP_MAP[id].icon} {APP_MAP[id].label}
                {isAlert && <span className="taskbar-win-badge">{unreadCount}</span>}
              </button>
            )
          })}
        </div>
        <div className="taskbar-tray">
          <button
            type="button"
            className="win98-btn"
            style={{ fontSize: 11, padding: '2px 8px', marginRight: 6 }}
            onClick={() => {
              ep2Audio.playDoor('wood')
              onCloseLaptop()
            }}
          >
            ↩ 조사실
          </button>
          <span className="tray-clock">2000-03-05 23:19</span>
        </div>
      </div>
    </div>
  )
}
