import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArtifactInspectModal } from '../components/ArtifactInspectModal'
import { BagDrawer } from '../components/BagDrawer'
import { BagIcon, BookIcon, LockSmallIcon, MenuLinesIcon, VolumeOffIcon, VolumeOnIcon } from '../components/icons/EscapeIcons'
import { retroAudio } from '../utils/audio'
import { getItemVisual } from '../utils/itemAssets'
import { Ep3LaptopOS } from './components/Ep3LaptopOS'
import { ExorcismRitualOverlay } from './components/ExorcismRitualOverlay'
import { ManualBookModal } from './components/ManualBookModal'
import { ThreeAtmosphereCanvas } from './components/ThreeAtmosphereCanvas'
import {
  createFreshEp3Save,
  EP3_ENDINGS,
  EP3_INTRO_SLIDES,
  EP3_ITEMS,
  EP3_MESSENGER_EVENTS,
  EP3_ROOMS,
  EP3_ROSTER_FAKES,
  EP3_ROSTER_REAL_12,
  EP3_STORAGE_KEY,
} from './data'
import { ep3Audio } from './ep3Audio'
import './ep3.css'
import type { Ep3EndingId, Ep3Hotspot, Ep3ItemId, Ep3OverlayMode, Ep3RoomId, Ep3Save } from './types'

