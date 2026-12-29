import React, { useEffect, useMemo, useRef, useState } from 'react'
import { WindowFrame } from '../../components/WindowFrame'
import type { AppId, WindowState } from '../../types'
import { retroAudio } from '../../utils/audio'
import { EP3_MANUAL_PAGES, EP3_MESSENGER_EVENTS, EP3_ROSTER_FAKES, EP3_ROSTER_REAL_12 } from '../data'
import type { Ep3LaptopAppId, Ep3Save } from '../types'

interface Ep3LaptopOSProps {
  save: Ep3Save
  onClose: () => void
  onUpdateSave: (updater: (prev: Ep3Save) => Ep3Save) => void
}

const APP_MAP: Record<Ep3LaptopAppId, { appId: AppId; icon: string; label: string; title: string }> = {
  messenger: { appId: 'messenger', icon: '💬', label: '버디톡 99', title: '버디톡 99 — 이수진 기자 (긴급 대기)' },
  roster: { appId: 'docs', icon: '📜', label: '1879 명단', title: '1879년 월령읍지 산역 인부 12인 원본' },
  archive: { appId: 'wiki', icon: '📚', label: '제례 요약', title: 'Internet Explorer — 민속·무속 제례 아카이브' },
  gallery: { appId: 'community', icon: '🗨', label: '오컬트갤', title: 'Internet Explorer — 오컬트·민속 갤러리' },
  notepad: { appId: 'notepad', icon: '🗒', label: '메모장', title: '메모장 — 제령 조사 노트' },
}

const DESKTOP_APPS: Ep3LaptopAppId[] = ['messenger', 'roster', 'archive', 'gallery', 'notepad']

function makeInitWindows(): Record<Ep3LaptopAppId, WindowState> {
  const mk = (id: Ep3LaptopAppId, x: number, y: number, w: number, h: number, z: number): WindowState => ({
    id: APP_MAP[id].appId,
    title: APP_MAP[id].title,
    isOpen: id === 'messenger',
    isMinimized: false,
    isMaximized: false,
    zIndex: id === 'messenger' ? 22 : z,
    x,
    y,
    w,
    h,
  })
  return {
    messenger: mk('messenger', 130, 34, 490, 500, 14),
    roster: mk('roster', 210, 32, 740, 520, 12),
    archive: mk('archive', 190, 42, 740, 520, 11),
    gallery: mk('gallery', 175, 36, 760, 500, 11),
    notepad: mk('notepad', 720, 110, 340, 360, 13),
  }
}

