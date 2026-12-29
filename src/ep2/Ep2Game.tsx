import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArtifactInspectModal } from '../components/ArtifactInspectModal'
import { BagDrawer } from '../components/BagDrawer'
import { BagIcon, LockSmallIcon, MenuLinesIcon, VolumeOffIcon, VolumeOnIcon } from '../components/icons/EscapeIcons'
import { retroAudio } from '../utils/audio'
import { getItemVisual } from '../utils/itemAssets'
import { Ep2LaptopOS } from './components/Ep2LaptopOS'
import { MapOverlayPuzzle } from './components/MapOverlayPuzzle'
import { RelicBoxOverlay } from './components/RelicBoxOverlay'
import { StakeRubbingOverlay } from './components/StakeRubbingOverlay'
import { UvScannerOverlay } from './components/UvScannerOverlay'
import {
  createFreshEp2Save,
  EP2_ENDINGS,
  EP2_INTRO_SLIDES,
  EP2_ITEMS,
  EP2_MESSENGER_EVENTS,
  EP2_REPORT_CHAPTERS,
  EP2_ROOMS,
  EP2_STORAGE_KEY,
} from './data'
import { ep2Audio } from './ep2Audio'
import './ep2.css'
import type { Ep2EndingId, Ep2Hotspot, Ep2ItemId, Ep2OverlayMode, Ep2RoomId, Ep2Save } from './types'