export function loadEp3Save(): Ep3Save | null {
  try {
    const raw = window.localStorage.getItem(EP3_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Ep3Save>
    const base = createFreshEp3Save(Boolean(parsed.started))
    return {
      ...base,
      ...parsed,
      flags: { ...base.flags, ...(parsed.flags || {}) },
    }
  } catch {
    return null
  }
}

export function persistEp3Save(save: Ep3Save) {
  try {
    window.localStorage.setItem(EP3_STORAGE_KEY, JSON.stringify(save))
  } catch {}
}

interface Ep3GameProps {
  initialSave?: Ep3Save | null
  muted: boolean
  onToggleMute: () => void
  onOpenOptions: () => void
  onReturnToMenu: () => void
  onUnlockEnding: (ending: Ep3EndingId, flags: { manual: boolean; bell: boolean; obang: boolean; tablets: boolean }) => void
}

const ALTAR_ORDER: Array<{ dir: string; label: string; correct: Ep3ItemId }> = [
  { dir: 'north', label: '북(위)', correct: 'clean_water' },
  { dir: 'west', label: '서(왼)', correct: 'coarse_salt' },
  { dir: 'east', label: '동(오른)', correct: 'white_rice' },
  { dir: 'south', label: '남(아래)', correct: 'red_beans' },
]

const CANDLE_ORDER = ['north', 'west', 'south', 'east']
const CANDLE_LABELS: Record<string, string> = {
  north: '북(위)',
  west: '서(왼)',
  south: '남(아래)',
  east: '동(오른)',
}

const OBANG_CORRECT: Record<string, string> = {
  east: 'blue',
  south: 'red',
  center: 'yellow',
  west: 'white',
  north: 'black',
}

const OBANG_COLORS = [
  { id: 'blue', label: '청(파랑)', hex: '#2563eb' },
  { id: 'red', label: '적(빨강)', hex: '#dc2626' },
  { id: 'yellow', label: '황(노랑)', hex: '#eab308' },
  { id: 'white', label: '백(흰색)', hex: '#f1f5f9' },
  { id: 'black', label: '흑(검정)', hex: '#1e293b' },
]

export const Ep3Game: React.FC<Ep3GameProps> = ({
  initialSave,
  muted,
  onToggleMute,
  onOpenOptions,
  onReturnToMenu,
  onUnlockEnding,
}) => {
  const [save, setSave] = useState<Ep3Save>(() => initialSave ?? createFreshEp3Save(true))
  const [introIdx, setIntroIdx] = useState(0)
  const [overlay, setOverlay] = useState<Ep3OverlayMode>('none')
  const [showBag, setShowBag] = useState(false)
  const [inspectItem, setInspectItem] = useState<string | null>(null)
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null)
  const [zoomInspect, setZoomInspect] = useState<{ title: string; caption: string } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [transitioning, setTransitioning] = useState(false)
  const [showPause, setShowPause] = useState(false)
  const [showEnding, setShowEnding] = useState<Ep3EndingId | null>(null)
  const [calmness, setCalmness] = useState(0)
  const pointerRef = useRef({ x: 0, y: 0 })
  const stageRef = useRef<HTMLDivElement | null>(null)

  // Silky 60fps frame-rate-independent 3D parallax tilt directly on DOM (ZERO React re-renders!)
  useEffect(() => {
    if (!save.introSeen || showEnding) return
    let rafId = 0
    let last = performance.now()
    let curX = 0
    let curY = 0
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      const lerp = 1 - Math.exp(-dt * 5.2)
      curX += (pointerRef.current.x - curX) * lerp
      curY += (pointerRef.current.y - curY) * lerp
      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(1250px) rotateY(${(curX * 1.9).toFixed(3)}deg) rotateX(${(-curY * 1.25).toFixed(3)}deg) scale(1.055)`
      }
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [save.introSeen, showEnding])

  // Interactive local puzzle states
  const [altarPlaced, setAltarPlaced] = useState<Record<string, Ep3ItemId | ''>>({})
  const [candleSeq, setCandleSeq] = useState<string[]>([])
  const [obangState, setObangState] = useState<Record<string, string>>({})
  const [removedFakes, setRemovedFakes] = useState<string[]>([])
  const [cassettePlaying, setCassettePlaying] = useState(false)

  const noticeTimerRef = useRef<number | null>(null)

  const showNotice = useCallback((msg: string) => {
    setNotice(msg)
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 5000)
  }, [])

  const updateSave = useCallback((updater: (prev: Ep3Save) => Ep3Save) => {
    setSave((prev) => {
      const next = updater(prev)
      persistEp3Save(next)
      return next
    })
  }, [])

  const room = EP3_ROOMS[save.currentRoom]

  useEffect(() => {
    if (!save.introSeen || showEnding) {
      ep3Audio.stopAmbience()
      return
    }
    ep3Audio.setAmbience(room.ambience)
  }, [room.ambience, save.introSeen, showEnding])

  useEffect(() => {
    ep3Audio.syncGain()
  }, [muted])

  useEffect(() => () => ep3Audio.stopAmbience(), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (showBag) {
        setShowBag(false)
        return
      }
      if (zoomInspect) {
        setZoomInspect(null)
        setZoomOrigin(null)
        return
      }
      if (overlay !== 'none') {
        setOverlay('none')
        setZoomOrigin(null)
        return
      }
      if (showEnding) return
      setShowPause((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showBag, zoomInspect, overlay, showEnding])

  const unreadMsgCount = useMemo(
    () => EP3_MESSENGER_EVENTS.filter((m) => m.cond(save) && !save.seenMsgIds.includes(m.id)).length,
    [save]
  )

  const moveToRoom = (target: Ep3RoomId) => {
    if (transitioning || target === save.currentRoom) return
    ep3Audio.playPageFlip()
    setTransitioning(true)
    window.setTimeout(() => {
      updateSave((prev) => {
        const nextImp =
          target === 'vestibule'
            ? prev.flags.pouchCrafted
              ? Math.max(10, prev.impurity)
              : Math.min(82, prev.impurity + 18)
            : target === 'shrine'
              ? Math.max(8, prev.impurity - 6)
              : prev.impurity
        return {
          ...prev,
          currentRoom: target,
          visitedRooms: Array.from(new Set([...prev.visitedRooms, target])),
          impurity: nextImp,
          flags: {
            ...prev.flags,
            vestibuleEntered: prev.flags.vestibuleEntered || target === 'vestibule',
          },
        }
      })
      if (target === 'vestibule' && !save.flags.pouchCrafted) {
        ep3Audio.playDreadPulse()
        showNotice('굴혈 전실의 차가운 한기가 스며듭니다. [정화 주머니]가 있으면 기운이 가라앉습니다.')
      }
      setTransitioning(false)
    }, 260)
  }

  const triggerEnding = (ending: Ep3EndingId) => {
    if (ending === 'true_exorcism' || ending === 'hidden_echo') {
      ep3Audio.playGong(1.0)
      ep3Audio.playSpiritRelease()
      if (ending === 'hidden_echo') window.setTimeout(() => retroAudio.playChime4(0.07), 850)
    } else if (ending === 'bad_impure') {
      ep3Audio.playDreadPulse()
    }
    updateSave((prev) => ({ ...prev, endingId: ending, endingSeen: true }))
    onUnlockEnding(ending, {
      manual: save.flags.manualPagesRead.length >= 4,
      bell: save.flags.bellRepaired,
      obang: save.flags.obangSolved,
      tablets: save.flags.tabletsSolved,
    })
    setOverlay('none')
    setShowEnding(ending)
  }

  const handleHotspot = (spot: Ep3Hotspot) => {
    if (spot.id === 'shrine_banners') {
      if (!save.flags.manualTaken) {
        ep3Audio.playPageFlip()
        updateSave((prev) => ({
          ...prev,
          flags: { ...prev.flags, manualTaken: true },
          inventory: Array.from(new Set<Ep3ItemId>([...prev.inventory, 'manual_book'])),
          obtainedItems: Array.from(new Set<Ep3ItemId>([...prev.obtainedItems, 'manual_book'])),
        }))
        showNotice('획득: [📖 월령 무속·제례 편람] — 우측 상단 또는 인벤토리에서 언제든 펼쳐 읽을 수 있습니다!')
      }
      setOverlay('manual')
      return
    }

    if (spot.id === 'shrine_altar') {
      if (!save.flags.shrineMaterialsTaken) {
        ep3Audio.playSpiritBell(-0.3, 1.1)
        updateSave((prev) => ({
          ...prev,
          flags: { ...prev.flags, shrineMaterialsTaken: true },
          inventory: Array.from(
            new Set<Ep3ItemId>([...prev.inventory, 'clean_water', 'coarse_salt', 'red_beans', 'white_rice', 'incense'])
          ),
          obtainedItems: Array.from(
            new Set<Ep3ItemId>([...prev.obtainedItems, 'clean_water', 'coarse_salt', 'red_beans', 'white_rice', 'incense'])
          ),
        }))
        showNotice('제사상 주변에서 [청수·굵은 소금·붉은 팥·백미·향 묶음]을 확보했습니다!')
      }
      setOverlay('altar_setup')
      return
    }

    if (spot.id === 'shrine_candles') {
      setOverlay('candles')
      return
    }

    if (spot.id === 'shrine_chest') {
      if (!save.flags.altarSetupDone || !save.flags.candlesDone) {
        ep3Audio.playDreadPulse()
        showNotice('목함이 단단히 닫혀 있습니다. 제사상 진설과 4방위 촛불 점화를 먼저 마치세요.')
        return
      }
      if (!save.flags.chestLooted) {
        ep3Audio.playSpiritBell(0.3, 0.96)
        updateSave((prev) => ({
          ...prev,
          flags: { ...prev.flags, chestLooted: true },
          inventory: Array.from(new Set<Ep3ItemId>([...prev.inventory, 'broken_bell', 'cassette_tape'])),
          obtainedItems: Array.from(new Set<Ep3ItemId>([...prev.obtainedItems, 'broken_bell', 'cassette_tape'])),
        }))
        showNotice('목함이 열렸습니다! [깨진 무령(방울)]과 [1995년 굿 녹음 테이프]를 획득했습니다!')
      } else {
        showNotice('목함은 비어 있습니다. 옆 격자문 너머 구본석의 은신처로 이동해 보세요.')
      }
      return
    }

    if (spot.id === 'door_to_hideout') {
      moveToRoom('hideout')
      return
    }

    if (spot.id === 'hideout_laptop') {
      retroAudio.playIeTick()
      setOverlay('laptop')
      return
    }

    if (spot.id === 'obang_wall') {
      setOverlay('obang_board')
      return
    }

    if (spot.id === 'cassette_deck') {
      ep3Audio.playCassetteClick()
      setOverlay('cassette')
      return
    }

    if (spot.id === 'craft_bench') {
      if (!save.flags.hideoutMaterialsTaken) {
        ep3Audio.playSpiritBell(0.15, 1.08)
        updateSave((prev) => ({
          ...prev,
          flags: { ...prev.flags, hideoutMaterialsTaken: true },
          inventory: Array.from(
            new Set<Ep3ItemId>([...prev.inventory, 'brass_ring', 'red_cord', 'pure_hanji', 'cinnabar_ink'])
          ),
          obtainedItems: Array.from(
            new Set<Ep3ItemId>([...prev.obtainedItems, 'brass_ring', 'red_cord', 'pure_hanji', 'cinnabar_ink'])
          ),
        }))
        showNotice('작업대에서 [황동 고리·붉은 매듭 끈·맑은 한지·경면주사]를 확보했습니다!')
      }
      setOverlay('craft_bench')
      return
    }

    if (spot.id === 'tablets_shelf') {
      setOverlay('tablets_puzzle')
      return
    }

    if (spot.id === 'vestibule_inscription' && spot.zoomInspect) {
      ep3Audio.playSpiritBell(-0.4, 0.92)
      setZoomOrigin({ x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 })
      setZoomInspect(spot.zoomInspect)
      return
    }

    if (spot.id === 'vestibule_threshold') {
      const ready = save.flags.bellRepaired && save.flags.talismansCrafted && save.flags.tabletsSolved
      if (!ready) {
        ep3Audio.playDreadPulse()
        showNotice(
          `아직 석실로 들어갈 준비가 덜 됐습니다. (필요: ${!save.flags.bellRepaired ? '신령 방울 ' : ''}${!save.flags.talismansCrafted ? '오방 부적 ' : ''}${!save.flags.tabletsSolved ? '12인 위패 확정' : ''})`
        )
        return
      }
      if (!save.flags.sanctumUnlocked) {
        ep3Audio.playGong(0.75)
        updateSave((prev) => ({ ...prev, flags: { ...prev.flags, sanctumUnlocked: true } }))
      }
      moveToRoom('sanctum')
      return
    }

    if (spot.id === 'sanctum_ritual') {
      setOverlay('ritual_sanctum')
    }
  }

  // Handle Altar Setup check
  const checkAltar = () => {
    const ok = ALTAR_ORDER.every((slot) => altarPlaced[slot.dir] === slot.correct)
    if (ok) {
      ep3Audio.playSpiritRelease()
      updateSave((prev) => ({
        ...prev,
        impurity: Math.max(0, prev.impurity - 8),
        flags: { ...prev.flags, altarSetupDone: true },
      }))
      setOverlay('none')
      showNotice('✓ 제사상 진설 완료! 이제 4방위 놋쇠 촛대에 순서대로 불을 붙이세요.')
    } else {
      ep3Audio.playDreadPulse()
      showNotice('방위가 맞지 않습니다. [📖 월령 무속·제례 편람] 제2장을 확인하세요.')
    }
  }

  // Handle Candle Ignition (North -> West -> South -> East)
  const clickCandle = (dir: string) => {
    if (save.flags.candlesDone || candleSeq.includes(dir)) return
    const expected = CANDLE_ORDER[candleSeq.length]
    if (dir === expected) {
      ep3Audio.playMatchIgnite()
      const next = [...candleSeq, dir]
      setCandleSeq(next)
      if (next.length === 4) {
        ep3Audio.playSpiritBell(0, 1.0)
        updateSave((prev) => ({ ...prev, flags: { ...prev.flags, candlesDone: true } }))
        setOverlay('none')
        showNotice('✓ 네 촛불이 모두 켜졌습니다! 왼쪽 낡은 목함이 열립니다.')
      }
    } else {
      ep3Audio.playDreadPulse()
      setCandleSeq([])
      showNotice('순서가 틀려 불꽃이 꺼졌습니다. (음 → 양: 북 → 서 → 남 → 동)')
    }
  }

  // Handle Obang talisman wall check
  const checkObang = () => {
    const ok = Object.entries(OBANG_CORRECT).every(([dir, color]) => obangState[dir] === color)
    if (ok) {
      ep3Audio.playSpiritBell(0.4, 1.1)
      updateSave((prev) => ({ ...prev, flags: { ...prev.flags, obangSolved: true } }))
      setOverlay('none')
      showNotice('✓ 오방색 방위 정렬 완료! (동청 · 남적 · 중황 · 서백 · 북흑)')
    } else {
      ep3Audio.playDreadPulse()
      showNotice('색과 방위가 맞지 않습니다. 편람 제3장을 확인하세요.')
    }
  }

  // Handle Tablets fake removal
  const toggleFakeTablet = (name: string) => {
    if (EP3_ROSTER_FAKES.includes(name)) {
      ep3Audio.playTalismanStick(0.2)
      const next = Array.from(new Set([...removedFakes, name]))
      setRemovedFakes(next)
      if (next.length === EP3_ROSTER_FAKES.length) {
        ep3Audio.playSpiritRelease()
        updateSave((prev) => ({
          ...prev,
          impurity: Math.max(0, prev.impurity - 10),
          flags: { ...prev.flags, tabletsSolved: true },
        }))
        setOverlay('none')
        showNotice('✓ 조작된 위패 3개를 모두 걸러내고 1879년 진짜 12인의 명단을 확정했습니다!')
      }
    } else {
      ep3Audio.playDreadPulse()
      updateSave((prev) => ({ ...prev, impurity: Math.min(100, prev.impurity + 6) }))
      showNotice(`[${name}]님은 1879년 실제 산역 인부입니다! (노트북 1879 명단 대조)`)
    }
  }

  // ── INTRO ──
  if (!save.introSeen) {
    const slide = EP3_INTRO_SLIDES[introIdx]
    const isLast = introIdx === EP3_INTRO_SLIDES.length - 1
    return (
      <div className="intro-overlay">
        <div className="intro-card">
          <div className="intro-top-bar">
            <div>
              <span className="intro-kicker">{slide.kicker}</span>
              <span className="intro-date">{slide.date}</span>
            </div>
            <button
              type="button"
              className="win98-btn"
              onClick={() => {
                ep3Audio.playSpiritBell(0, 1.0)
                updateSave((prev) => ({ ...prev, introSeen: true }))
              }}
            >
              건너뛰기 ▸
            </button>
          </div>
          <div className="intro-image-wrap">
            <img src={slide.image} alt={slide.title} className="intro-image" />
            {slide.quote && <div className="intro-quote">{slide.quote}</div>}
          </div>
          <div className="intro-text-box">
            <h2 className="intro-title">{slide.title}</h2>
            <p className="intro-body">{slide.body}</p>
          </div>
          <div className="intro-footer">
            <div className="intro-dots">
              {EP3_INTRO_SLIDES.map((s, i) => (
                <span key={s.kicker} className={`intro-dot ${i === introIdx ? 'is-active' : ''} ${i < introIdx ? 'is-done' : ''}`} />
              ))}
            </div>
            <div className="intro-btns">
              <button type="button" className="win98-btn" disabled={introIdx === 0} onClick={() => setIntroIdx((i) => i - 1)}>← 이전</button>
              <button
                type="button"
                className="win98-btn win98-btn-primary intro-next-btn"
                onClick={() => {
                  if (isLast) {
                    ep3Audio.playSpiritBell(0, 1.0)
                    updateSave((prev) => ({ ...prev, introSeen: true }))
                  } else setIntroIdx((i) => i + 1)
                }}
              >
                {isLast ? '폐 산신각 입장 →' : '다음 →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── ENDING ──
  if (showEnding) {
    const end = EP3_ENDINGS[showEnding]
    return (
      <div className="ep2-ending-backdrop">
        <div className="ep2-ending-card">
          <div className="ep2-ending-tier" style={{ borderColor: end.color, color: end.color }}>
            {end.tier}
          </div>
          <h1>{end.title}</h1>
          <div className="ep2-ending-sub">{end.subtitle} · {end.date}</div>
          <div className="ep2-ending-body">
            {end.body.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <blockquote className="ep2-ending-epilogue">{end.epilogue}</blockquote>
          <div className="ep2-ending-actions">
            <button type="button" className="ep3-primary-btn" onClick={() => setShowEnding(null)}>
              돌아가기 (다른 결말 탐색)
            </button>
            <button
              type="button"
              className="win98-btn"
              onClick={() => {
                ep3Audio.stopAmbience()
                onReturnToMenu()
              }}
            >
              메인 메뉴로
            </button>
          </div>
        </div>
      </div>
    )
  }

  const readinessCount = [
    save.flags.bellRepaired,
    save.flags.talismansCrafted,
    save.flags.tabletsSolved,
    save.flags.pouchCrafted,
  ].filter(Boolean).length

  return (
    <div
      className="ep3-root"
      onPointerMove={(e) => {
        pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
        pointerRef.current.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1
      }}
    >
      {/* Top Bar */}
      <header className="ep3-topbar">
        <div className="ep2-loc-info">
          <span className="ep3-case-pill">CASE 03</span>
          <strong>{room.name}</strong>
          <small>{room.eraTag}</small>
        </div>

        <nav className="ep2-room-nav">
          <button type="button" className={save.currentRoom === 'shrine' ? 'is-active' : ''} onClick={() => moveToRoom('shrine')}>산신각</button>
          <button type="button" className={save.currentRoom === 'hideout' ? 'is-active' : ''} onClick={() => moveToRoom('hideout')}>은신처</button>
          <button type="button" className={save.currentRoom === 'vestibule' ? 'is-active' : ''} onClick={() => moveToRoom('vestibule')}>굴혈 전실</button>
          <button
            type="button"
            className={save.currentRoom === 'sanctum' ? 'is-active' : ''}
            disabled={!save.flags.sanctumUnlocked && save.currentRoom !== 'sanctum'}
            onClick={() => moveToRoom('sanctum')}
          >
            제령 석실 {!save.flags.sanctumUnlocked && <LockSmallIcon size={11} />}
          </button>
        </nav>

        <div className="ep3-top-right">
          <div className="ep3-impurity-pill" title="귀기(부정) 수치 — 점프스퀘어 없음">
            귀기 <strong>{save.impurity}%</strong>
          </div>
          <button type="button" className="ep3-manual-btn" onClick={() => { ep3Audio.playPageFlip(); setOverlay('manual') }}>
            <BookIcon size={14} /> 편람
          </button>
          <button
            type="button"
            className="ep2-bag-btn"
            onClick={() => {
              retroAudio.playClick()
              setShowBag(true)
            }}
            aria-label="가방 열기"
          >
            <BagIcon size={14} /> 가방 <span>{save.inventory.length}</span>
          </button>
          <button type="button" className="ep2-icon-btn" onClick={onToggleMute}>{muted ? <VolumeOffIcon size={15} /> : <VolumeOnIcon size={15} />}</button>
          <button type="button" className="ep2-icon-btn" onClick={() => setShowPause(true)}><MenuLinesIcon size={15} /></button>
        </div>
      </header>

      {/* Main 3D Parallax Room Stage + Three.js WebGL Atmosphere */}
      <main className="ep2-viewport ep3-perspective-wrap">
        <div
          ref={stageRef}
          className={`ep2-stage ep3-stage-3d ${transitioning ? 'is-fade' : ''}`}
        >
          <div
            className="ep2-zoom-layer"
            style={
              zoomOrigin
                ? {
                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    transform: 'scale(2.0)',
                  }
                : { transformOrigin: '50% 50%', transform: 'scale(1)' }
            }
          >
            <img src={room.image} alt={room.name} className="ep2-room-img" draggable={false} />
            <ThreeAtmosphereCanvas
              mood={room.mood}
              calmness={calmness}
              showSealRing={save.currentRoom === 'sanctum'}
              pointerRef={pointerRef}
            />
            <div
              className="ep3-impurity-vignette"
              style={{ opacity: Math.min(0.85, 0.25 + save.impurity / 130) }}
            />

            {/* Exact Perspective SVG Polygon Hotspots — ZERO hover text tooltips! */}
            {!zoomInspect && (
              <svg
                className="ep2-poly-layer"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {room.hotspots.map((spot) => {
                  const pts =
                    spot.polygon ??
                    `${spot.x},${spot.y} ${spot.x + spot.w},${spot.y} ${spot.x + spot.w},${spot.y + spot.h} ${spot.x},${spot.y + spot.h}`
                  const showPulse = spot.id === 'hideout_laptop' && unreadMsgCount > 0
                  return (
                    <polygon
                      key={spot.id}
                      points={pts}
                      className={`ep2-poly-spot ${showPulse ? 'has-alert' : ''}`}
                      role="button"
                      tabIndex={0}
                      aria-label={spot.label}
                      onClick={() => handleHotspot(spot)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleHotspot(spot)
                        }
                      }}
                    />
                  )
                })}
              </svg>
            )}
          </div>

          {zoomInspect && (
            <div className="ep2-zoom-hud">
              <div className="ep2-zoom-card">
                <div className="ep2-zoom-title">{zoomInspect.title}</div>
                <p>{zoomInspect.caption}</p>
                <div className="ep2-zoom-actions">
                  <button
                    type="button"
                    className="win98-btn"
                    onClick={() => {
                      retroAudio.playClick()
                      setZoomInspect(null)
                      setZoomOrigin(null)
                    }}
                  >
                    ← 뒤로 물러나기
                  </button>
                </div>
              </div>
            </div>
          )}

          {notice && <div className="ep2-notice-toast">{notice}</div>}
        </div>
      </main>

      {/* Top-Right Bag Inventory Drawer */}
      {showBag && (
        <BagDrawer
          title={`제령 가방 (준비 ${readinessCount}/4)`}
          subtitle="제령 편람은 언제든 펼쳐 읽을 수 있습니다."
          items={save.inventory
            .map((id) => EP3_ITEMS[id])
            .filter(Boolean)
            .map((item) => {
              const vis = getItemVisual(item.id)
              return {
                id: item.id,
                name: item.name,
                image: vis.src,
                imageFilter: vis.filter,
                shortDesc: item.shortDesc,
                badge: item.isManual ? '책자 열기' : undefined,
              }
            })}
          extraAction={{
            label: '편람 열기',
            onClick: () => {
              ep3Audio.playPageFlip()
              setShowBag(false)
              setOverlay('manual')
            },
          }}
          onSelect={(id) => {
            const item = EP3_ITEMS[id]
            if (!item) return
            if (item.isManual) {
              ep3Audio.playPageFlip()
              setShowBag(false)
              setOverlay('manual')
            } else {
              setShowBag(false)
              setInspectItem(id)
            }
          }}
          onInspect={(id) => {
            retroAudio.playClick()
            setShowBag(false)
            setInspectItem(id)
          }}
          onClose={() => setShowBag(false)}
        />
      )}

      {inspectItem && EP3_ITEMS[inspectItem] && (
        <ArtifactInspectModal
          title={EP3_ITEMS[inspectItem].inspectTitle}
          image={getItemVisual(inspectItem).src}
          imageFilter={getItemVisual(inspectItem).filter}
          body={EP3_ITEMS[inspectItem].inspectBody}
          primaryAction={
            EP3_ITEMS[inspectItem].isManual
              ? {
                  label: '편람 펼쳐 읽기',
                  onClick: () => {
                    ep3Audio.playPageFlip()
                    setInspectItem(null)
                    setOverlay('manual')
                  },
                }
              : undefined
          }
          onClose={() => setInspectItem(null)}
        />
      )}

      {/* ── MODALS ── */}
      {overlay === 'manual' && (
        <ManualBookModal
          readPages={save.flags.manualPagesRead}
          onReadPage={(p) =>
            updateSave((prev) => ({
              ...prev,
              flags: { ...prev.flags, manualPagesRead: Array.from(new Set([...prev.flags.manualPagesRead, p])) },
            }))
          }
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'laptop' && (
        <Ep3LaptopOS save={save} onClose={() => setOverlay('none')} onUpdateSave={updateSave} />
      )}

      {overlay === 'altar_setup' && (
        <div className="ep3-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-puzzle-card" onClick={(e) => e.stopPropagation()}>
            <div className="ep2-puzzle-header">
              <div>
                <span className="ep3-kicker">폐 산신각 · 제사상 진설</span>
                <h3>4방위 공양물 배치</h3>
              </div>
              <button type="button" className="ep3-close-btn" onClick={() => setOverlay('none')}>✕</button>
            </div>
            <div className="ep3-altar-grid">
              {ALTAR_ORDER.map((slot) => (
                <label key={slot.dir} className="ep3-altar-slot">
                  <strong>{slot.label}</strong>
                  <select
                    value={altarPlaced[slot.dir] || ''}
                    onChange={(e) => {
                      ep3Audio.playTalismanStick(0)
                      setAltarPlaced((p) => ({ ...p, [slot.dir]: e.target.value as Ep3ItemId }))
                    }}
                  >
                    <option value="">선택하세요</option>
                    <option value="clean_water">🫗 청수(맑은 약수)</option>
                    <option value="coarse_salt">🧂 굵은 소금</option>
                    <option value="white_rice">🍚 백미(흰 쌀)</option>
                    <option value="red_beans">🫘 붉은 팥</option>
                  </select>
                </label>
              ))}
            </div>
            <div className="ep2-puzzle-footer">
              <button type="button" className="ep3-btn" onClick={() => setOverlay('manual')}>📖 편람 보기</button>
              <button type="button" className="ep3-primary-btn" onClick={checkAltar}>진설 확정</button>
            </div>
          </div>
        </div>
      )}

      {overlay === 'candles' && (
        <div className="ep3-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-puzzle-card" onClick={(e) => e.stopPropagation()}>
            <div className="ep2-puzzle-header">
              <div>
                <span className="ep3-kicker">폐 산신각 · 4방위 놋쇠 촛대</span>
                <h3>음 → 양 순서대로 점화</h3>
              </div>
              <button type="button" className="ep3-close-btn" onClick={() => setOverlay('none')}>✕</button>
            </div>
            <div className="ep3-candle-grid">
              {(['north', 'west', 'east', 'south'] as const).map((dir) => {
                const lit = candleSeq.includes(dir) || save.flags.candlesDone
                return (
                  <button key={dir} type="button" className={`ep3-candle-btn ${lit ? 'is-lit' : ''}`} onClick={() => clickCandle(dir)}>
                    <span>{lit ? '🕯🔥' : '🕯'}</span>
                    <strong>{CANDLE_LABELS[dir]}</strong>
                  </button>
                )
              })}
            </div>
            <div className="ep2-puzzle-footer">
              <span className="ep2-align-status">현재 점화: {candleSeq.length} / 4</span>
              <button type="button" className="ep3-btn" onClick={() => setOverlay('manual')}>📖 편람 보기</button>
            </div>
          </div>
        </div>
      )}

      {overlay === 'cassette' && (
        <div className="ep3-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-puzzle-card" onClick={(e) => e.stopPropagation()}>
            <div className="ep2-puzzle-header">
              <div>
                <span className="ep3-kicker">구본석 녹음기 · TDK 60분</span>
                <h3>1995년 8월 16일 중단된 굿 테이프</h3>
              </div>
              <button type="button" className="ep3-close-btn" onClick={() => setOverlay('none')}>✕</button>
            </div>
            <div className="ep3-cassette-box">
              <button
                type="button"
                className="ep3-primary-btn"
                onClick={() => {
                  ep3Audio.playCassetteClick()
                  setCassettePlaying(true)
                  ep3Audio.playSpiritBell(-0.5, 0.94)
                  window.setTimeout(() => retroAudio.playChime4(0.05), 1100)
                  updateSave((prev) => ({
                    ...prev,
                    flags: { ...prev.flags, cassetteListened: true, cassetteCrossoverHeard: true },
                  }))
                }}
              >
                {cassettePlaying ? '♪ 재생 중… (끝자락 잡음 포함)' : '▶ 테이프 재생하기'}
              </button>
              {cassettePlaying && (
                <div className="ep3-transcript">
                  <p>“…열두 명 이름은 찾았는데, 읍지에서 맨 마지막 애 이름만 칼로 파버렸어…”</p>
                  <p>“…(낮은 방울 소리) …설아, 설이 맞지? 추워하지 마라, 금방 열어줄게…”</p>
                  <p className="ep3-cross-note">
                    [잡음 끝자락 감지] 알 수 없는 4음 차임벨… 마치 강원도 AM 1143 kHz 수신음과 같은 파형이다.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {overlay === 'obang_board' && (
        <div className="ep3-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-puzzle-card" onClick={(e) => e.stopPropagation()}>
            <div className="ep2-puzzle-header">
              <div>
                <span className="ep3-kicker">구본석의 은신처 · 좌측 벽</span>
                <h3>오방색(五方色) 천 깃발 배열</h3>
              </div>
              <button type="button" className="ep3-close-btn" onClick={() => setOverlay('none')}>✕</button>
            </div>
            <div className="ep3-altar-grid">
              {(['east', 'south', 'center', 'west', 'north'] as const).map((dir) => (
                <label key={dir} className="ep3-altar-slot">
                  <strong>
                    {dir === 'east' ? '동(東)' : dir === 'south' ? '남(南)' : dir === 'center' ? '중앙(中)' : dir === 'west' ? '서(西)' : '북(北)'}
                  </strong>
                  <select
                    value={obangState[dir] || ''}
                    onChange={(e) => {
                      ep3Audio.playTalismanStick(0)
                      setObangState((p) => ({ ...p, [dir]: e.target.value }))
                    }}
                  >
                    <option value="">색상 선택</option>
                    {OBANG_COLORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <div className="ep2-puzzle-footer">
              <button type="button" className="ep3-btn" onClick={() => setOverlay('manual')}>📖 편람 보기</button>
              <button type="button" className="ep3-primary-btn" onClick={checkObang}>오방 정렬 확인</button>
            </div>
          </div>
        </div>
      )}

      {overlay === 'tablets_puzzle' && (
        <div className="ep3-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-puzzle-card ep2-puzzle-card--wide" onClick={(e) => e.stopPropagation()}>
            <div className="ep2-puzzle-header">
              <div>
                <span className="ep3-kicker">은신처 위패 선반 · 조작명단 제거</span>
                <h3>1879년 진짜 12인을 가려내세요</h3>
              </div>
              <button type="button" className="ep3-close-btn" onClick={() => setOverlay('none')}>✕</button>
            </div>
            <p className="ep2-code-sub">
              노트북 [1879 명단]을 대조해 <b>가짜·조작 위패 3개</b>를 클릭해 치우세요. ({removedFakes.length}/3 제거)
            </p>
            <div className="ep3-tablet-grid">
              {[...EP3_ROSTER_REAL_12, ...EP3_ROSTER_FAKES]
                .sort()
                .map((name) => {
                  const removed = removedFakes.includes(name)
                  return (
                    <button
                      key={name}
                      type="button"
                      disabled={removed}
                      className={`ep3-tablet-btn ${removed ? 'is-removed' : ''}`}
                      onClick={() => toggleFakeTablet(name)}
                    >
                      {name} {removed ? '(제거됨)' : ''}
                    </button>
                  )
                })}
            </div>
          </div>
        </div>
      )}

      {overlay === 'craft_bench' && (
        <div className="ep3-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-puzzle-card" onClick={(e) => e.stopPropagation()}>
            <div className="ep2-puzzle-header">
              <div>
                <span className="ep3-kicker">은신처 작업대 · 제령구 제작</span>
                <h3>의식 도구 3종 완성</h3>
              </div>
              <button type="button" className="ep3-close-btn" onClick={() => setOverlay('none')}>✕</button>
            </div>
            <div className="ep3-craft-list">
              <div className={`ep3-craft-row ${save.flags.bellRepaired ? 'is-done' : ''}`}>
                <div>
                  <strong>🔔 수리된 신령 방울</strong>
                  <small>재료: 깨진 무령 + 황동 고리 + 붉은 매듭 끈</small>
                </div>
                <button
                  type="button"
                  className="ep3-primary-btn"
                  disabled={save.flags.bellRepaired || !save.inventory.includes('broken_bell') || !save.inventory.includes('brass_ring')}
                  onClick={() => {
                    ep3Audio.playSpiritBell(0, 1.04)
                    updateSave((prev) => ({
                      ...prev,
                      flags: { ...prev.flags, bellRepaired: true },
                      inventory: Array.from(new Set<Ep3ItemId>([
                        ...prev.inventory.filter((x) => !['broken_bell', 'brass_ring', 'red_cord'].includes(x)),
                        'spirit_bell',
                      ])),
                    }))
                    showNotice('완성: [🔔 수리된 신령 방울] — 맑은 금속음이 울립니다.')
                  }}
                >
                  {save.flags.bellRepaired ? '완성 ✓' : '수리하기'}
                </button>
              </div>

              <div className={`ep3-craft-row ${save.flags.talismansCrafted ? 'is-done' : ''}`}>
                <div>
                  <strong>🧧 오방 제령 부적 (5장)</strong>
                  <small>재료: 맑은 한지 5장 + 경면주사(붉은 인주)</small>
                </div>
                <button
                  type="button"
                  className="ep3-primary-btn"
                  disabled={save.flags.talismansCrafted || !save.inventory.includes('pure_hanji') || !save.inventory.includes('cinnabar_ink')}
                  onClick={() => {
                    ep3Audio.playTalismanStick(0.3)
                    updateSave((prev) => ({
                      ...prev,
                      flags: { ...prev.flags, talismansCrafted: true },
                      inventory: Array.from(new Set<Ep3ItemId>([
                        ...prev.inventory.filter((x) => !['pure_hanji', 'cinnabar_ink'].includes(x)),
                        'obang_talismans',
                      ])),
                    }))
                    showNotice('완성: [🧧 오방 제령 부적 5장 세트]')
                  }}
                >
                  {save.flags.talismansCrafted ? '완성 ✓' : '그리기'}
                </button>
              </div>

              <div className={`ep3-craft-row ${save.flags.pouchCrafted ? 'is-done' : ''}`}>
                <div>
                  <strong>🧿 정화 주머니</strong>
                  <small>재료: 굵은 소금 + 붉은 팥 (귀기 완화)</small>
                </div>
                <button
                  type="button"
                  className="ep3-primary-btn"
                  disabled={save.flags.pouchCrafted || !save.inventory.includes('coarse_salt') || !save.inventory.includes('red_beans')}
                  onClick={() => {
                    ep3Audio.playSpiritRelease()
                    updateSave((prev) => ({
                      ...prev,
                      impurity: Math.max(0, prev.impurity - 12),
                      flags: { ...prev.flags, pouchCrafted: true },
                      inventory: Array.from(new Set<Ep3ItemId>([...prev.inventory, 'purify_pouch'])),
                    }))
                    showNotice('완성: [🧿 정화 주머니] — 한기가 크게 누그러졌습니다.')
                  }}
                >
                  {save.flags.pouchCrafted ? '완성 ✓' : '제작하기'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {overlay === 'ritual_sanctum' && (
        <ExorcismRitualOverlay
          save={save}
          onUpdateSave={updateSave}
          onCalmnessChange={setCalmness}
          onTriggerEnding={triggerEnding}
          onNotice={showNotice}
          onClose={() => setOverlay('none')}
        />
      )}

      {showPause && (
        <div className="ep3-modal-backdrop" onClick={() => setShowPause(false)}>
          <div className="ep2-pause-card" onClick={(e) => e.stopPropagation()}>
            <h3>일시 정지 · CASE 03</h3>
            <div className="ep2-pause-btns">
              <button type="button" className="ep3-primary-btn" onClick={() => setShowPause(false)}>▶ 계속 진행하기</button>
              <button type="button" className="win98-btn" onClick={() => { setShowPause(false); onOpenOptions() }}>⚙ 환경 설정</button>
              <button type="button" className="win98-btn" onClick={() => { persistEp3Save(save); ep3Audio.stopAmbience(); onReturnToMenu() }}>🏠 저장 후 메인 메뉴로</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
