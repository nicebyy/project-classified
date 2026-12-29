import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BbsApp } from './components/apps/BbsApp'
import { CommunityApp } from './components/apps/CommunityApp'
import { DocsApp } from './components/apps/DocsApp'
import { MailApp } from './components/apps/MailApp'
import { MediaApp } from './components/apps/MediaApp'
import { MessengerApp } from './components/apps/MessengerApp'
import { NotepadApp } from './components/apps/NotepadApp'
import { ReportApp } from './components/apps/ReportApp'
import { WikiApp } from './components/apps/WikiApp'
import { EndingOverlay } from './components/EndingOverlay'
import { IntroSequence } from './components/IntroSequence'
import { MainMenu } from './components/MainMenu'
import { OptionsModal } from './components/OptionsModal'
import { PauseMenuModal } from './components/PauseMenuModal'
import { SaveLoadModal } from './components/SaveLoadModal'
import { WindowFrame } from './components/WindowFrame'
import { CLUE_MAP, STARTER_CLUE_IDS } from './data/clues'
import { Ep2Game, loadEp2Save, persistEp2Save } from './ep2/Ep2Game'
import { createFreshEp2Save } from './ep2/data'
import type { Ep2EndingId, Ep2Save } from './ep2/types'
import { Ep3Game, loadEp3Save, persistEp3Save } from './ep3/Ep3Game'
import { createFreshEp3Save } from './ep3/data'
import type { Ep3EndingId, Ep3Save } from './ep3/types'
import { EPISODES } from './data/episodes'
import { INITIAL_MAILS, RELATION_SLOTS, REPORT_CHAPTERS } from './data/reports'
import type {
  AppId,
  ChapterCheckpoint,
  DisplayMode,
  EndingTier,
  EpisodeAchievements,
  GameSave,
  GameSettings,
  SaveSlotRecord,
  WindowState,
} from './types'
import { retroAudio } from './utils/audio'
import { getMessengerEvents } from './utils/messengerEvents'
import {
  ALL_APP_IDS,
  buildChapterCheckpoint,
  clearAutosave,
  computeProgressPct,
  createFreshSave,
  formatKoreanNow,
  loadAchievements,
  loadAutosave,
  loadCheckpoints,
  loadSaveSlots,
  loadSettings,
  mergeSaveIntoAchievements,
  persistAchievements,
  persistAutosave,
  persistCheckpoints,
  persistSaveSlots,
  persistSettings,
} from './utils/storage'
import { computeEndingStatus, isBlankValueCorrect, isRelationValueCorrect } from './utils/validation'

const APP_META: Record<AppId, { label: string; icon: string; title: string }> = {
  messenger: { label: '버디톡 99', icon: '💬', title: '버디톡 99 — 이수진 기자(sujin_92)님과 공동 취재 중' },
  wiki: { label: '운암 위키', icon: '🌐', title: 'Internet Explorer — 운암 기록보관소 (1999)' },
  community: { label: '운암 갤러리', icon: '🗨', title: 'Internet Explorer — 운암 미스터리 갤러리 (커뮤니티)' },
  bbs: { label: '한울통신', icon: '💻', title: '한울통신(HANUL-NET) 전파/무선연구회 백업' },
  docs: { label: '문서함', icon: '📁', title: '관공서·기관 스캔 문서함 (1979~1999)' },
  media: { label: '전파·자료실', icon: '📻', title: 'AM 1143 kHz 전파·모스·지도·사진 자료실' },
  report: { label: '조사 보고서', icon: '📝', title: '조사 보고서.exe — 사건 진상 검증 보드' },
  mail: { label: '편지·수첩', icon: '✉', title: '편지함 & 단서 수첩' },
  notepad: { label: '메모장', icon: '🗒', title: '메모장 — 개인 조사 노트' },
}

const INITIAL_WINDOWS: Record<AppId, WindowState> = {
  messenger: { id: 'messenger', title: APP_META.messenger.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 15, x: 118, y: 20, w: 490, h: 570 },
  wiki: { id: 'wiki', title: APP_META.wiki.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 12, x: 240, y: 18, w: 760, h: 540 },
  community: { id: 'community', title: APP_META.community.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 12, x: 175, y: 20, w: 830, h: 555 },
  report: { id: 'report', title: APP_META.report.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 11, x: 220, y: 34, w: 760, h: 530 },
  bbs: { id: 'bbs', title: APP_META.bbs.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 160, y: 32, w: 740, h: 490 },
  docs: { id: 'docs', title: APP_META.docs.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 205, y: 26, w: 760, h: 530 },
  media: { id: 'media', title: APP_META.media.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 180, y: 20, w: 820, h: 560 },
  mail: { id: 'mail', title: APP_META.mail.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 10, x: 230, y: 44, w: 710, h: 480 },
  notepad: { id: 'notepad', title: APP_META.notepad.title, isOpen: false, isMinimized: false, isMaximized: false, zIndex: 13, x: 740, y: 120, w: 340, h: 360 },
}

