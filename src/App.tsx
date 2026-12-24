import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BbsApp } from './components/apps/BbsApp'
import { DocsApp } from './components/apps/DocsApp'
import { MailApp } from './components/apps/MailApp'
import { MediaApp } from './components/apps/MediaApp'
import { ReportApp } from './components/apps/ReportApp'
import { WikiApp } from './components/apps/WikiApp'
import { EndingOverlay } from './components/EndingOverlay'
import { WindowFrame } from './components/WindowFrame'
import { CLUE_MAP, CLUES, STARTER_CLUE_IDS } from './data/clues'
import { INITIAL_MAILS, RELATION_SLOTS, REPORT_CHAPTERS } from './data/reports'
import type { AppId, GameSave, WindowState } from './types'
import { retroAudio } from './utils/audio'
import { isBlankValueCorrect } from './utils/validation'

const SAVE_KEY = 'ryeongha_1143khz_save_v1'

const DEFAULT_SAVE: GameSave = {
  started: false,
  collectedClues: [...STARTER_CLUE_IDS],
  visitedWiki: ['main'],
  unlockedWiki: [],
  unlockedDocs: [],
  readBbs: [],
  readDocs: [],
  readMails: [],
  draftAnswers: {},
  solvedBlanks: [],
  solvedChapters: [],
  relationAnswers: {},
  solvedRelations: [],
  endingChoice: null,
  endingSeen: false,
}

const APP_META: Record<AppId, { label: string; icon: string; title: string }> = {
  wiki: { label: '령하 위키', icon: '🌐', title: 'Internet Explorer — 령하 기록보관소 (1999)' },
  bbs: { label: '한울통신', icon: '💻', title: '한울통신(HANUL-NET) 전파/무선연구회 백업' },
  docs: { label: '문서함', icon: '📁', title: '관공서·기관 스캔 문서함 (1979~1999)' },
  media: { label: '전파·자료실', icon: '📻', title: 'AM 1143 kHz 전파·모스·지도·사진 자료실' },
  report: { label: '조사 보고서', icon: '📝', title: '조사 보고서.exe — 사건 진상 검증 보드' },
  mail: { label: '편지·수첩', icon: '✉', title: '편지함 & 단서 수첩' },
}

const INITIAL_WINDOWS: Record<AppId, WindowState> = {
  wiki: { id: 'wiki', title: APP_META.wiki.title, isOpen: true, isMinimized: false, isMaximized: false, zIndex: 12, x: 126, y: 18, w: 720, h: 500 },
  report: { id: 'report', title: APP_META.report.title, isOpen: true, isMinimized: false, isMaximized: false, zIndex: 11, x: 250, y: 92, w: 720, h: 510 },
  bbs: { id: 'bbs', title: APP_META.bbs.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 155, y: 48, w: 690, h: 460 },
  docs: { id: 'docs', title: APP_META.docs.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 190, y: 58, w: 730, h: 500 },
  media: { id: 'media', title: APP_META.media.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 170, y: 40, w: 760, h: 530 },
  mail: { id: 'mail', title: APP_META.mail.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 220, y: 72, w: 660, h: 440 },
}

function loadSave(): GameSave {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return DEFAULT_SAVE
    const parsed = JSON.parse(raw) as Partial<GameSave>
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      collectedClues: Array.from(new Set([...STARTER_CLUE_IDS, ...(parsed.collectedClues || [])])),
    }
  } catch {
    return DEFAULT_SAVE
  }
}

