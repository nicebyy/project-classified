import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BbsApp } from './components/apps/BbsApp'
import { DocsApp } from './components/apps/DocsApp'
import { MailApp } from './components/apps/MailApp'
import { MediaApp } from './components/apps/MediaApp'
import { MessengerApp } from './components/apps/MessengerApp'
import { ReportApp } from './components/apps/ReportApp'
import { WikiApp } from './components/apps/WikiApp'
import { EndingOverlay } from './components/EndingOverlay'
import { IntroSequence } from './components/IntroSequence'
import { MainMenu } from './components/MainMenu'
import { OptionsModal } from './components/OptionsModal'
import { PauseMenuModal } from './components/PauseMenuModal'
import { SaveLoadModal } from './components/SaveLoadModal'
import { WindowFrame } from './components/WindowFrame'
import { CLUE_MAP, CLUES, STARTER_CLUE_IDS } from './data/clues'
import { EPISODES } from './data/episodes'
import { INITIAL_MAILS, RELATION_SLOTS, REPORT_CHAPTERS } from './data/reports'
import type { AppId, DisplayMode, GameSave, GameSettings, SaveSlotRecord, WindowState } from './types'
import { retroAudio } from './utils/audio'
import {
  clearAutosave,
  computeProgressPct,
  createFreshSave,
  formatKoreanNow,
  loadAutosave,
  loadSaveSlots,
  loadSettings,
  persistAutosave,
  persistSaveSlots,
  persistSettings,
} from './utils/storage'
import { isBlankValueCorrect } from './utils/validation'

const APP_META: Record<AppId, { label: string; icon: string; title: string }> = {
  messenger: { label: '버디톡 99', icon: '💬', title: '버디톡 99 — 이수진 기자(sujin_92)님과 공동 취재 중' },
  wiki: { label: '령하 위키', icon: '🌐', title: 'Internet Explorer — 령하 기록보관소 (1999)' },
  bbs: { label: '한울통신', icon: '💻', title: '한울통신(HANUL-NET) 전파/무선연구회 백업' },
  docs: { label: '문서함', icon: '📁', title: '관공서·기관 스캔 문서함 (1979~1999)' },
  media: { label: '전파·자료실', icon: '📻', title: 'AM 1143 kHz 전파·모스·지도·사진 자료실' },
  report: { label: '조사 보고서', icon: '📝', title: '조사 보고서.exe — 사건 진상 검증 보드' },
  mail: { label: '편지·수첩', icon: '✉', title: '편지함 & 단서 수첩' },
}

const ALL_APPS: AppId[] = ['messenger', 'wiki', 'bbs', 'docs', 'media', 'report', 'mail']

const INITIAL_WINDOWS: Record<AppId, WindowState> = {
  messenger: { id: 'messenger', title: APP_META.messenger.title, isOpen: true, isMinimized: false, isMaximized: false, zIndex: 15, x: 126, y: 20, w: 470, h: 580 },
  wiki: { id: 'wiki', title: APP_META.wiki.title, isOpen: true, isMinimized: false, isMaximized: false, zIndex: 12, x: 570, y: 18, w: 690, h: 500 },
  report: { id: 'report', title: APP_META.report.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 11, x: 250, y: 92, w: 720, h: 510 },
  bbs: { id: 'bbs', title: APP_META.bbs.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 155, y: 48, w: 690, h: 460 },
  docs: { id: 'docs', title: APP_META.docs.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 190, y: 58, w: 730, h: 500 },
  media: { id: 'media', title: APP_META.media.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 170, y: 40, w: 760, h: 530 },
  mail: { id: 'mail', title: APP_META.mail.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 220, y: 72, w: 660, h: 440 },
}