export const Ep3LaptopOS: React.FC<Ep3LaptopOSProps> = ({ save, onClose, onUpdateSave }) => {
  const [windows, setWindows] = useState<Record<Ep3LaptopAppId, WindowState>>(makeInitWindows)
  const [activeApp, setActiveApp] = useState<Ep3LaptopAppId>('messenger')
  const [startOpen, setStartOpen] = useState(false)
  const topZRef = useRef(25)

  const msgs = useMemo(() => EP3_MESSENGER_EVENTS.filter((m) => m.cond(save)), [save])
  const unread = msgs.filter((m) => !save.seenMsgIds.includes(m.id)).length

  useEffect(() => {
    if (windows.messenger.isOpen && !windows.messenger.isMinimized && activeApp === 'messenger' && unread > 0) {
      onUpdateSave((prev) => ({
        ...prev,
        seenMsgIds: Array.from(new Set([...prev.seenMsgIds, ...msgs.map((m) => m.id)])),
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeApp, windows.messenger.isOpen, windows.messenger.isMinimized, msgs.length])

  const openApp = (id: Ep3LaptopAppId) => {
    retroAudio.playWindowOpen()
    topZRef.current += 1
    const z = topZRef.current
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isOpen: true, isMinimized: false, zIndex: z } }))
    setActiveApp(id)
    setStartOpen(false)
  }

  const focusWin = (id: Ep3LaptopAppId) => {
    topZRef.current += 1
    const z = topZRef.current
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMinimized: false, zIndex: z } }))
    setActiveApp(id)
  }

  const closeWin = (id: Ep3LaptopAppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isOpen: false } }))
  }

  const minWin = (id: Ep3LaptopAppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMinimized: true } }))
  }

  const maxWin = (id: Ep3LaptopAppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMaximized: !prev[id].isMaximized } }))
  }

  const moveWin = (id: Ep3LaptopAppId, x: number, y: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y } }))
  }

  const resizeWin = (id: Ep3LaptopAppId, x: number, y: number, w: number, h: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y, w, h } }))
  }

  const openList = DESKTOP_APPS.filter((id) => windows[id].isOpen)
  const readiness = [
    save.flags.bellRepaired,
    save.flags.talismansCrafted,
    save.flags.tabletsSolved,
    save.flags.pouchCrafted,
  ].filter(Boolean).length

  const renderContent = (id: Ep3LaptopAppId) => {
    if (id === 'messenger') {
      return (
        <div className="ep2-chat-log" style={{ height: '100%' }}>
          {msgs.map((m) => (
            <div key={m.id} className="ep2-chat-bubble">
              <div className="ep2-chat-meta"><strong>이수진 기자</strong><span>{m.time}</span></div>
              <p>{m.text}</p>
            </div>
          ))}
        </div>
      )
    }
    if (id === 'roster') {
      return (
        <div className="ep2-doc-view" style={{ height: '100%' }}>
          <h3>1879년 생매장 기록 — 실명 12인</h3>
          <div className="ep2-doc-meta">※ 아래 명단에 없는 위패는 1995년 조작/오염 위패입니다.</div>
          <div className="ep3-roster-grid">
            {EP3_ROSTER_REAL_12.map((n, i) => (
              <div key={n} className="ep3-roster-real"><span>#{String(i + 1).padStart(2, '0')}</span> {n}</div>
            ))}
          </div>
          <div className="ep2-diff-box" style={{ marginTop: 16 }}>
            <div className="ep2-diff-head">삭제·도려내진 제13호 항목</div>
            <p>“열두 명의 산역 인부를 달래려 내려갔던 어린 만신 [ ██████ ]. 부적 뒷면에 ‘ㅅㅇ’과 눈(雪) 자의 흔적이 남았다.”</p>
          </div>
          <div style={{ marginTop: 12, fontSize: 12, color: '#7f1d1d' }}>
            위패 선반에서 제외해야 할 조작 이름: {EP3_ROSTER_FAKES.join(' · ')}
          </div>
        </div>
      )
    }
    if (id === 'archive') {
      return (
        <div className="ep2-doc-stack" style={{ height: '100%' }}>
          {EP3_MANUAL_PAGES.map((p) => (
            <div key={p.title} className="ep2-official-sheet">
              <h4>{p.title}</h4>
              <div className="ep2-doc-meta">{p.summary}</div>
              <pre className="ep2-pre" style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.diagram.join('\n')}</pre>
            </div>
          ))}
        </div>
      )
    }
    if (id === 'gallery') {
      return (
        <div className="ep2-doc-view" style={{ height: '100%' }}>
          <h3>[속보] 새벽 2시 17분 이후 월령산 온도 6도 급락 실화냐?</h3>
          <div className="ep2-doc-meta">ㅇㅇ(211.36) · 2000-03-06 02:35</div>
          <p className="ep2-pre">
            기상청 자동관측소 다 얼어붙음. 95년에 구본석 반장이 산신각에 밤마다 올라가서 제사상 차려놓고 굿 하려다 쫓겨났다고 함.
            그 아저씨 말로는 쇠말뚝으로 억지로 누르는 건 답이 아니고, 무당 방울 세 번 울리고 이름 불러줘야 끝난대.
          </p>
          <div className="ep2-comm-comments">
            <h5>댓글 (3)</h5>
            <div className="ep2-comm-item"><strong>민속학도</strong>: 제사상은 북-물 / 서-소금 / 남-팥 / 동-쌀 기본이다. 촛불은 음에서 양(북→서→남→동) 순서.</div>
            <div className="ep2-comm-item"><strong>ㅇㅇ(59.11)</strong>: 오방색은 동청 남적 중황 서백 북흑이잖아.</div>
            <div className="ep2-comm-item"><strong>운암산귀신</strong>: 카세트 잡음 끝자락에 AM 1143 kHz 차임벨 들린다던데 진짜임?</div>
          </div>
        </div>
      )
    }
    return (
      <textarea
        className="ep2-notepad-area"
        placeholder="제례 순서, 13번째 이름 단서 등을 기록하세요..."
        value={save.notepadText}
        onChange={(e) => {
          const t = e.target.value
          onUpdateSave((prev) => ({ ...prev, notepadText: t }))
        }}
      />
    )
  }

  return (
    <div className="ep-laptop-fullscreen">
      <div className="desktop" onMouseDown={() => setStartOpen(false)}>
        <div className="desktop-icons">
          {DESKTOP_APPS.map((id) => {
            const isAlert = id === 'messenger' && unread > 0
            return (
              <button
                key={id}
                type="button"
                className={`desktop-icon ${isAlert ? 'is-alert' : ''}`}
                onClick={() => openApp(id)}
              >
                <div className="desktop-icon-glyph desktop-icon-badge">
                  {APP_MAP[id].icon}
                  {isAlert && <span className="desktop-badge">{unread}</span>}
                </div>
                <span className="desktop-icon-label">{APP_MAP[id].label}</span>
              </button>
            )
          })}
        </div>

        <div className="desktop-hud">
          <div className="desktop-hud-title">📁 사건 파일: CASE 03 해원 · 열세 번째 제령</div>
          <div>제령 준비: <strong>{readiness} / 4 완료</strong></div>
          <div>귀기 수치: <strong>{save.impurity}%</strong></div>
          <div className="desktop-hud-next">
            <button
              type="button"
              className="win98-btn"
              style={{ width: '100%' }}
              onClick={onClose}
            >
              ↩ 은신처로 돌아가기
            </button>
          </div>
        </div>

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
            {renderContent(id)}
          </WindowFrame>
        ))}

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
              <button type="button" className="start-item" onClick={onClose}>
                <span>↩</span> 은신처로 나가기
              </button>
            </div>
          </div>
        )}
      </div>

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
            const isAlert = id === 'messenger' && unread > 0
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
                {isAlert && <span className="taskbar-win-badge">{unread}</span>}
              </button>
            )
          })}
        </div>
        <div className="taskbar-tray">
          <button type="button" className="win98-btn" style={{ fontSize: 11, padding: '2px 8px', marginRight: 6 }} onClick={onClose}>
            ↩ 은신처
          </button>
          <span className="tray-clock">2000-03-06 02:38</span>
        </div>
      </div>
    </div>
  )
}