export default function App() {
  const [save, setSave] = useState<GameSave>(loadSave)
  const [windows, setWindows] = useState<Record<AppId, WindowState>>(INITIAL_WINDOWS)
  const [activeApp, setActiveApp] = useState<AppId>('wiki')
  const [wikiArticleId, setWikiArticleId] = useState<string>('main')
  const [crtOn, setCrtOn] = useState(true)
  const [muted, setMuted] = useState(false)
  const [startOpen, setStartOpen] = useState(false)
  const [showEnding, setShowEnding] = useState(false)
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([])
  const [radioStatus, setRadioStatus] = useState<'NO SIGNAL' | 'CHIME TEST' | 'STATIC'>('NO SIGNAL')
  const topZRef = useRef(20)
  const toastIdRef = useRef(1)

  // Autosave
  useEffect(() => {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(save))
    } catch {
      // ignore storage errors
    }
  }, [save])

  useEffect(() => {
    retroAudio.setMuted(muted)
  }, [muted])

  const pushToast = useCallback((text: string) => {
    const id = toastIdRef.current++
    setToasts((prev) => [...prev.slice(-3), { id, text }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3400)
  }, [])

  const focusWindow = useCallback((id: AppId) => {
    topZRef.current += 1
    const z = topZRef.current
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], isOpen: true, isMinimized: false, zIndex: z },
    }))
    setActiveApp(id)
    setStartOpen(false)
  }, [])

  const openApp = useCallback(
    (id: AppId) => {
      retroAudio.playClick()
      focusWindow(id)
    },
    [focusWindow]
  )

  const closeWindow = useCallback((id: AppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isOpen: false } }))
  }, [])

  const minimizeWindow = useCallback((id: AppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMinimized: true } }))
  }, [])

  const toggleMaximize = useCallback((id: AppId) => {
    retroAudio.playClick()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMaximized: !prev[id].isMaximized } }))
  }, [])

  const moveWindow = useCallback((id: AppId, x: number, y: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y } }))
  }, [])

  const collectClue = useCallback(
    (id: string) => {
      const clue = CLUE_MAP[id]
      if (!clue) return
      setSave((prev) => {
        if (prev.collectedClues.includes(id)) return prev
        retroAudio.playCollect()
        pushToast(`단서 수집: [${clue.category}] ${clue.label}`)
        return { ...prev, collectedClues: [...prev.collectedClues, id] }
      })
    },
    [pushToast]
  )

  const navigateWiki = useCallback((id: string) => {
    setWikiArticleId(id)
    setSave((prev) =>
      prev.visitedWiki.includes(id)
        ? prev
        : { ...prev, visitedWiki: [...prev.visitedWiki, id] }
    )
  }, [])

  const unlockWiki = useCallback(
    (id: string) => {
      setSave((prev) =>
        prev.unlockedWiki.includes(id)
          ? prev
          : { ...prev, unlockedWiki: [...prev.unlockedWiki, id] }
      )
      pushToast('위키 비공개 디렉터리 암호 해제 완료!')
    },
    [pushToast]
  )

  const unlockDoc = useCallback(
    (id: string) => {
      setSave((prev) =>
        prev.unlockedDocs.includes(id)
          ? prev
          : { ...prev, unlockedDocs: [...prev.unlockedDocs, id] }
      )
      pushToast('폐기보류 문서 봉인이 해제되었습니다!')
    },
    [pushToast]
  )

  const markBbsRead = useCallback((id: string) => {
    setSave((prev) => (prev.readBbs.includes(id) ? prev : { ...prev, readBbs: [...prev.readBbs, id] }))
  }, [])

  const markDocRead = useCallback((id: string) => {
    setSave((prev) => (prev.readDocs.includes(id) ? prev : { ...prev, readDocs: [...prev.readDocs, id] }))
  }, [])

  const markMailRead = useCallback((id: string) => {
    setSave((prev) => (prev.readMails.includes(id) ? prev : { ...prev, readMails: [...prev.readMails, id] }))
  }, [])

  const updateDraft = useCallback((blankId: string, value: string) => {
    setSave((prev) => ({
      ...prev,
      draftAnswers: { ...prev.draftAnswers, [blankId]: value },
    }))
  }, [])

  const verifyChapter = useCallback(
    (chapterId: number): { newlySolved: number; completed: boolean } => {
      const ch = REPORT_CHAPTERS.find((c) => c.id === chapterId)
      if (!ch) return { newlySolved: 0, completed: false }

      const newSolved: string[] = []
      for (const b of ch.blanks) {
        if (save.solvedBlanks.includes(b.id)) continue
        const draft = save.draftAnswers[b.id] || ''
        if (isBlankValueCorrect(b, draft)) {
          newSolved.push(b.id)
        }
      }

      const mergedSolved = Array.from(new Set([...save.solvedBlanks, ...newSolved]))
      const completed = ch.blanks.every((b) => mergedSolved.includes(b.id))

      if (newSolved.length > 0 || (completed && !save.solvedChapters.includes(chapterId))) {
        const nextChapters =
          completed && !save.solvedChapters.includes(chapterId)
            ? [...save.solvedChapters, chapterId]
            : save.solvedChapters

        // Auto-canonize solved draft strings to clean clue labels
        const nextDrafts = { ...save.draftAnswers }
        for (const b of ch.blanks) {
          if (newSolved.includes(b.id)) {
            const firstClue = CLUE_MAP[b.acceptedClueIds[0]]
            if (firstClue) nextDrafts[b.id] = firstClue.label
          }
        }

        setSave((prev) => ({
          ...prev,
          draftAnswers: nextDrafts,
          solvedBlanks: mergedSolved,
          solvedChapters: nextChapters,
        }))

        if (completed) {
          retroAudio.playNewMail()
          pushToast(`★ ${ch.completionTitle} — 새 편지 도착!`)
        }
      }

      return { newlySolved: newSolved.length, completed }
    },
    [save.solvedBlanks, save.draftAnswers, save.solvedChapters, pushToast]
  )

  const updateRelation = useCallback(
    (slotId: string, clueLabel: string): boolean => {
      const slot = RELATION_SLOTS.find((r) => r.id === slotId)
      if (!slot) return false
      const targetClue = CLUE_MAP[slot.clueId]
      if (!targetClue || targetClue.label !== clueLabel) return false
      setSave((prev) => ({
        ...prev,
        relationAnswers: { ...prev.relationAnswers, [slotId]: clueLabel },
        solvedRelations: Array.from(new Set([...prev.solvedRelations, slotId])),
      }))
      pushToast(`인물 관계 확인: ${clueLabel}`)
      return true
    },
    [pushToast]
  )

  const unreadMailCount = useMemo(() => {
    const avail = INITIAL_MAILS.filter(
      (m) => m.unlockChapter === undefined || save.solvedChapters.includes(m.unlockChapter)
    )
    return avail.filter((m) => !save.readMails.includes(m.id)).length
  }, [save.solvedChapters, save.readMails])

  const totalBlanks = REPORT_CHAPTERS.reduce((s, c) => s + c.blanks.length, 0)
  const overallPct = Math.round(
    ((save.solvedBlanks.length + save.solvedRelations.length) /
      (totalBlanks + RELATION_SLOTS.length)) *
      100
  )

  const handleResetGame = () => {
    retroAudio.stopAll()
    window.localStorage.removeItem(SAVE_KEY)
    setSave({ ...DEFAULT_SAVE, started: true })
    setWindows(INITIAL_WINDOWS)
    setWikiArticleId('main')
    setShowEnding(false)
    pushToast('새 조사를 시작합니다.')
  }

  const handleBootStart = (fresh: boolean) => {
    retroAudio.playChime4(0.065)
    if (fresh) {
      window.localStorage.removeItem(SAVE_KEY)
      setSave({ ...DEFAULT_SAVE, started: true })
      setWindows(INITIAL_WINDOWS)
      setWikiArticleId('main')
    } else {
      setSave((prev) => ({ ...prev, started: true }))
    }
    setStartOpen(false)
  }

  const openWindowsList = (Object.values(windows) as WindowState[]).filter((w) => w.isOpen)

  if (!save.started) {
    const hasProgress = save.solvedBlanks.length > 0 || save.collectedClues.length > STARTER_CLUE_IDS.length
    return (
      <div className="boot-screen">
        {crtOn && <div className="crt-overlay" />}
        <div className="boot-box">
          <div className="boot-kicker">RYEONGHA ARCHIVE OS 99 · AM 1143 kHz</div>
          <h1 className="boot-title">정파(停波) 후 13분: 1143 kHz</h1>
          <p className="boot-sub">
            1992년 여름, 강원도 산간 마을 령하군. 꺼져 있어야 할 중계소에서 20일간 매일 새벽 2시 17분부터 딱 13분간
            정체불명의 난수방송이 송출됐다. 7년 뒤인 1999년 12월, 당신은 실종된 동생을 쫓던 형 서민수의 미완성 위키와
            PC통신·공문서 백업을 넘겨받았다.
          </p>
          <div className="boot-meta">
            • 위키(토론·변경 이력 Diff) · 한울통신(PC통신) · 관공서 문서함 · 전파/모스/지도 자료실<br />
            • 강조된 단서를 클릭해 수집 → [조사 보고서] 빈칸을 채워 진실을 검증하세요<br />
            • 오디오 지원: 1983 4음 차임벨 &amp; 실제 CW 모스 부호 재생 (자동 저장)
          </div>
          <div className="boot-actions">
            <button type="button" className="win98-btn win98-btn-primary" onClick={() => handleBootStart(false)}>
              {hasProgress ? `이어서 조사하기 (진척도 ${overallPct}%)` : '접속 및 조사 시작 →'}
            </button>
            {hasProgress && (
              <button type="button" className="win98-btn" onClick={() => handleBootStart(true)}>
                처음부터 새로 시작
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {crtOn && <div className="crt-overlay" />}

      {/* Desktop */}
      <div className="desktop" onMouseDown={() => setStartOpen(false)}>
        <div className="desktop-icons">
          {(['wiki', 'bbs', 'docs', 'media', 'report', 'mail'] as AppId[]).map((id) => (
            <button
              key={id}
              type="button"
              className="desktop-icon"
              onClick={() => openApp(id)}
              onDoubleClick={() => openApp(id)}
            >
              <div className="desktop-icon-glyph desktop-icon-badge">
                {APP_META[id].icon}
                {id === 'mail' && unreadMailCount > 0 && (
                  <span className="desktop-badge">{unreadMailCount}</span>
                )}
                {id === 'report' && save.solvedChapters.length === 6 && (
                  <span className="desktop-badge">!</span>
                )}
              </div>
              <div className="desktop-icon-label">{APP_META[id].label}</div>
            </button>
          ))}
        </div>

        {/* Status HUD */}
        <div className="desktop-hud">
          <div className="desktop-hud-title">📁 사건 파일: 령하 1143 kHz</div>
          <div>보고서 완료: <strong>{save.solvedChapters.length} / 6장</strong> ({overallPct}%)</div>
          <div>수집 단서: <strong>{save.collectedClues.length} / {CLUES.length}개</strong></div>
          <div>인물 관계도: <strong>{save.solvedRelations.length} / 7명</strong></div>
          {save.solvedChapters.length === 6 && (
            <div style={{ color: '#fef08a', marginTop: 4 }}>
              ★ [조사 보고서]에서 최종 결말 확인 가능!
            </div>
          )}
        </div>

        {/* Mini AM 1143 kHz Radio Widget */}
        <div className="radio-widget">
          <div className="radio-widget-bar">
            <span>AM 1143 kHz 수신기</span>
            <span>HL-R3</span>
          </div>
          <div className="radio-lcd">
            <div className="radio-freq">1143 kHz</div>
            <div className="radio-status">
              {save.solvedChapters.length === 6 ? 'CARRIER STANDBY (02:17)' : radioStatus}
            </div>
          </div>
          <div className="radio-widget-btns">
            <button
              type="button"
              className="win98-btn"
              onClick={() => {
                setRadioStatus('CHIME TEST')
                retroAudio.playChime4()
                collectClue('code_4note')
                window.setTimeout(() => setRadioStatus('NO SIGNAL'), 2400)
              }}
            >
              ♪ 시그널
            </button>
            <button
              type="button"
              className="win98-btn"
              onClick={() => {
                setRadioStatus('STATIC')
                retroAudio.playStaticBurst(1.6, 0.05)
                window.setTimeout(() => setRadioStatus('NO SIGNAL'), 1700)
              }}
            >
              잡음
            </button>
          </div>
        </div>

        {/* Windows */}
        <WindowFrame
          win={windows.wiki}
          isActive={activeApp === 'wiki'}
          icon={APP_META.wiki.icon}
          onFocus={() => focusWindow('wiki')}
          onClose={() => closeWindow('wiki')}
          onMinimize={() => minimizeWindow('wiki')}
          onToggleMaximize={() => toggleMaximize('wiki')}
          onMove={(x, y) => moveWindow('wiki', x, y)}
        >
          <WikiApp
            currentArticleId={wikiArticleId}
            onNavigate={navigateWiki}
            collectedClues={save.collectedClues}
            visitedWiki={save.visitedWiki}
            unlockedWiki={save.unlockedWiki}
            solvedChapters={save.solvedChapters}
            onCollectClue={collectClue}
            onUnlockWiki={unlockWiki}
          />
        </WindowFrame>

        <WindowFrame
          win={windows.bbs}
          isActive={activeApp === 'bbs'}
          icon={APP_META.bbs.icon}
          onFocus={() => focusWindow('bbs')}
          onClose={() => closeWindow('bbs')}
          onMinimize={() => minimizeWindow('bbs')}
          onToggleMaximize={() => toggleMaximize('bbs')}
          onMove={(x, y) => moveWindow('bbs', x, y)}
        >
          <BbsApp
            collectedClues={save.collectedClues}
            solvedChapters={save.solvedChapters}
            readBbs={save.readBbs}
            onCollectClue={collectClue}
            onMarkRead={markBbsRead}
          />
        </WindowFrame>

        <WindowFrame
          win={windows.docs}
          isActive={activeApp === 'docs'}
          icon={APP_META.docs.icon}
          onFocus={() => focusWindow('docs')}
          onClose={() => closeWindow('docs')}
          onMinimize={() => minimizeWindow('docs')}
          onToggleMaximize={() => toggleMaximize('docs')}
          onMove={(x, y) => moveWindow('docs', x, y)}
        >
          <DocsApp
            collectedClues={save.collectedClues}
            unlockedDocs={save.unlockedDocs}
            readDocs={save.readDocs}
            onCollectClue={collectClue}
            onUnlockDoc={unlockDoc}
            onMarkRead={markDocRead}
          />
        </WindowFrame>

        <WindowFrame
          win={windows.media}
          isActive={activeApp === 'media'}
          icon={APP_META.media.icon}
          onFocus={() => focusWindow('media')}
          onClose={() => closeWindow('media')}
          onMinimize={() => minimizeWindow('media')}
          onToggleMaximize={() => toggleMaximize('media')}
          onMove={(x, y) => moveWindow('media', x, y)}
        >
          <MediaApp collectedClues={save.collectedClues} onCollectClue={collectClue} />
        </WindowFrame>

        <WindowFrame
          win={windows.report}
          isActive={activeApp === 'report'}
          icon={APP_META.report.icon}
          onFocus={() => focusWindow('report')}
          onClose={() => closeWindow('report')}
          onMinimize={() => minimizeWindow('report')}
          onToggleMaximize={() => toggleMaximize('report')}
          onMove={(x, y) => moveWindow('report', x, y)}
        >
          <ReportApp
            collectedClues={save.collectedClues}
            draftAnswers={save.draftAnswers}
            solvedBlanks={save.solvedBlanks}
            solvedChapters={save.solvedChapters}
            relationAnswers={save.relationAnswers}
            solvedRelations={save.solvedRelations}
            onUpdateDraft={updateDraft}
            onVerifyChapter={verifyChapter}
            onUpdateRelation={updateRelation}
            onTriggerEnding={() => setShowEnding(true)}
          />
        </WindowFrame>

        <WindowFrame
          win={windows.mail}
          isActive={activeApp === 'mail'}
          icon={APP_META.mail.icon}
          onFocus={() => focusWindow('mail')}
          onClose={() => closeWindow('mail')}
          onMinimize={() => minimizeWindow('mail')}
          onToggleMaximize={() => toggleMaximize('mail')}
          onMove={(x, y) => moveWindow('mail', x, y)}
        >
          <MailApp
            collectedClues={save.collectedClues}
            solvedChapters={save.solvedChapters}
            readMails={save.readMails}
            onMarkMailRead={markMailRead}
          />
        </WindowFrame>
      </div>

      {/* Start Menu */}
      {startOpen && (
        <div className="start-menu">
          <div className="start-menu-banner">령하OS 99</div>
          <div className="start-menu-items">
            {(['wiki', 'bbs', 'docs', 'media', 'report', 'mail'] as AppId[]).map((id) => (
              <button key={id} type="button" className="start-menu-item" onClick={() => openApp(id)}>
                {APP_META[id].icon} &nbsp;{APP_META[id].label}
              </button>
            ))}
            <div className="start-menu-sep" />
            <button type="button" className="start-menu-item" onClick={() => { setCrtOn((p) => !p); setStartOpen(false) }}>
              🖥 CRT 주사선 {crtOn ? '끄기' : '켜기'}
            </button>
            <button type="button" className="start-menu-item" onClick={() => { setMuted((p) => !p); setStartOpen(false) }}>
              {muted ? '🔊 소리 켜기' : '🔇 음소거'}
            </button>
            <div className="start-menu-sep" />
            <button type="button" className="start-menu-item" onClick={() => { setStartOpen(false); if (window.confirm('저장된 조사 기록을 모두 초기화할까요?')) handleResetGame() }}>
              ↻ 처음부터 다시 시작
            </button>
          </div>
        </div>
      )}

      {/* Taskbar */}
      <div className="taskbar">
        <button
          type="button"
          className={`win98-btn start-btn ${startOpen ? 'is-pressed' : ''}`}
          onClick={() => { retroAudio.playClick(); setStartOpen((p) => !p) }}
        >
          <span>🪟</span> 시작
        </button>
        <div className="taskbar-windows">
          {openWindowsList.map((w) => (
            <button
              key={w.id}
              type="button"
              className={`win98-btn taskbar-win-btn ${activeApp === w.id && !w.isMinimized ? 'is-pressed' : ''}`}
              onClick={() => {
                retroAudio.playClick()
                if (activeApp === w.id && !w.isMinimized) {
                  minimizeWindow(w.id)
                } else {
                  focusWindow(w.id)
                }
              }}
            >
              {APP_META[w.id].icon} {APP_META[w.id].label}
            </button>
          ))}
        </div>
        <div className="taskbar-tray">
          <button type="button" className="tray-btn" onClick={() => setCrtOn((p) => !p)} title="CRT 효과 토글">
            🖥
          </button>
          <button type="button" className="tray-btn" onClick={() => setMuted((p) => !p)} title={muted ? '음소거 해제' : '음소거'}>
            {muted ? '🔇' : '🔊'}
          </button>
          <span className="tray-clock">
            {save.solvedChapters.length === 6 ? '1999-12-31 23:59' : '1999-12-30 23:41'}
          </span>
        </div>
      </div>

      {/* Toast notifications */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className="toast-item">
            {t.text}
          </div>
        ))}
      </div>

      {/* Ending Overlay */}
      {showEnding && (
        <EndingOverlay
          savedChoice={save.endingChoice}
          onSelectChoice={(choice) => setSave((prev) => ({ ...prev, endingChoice: choice, endingSeen: true }))}
          onCloseToDesktop={() => setShowEnding(false)}
          onResetGame={handleResetGame}
        />
      )}
    </>
  )
}