export function loadEp2Save(): Ep2Save | null {
  try {
    const raw = window.localStorage.getItem(EP2_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Ep2Save>
    const base = createFreshEp2Save(Boolean(parsed.started))
    return {
      ...base,
      ...parsed,
      flags: { ...base.flags, ...(parsed.flags || {}) },
    }
  } catch {
    return null
  }
}

export function persistEp2Save(save: Ep2Save) {
  try {
    window.localStorage.setItem(EP2_STORAGE_KEY, JSON.stringify(save))
  } catch {
    // ignore storage quota errors
  }
}

interface Ep2GameProps {
  initialSave?: Ep2Save | null
  muted: boolean
  onToggleMute: () => void
  onOpenOptions: () => void
  onReturnToMenu: () => void
  onUnlockEnding: (ending: Ep2EndingId, flags: { rubbing: boolean; map: boolean; uv: boolean; box: boolean }) => void
}

export const Ep2Game: React.FC<Ep2GameProps> = ({
  initialSave,
  muted,
  onToggleMute,
  onOpenOptions,
  onReturnToMenu,
  onUnlockEnding,
}) => {
  const [save, setSave] = useState<Ep2Save>(() => initialSave ?? createFreshEp2Save(true))
  const [introIdx, setIntroIdx] = useState(0)
  const [overlay, setOverlay] = useState<Ep2OverlayMode>('none')
  const [equippedItem, setEquippedItem] = useState<Ep2ItemId | null>(null)
  const [inspectItem, setInspectItem] = useState<Ep2ItemId | null>(null)
  const [showBag, setShowBag] = useState(false)
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null)
  const [zoomInspect, setZoomInspect] = useState<{ title: string; caption: string } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [transitioning, setTransitioning] = useState(false)
  const [showPause, setShowPause] = useState(false)
  const [showEnding, setShowEnding] = useState<Ep2EndingId | null>(null)
  const [codeInput, setCodeInput] = useState('')
  const [laptopInitialApp, setLaptopInitialApp] = useState<'messenger' | 'wiki' | 'community' | 'docs' | 'report' | 'notepad'>('messenger')

  const noticeTimerRef = useRef<number | null>(null)

  const showNotice = useCallback((msg: string) => {
    setNotice(msg)
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4600)
  }, [])

  const updateSave = useCallback((updater: (prev: Ep2Save) => Ep2Save) => {
    setSave((prev) => {
      const next = updater(prev)
      persistEp2Save(next)
      return next
    })
  }, [])

  const addItem = useCallback(
    (id: Ep2ItemId, customMsg?: string) => {
      ep2Audio.playPickup()
      setSave((prev) => {
        if (prev.obtainedItems.includes(id)) return prev
        const next: Ep2Save = {
          ...prev,
          inventory: [...prev.inventory, id],
          obtainedItems: [...prev.obtainedItems, id],
        }
        persistEp2Save(next)
        return next
      })
      showNotice(customMsg || `획득: ${EP2_ITEMS[id].icon} ${EP2_ITEMS[id].name}`)
    },
    [showNotice]
  )

  const room = EP2_ROOMS[save.currentRoom]

  // Sync room ambience soundscape
  useEffect(() => {
    if (!save.introSeen || showEnding) {
      ep2Audio.stopAmbience()
      return
    }
    ep2Audio.setAmbience(room.ambience)
    return () => {
      // Keep running across minor rerenders; cleaned up on unmount below
    }
  }, [room.ambience, save.introSeen, showEnding])

  useEffect(() => {
    ep2Audio.syncAmbienceGain()
  }, [muted])

  useEffect(() => {
    return () => {
      ep2Audio.stopAmbience()
    }
  }, [])

  // Keyboard ESC handler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (inspectItem) {
        setInspectItem(null)
        return
      }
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
  }, [inspectItem, showBag, zoomInspect, overlay, showEnding])

  // Unread BuddyTalk count for pulsing laptop indicator
  const unreadMsgCount = useMemo(
    () =>
      EP2_MESSENGER_EVENTS.filter((e) => e.condition(save) && !save.seenMsgIds.includes(e.id))
        .length,
    [save]
  )

  const moveToRoom = (target: Ep2RoomId, doorKind: 'wood' | 'iron' | 'stone') => {
    if (transitioning || target === save.currentRoom) return
    ep2Audio.playDoor(doorKind)
    ep2Audio.playFootstep(EP2_ROOMS[target].footstepSurface)
    setTransitioning(true)
    window.setTimeout(() => {
      updateSave((prev) => ({
        ...prev,
        currentRoom: target,
        visitedRooms: Array.from(new Set([...prev.visitedRooms, target])),
      }))
      setTransitioning(false)
    }, 260)
  }

  const triggerEnding = (ending: Ep2EndingId) => {
    if (ending === 'hidden_pull') {
      ep2Audio.playEarthTremor(1.2)
      window.setTimeout(() => retroAudio.playChime4(0.08), 900)
    } else if (ending === 'hidden_reseal') {
      ep2Audio.playSealSuccess()
      window.setTimeout(() => ep2Audio.playEarthTremor(0.5), 550)
    } else if (ending === 'true') {
      ep2Audio.playSealSuccess()
    } else {
      retroAudio.playClick()
    }
    updateSave((prev) => ({
      ...prev,
      endingId: ending,
      endingSeen: true,
      reportSubmitted: true,
    }))
    onUnlockEnding(ending, {
      rubbing: save.flags.stakeRubbingDone,
      map: save.flags.mapAligned,
      uv: save.flags.uvLedgerScanned,
      box: save.flags.boxOpened,
    })
    setOverlay('none')
    setShowEnding(ending)
  }

  // Handle inventory click: equip, or combine with currently equipped item!
  const handleInventoryClick = (id: Ep2ItemId) => {
    if (equippedItem && equippedItem !== id) {
      const a = EP2_ITEMS[equippedItem]
      const b = EP2_ITEMS[id]
      if (a.combinableWith === id && a.combineResult) {
        const result = a.combineResult
        ep2Audio.playCombine()
        updateSave((prev) => ({
          ...prev,
          inventory: [
            ...prev.inventory.filter((x) => x !== equippedItem && x !== id),
            result,
          ],
          obtainedItems: Array.from(new Set([...prev.obtainedItems, result])),
        }))
        setEquippedItem(result)
        showNotice(`조합 성공! ${EP2_ITEMS[result].icon} ${EP2_ITEMS[result].name} 완성`)
        return
      }
      if (b.combinableWith === equippedItem && b.combineResult) {
        const result = b.combineResult
        ep2Audio.playCombine()
        updateSave((prev) => ({
          ...prev,
          inventory: [
            ...prev.inventory.filter((x) => x !== equippedItem && x !== id),
            result,
          ],
          obtainedItems: Array.from(new Set([...prev.obtainedItems, result])),
        }))
        setEquippedItem(result)
        showNotice(`조합 성공! ${EP2_ITEMS[result].icon} ${EP2_ITEMS[result].name} 완성`)
        return
      }
    }
    if (equippedItem === id) {
      setEquippedItem(null)
      retroAudio.playClick()
    } else {
      ep2Audio.playEquip()
      setEquippedItem(id)
    }
  }

  const zoomInto = (spot: Ep2Hotspot) => {
    setZoomOrigin({ x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 })
  }

  // Hotspot interaction router across all 4 rooms
  const handleHotspot = (spot: Ep2Hotspot) => {
    if (spot.zoomInspect) {
      retroAudio.playIeTick()
      zoomInto(spot)
      setZoomInspect(spot.zoomInspect)
      return
    }

    if (spot.id === 'laptop') {
      ep2Audio.playLaptopBoot()
      zoomInto(spot)
      window.setTimeout(() => {
        setLaptopInitialApp('messenger')
        setOverlay('laptop')
      }, 220)
      updateSave((prev) => ({
        ...prev,
        flags: { ...prev.flags, laptopBootedOnce: true },
      }))
      return
    }

    if (spot.id === 'board') {
      zoomInto(spot)
      if (!save.flags.keyFoundOnBoard) {
        updateSave((prev) => ({ ...prev, flags: { ...prev.flags, keyFoundOnBoard: true } }))
        addItem('brass_key', '게시판 지도 뒤편에서 [🔑 황동 서랍 열쇠]를 발견했습니다!')
        setZoomInspect({
          title: '벽면 코르크 지도 게시판',
          caption: '1995년 철거 전후의 산악 지형도가 꽂혀 있다. 지도 뒤편에서 [🔑 황동 서랍 열쇠]를 확보했다! 나중에 두 장의 지도를 모아 여기서 겹쳐 볼 수 있다.',
        })
      } else {
        retroAudio.playIeTick()
        window.setTimeout(() => setOverlay('map_board'), 220)
      }
      return
    }

    if (spot.id === 'drawer') {
      if (!save.flags.drawerUnlocked) {
        if (equippedItem === 'brass_key') {
          ep2Audio.playKeyUnlock()
          ep2Audio.playDrawer()
          updateSave((prev) => ({
            ...prev,
            flags: { ...prev.flags, drawerUnlocked: true, drawerLooted: true },
            inventory: Array.from(
              new Set<Ep2ItemId>([
                ...prev.inventory.filter((x) => x !== 'brass_key'),
                'battery',
                'map_1995',
              ])
            ),
            obtainedItems: Array.from(
              new Set<Ep2ItemId>([...prev.obtainedItems, 'battery', 'map_1995'])
            ),
          }))
          setEquippedItem(null)
          ep2Audio.playPickup()
          showNotice('서랍이 열렸습니다! [🔋 AA 건전지 2개]와 [🗺 1995 철거 투명지도]를 획득했습니다.')
        } else {
          ep2Audio.playWrong()
          showNotice(
            save.inventory.includes('brass_key')
              ? '서랍이 잠겨 있습니다. 하단 인벤토리에서 [황동 서랍 열쇠]를 선택해 클릭하세요.'
              : '낡은 여관 책상 서랍이 잠겨 있습니다. 방 안 어딘가에 열쇠가 숨겨져 있을 것 같습니다.'
          )
        }
      } else {
        ep2Audio.playDrawer()
        showNotice('서랍은 비어 있습니다. 구본석 반장이 남긴 메모 한 줄: “창고 캐비닛 번호는 철거 완료일.”')
      }
      return
    }

    if (spot.id === 'door_to_storage') {
      moveToRoom('storage', 'wood')
      return
    }

    if (spot.id === 'shelf') {
      if (!save.flags.shelfBrushTaken) {
        updateSave((prev) => ({
          ...prev,
          flags: {
            ...prev.flags,
            shelfBrushTaken: true,
            shelfAcetoneTaken: true,
            shelfHanjiTaken: true,
          },
          inventory: Array.from(new Set([...prev.inventory, 'wire_brush', 'acetone', 'hanji'])),
          obtainedItems: Array.from(new Set([...prev.obtainedItems, 'wire_brush', 'acetone', 'hanji'])),
        }))
        ep2Audio.playPickup()
        showNotice('공구 선반에서 [철솔], [아세톤 병], [낡은 한지]를 모두 챙겼습니다!')
      } else {
        retroAudio.playClick()
        showNotice('더 이상 챙길 만한 도구가 보이지 않습니다.')
      }
      return
    }

    if (spot.id === 'workbench') {
      retroAudio.playIeTick()
      setOverlay('workbench_stake')
      return
    }

    if (spot.id === 'cabinet') {
      if (!save.flags.cabinetUnlocked) {
        ep2Audio.playDialTick()
        setCodeInput('')
        setOverlay('cabinet_lock')
      } else {
        ep2Audio.playDrawer()
        showNotice('철제 캐비닛은 이미 열려 있습니다.')
      }
      return
    }

    if (spot.id === 'relic_box') {
      ep2Audio.playDialTick()
      setOverlay('relic_box')
      return
    }

    if (spot.id === 'door_to_survey') {
      if (!save.flags.surveyPadlockUnlocked) {
        ep2Audio.playDialTick()
        setCodeInput('')
        setOverlay('survey_padlock')
      } else {
        moveToRoom('survey', 'iron')
      }
      return
    }

    if (spot.id === 'stone_wall') {
      retroAudio.playIeTick()
      setOverlay('uv_wall')
      return
    }

    if (spot.id === 'window_fog') {
      ep2Audio.playDialTick()
      showNotice('짙은 산안개 너머 월령산 능선이 희미하다. 낮고 규칙적인 웅웅거림이 바닥에서 올라온다.')
      return
    }

    if (spot.id === 'draft_table') {
      if (!save.flags.tableMapTaken) {
        updateSave((prev) => ({
          ...prev,
          flags: {
            ...prev.flags,
            tableMapTaken: true,
            tableCompassTaken: true,
            tableLedgerTaken: true,
          },
          inventory: Array.from(new Set([...prev.inventory, 'map_1938', 'compass', 'ledger_1938'])),
          obtainedItems: Array.from(new Set([...prev.obtainedItems, 'map_1938', 'compass', 'ledger_1938'])),
        }))
        ep2Audio.playPickup()
        showNotice('제도 책상에서 [1938 측량 원도], [황동 나침반], [사토 겐지 기록철]을 확보했습니다!')
      } else {
        // Re-inspect the 1938 ledger via UV Scanner!
        setOverlay('uv_ledger')
      }
      return
    }

    if (spot.id === 'hatch_to_chamber') {
      const canOpen = save.flags.mapAligned && save.flags.boxOpened
      if (!canOpen) {
        ep2Audio.playWrong()
        showNotice(
          `화강암 해치가 꿈쩍도 하지 않습니다. (필요: ${!save.flags.mapAligned ? '조사실 게시판 지도 중첩 ' : ''}${!save.flags.boxOpened ? '· 창고 밀폐 유물함 개방' : ''})`
        )
        return
      }
      if (!save.flags.chamberUnlocked) {
        ep2Audio.playEarthTremor(0.95)
        updateSave((prev) => ({ ...prev, flags: { ...prev.flags, chamberUnlocked: true } }))
        showNotice('묵직한 굉음과 함께 화강암 해치가 열렸습니다! 아래로 계단이 이어집니다.')
      }
      moveToRoom('chamber', 'stone')
      return
    }

    if (spot.id === 'seal_gate') {
      ep2Audio.playEarthTremor(0.45)
      showNotice('거대한 12지 화강암 석문. 바깥 12방위의 균열에서 찬 공기가 새어 나오고 있다.')
      return
    }

    if (spot.id === 'stake_13') {
      ep2Audio.playEarthTremor(0.55)
      setOverlay('chamber_altar')
    }
  }

  const handleCabinetUnlock = () => {
    if (codeInput.trim() === '0815') {
      ep2Audio.playKeyUnlock()
      ep2Audio.playDrawer()
      updateSave((prev) => ({
        ...prev,
        flags: { ...prev.flags, cabinetUnlocked: true, cabinetLooted: true },
        inventory: Array.from(new Set([...prev.inventory, 'uv_body', 'ink_pad'])),
        obtainedItems: Array.from(new Set([...prev.obtainedItems, 'uv_body', 'ink_pad'])),
      }))
      setOverlay('none')
      showNotice('캐비닛 해제! [UV 손전등 본체]와 [먹물·솜방망이]를 획득했습니다.')
    } else {
      ep2Audio.playWrong()
      showNotice('번호가 맞지 않습니다. (단서: 1995년 철거 완료일 · 노트북 공문서/갤러리 참조)')
    }
  }

  const handleSurveyPadlock = () => {
    if (codeInput.trim() === '894') {
      ep2Audio.playKeyUnlock()
      updateSave((prev) => ({
        ...prev,
        flags: { ...prev.flags, surveyPadlockUnlocked: true },
      }))
      setOverlay('none')
      showNotice('녹슨 자물쇠가 열렸습니다! 바깥 철문 너머 폐 측량 막사로 이동할 수 있습니다.')
      moveToRoom('survey', 'iron')
    } else {
      ep2Audio.playWrong()
      showNotice('맞지 않습니다. (단서: 월령산 해발 고도 · 노트북 위키/갤러리 참조)')
    }
  }

  // ── INTRO SLIDESHOW ──
  if (!save.introSeen) {
    const slide = EP2_INTRO_SLIDES[introIdx]
    const isLast = introIdx === EP2_INTRO_SLIDES.length - 1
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
                ep2Audio.playLaptopBoot()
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
              {EP2_INTRO_SLIDES.map((s, i) => (
                <span
                  key={s.kicker}
                  className={`intro-dot ${i === introIdx ? 'is-active' : ''} ${i < introIdx ? 'is-done' : ''}`}
                />
              ))}
            </div>
            <div className="intro-btns">
              <button
                type="button"
                className="win98-btn"
                disabled={introIdx === 0}
                onClick={() => {
                  retroAudio.playClick()
                  setIntroIdx((i) => Math.max(0, i - 1))
                }}
              >
                ← 이전
              </button>
              <button
                type="button"
                className="win98-btn win98-btn-primary intro-next-btn"
                onClick={() => {
                  retroAudio.playClick()
                  if (isLast) {
                    ep2Audio.playLaptopBoot()
                    updateSave((prev) => ({ ...prev, introSeen: true }))
                  } else {
                    setIntroIdx((i) => i + 1)
                  }
                }}
              >
                {isLast ? '임시 조사실 입장 →' : '다음 →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── ENDING SCREEN ──
  if (showEnding) {
    const end = EP2_ENDINGS[showEnding]
    return (
      <div className="ep2-ending-backdrop">
        <div className="ep2-ending-card">
          <div className="ep2-ending-tier" style={{ borderColor: end.badgeColor, color: end.badgeColor }}>
            {end.tierLabel}
          </div>
          <h1>{end.title}</h1>
          <div className="ep2-ending-sub">{end.subtitle} · {end.date}</div>
          <div className="ep2-ending-body">
            {end.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <blockquote className="ep2-ending-epilogue">{end.epilogue}</blockquote>
          <div className="ep2-ending-actions">
            <button
              type="button"
              className="ep2-primary-btn"
              onClick={() => {
                retroAudio.playClick()
                setShowEnding(null)
              }}
            >
              현장으로 돌아가기 (다른 엔딩 탐색)
            </button>
            <button
              type="button"
              className="win98-btn"
              onClick={() => {
                ep2Audio.stopAmbience()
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

  const equippedDef = equippedItem ? EP2_ITEMS[equippedItem] : null
  const allReportDone = save.solvedReportChapters.length >= EP2_REPORT_CHAPTERS.length

  return (
    <div className="ep2-root">
      {/* Top Location & Navigation Bar */}
      <header className="ep2-topbar">
        <div className="ep2-loc-info">
          <span className="ep2-case-pill">CASE 02</span>
          <strong>{room.name}</strong>
          <small>{room.subtitle} · {room.eraTag}</small>
        </div>
        <nav className="ep2-room-nav">
          <button
            type="button"
            className={save.currentRoom === 'office' ? 'is-active' : ''}
            onClick={() => moveToRoom('office', 'wood')}
          >
            임시 조사실
          </button>
          <button
            type="button"
            className={save.currentRoom === 'storage' ? 'is-active' : ''}
            onClick={() => moveToRoom('storage', 'wood')}
          >
            현장 창고
          </button>
          <button
            type="button"
            className={save.currentRoom === 'survey' ? 'is-active' : ''}
            disabled={!save.flags.surveyPadlockUnlocked && save.currentRoom !== 'survey'}
            onClick={() => moveToRoom('survey', 'iron')}
          >
            폐 측량 막사 {!save.flags.surveyPadlockUnlocked && <LockSmallIcon size={11} />}
          </button>
          <button
            type="button"
            className={save.currentRoom === 'chamber' ? 'is-active' : ''}
            disabled={!save.flags.chamberUnlocked && save.currentRoom !== 'chamber'}
            onClick={() => moveToRoom('chamber', 'stone')}
          >
            13번 석실 {!save.flags.chamberUnlocked && <LockSmallIcon size={11} />}
          </button>
        </nav>
        <div className="ep2-top-actions">
          {equippedDef && (
            <button
              type="button"
              className="ep2-equipped-pill"
              onClick={() => setEquippedItem(null)}
              title="클릭하여 장착 해제"
            >
              <img
                src={getItemVisual(equippedDef.id).src}
                alt={equippedDef.name}
                className="ep-top-thumb"
                style={{ filter: getItemVisual(equippedDef.id).filter }}
              />
              {equippedDef.name}
            </button>
          )}
          <button
            type="button"
            className="ep2-bag-btn"
            onClick={() => {
              retroAudio.playClick()
              setShowBag(true)
            }}
            aria-label="가방 열기"
          >
            <BagIcon size={15} /> 가방 <span>{save.inventory.length}</span>
          </button>
          <button type="button" className="ep2-icon-btn" onClick={onToggleMute} title="음소거">
            {muted ? <VolumeOffIcon size={15} /> : <VolumeOnIcon size={15} />}
          </button>
          <button type="button" className="ep2-icon-btn" onClick={() => setShowPause(true)} title="메뉴 (ESC)">
            <MenuLinesIcon size={15} />
          </button>
        </div>
      </header>

      {/* Main 16:9 Full-Bleed Point-and-Click Room Viewport */}
      <main className="ep2-viewport">
        <div className={`ep2-stage ${transitioning ? 'is-fade' : ''}`}>
          <div
            className="ep2-zoom-layer"
            style={
              zoomOrigin
                ? {
                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    transform: 'scale(2.05)',
                  }
                : { transformOrigin: '50% 50%', transform: 'scale(1)' }
            }
          >
            <img src={room.image} alt={room.name} className="ep2-room-img" draggable={false} />
            <div className="ep2-vignette" />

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
                  const showPulse = spot.id === 'laptop' && unreadMsgCount > 0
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

          {/* Smooth Zoom-In Inspection Card + Zoom Out button */}
          {zoomInspect && (
            <div className="ep2-zoom-hud">
              <div className="ep2-zoom-card">
                <div className="ep2-zoom-title">{zoomInspect.title}</div>
                <p>{zoomInspect.caption}</p>
                <div className="ep2-zoom-actions">
                  {zoomInspect.title.includes('게시판') && (
                    <button
                      type="button"
                      className="ep2-primary-btn"
                      onClick={() => {
                        setZoomInspect(null)
                        setOverlay('map_board')
                      }}
                    >
                      지도 중첩기 열기
                    </button>
                  )}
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

          {/* Room directional return arrows */}
          {!zoomInspect && save.currentRoom === 'storage' && (
            <button type="button" className="ep2-back-arrow" onClick={() => moveToRoom('office', 'wood')}>
              ← 임시 조사실로 돌아가기
            </button>
          )}
          {!zoomInspect && save.currentRoom === 'survey' && (
            <button type="button" className="ep2-back-arrow" onClick={() => moveToRoom('storage', 'iron')}>
              ← 현장 창고로 내려가기
            </button>
          )}
          {!zoomInspect && save.currentRoom === 'chamber' && (
            <button type="button" className="ep2-back-arrow" onClick={() => moveToRoom('survey', 'stone')}>
              ↑ 폐 측량 막사로 올라가기
            </button>
          )}

          {/* Subtle Toast Notice */}
          {notice && <div className="ep2-notice-toast">{notice}</div>}
        </div>
      </main>

      {/* Top-Right Bag Inventory Drawer */}
      {showBag && (
        <BagDrawer
          title="현장 가방 (소지품)"
          equippedName={equippedDef?.name}
          items={save.inventory.map((id) => {
            const vis = getItemVisual(id)
            return {
              id,
              name: EP2_ITEMS[id].name,
              image: vis.src,
              imageFilter: vis.filter,
              shortDesc: EP2_ITEMS[id].shortDesc,
              equipped: equippedItem === id,
              badge: EP2_ITEMS[id].combinableWith ? '조합 가능' : undefined,
            }
          })}
          onSelect={(id) => {
            const itemId = id as Ep2ItemId
            const itemDef = EP2_ITEMS[itemId]
            const isCombining =
              equippedItem !== null &&
              equippedItem !== itemId &&
              (itemDef.combinableWith === equippedItem ||
                EP2_ITEMS[equippedItem].combinableWith === itemId)
            const hasPair =
              itemDef.combinableWith && save.inventory.includes(itemDef.combinableWith)
            handleInventoryClick(itemId)
            if (!isCombining && !hasPair) setShowBag(false)
          }}
          onInspect={(id) => {
            retroAudio.playClick()
            setShowBag(false)
            setInspectItem(id as Ep2ItemId)
          }}
          onClose={() => setShowBag(false)}
        />
      )}

      {/* ── OVERLAYS & PUZZLES ── */}
      {overlay === 'laptop' && (
        <Ep2LaptopOS
          save={save}
          initialApp={laptopInitialApp}
          onCloseLaptop={() => {
            setOverlay('none')
            setZoomOrigin(null)
          }}
          onUpdateSave={updateSave}
          onNotice={showNotice}
          onSubmitReportEnding={() => {
            if (save.flags.boxOpened && allReportDone) triggerEnding('true')
            else triggerEnding('normal')
          }}
        />
      )}

      {overlay === 'workbench_stake' && (
        <StakeRubbingOverlay
          equippedItem={equippedItem}
          inventory={save.inventory}
          rustProgress={save.flags.stakeRustProgress}
          tarProgress={save.flags.stakeTarProgress}
          rubbingDone={save.flags.stakeRubbingDone}
          onSelectTool={(id) => setEquippedItem(id)}
          onNotice={showNotice}
          onClose={() => {
            setOverlay('none')
            setZoomOrigin(null)
          }}
          onProgress={(rust, tar, done) => {
            updateSave((prev) => ({
              ...prev,
              flags: {
                ...prev.flags,
                stakeRustProgress: rust,
                stakeTarProgress: tar,
                stakeRubbingDone: done || prev.flags.stakeRubbingDone,
              },
            }))
            if (done) {
              addItem('stake_rubbing', '탁본 완료! [📑 쇠말뚝 탁본] 획득 — 「封·壓·十三之一 · 1938-11-04 · 午」')
            }
          }}
        />
      )}

      {overlay === 'map_board' && (
        <MapOverlayPuzzle
          has1938={save.obtainedItems.includes('map_1938')}
          has1995={save.obtainedItems.includes('map_1995')}
          alreadyAligned={save.flags.mapAligned}
          onClose={() => {
            setOverlay('none')
            setZoomOrigin(null)
          }}
          onAligned={() => {
            updateSave((prev) => ({
              ...prev,
              flags: { ...prev.flags, mapAligned: true },
            }))
            showNotice('지도 중첩 확정! 정중앙의 빈 지점이 13번째 중심 못 좌표(월령산 894m 직하)입니다!')
          }}
        />
      )}

      {overlay === 'uv_wall' && (
        <UvScannerOverlay
          mode="wall"
          hasUvLamp={save.inventory.includes('uv_lamp')}
          alreadyDone={save.flags.uvWallRevealed}
          boxKeyTaken={save.flags.boxKeyTaken}
          onClose={() => setOverlay('none')}
          onReveal={() => {
            updateSave((prev) => ({
              ...prev,
              flags: { ...prev.flags, uvWallRevealed: true },
            }))
            showNotice('석벽에서 자외선 표식이 드러났습니다! 느슨한 돌 틈의 열쇠를 회수하세요.')
          }}
          onTakeBoxKey={() => {
            updateSave((prev) => ({
              ...prev,
              flags: { ...prev.flags, boxKeyTaken: true },
              inventory: Array.from(new Set([...prev.inventory, 'box_key'])),
              obtainedItems: Array.from(new Set([...prev.obtainedItems, 'box_key'])),
            }))
            showNotice('획득: [🗝 1938 황동 유물함 열쇠]')
          }}
        />
      )}

      {overlay === 'uv_ledger' && (
        <UvScannerOverlay
          mode="ledger"
          hasUvLamp={save.inventory.includes('uv_lamp')}
          alreadyDone={save.flags.uvLedgerScanned}
          boxKeyTaken={true}
          onClose={() => setOverlay('none')}
          onTakeBoxKey={() => {}}
          onReveal={() => {
            updateSave((prev) => ({
              ...prev,
              flags: { ...prev.flags, uvLedgerScanned: true },
            }))
            showNotice('사토 겐지의 적색 UV 메모 판독 완료! 해제 3축: 【 子 · 午 · 亥 】')
          }}
        />
      )}

      {overlay === 'relic_box' && (
        <RelicBoxOverlay
          tapeRipped={save.flags.boxTapeRipped}
          claspsOpen={save.flags.boxClaspsOpen}
          zodiacUnlocked={save.flags.boxZodiacUnlocked}
          boxOpened={save.flags.boxOpened}
          hasBoxKey={save.inventory.includes('box_key')}
          hasEquippedKey={equippedItem === 'box_key'}
          onNotice={showNotice}
          onClose={() => setOverlay('none')}
          onRipTape={() =>
            updateSave((prev) => ({ ...prev, flags: { ...prev.flags, boxTapeRipped: true } }))
          }
          onOpenClasps={() =>
            updateSave((prev) => ({ ...prev, flags: { ...prev.flags, boxClaspsOpen: true } }))
          }
          onUnlockZodiac={() =>
            updateSave((prev) => ({ ...prev, flags: { ...prev.flags, boxZodiacUnlocked: true } }))
          }
          onOpenBox={() => {
            updateSave((prev) => ({
              ...prev,
              flags: { ...prev.flags, boxOpened: true },
              inventory: Array.from(new Set([...prev.inventory, 'blueprint_13', 'seal_talisman'])),
              obtainedItems: Array.from(new Set([...prev.obtainedItems, 'blueprint_13', 'seal_talisman'])),
            }))
            showNotice('유물함 개방! [13번째 말뚝 설계도]와 [붉은 봉인 부적 조각]을 획득했습니다!')
          }}
        />
      )}

      {/* Code Lock Modals (Cabinet 0815 / Survey Padlock 894) */}
      {(overlay === 'cabinet_lock' || overlay === 'survey_padlock') && (
        <div className="ep2-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-code-card" onClick={(e) => e.stopPropagation()}>
            <span className="ep2-kicker">
              {overlay === 'cabinet_lock' ? '현장 창고 · 철제 캐비닛 자물쇠' : '바깥 철문 · 3자리 번호 자물쇠'}
            </span>
            <h3>{overlay === 'cabinet_lock' ? '4자리 비밀번호 입력' : '3자리 비밀번호 입력'}</h3>
            <p className="ep2-code-sub">
              {overlay === 'cabinet_lock'
                ? '1995년 철거 완료일 (임시 조사실 노트북 공문서/갤러리 참조)'
                : '월령산 해발 고도 (임시 조사실 노트북 위키/갤러리 참조)'}
            </p>
            <input
              type="text"
              autoFocus
              maxLength={overlay === 'cabinet_lock' ? 4 : 3}
              className="ep2-code-input"
              placeholder={overlay === 'cabinet_lock' ? '0000' : '000'}
              value={codeInput}
              onChange={(e) => {
                ep2Audio.playDialTick()
                setCodeInput(e.target.value.replace(/[^0-9]/g, ''))
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  overlay === 'cabinet_lock' ? handleCabinetUnlock() : handleSurveyPadlock()
                }
              }}
            />
            <div className="ep2-code-actions">
              <button type="button" className="win98-btn" onClick={() => setOverlay('none')}>취소</button>
              <button
                type="button"
                className="ep2-primary-btn"
                onClick={overlay === 'cabinet_lock' ? handleCabinetUnlock : handleSurveyPadlock}
              >
                해제 시도
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chamber Final Altar Choice */}
      {overlay === 'chamber_altar' && (
        <div className="ep2-modal-backdrop" onClick={() => setOverlay('none')}>
          <div className="ep2-puzzle-card" onClick={(e) => e.stopPropagation()}>
            <div className="ep2-puzzle-header">
              <div>
                <span className="ep2-kicker">13번 봉인 석실 · 최심부 제단</span>
                <h3>마지막 열세 번째 쇠말뚝</h3>
              </div>
              <button type="button" className="ep2-close-btn" onClick={() => setOverlay('none')}>✕ 닫기</button>
            </div>
            <p className="ep2-altar-desc">
              3.8m 강철 말뚝이 화강암 석실의 중심을 간신히 누르고 있다. 발밑에서 0.3초 간격의 낮은 지동이 울리고, 주머니 속 나침반이 미세하게 떨린다.
              1938년 오영택의 붉은 봉인 부적과 13번째 설계도가 손안에 있다.
            </p>
            <div className="ep2-altar-choices">
              <button
                type="button"
                className="ep2-altar-btn ep2-altar-btn--true"
                onClick={() => triggerEnding('true')}
              >
                <strong>📰 진실 폭로 · 좌표 기밀 보류</strong>
                <span>1938년과 1995년의 은폐를 세상에 알리되, 13번째 좌표만은 영구 비공개로 묶는다. (트루 엔딩)</span>
              </button>
              <button
                type="button"
                className="ep2-altar-btn ep2-altar-btn--reseal"
                onClick={() => triggerEnding('hidden_reseal')}
              >
                <strong>🧧 재봉인(再封印) · 좌표 말소</strong>
                <span>오영택의 붉은 봉인 부적으로 중심 못을 보강하고, 노트북의 원도 좌표를 영구 삭제한다. (히든 A)</span>
              </button>
              <button
                type="button"
                className="ep2-altar-btn ep2-altar-btn--pull"
                onClick={() => triggerEnding('hidden_pull')}
              >
                <strong>⚠ 고정 쐐기 해제 · 13번째 못 뽑기</strong>
                <span>금기를 어기고 마지막 중심 못의 쐐기를 풀어 석실 아래 무엇이 있는지 연다. (히든 B)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive 3D Artifact Inspect Modal */}
      {inspectItem && (
        <ArtifactInspectModal
          title={EP2_ITEMS[inspectItem].inspectTitle}
          image={getItemVisual(inspectItem).src}
          imageFilter={getItemVisual(inspectItem).filter}
          body={EP2_ITEMS[inspectItem].inspectBody}
          detail={EP2_ITEMS[inspectItem].inspectDetail}
          primaryAction={
            inspectItem === 'ledger_1938'
              ? {
                  label: 'UV 손전등으로 감식하기',
                  onClick: () => {
                    setInspectItem(null)
                    setOverlay('uv_ledger')
                  },
                }
              : undefined
          }
          onClose={() => setInspectItem(null)}
        />
      )}

      {/* Centered ESC Pause Menu */}
      {showPause && (
        <div className="ep2-modal-backdrop" onClick={() => setShowPause(false)}>
          <div className="ep2-pause-card" onClick={(e) => e.stopPropagation()}>
            <h3>일시 정지 · CASE 02</h3>
            <div className="ep2-pause-btns">
              <button type="button" className="ep2-primary-btn" onClick={() => setShowPause(false)}>
                ▶ 계속 조사하기
              </button>
              <button
                type="button"
                className="win98-btn"
                onClick={() => {
                  setShowPause(false)
                  onOpenOptions()
                }}
              >
                ⚙ 환경 설정
              </button>
              <button
                type="button"
                className="win98-btn"
                onClick={() => {
                  persistEp2Save(save)
                  ep2Audio.stopAmbience()
                  onReturnToMenu()
                }}
              >
                🏠 저장 후 메인 메뉴로
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