export default function App() {
  const [screen, setScreen] = useState<'menu' | 'intro' | 'playing'>('menu')
  const [save, setSave] = useState<GameSave>(() => loadAutosave() || createFreshSave('ep01_ryeongha', false))
  const [slots, setSlots] = useState<(SaveSlotRecord | null)[]>(loadSaveSlots)
  const [settings, setSettings] = useState<GameSettings>(loadSettings)
  const [windows, setWindows] = useState<Record<AppId, WindowState>>(INITIAL_WINDOWS)
  const [activeApp, setActiveApp] = useState<AppId>('messenger')
  const [wikiArticleId, setWikiArticleId] = useState<string>('main')
  const [startOpen, setStartOpen] = useState(false)
  const [showPauseMenu, setShowPauseMenu] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [showSaveLoad, setShowSaveLoad] = useState<'none' | 'both' | 'loadOnly'>('none')
  const [showEnding, setShowEnding] = useState(false)
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([])
  const [radioStatus, setRadioStatus] = useState<'NO SIGNAL' | 'CHIME TEST' | 'STATIC'>('NO SIGNAL')
  const topZRef = useRef(20)
  const toastIdRef = useRef(1)

  // Global ESC key: close top-most modal or toggle centered Pause Menu in-game
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (showOptions) {
        e.preventDefault()
        setShowOptions(false)
        return
      }
      if (showSaveLoad !== 'none') {
        e.preventDefault()
        setShowSaveLoad('none')
        return
      }
      if (screen === 'playing' && !showEnding) {
        e.preventDefault()
        setStartOpen(false)
        setShowPauseMenu((p) => !p)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [screen, showEnding, showOptions, showSaveLoad])

  // Persist autosave whenever progress changes during/after play
  useEffect(() => {
    persistAutosave(save)
  }, [save])

  // Persist settings & sync audio engine
  useEffect(() => {
    persistSettings(settings)
    retroAudio.setMuted(settings.muted)
    retroAudio.setVolume(settings.masterVolume)
  }, [settings])

  // Apply text scale class on root
  useEffect(() => {
    document.documentElement.classList.toggle('text-large', settings.textScale === 'large')
  }, [settings.textScale])

  const pushToast = useCallback((text: string) => {
    const id = toastIdRef.current++
    setToasts((prev) => [...prev.slice(-3), { id, text }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3400)
  }, [])

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const applyDisplayMode = useCallback(
    async (mode: DisplayMode) => {
      updateSettings({ displayMode: mode })
      if (window.electronAPI?.isElectron) {
        await window.electronAPI.setFullscreen(mode === 'fullscreen')
      } else {
        try {
          if (mode === 'fullscreen' && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen()
          } else if (mode === 'windowed' && document.fullscreenElement) {
            await document.exitFullscreen()
          }
        } catch {
          // browser may reject fullscreen
        }
      }
    },
    [updateSettings]
  )

  const applyWindowSize = useCallback(
    async (w: number, h: number) => {
      updateSettings({ displayMode: 'windowed', windowWidth: w, windowHeight: h })
      if (window.electronAPI?.isElectron) {
        await window.electronAPI.setWindowSize(w, h)
      }
    },
    [updateSettings]
  )

  const handleQuit = useCallback(() => {
    if (window.electronAPI?.isElectron) {
      window.electronAPI.quit()
    } else {
      window.close()
      pushToast('웹 브라우저에서는 탭을 닫아 종료해 주세요.')
    }
  }, [pushToast])

  const focusWindow = useCallback((id: AppId) => {
    topZRef.current += 1
    const z = topZRef.current
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], isOpen: true, isMinimized: false, zIndex: z },
    }))
    setSave((prev) => {
      const visited = prev.visitedApps || []
      return visited.includes(id) ? prev : { ...prev, visitedApps: [...visited, id] }
    })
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

  const resizeWindow = useCallback((id: AppId, x: number, y: number, w: number, h: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y, w, h } }))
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

  const overallPct = computeProgressPct(save)
  const hasProgress =
    save.started || save.solvedBlanks.length > 0 || save.collectedClues.length > STARTER_CLUE_IDS.length

  const startNewGame = (episodeId = 'ep01_ryeongha') => {
    retroAudio.stopAll()
    clearAutosave()
    const fresh = createFreshSave(episodeId, true)
    setSave(fresh)
    setWindows(INITIAL_WINDOWS)
    setWikiArticleId('main')
    setActiveApp('messenger')
    setShowEnding(false)
    setStartOpen(false)
    setScreen('intro')
  }

  const finishIntro = () => {
    setSave((prev) => ({ ...prev, started: true, introSeen: true }))
    if (hasProgress && save.introSeen) {
      setScreen('playing')
    } else {
      setScreen('playing')
      pushToast('버디톡 99: 이수진 기자(sujin_92)님이 공동 취재 대화를 요청했습니다.')
    }
  }

  const continueGame = () => {
    setSave((prev) => ({ ...prev, started: true }))
    setScreen('playing')
    setStartOpen(false)
  }

  const saveToSlot = (slot: 1 | 2 | 3) => {
    const ep = EPISODES.find((e) => e.id === (save.episodeId || 'ep01_ryeongha')) || EPISODES[0]
    const record: SaveSlotRecord = {
      slot,
      savedAt: formatKoreanNow(),
      episodeId: ep.id,
      episodeTitle: `${ep.code} ${ep.title}`,
      progressPct: computeProgressPct(save),
      chaptersDone: save.solvedChapters.length,
      cluesCount: save.collectedClues.length,
      data: { ...save, started: true },
    }
    setSlots((prev) => {
      const next = [...prev]
      next[slot - 1] = record
      persistSaveSlots(next)
      return next
    })
    pushToast(`SLOT 0${slot}에 저장했습니다. (${record.progressPct}%)`)
  }

  const loadFromSlot = (slot: 1 | 2 | 3) => {
    const rec = slots[slot - 1]
    if (!rec) return
    setSave({ ...rec.data, started: true })
    setWindows(INITIAL_WINDOWS)
    setWikiArticleId('main')
    setShowSaveLoad('none')
    setShowPauseMenu(false)
    setShowEnding(false)
    setScreen('playing')
    pushToast(`SLOT 0${slot} 기록을 불러왔습니다. (${rec.progressPct}%)`)
  }

  const deleteSlot = (slot: 1 | 2 | 3) => {
    setSlots((prev) => {
      const next = [...prev]
      next[slot - 1] = null
      persistSaveSlots(next)
      return next
    })
    pushToast(`SLOT 0${slot} 저장 데이터를 삭제했습니다.`)
  }

  const loadAutoIntoGame = () => {
    setShowSaveLoad('none')
    setShowPauseMenu(false)
    setSave((prev) => ({ ...prev, started: true }))
    setScreen('playing')
    pushToast(`자동 저장 기록을 불러왔습니다. (${overallPct}%)`)
  }

  const openWindowsList = (Object.values(windows) as WindowState[]).filter((w) => w.isOpen)
  const crtClass = `crt-overlay crt-overlay--${settings.crtIntensity}`

  return (
    <>
      {settings.crtEnabled && <div className={crtClass} />}

      {screen === 'menu' ? (
        <MainMenu
          hasProgress={hasProgress}
          progressPct={overallPct}
          chaptersDone={save.solvedChapters.length}
          muted={settings.muted}
          onToggleMute={() => updateSettings({ muted: !settings.muted })}
          onContinue={continueGame}
          onNewGame={startNewGame}
          onOpenSaveLoad={() => setShowSaveLoad('loadOnly')}
          onOpenOptions={() => setShowOptions(true)}
          onQuit={handleQuit}
        />
      ) : screen === 'intro' ? (
        <IntroSequence onFinish={finishIntro} />
      ) : (
        <>
          {/* Desktop */}
          <div className="desktop" onMouseDown={() => setStartOpen(false)}>
            <div className="desktop-icons">
              {ALL_APPS.map((id) => (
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
                    {id === 'messenger' && !save.solvedChapters.includes(1) && (
                      <span className="desktop-badge">N</span>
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
              <div className="desktop-hud-title">📁 사건 파일: EP.01 령하 1143 kHz</div>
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
              onResize={(x, y, w, h) => resizeWindow('wiki', x, y, w, h)}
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
              onResize={(x, y, w, h) => resizeWindow('bbs', x, y, w, h)}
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
              onResize={(x, y, w, h) => resizeWindow('docs', x, y, w, h)}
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
              onResize={(x, y, w, h) => resizeWindow('media', x, y, w, h)}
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
              onResize={(x, y, w, h) => resizeWindow('report', x, y, w, h)}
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
              onResize={(x, y, w, h) => resizeWindow('mail', x, y, w, h)}
            >
              <MailApp
                collectedClues={save.collectedClues}
                solvedChapters={save.solvedChapters}
                readMails={save.readMails}
                onMarkMailRead={markMailRead}
              />
            </WindowFrame>

            <WindowFrame
              win={windows.messenger}
              isActive={activeApp === 'messenger'}
              icon={APP_META.messenger.icon}
              minW={340}
              minH={320}
              onFocus={() => focusWindow('messenger')}
              onClose={() => closeWindow('messenger')}
              onMinimize={() => minimizeWindow('messenger')}
              onToggleMaximize={() => toggleMaximize('messenger')}
              onMove={(x, y) => moveWindow('messenger', x, y)}
              onResize={(x, y, w, h) => resizeWindow('messenger', x, y, w, h)}
            >
              <MessengerApp
                collectedClues={save.collectedClues}
                visitedApps={save.visitedApps || []}
                draftAnswers={save.draftAnswers}
                solvedChapters={save.solvedChapters}
                onOpenApp={openApp}
              />
            </WindowFrame>
          </div>

          {/* Start Menu (In-universe programs only) */}
          {startOpen && (
            <div className="start-menu">
              <div className="start-menu-banner">령하OS 99</div>
              <div className="start-menu-items">
                {ALL_APPS.map((id) => (
                  <button key={id} type="button" className="start-menu-item" onClick={() => openApp(id)}>
                    {APP_META[id].icon} &nbsp;{APP_META[id].label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Taskbar */}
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
              <button
                type="button"
                className="tray-btn"
                onClick={() => updateSettings({ muted: !settings.muted })}
                title={settings.muted ? '음소거 해제' : '음소거'}
              >
                {settings.muted ? '🔇' : '🔊'}
              </button>
              <span className="tray-clock">
                {save.solvedChapters.length === 6 ? '1999-12-31 23:59' : '1999-12-30 23:41'}
              </span>
            </div>
          </div>

          {/* Ending Overlay */}
          {showEnding && (
            <EndingOverlay
              savedChoice={save.endingChoice}
              onSelectChoice={(choice) => setSave((prev) => ({ ...prev, endingChoice: choice, endingSeen: true }))}
              onCloseToDesktop={() => setShowEnding(false)}
              onResetGame={() => startNewGame(save.episodeId || 'ep01_ryeongha')}
            />
          )}
        </>
      )}

      {/* Centered ESC Pause Menu */}
      {showPauseMenu && !showOptions && showSaveLoad === 'none' && screen === 'playing' && (
        <PauseMenuModal
          episodeLabel="CASE 01 · 정파 후 13분: 1143 kHz"
          progressPct={overallPct}
          chaptersDone={save.solvedChapters.length}
          onResume={() => setShowPauseMenu(false)}
          onOpenSaveLoad={() => setShowSaveLoad('both')}
          onOpenOptions={() => setShowOptions(true)}
          onRestart={() => {
            if (window.confirm('저장된 자동 진행 기록을 모두 초기화할까요?')) {
              setShowPauseMenu(false)
              startNewGame(save.episodeId || 'ep01_ryeongha')
            }
          }}
          onGoMainMenu={() => {
            setShowPauseMenu(false)
            setScreen('menu')
          }}
          onQuit={handleQuit}
        />
      )}

      {/* Global Modals */}
      {showOptions && (
        <OptionsModal
          settings={settings}
          onChange={updateSettings}
          onClose={() => setShowOptions(false)}
          onApplyDisplayMode={applyDisplayMode}
          onApplyWindowSize={applyWindowSize}
        />
      )}

      {showSaveLoad !== 'none' && (
        <SaveLoadModal
          mode={showSaveLoad}
          currentSave={save}
          slots={slots}
          onSaveSlot={saveToSlot}
          onLoadSlot={loadFromSlot}
          onDeleteSlot={deleteSlot}
          onLoadAutosave={loadAutoIntoGame}
          onClose={() => setShowSaveLoad('none')}
        />
      )}

      {/* Toast notifications */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className="toast-item">
            {t.text}
          </div>
        ))}
      </div>
    </>
  )
}