function clampWindowBounds(win: WindowState, cssZoom: number): WindowState {
  const safeZoom = cssZoom > 0 ? cssZoom : 1
  const vw = Math.max(480, Math.floor(window.innerWidth / safeZoom))
  const vh = Math.max(360, Math.floor(window.innerHeight / safeZoom))
  const taskbarH = 38
  const w = Math.min(win.w, Math.max(320, vw - 16))
  const h = Math.min(win.h, Math.max(240, vh - taskbarH - 12))
  const x = Math.max(8, Math.min(win.x, vw - w - 8))
  const y = Math.max(8, Math.min(win.y, vh - taskbarH - h))
  return { ...win, x, y, w, h }
}

export default function App() {
  const [screen, setScreen] = useState<'menu' | 'intro' | 'playing' | 'ep2' | 'ep3'>('menu')
  const [ep2Save, setEp2Save] = useState<Ep2Save | null>(() => loadEp2Save())
  const [ep3Save, setEp3Save] = useState<Ep3Save | null>(() => loadEp3Save())
  const [save, setSave] = useState<GameSave>(() => loadAutosave() || createFreshSave('ep01_ryeongha', false))
  const [slots, setSlots] = useState<(SaveSlotRecord | null)[]>(loadSaveSlots)
  const [checkpoints, setCheckpoints] = useState<Record<number, ChapterCheckpoint>>(() => {
    const loaded = loadCheckpoints()
    const auto = loadAutosave()
    if (auto?.started) {
      const chKey = Math.min(7, auto.solvedChapters.length + 1)
      if (!loaded[chKey]) {
        loaded[chKey] = buildChapterCheckpoint(chKey, auto)
        persistCheckpoints(loaded)
      }
    }
    return loaded
  })
  const [achievementsByEp, setAchievementsByEp] = useState<Record<string, EpisodeAchievements>>(() => {
    const loaded = loadAchievements()
    const auto = loadAutosave()
    if (auto) {
      const epId = auto.episodeId || 'ep01_ryeongha'
      const merged = mergeSaveIntoAchievements(loaded[epId], auto)
      loaded[epId] = merged
      persistAchievements(loaded)
    }
    return loaded
  })
  const [settings, setSettings] = useState<GameSettings>(loadSettings)
  const [windows, setWindows] = useState<Record<AppId, WindowState>>(INITIAL_WINDOWS)
  const [activeApp, setActiveApp] = useState<AppId>('messenger')
  const [wikiArticleId, setWikiArticleId] = useState<string>('main')
  const [focusDocId, setFocusDocId] = useState<string | null>(null)
  const [focusPostId, setFocusPostId] = useState<string | null>(null)
  const [focusCommunityPostId, setFocusCommunityPostId] = useState<string | null>(null)
  const [mediaFocusTab, setMediaFocusTab] = useState<string | null>(null)
  const [startOpen, setStartOpen] = useState(false)
  const [showPauseMenu, setShowPauseMenu] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [showSaveLoad, setShowSaveLoad] = useState<'none' | 'both' | 'loadOnly'>('none')
  const [showEnding, setShowEnding] = useState(false)
  const [messengerPinged, setMessengerPinged] = useState(false)
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([])
  const [radioStatus, setRadioStatus] = useState<'NO SIGNAL' | 'CHIME TEST' | 'STATIC'>('NO SIGNAL')
  const topZRef = useRef(20)
  const toastIdRef = useRef(1)

  const [seenMsgIds, setSeenMsgIds] = useState<string[]>(() => {
    const initial = loadAutosave()
    if (!initial || !(initial.visitedApps || []).includes('messenger')) return []
    return getMessengerEvents(initial).map((e) => e.id)
  })
  const [buddyNoti, setBuddyNoti] = useState<{ id: string; preview: string } | null>(null)
  const buddyNotiTimerRef = useRef<number | null>(null)
  const notifiedMsgIdsRef = useRef<Set<string>>(new Set(seenMsgIds))

  const unlockedApps = useMemo(
    () => save.unlockedApps ?? ALL_APP_IDS,
    [save.unlockedApps]
  )
  const currentChapter = Math.min(REPORT_CHAPTERS.length, save.solvedChapters.length + 1)

  const messengerEvents = useMemo(() => getMessengerEvents(save), [save])
  const unreadMessengerEvents = useMemo(
    () => messengerEvents.filter((e) => !seenMsgIds.includes(e.id)),
    [messengerEvents, seenMsgIds]
  )
  const isMessengerFocused =
    windows.messenger.isOpen && !windows.messenger.isMinimized && activeApp === 'messenger'
  const messengerUnreadCount = isMessengerFocused ? 0 : unreadMessengerEvents.length

  const showBuddyPopup = useCallback((id: string, preview: string) => {
    setBuddyNoti({ id, preview })
    if (buddyNotiTimerRef.current !== null) {
      window.clearTimeout(buddyNotiTimerRef.current)
    }
    buddyNotiTimerRef.current = window.setTimeout(() => {
      setBuddyNoti((curr) => (curr?.id === id ? null : curr))
    }, 6800)
  }, [])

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

  // Apply 4-tier text scale class & UI zoom scale (native Electron zoom on desktop, CSS zoom in browser)
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('text-large', 'text-xlarge', 'text-xxlarge')
    if (settings.textScale === 'large') root.classList.add('text-large')
    else if (settings.textScale === 'xlarge') root.classList.add('text-xlarge')
    else if (settings.textScale === 'xxlarge') root.classList.add('text-xxlarge')
  }, [settings.textScale])

  useEffect(() => {
    const factor = (settings.uiScale ?? 100) / 100
    if (window.electronAPI?.setZoomFactor) {
      document.documentElement.style.zoom = ''
      window.electronAPI.setZoomFactor(factor).catch(() => {})
    } else {
      document.documentElement.style.zoom = factor === 1 ? '' : String(factor)
    }
  }, [settings.uiScale])

  const pushToast = useCallback((text: string) => {
    setToasts((prev) => {
      if (prev.some((t) => t.text === text)) return prev
      const id = toastIdRef.current++
      window.setTimeout(() => {
        setToasts((curr) => curr.filter((t) => t.id !== id))
      }, 2600)
      return [...prev.slice(-2), { id, text }]
    })
  }, [])

  // Calm empty desktop first -> 850ms later, BuddyTalk 99 rings + bottom popup slides up!
  useEffect(() => {
    if (screen !== 'playing') return
    if ((save.visitedApps || []).includes('messenger')) return
    const timer = window.setTimeout(() => {
      if (notifiedMsgIdsRef.current.has('intro')) return
      notifiedMsgIdsRef.current.add('intro')
      retroAudio.playNewMail()
      setMessengerPinged(true)
      showBuddyPopup(
        'intro',
        '안녕하십니까. 이수진 기자입니다. 먼저 [운암 위키]부터 함께 확인해 보시겠습니까?'
      )
    }, 850)
    return () => window.clearTimeout(timer)
  }, [screen, save.visitedApps, showBuddyPopup])

  // Notify player via bottom-right popup, tray icon, and taskbar blink whenever a new BuddyTalk message arrives
  useEffect(() => {
    if (screen !== 'playing') return
    if (!(save.visitedApps || []).includes('messenger')) return
    if (isMessengerFocused) return
    const fresh = messengerEvents.filter(
      (e) => e.id !== 'intro' && !notifiedMsgIdsRef.current.has(e.id) && !seenMsgIds.includes(e.id)
    )
    if (fresh.length === 0) return
    fresh.forEach((e) => notifiedMsgIdsRef.current.add(e.id))
    const latest = fresh[fresh.length - 1]
    const timer = window.setTimeout(() => {
      retroAudio.playNewMail()
      setMessengerPinged(true)
      showBuddyPopup(latest.id, latest.preview)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [screen, save.visitedApps, isMessengerFocused, messengerEvents, seenMsgIds, showBuddyPopup])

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

  // Global Alt+Enter fullscreen toggle (works on menu, intro, and desktop)
  useEffect(() => {
    const onAltEnter = async (e: KeyboardEvent) => {
      if (!e.altKey || (e.key !== 'Enter' && e.code !== 'Enter')) return
      e.preventDefault()
      if (window.electronAPI?.isElectron) {
        const cur = await window.electronAPI.isFullscreen()
        const nextMode: DisplayMode = cur ? 'windowed' : 'fullscreen'
        await applyDisplayMode(nextMode)
        pushToast(nextMode === 'fullscreen' ? '전체화면 모드 (Alt+Enter로 해제)' : '창 모드로 전환되었습니다.')
      } else {
        const nextMode: DisplayMode = document.fullscreenElement ? 'windowed' : 'fullscreen'
        await applyDisplayMode(nextMode)
        pushToast(nextMode === 'fullscreen' ? '전체화면 모드 (Alt+Enter로 해제)' : '창 모드로 전환되었습니다.')
      }
    }
    const onFsChange = () => {
      if (!window.electronAPI?.isElectron) {
        updateSettings({ displayMode: document.fullscreenElement ? 'fullscreen' : 'windowed' })
      }
    }
    window.addEventListener('keydown', onAltEnter)
    document.addEventListener('fullscreenchange', onFsChange)
    return () => {
      window.removeEventListener('keydown', onAltEnter)
      document.removeEventListener('fullscreenchange', onFsChange)
    }
  }, [applyDisplayMode, updateSettings, pushToast])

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

  const focusWindow = useCallback(
    (id: AppId) => {
      topZRef.current += 1
      const z = topZRef.current
      if (id === 'messenger') {
        setMessengerPinged(false)
        setBuddyNoti(null)
        const ids = messengerEvents.map((e) => e.id)
        setSeenMsgIds((prev) => Array.from(new Set([...prev, ...ids])))
        ids.forEach((mid) => notifiedMsgIdsRef.current.add(mid))
      }
      const cssZoom = window.electronAPI?.setZoomFactor ? 1 : (settings.uiScale ?? 100) / 100
      setWindows((prev) => ({
        ...prev,
        [id]: clampWindowBounds({ ...prev[id], isOpen: true, isMinimized: false, zIndex: z }, cssZoom),
      }))
      setSave((prev) => {
        const visited = prev.visitedApps || []
        const curUnlocked = prev.unlockedApps ?? ALL_APP_IDS
        const nextVisited = visited.includes(id) ? visited : [...visited, id]
        const toAdd: AppId[] = []
        if (id === 'messenger') {
          if (!curUnlocked.includes('wiki')) toAdd.push('wiki')
          if (!curUnlocked.includes('report')) toAdd.push('report')
        }
        if ((id === 'bbs' || id === 'docs' || id === 'community') && !curUnlocked.includes('media')) {
          toAdd.push('media')
        }
        if (toAdd.length > 0) {
          retroAudio.playNewMail()
          pushToast(`새 프로그램 도착: ${toAdd.map((a) => `[${APP_META[a].label}]`).join(', ')}`)
        }
        return {
          ...prev,
          visitedApps: nextVisited,
          unlockedApps: toAdd.length > 0 ? [...curUnlocked, ...toAdd] : curUnlocked,
        }
      })
      setActiveApp(id)
      setStartOpen(false)
    },
    [pushToast, messengerEvents, settings.uiScale]
  )

  const openApp = useCallback(
    (id: AppId) => {
      if (!unlockedApps.includes(id)) {
        retroAudio.playError()
        pushToast('이전 조사 단계를 진행하면 전달되는 자료입니다.')
        return
      }
      retroAudio.playWindowOpen()
      focusWindow(id)
    },
    [focusWindow, unlockedApps, pushToast]
  )

  const closeWindow = useCallback((id: AppId) => {
    retroAudio.playWindowClose()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isOpen: false } }))
  }, [])

  const minimizeWindow = useCallback((id: AppId) => {
    retroAudio.playWindowClose()
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], isMinimized: true } }))
  }, [])

  const toggleMaximize = useCallback((id: AppId) => {
    retroAudio.playWindowOpen()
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
        if (prev.collectedClues.includes(id)) {
          return prev
        }
        const curUnlocked = prev.unlockedApps ?? ALL_APP_IDS
        const extraAdd: AppId[] = []
        if (!curUnlocked.includes('community')) extraAdd.push('community')
        if (!curUnlocked.includes('bbs')) extraAdd.push('bbs')
        if (!curUnlocked.includes('docs')) extraAdd.push('docs')
        if (extraAdd.length > 0) {
          pushToast('새 프로그램 도착: [운암 갤러리], [한울통신], [문서함]')
        }
        return {
          ...prev,
          collectedClues: [...prev.collectedClues, id],
          unlockedApps: extraAdd.length > 0 ? [...curUnlocked, ...extraAdd] : curUnlocked,
        }
      })
    },
    [pushToast]
  )

  const navigateWiki = useCallback(
    (id: string) => {
      setWikiArticleId(id)
      setSave((prev) => {
        const nextVisited = prev.visitedWiki.includes(id) ? prev.visitedWiki : [...prev.visitedWiki, id]
        const curUnlocked = prev.unlockedApps ?? ALL_APP_IDS
        const extraAdd: AppId[] = []
        if (nextVisited.length >= 2) {
          if (!curUnlocked.includes('community')) extraAdd.push('community')
          if (!curUnlocked.includes('bbs')) extraAdd.push('bbs')
          if (!curUnlocked.includes('docs')) extraAdd.push('docs')
        }
        if (extraAdd.length > 0) {
          pushToast('새 프로그램 도착: [운암 갤러리], [한울통신], [문서함]')
        }
        if (nextVisited === prev.visitedWiki && extraAdd.length === 0) return prev
        return {
          ...prev,
          visitedWiki: nextVisited,
          unlockedApps: extraAdd.length > 0 ? [...curUnlocked, ...extraAdd] : curUnlocked,
        }
      })
    },
    [pushToast]
  )

  const syncAchievements = useCallback((nextSave: GameSave, newlySeenEnding?: EndingTier) => {
    const epId = nextSave.episodeId || 'ep01_ryeongha'
    setAchievementsByEp((prev) => {
      const merged = mergeSaveIntoAchievements(prev[epId], nextSave, newlySeenEnding)
      const prevJson = JSON.stringify(prev[epId] ?? null)
      if (prevJson === JSON.stringify(merged)) return prev
      const next = { ...prev, [epId]: merged }
      persistAchievements(next)
      return next
    })
  }, [])

  const recordCheckpoint = useCallback((chapter: number, snapshot: GameSave) => {
    const cp = buildChapterCheckpoint(chapter, snapshot)
    setCheckpoints((prev) => {
      const next = { ...prev, [cp.chapter]: cp }
      persistCheckpoints(next)
      return next
    })
  }, [])

  const unlockWiki = useCallback(
    (id: string) => {
      setSave((prev) => {
        if (prev.unlockedWiki.includes(id)) return prev
        const next = { ...prev, unlockedWiki: [...prev.unlockedWiki, id] }
        syncAchievements(next)
        return next
      })
      pushToast('위키 비공개 디렉터리 암호 해제 완료!')
    },
    [pushToast, syncAchievements]
  )

  const unlockDoc = useCallback(
    (id: string) => {
      setSave((prev) => {
        if (prev.unlockedDocs.includes(id)) return prev
        const next = { ...prev, unlockedDocs: [...prev.unlockedDocs, id] }
        syncAchievements(next)
        return next
      })
      pushToast('폐기보류 문서 봉인이 해제되었습니다!')
    },
    [pushToast, syncAchievements]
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

        const nextSnapshot: GameSave = {
          ...save,
          draftAnswers: nextDrafts,
          solvedBlanks: mergedSolved,
          solvedChapters: nextChapters,
        }
        setSave(nextSnapshot)
        syncAchievements(nextSnapshot)

        if (completed) {
          const nextCheckpointChapter = Math.min(7, chapterId + 1)
          recordCheckpoint(nextCheckpointChapter, nextSnapshot)
          retroAudio.playNewMail()
          const cpMsg = chapterId < 6 ? `제${chapterId + 1}장 자동 저장됨` : '최종 체크포인트 자동 저장됨'
          pushToast(`★ ${ch.completionTitle} — ${cpMsg}!`)
        }
      }

      return { newlySolved: newSolved.length, completed }
    },
    [save, pushToast, recordCheckpoint, syncAchievements]
  )

  const updateRelation = useCallback(
    (slotId: string, rawValue: string): boolean => {
      const slot = RELATION_SLOTS.find((r) => r.id === slotId)
      if (!slot) return false
      if (!isRelationValueCorrect(slot, rawValue)) return false
      const targetClue = CLUE_MAP[slot.clueId]
      const canonical = targetClue ? targetClue.label : rawValue.trim()
      setSave((prev) => {
        const next = {
          ...prev,
          relationAnswers: { ...prev.relationAnswers, [slotId]: canonical },
          solvedRelations: Array.from(new Set([...prev.solvedRelations, slotId])),
        }
        syncAchievements(next)
        return next
      })
      pushToast(`인물 관계 확인: ${canonical}`)
      return true
    },
    [pushToast, syncAchievements]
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
    if (episodeId === 'ep02_ironstake') {
      const freshEp2 = createFreshEp2Save(true)
      persistEp2Save(freshEp2)
      setEp2Save(freshEp2)
      setShowEnding(false)
      setStartOpen(false)
      setScreen('ep2')
      return
    }
    if (episodeId === 'ep03_exorcism') {
      const freshEp3 = createFreshEp3Save(true)
      persistEp3Save(freshEp3)
      setEp3Save(freshEp3)
      setShowEnding(false)
      setStartOpen(false)
      setScreen('ep3')
      return
    }
    clearAutosave()
    const fresh = createFreshSave(episodeId, true)
    setSave(fresh)
    setWindows(INITIAL_WINDOWS)
    setWikiArticleId('main')
    setFocusDocId(null)
    setFocusPostId(null)
    setFocusCommunityPostId(null)
    setMediaFocusTab(null)
    setActiveApp('messenger')
    setMessengerPinged(false)
    setSeenMsgIds([])
    notifiedMsgIdsRef.current.clear()
    setBuddyNoti(null)
    setShowEnding(false)
    setStartOpen(false)
    setScreen('intro')
  }

  const finishIntro = () => {
    retroAudio.playStartup()
    const nextSave: GameSave = { ...save, started: true, introSeen: true }
    setSave(nextSave)
    recordCheckpoint(1, nextSave)
    setScreen('playing')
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
    setFocusDocId(null)
    setFocusPostId(null)
    setFocusCommunityPostId(null)
    setMediaFocusTab(null)
    setShowSaveLoad('none')
    setShowPauseMenu(false)
    setShowEnding(false)
    setScreen('playing')
    pushToast(`SLOT 0${slot} 기록을 불러왔습니다. (${rec.progressPct}%)`)
  }

  const loadFromCheckpoint = (chapter: number) => {
    const cp = checkpoints[chapter]
    if (!cp) return
    const restored: GameSave = JSON.parse(JSON.stringify({ ...cp.data, started: true, introSeen: true })) as GameSave
    setSave(restored)
    setWindows(INITIAL_WINDOWS)
    setWikiArticleId('main')
    setFocusDocId(null)
    setFocusPostId(null)
    setFocusCommunityPostId(null)
    setMediaFocusTab(null)
    setShowSaveLoad('none')
    setShowPauseMenu(false)
    setShowEnding(false)
    setScreen('playing')
    pushToast(`${cp.label} 시점을 불러왔습니다. (${cp.progressPct}%)`)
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

  const handleEp2UnlockEnding = (
    ending: Ep2EndingId,
    flags: { rubbing: boolean; map: boolean; uv: boolean; box: boolean }
  ) => {
    const tier: EndingTier = ending === 'normal' ? 'normal' : ending === 'true' ? 'true' : 'hidden'
    setAchievementsByEp((prev) => {
      const curr = prev.ep02_ironstake ?? {
        unlockedEndings: [],
        completedChapters: [],
        relationsComplete: false,
        ciphersUnlocked: false,
        allMorseDecoded: false,
        triangulationDone: false,
      }
      const nextEp: EpisodeAchievements = {
        unlockedEndings: Array.from(new Set([...curr.unlockedEndings, tier])),
        completedChapters: curr.completedChapters,
        relationsComplete: curr.relationsComplete || flags.rubbing,
        triangulationDone: curr.triangulationDone || flags.map,
        allMorseDecoded: curr.allMorseDecoded || flags.uv,
        ciphersUnlocked: curr.ciphersUnlocked || flags.box,
        ep3Unlocked: Boolean(curr.ep3Unlocked || ending === 'hidden_pull'),
      }
      const next = { ...prev, ep02_ironstake: nextEp }
      persistAchievements(next)
      return next
    })
  }

  const ep3Unlocked = Boolean(
    achievementsByEp.ep02_ironstake?.ep3Unlocked ||
      ep2Save?.endingId === 'hidden_pull' ||
      ep3Save?.started
  )

  const handleEp3UnlockEnding = (
    ending: Ep3EndingId,
    flags: { manual: boolean; bell: boolean; obang: boolean; tablets: boolean }
  ) => {
    const tier: EndingTier =
      ending === 'true_exorcism' ? 'true' : ending === 'hidden_echo' ? 'hidden' : 'normal'
    setAchievementsByEp((prev) => {
      const curr = prev.ep03_exorcism ?? {
        unlockedEndings: [],
        completedChapters: [],
        relationsComplete: false,
        ciphersUnlocked: false,
        allMorseDecoded: false,
        triangulationDone: false,
      }
      const nextEp: EpisodeAchievements = {
        unlockedEndings: Array.from(new Set([...curr.unlockedEndings, tier])),
        completedChapters: curr.completedChapters,
        relationsComplete: curr.relationsComplete || flags.manual,
        allMorseDecoded: curr.allMorseDecoded || flags.bell,
        triangulationDone: curr.triangulationDone || flags.obang,
        ciphersUnlocked: curr.ciphersUnlocked || flags.tablets,
      }
      const next = { ...prev, ep03_exorcism: nextEp }
      persistAchievements(next)
      return next
    })
  }

  return (
    <>
      {settings.crtEnabled && screen !== 'ep2' && screen !== 'ep3' && <div className={crtClass} />}

      {screen === 'ep3' ? (
        <Ep3Game
          initialSave={ep3Save}
          muted={settings.muted}
          onToggleMute={() => updateSettings({ muted: !settings.muted })}
          onOpenOptions={() => setShowOptions(true)}
          onReturnToMenu={() => {
            setEp3Save(loadEp3Save())
            setScreen('menu')
          }}
          onUnlockEnding={handleEp3UnlockEnding}
        />
      ) : screen === 'ep2' ? (
        <Ep2Game
          initialSave={ep2Save}
          muted={settings.muted}
          onToggleMute={() => updateSettings({ muted: !settings.muted })}
          onOpenOptions={() => setShowOptions(true)}
          onReturnToMenu={() => {
            setEp2Save(loadEp2Save())
            setScreen('menu')
          }}
          onContinueToEp3={() => {
            const existing = loadEp3Save()
            if (existing?.started) {
              setEp3Save(existing)
              setScreen('ep3')
            } else {
              startNewGame('ep03_exorcism')
            }
          }}
          onUnlockEnding={handleEp2UnlockEnding}
        />
      ) : screen === 'menu' ? (
        <MainMenu
          hasProgress={hasProgress}
          hasEp2Progress={Boolean(ep2Save?.started)}
          hasEp3Progress={Boolean(ep3Save?.started)}
          ep3Unlocked={ep3Unlocked}
          progressPct={overallPct}
          chaptersDone={save.solvedChapters.length}
          achievementsByEp={achievementsByEp}
          muted={settings.muted}
          onToggleMute={() => updateSettings({ muted: !settings.muted })}
          onContinue={continueGame}
          onContinueEp2={() => {
            setEp2Save(loadEp2Save())
            setScreen('ep2')
          }}
          onContinueEp3={() => {
            setEp3Save(loadEp3Save())
            setScreen('ep3')
          }}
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
              {unlockedApps.map((id) => {
                const isMsgAlert = id === 'messenger' && (messengerPinged || messengerUnreadCount > 0)
                return (
                  <button
                    key={id}
                    type="button"
                    className={`desktop-icon ${isMsgAlert ? 'is-alert' : ''}`}
                    onClick={() => openApp(id)}
                    onDoubleClick={() => openApp(id)}
                  >
                    <div className="desktop-icon-glyph desktop-icon-badge">
                      {APP_META[id].icon}
                      {id === 'mail' && unreadMailCount > 0 && (
                        <span className="desktop-badge">{unreadMailCount}</span>
                      )}
                      {id === 'messenger' && isMsgAlert && (
                        <span className="desktop-badge">{messengerUnreadCount > 0 ? messengerUnreadCount : '1'}</span>
                      )}
                      {id === 'report' && save.solvedChapters.length === 6 && (
                        <span className="desktop-badge">!</span>
                      )}
                    </div>
                    <div className="desktop-icon-label">{APP_META[id].label}</div>
                  </button>
                )
              })}
            </div>

            {/* Status HUD */}
            <div className="desktop-hud">
              <div className="desktop-hud-title">📁 사건 파일: EP.01 운암 1143 kHz</div>
              <div>보고서 완료: <strong>{save.solvedChapters.length} / 6장</strong> ({overallPct}%)</div>
              <div>인물 관계도: <strong>{save.solvedRelations.length} / 7명</strong></div>
              <div className="desktop-hud-next">
                {save.solvedChapters.length === 6
                  ? '★ [조사 보고서]에서 최종 결말 확인 가능!'
                  : save.solvedChapters.length > 0
                    ? `다음: [조사 보고서] 제${REPORT_CHAPTERS.find((c) => !save.solvedChapters.includes(c.id))?.id ?? 1}장 작성`
                    : !(save.visitedApps || []).includes('messenger')
                      ? '다음: [버디톡 99] 메시지를 먼저 확인하세요.'
                      : save.visitedWiki.length < 2
                        ? '다음: [운암 위키]에서 사건 문서 열람'
                        : !(save.visitedApps || []).includes('bbs') && !(save.visitedApps || []).includes('docs')
                          ? '다음: 새로 열린 [한울통신]·[문서함] 열람'
                          : !(save.visitedApps || []).includes('media')
                            ? '다음: 새로 열린 [전파·자료실] 확인'
                            : `다음: [조사 보고서] 제${REPORT_CHAPTERS.find((c) => !save.solvedChapters.includes(c.id))?.id ?? 1}장 작성`}
              </div>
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
                currentChapter={currentChapter}
                onCollectClue={collectClue}
                onUnlockWiki={unlockWiki}
              />
            </WindowFrame>

            <WindowFrame
              win={windows.community}
              isActive={activeApp === 'community'}
              icon={APP_META.community.icon}
              onFocus={() => focusWindow('community')}
              onClose={() => closeWindow('community')}
              onMinimize={() => minimizeWindow('community')}
              onToggleMaximize={() => toggleMaximize('community')}
              onMove={(x, y) => moveWindow('community', x, y)}
              onResize={(x, y, w, h) => resizeWindow('community', x, y, w, h)}
            >
              <CommunityApp
                collectedClues={save.collectedClues}
                currentChapter={currentChapter}
                focusPostId={focusCommunityPostId}
                readCommunity={save.readCommunity || []}
                upvotedIds={save.communityUpvotes || []}
                userComments={save.communityComments || {}}
                onSelectPost={setFocusCommunityPostId}
                onMarkRead={(postId) =>
                  setSave((prev) => {
                    const list = prev.readCommunity || []
                    return list.includes(postId) ? prev : { ...prev, readCommunity: [...list, postId] }
                  })
                }
                onToggleUpvote={(postId) =>
                  setSave((prev) => {
                    const list = prev.communityUpvotes || []
                    return {
                      ...prev,
                      communityUpvotes: list.includes(postId)
                        ? list.filter((x) => x !== postId)
                        : [...list, postId],
                    }
                  })
                }
                onAddComment={(postId, comment) =>
                  setSave((prev) => {
                    const map = prev.communityComments || {}
                    return {
                      ...prev,
                      communityComments: { ...map, [postId]: [...(map[postId] || []), comment] },
                    }
                  })
                }
                onCollectClue={collectClue}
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
                currentChapter={currentChapter}
                readBbs={save.readBbs}
                focusPostId={focusPostId}
                onSelectPost={setFocusPostId}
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
                currentChapter={currentChapter}
                focusDocId={focusDocId}
                onSelectDoc={setFocusDocId}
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
              <MediaApp
                collectedClues={save.collectedClues}
                currentChapter={currentChapter}
                focusTab={mediaFocusTab}
                decodedMorse={save.decodedMorse}
                triangulatedSaved={save.triangulated}
                onTabChange={setMediaFocusTab}
                onCollectClue={collectClue}
                onDecodeMorse={(sampleId) =>
                  setSave((prev) => {
                    const list = prev.decodedMorse ?? []
                    if (list.includes(sampleId)) return prev
                    const next = { ...prev, decodedMorse: [...list, sampleId] }
                    syncAchievements(next)
                    return next
                  })
                }
                onTriangulated={() =>
                  setSave((prev) => {
                    if (prev.triangulated) return prev
                    const next = { ...prev, triangulated: true }
                    syncAchievements(next)
                    return next
                  })
                }
              />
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
                currentChapter={currentChapter}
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
                solvedChapters={save.solvedChapters}
                visitedWiki={save.visitedWiki}
                readDocs={save.readDocs}
                readBbs={save.readBbs}
                readCommunity={save.readCommunity || []}
              />
            </WindowFrame>

            <WindowFrame
              win={windows.notepad}
              isActive={activeApp === 'notepad'}
              icon={APP_META.notepad.icon}
              minW={260}
              minH={220}
              onFocus={() => focusWindow('notepad')}
              onClose={() => closeWindow('notepad')}
              onMinimize={() => minimizeWindow('notepad')}
              onToggleMaximize={() => toggleMaximize('notepad')}
              onMove={(x, y) => moveWindow('notepad', x, y)}
              onResize={(x, y, w, h) => resizeWindow('notepad', x, y, w, h)}
            >
              <NotepadApp
                text={save.notepadText || ''}
                onChange={(txt) => setSave((prev) => ({ ...prev, notepadText: txt }))}
              />
            </WindowFrame>
          </div>

          {/* Start Menu (In-universe programs only) */}
          {startOpen && (
            <div className="start-menu">
              <div className="start-menu-banner">운암OS 99</div>
              <div className="start-menu-items">
                {unlockedApps.map((id) => (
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
              {openWindowsList.map((w) => {
                const isAlert = w.id === 'messenger' && messengerUnreadCount > 0
                return (
                  <button
                    key={w.id}
                    type="button"
                    className={`win98-btn taskbar-win-btn ${activeApp === w.id && !w.isMinimized ? 'is-pressed' : ''} ${isAlert ? 'is-alert' : ''}`}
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
                    {isAlert && <span className="taskbar-win-badge">{messengerUnreadCount}</span>}
                  </button>
                )
              })}
            </div>
            <div className="taskbar-tray">
              <button
                type="button"
                className={`tray-msg-btn ${messengerUnreadCount > 0 || messengerPinged ? 'is-alert' : ''}`}
                onClick={() => openApp('messenger')}
                title={
                  messengerUnreadCount > 0
                    ? `버디톡 99 — 새 메시지 ${messengerUnreadCount}건`
                    : '버디톡 99 열기'
                }
              >
                💬
                {messengerUnreadCount > 0 && (
                  <span className="tray-msg-count">{messengerUnreadCount}</span>
                )}
              </button>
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

          {/* Classic 1999 BuddyTalk Bottom-Right Notification Popup */}
          {buddyNoti && screen === 'playing' && (
            <div className="buddy-noti" role="status" aria-live="polite">
              <div className="buddy-noti-bar">
                <span>💬 버디톡 99 — 새 메시지</span>
                <button
                  type="button"
                  className="buddy-noti-close"
                  aria-label="알림 닫기"
                  onClick={() => setBuddyNoti(null)}
                >
                  ×
                </button>
              </div>
              <button
                type="button"
                className="buddy-noti-body"
                onClick={() => {
                  retroAudio.playWindowOpen()
                  focusWindow('messenger')
                }}
              >
                <div className="buddy-noti-avatar">이</div>
                <div className="buddy-noti-content">
                  <div className="buddy-noti-sender">
                    이수진 기자 <span>(sujin_92)</span>
                  </div>
                  <div className="buddy-noti-text">{buddyNoti.preview}</div>
                  <div className="buddy-noti-cta">클릭하여 대화창 열기 →</div>
                </div>
              </button>
            </div>
          )}

          {/* Ending Overlay */}
          {showEnding && (
            <EndingOverlay
              endingStatus={computeEndingStatus(save)}
              savedChoice={save.endingChoice}
              onSelectChoice={(choice, tier) =>
                setSave((prev) => {
                  const next = { ...prev, endingChoice: choice, endingTier: tier, endingSeen: true }
                  syncAchievements(next, tier)
                  return next
                })
              }
              onCloseToDesktop={() => setShowEnding(false)}
              onGoMainMenu={() => {
                retroAudio.stopAll()
                setShowEnding(false)
                setScreen('menu')
              }}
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
          checkpoints={checkpoints}
          onSaveSlot={saveToSlot}
          onLoadSlot={loadFromSlot}
          onDeleteSlot={deleteSlot}
          onLoadCheckpoint={loadFromCheckpoint}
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
