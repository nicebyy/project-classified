import React, { useEffect, useRef, useState } from 'react'
import { ep2Audio } from '../ep2/ep2Audio'
import { ep3Audio } from '../ep3/ep3Audio'
import { CloseIcon } from './icons/EscapeIcons'

export type CloseUpSceneId =
  | 'office_board'
  | 'office_tv'
  | 'survey_window'
  | 'chamber_gate'
  | 'vestibule_inscription'

interface CloseUpSceneModalProps {
  sceneId: CloseUpSceneId
  keyFoundOnBoard?: boolean
  onTakeBoardKey?: () => void
  onOpenMapBoard?: () => void
  onInscriptionRevealed?: () => void
  onClose: () => void
}

const ZODIAC_12 = [
  { char: '子', highlight: true },
  { char: '丑', highlight: false },
  { char: '寅', highlight: false },
  { char: '卯', highlight: false },
  { char: '辰', highlight: false },
  { char: '巳', highlight: false },
  { char: '午', highlight: true },
  { char: '未', highlight: false },
  { char: '申', highlight: false },
  { char: '酉', highlight: false },
  { char: '戌', highlight: false },
  { char: '亥', highlight: true },
]

export const CloseUpSceneModal: React.FC<CloseUpSceneModalProps> = ({
  sceneId,
  keyFoundOnBoard = false,
  onTakeBoardKey,
  onOpenMapBoard,
  onInscriptionRevealed,
  onClose,
}) => {
  const [mapPeeled, setMapPeeled] = useState(keyFoundOnBoard)
  const [mossPct, setMossPct] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const scratchingRef = useRef(false)
  const checkCounterRef = useRef(0)

  // Initialize moss-rubbing canvas for vestibule stone inscription
  useEffect(() => {
    if (sceneId !== 'vestibule_inscription') return
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    ctx.globalCompositeOperation = 'source-over'
    // Damp moss & grit layer
    const grad = ctx.createLinearGradient(0, 0, cv.width, cv.height)
    grad.addColorStop(0, '#1e2820')
    grad.addColorStop(0.5, '#253126')
    grad.addColorStop(1, '#172019')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, cv.width, cv.height)

    // Organic lichen speckles
    for (let i = 0; i < 950; i++) {
      const x = Math.random() * cv.width
      const y = Math.random() * cv.height
      const r = 1 + Math.random() * 5.5
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(72, 92, 62, 0.34)'
          : i % 3 === 1
            ? 'rgba(20, 26, 22, 0.4)'
            : 'rgba(104, 118, 92, 0.2)'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [sceneId])

  const wipeAt = (clientX: number, clientY: number) => {
    const cv = canvasRef.current
    if (!cv || revealed) return
    const rect = cv.getBoundingClientRect()
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * cv.width
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * cv.height
    const ctx = cv.getContext('2d')
    if (!ctx) return
    ctx.globalCompositeOperation = 'destination-out'
    const rad = ctx.createRadialGradient(x, y, 4, x, y, 36)
    rad.addColorStop(0, 'rgba(0,0,0,0.95)')
    rad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = rad
    ctx.beginPath()
    ctx.arc(x, y, 36, 0, Math.PI * 2)
    ctx.fill()

    checkCounterRef.current += 1
    if (checkCounterRef.current % 6 === 0) {
      ep2Audio.playRubbingPaper()
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data
      let cleared = 0
      const total = data.length / 4
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] < 100) cleared++
      }
      const pct = Math.min(100, Math.round((cleared / (total / 4)) * 100))
      setMossPct(pct)
      if (pct >= 52 && !revealed) {
        setRevealed(true)
        ep3Audio.playSpiritBell(0, 0.96)
        onInscriptionRevealed?.()
      }
    }
  }

  return (
    <div
      className="closeup-backdrop"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="closeup-shell">
        <div className="closeup-header">
          <div className="closeup-heading">
            <span className="closeup-kicker">CLOSE-UP</span>
            <strong>
              {sceneId === 'office_board' && '벽면 코르크 지도 게시판'}
              {sceneId === 'office_tv' && '구형 브라운관 TV (1995년 녹화 화면)'}
              {sceneId === 'survey_window' && '금이 간 측량 막사 창문'}
              {sceneId === 'chamber_gate' && '거대 12지 원형 석문'}
              {sceneId === 'vestibule_inscription' && '1879 굴혈 전실 · 석벽 음각'}
            </strong>
          </div>
          <button type="button" className="closeup-close-btn" onClick={onClose}>
            <CloseIcon size={14} /> 뒤로 물러나기 (ESC)
          </button>
        </div>

        <div className="closeup-stage">
          {/* 1. Cork Bulletin Board Reconstruction */}
          {sceneId === 'office_board' && (
            <div className="cu-corkboard">
              <div className="cu-clip-paper cu-clip-left">
                <div className="cu-clip-pin" />
                <div className="cu-paper-date">1995.08.16 · 지방 일보</div>
                <div className="cu-paper-head">월령산 쇠말뚝<br />12본 철거 완료</div>
                <p>광복 50주년 기념 민족정기 회복 사업으로 주요 능선 12곳의 말뚝을 모두 인양했다고 당국이 밝혔다.</p>
                <div className="cu-paper-note">※ 현장 인부 메모: “13번은 안 보인다.”</div>
              </div>

              <div className="cu-map-center">
                <div className="cu-clip-pin cu-pin-center" />
                <img src="./images/items/map_1995.jpg" alt="1995년 월령산 지형도" className="cu-map-photo" />
                <div className="cu-map-label">월령산 지형도 (1995 측량)</div>

                {/* Corner curl concealing the brass key */}
                {!keyFoundOnBoard && (
                  <button
                    type="button"
                    className={`cu-map-peel ${mapPeeled ? 'is-peeled' : ''}`}
                    onClick={() => {
                      if (!mapPeeled) {
                        ep3Audio.playPageFlip()
                        setMapPeeled(true)
                      }
                    }}
                    title="들뜬 지도 모서리 확인"
                  >
                    {!mapPeeled ? '접힌 모서리 들추기 ↗' : '지도 뒤편 확인됨'}
                  </button>
                )}

                {mapPeeled && !keyFoundOnBoard && (
                  <button
                    type="button"
                    className="cu-hidden-key-btn"
                    onClick={() => {
                      ep2Audio.playPickup()
                      onTakeBoardKey?.()
                    }}
                  >
                    <img src="./images/items/brass_key.jpg" alt="황동 서랍 열쇠" />
                    <span>테이프에 붙은 열쇠 챙기기</span>
                  </button>
                )}
              </div>

              <div className="cu-clip-paper cu-clip-right">
                <div className="cu-clip-pin" />
                <div className="cu-paper-date">담당 반장 수기</div>
                <div className="cu-paper-head">구본석 현장 메모</div>
                <p>서랍 안 투명 지도는 함부로 치우지 말 것. 1938년 원도와 정확히 포개면 빈 자리가 하나 드러난다.</p>
                {keyFoundOnBoard && onOpenMapBoard && (
                  <button type="button" className="ep2-primary-btn cu-board-action" onClick={onOpenMapBoard}>
                    지도 겹쳐 대조하기 →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2. Vintage CRT TV Reconstruction */}
          {sceneId === 'office_tv' && (
            <div className="cu-crt-room">
              <div className="cu-crt-housing">
                <div className="cu-crt-screen">
                  <img src="./images/ep2/room_survey.jpg" alt="1995년 보도 화면" className="cu-crt-img" />
                  <div className="cu-crt-scanlines" />
                  <div className="cu-crt-glare" />
                  <div className="cu-crt-bug">LIVE · 녹화 재생 1995.08.15</div>
                  <div className="cu-crt-chyron">
                    <span className="cu-crt-tag">속보</span>
                    <span>“…광복 50주년 월령산 일제 쇠말뚝 12본 제거 완료. 제13호 기점은 미확인으로 사업 종결…”</span>
                  </div>
                </div>
                <div className="cu-crt-controls">
                  <span className="cu-crt-brand">HANUL TRINITRON-14</span>
                  <div className="cu-crt-knobs">
                    <span className="cu-crt-led" />
                    <span className="cu-crt-knob" />
                    <span className="cu-crt-knob" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Cracked Survey Cabin Window Reconstruction */}
          {sceneId === 'survey_window' && (
            <div className="cu-window-wrap">
              <img src="./images/ep2/room_survey.jpg" alt="안개 낀 월령산" className="cu-window-bg" />
              <div className="cu-window-fog" />
              <svg className="cu-window-frame" viewBox="0 0 800 450" preserveAspectRatio="none">
                <rect x="0" y="0" width="800" height="450" fill="none" stroke="#1b1815" strokeWidth="38" />
                <line x1="400" y1="0" x2="400" y2="450" stroke="#1d1916" strokeWidth="22" />
                <line x1="0" y1="225" x2="800" y2="225" stroke="#1d1916" strokeWidth="18" />
                {/* Glass crack vectors */}
                <polyline points="210,120 265,175 245,250 320,315 380,300" fill="none" stroke="rgba(226,232,240,0.68)" strokeWidth="1.8" />
                <polyline points="265,175 340,150 390,110" fill="none" stroke="rgba(226,232,240,0.48)" strokeWidth="1.3" />
                <polyline points="245,250 180,290 120,350" fill="none" stroke="rgba(226,232,240,0.42)" strokeWidth="1.1" />
              </svg>
              <div className="cu-window-caption">
                <strong>짙은 산안개 너머 능선</strong>
                <p>바람 소리와 달리, 낮고 규칙적인 울림이 창틀이 아닌 바닥 화강암 해치 아래에서 올라온다.</p>
              </div>
            </div>
          )}

          {/* 4. 12-Zodiac Circular Stone Seal Gate Reconstruction */}
          {sceneId === 'chamber_gate' && (
            <div className="cu-gate-wrap">
              <div className="cu-gate-mist" />
              <svg className="cu-gate-svg" viewBox="0 0 420 420">
                <defs>
                  <radialGradient id="stoneGrad" cx="50%" cy="48%" r="52%">
                    <stop offset="0%" stopColor="#3a3d40" />
                    <stop offset="72%" stopColor="#202326" />
                    <stop offset="100%" stopColor="#0f1113" />
                  </radialGradient>
                </defs>
                <circle cx="210" cy="210" r="192" fill="url(#stoneGrad)" stroke="#555b62" strokeWidth="4" />
                <circle cx="210" cy="210" r="168" fill="none" stroke="#646b73" strokeWidth="2" strokeDasharray="8 6" />
                <circle cx="210" cy="210" r="118" fill="none" stroke="#4b525a" strokeWidth="2.5" />
                <circle cx="210" cy="210" r="56" fill="#181b1e" stroke="#6d747d" strokeWidth="2" />
                {ZODIAC_12.map((z, i) => {
                  const angle = ((i * 30 - 90) * Math.PI) / 180
                  const rx = 210 + Math.cos(angle) * 143
                  const ry = 210 + Math.sin(angle) * 143
                  return (
                    <g key={z.char}>
                      <line
                        x1={210 + Math.cos(angle) * 118}
                        y1={210 + Math.sin(angle) * 118}
                        x2={210 + Math.cos(angle) * 168}
                        y2={210 + Math.sin(angle) * 168}
                        stroke="rgba(148,163,184,0.18)"
                        strokeWidth="1"
                      />
                      <text
                        x={rx}
                        y={ry + 7}
                        textAnchor="middle"
                        fontSize="21"
                        fontWeight="700"
                        fill={z.highlight ? '#7dd3fc' : '#94a3b8'}
                        style={z.highlight ? { filter: 'drop-shadow(0 0 8px rgba(125,211,252,0.55))' } : undefined}
                      >
                        {z.char}
                      </text>
                    </g>
                  )
                })}
                <text x="210" y="218" textAnchor="middle" fontSize="28" fontWeight="800" fill="#cbd5e1" opacity="0.82">
                  封
                </text>
              </svg>
              <div className="cu-gate-note">
                바깥 열두 방위 중 <strong>子 · 午 · 亥</strong> 세 축의 틈새에서 유독 시린 공기가 새어 나오고 있다.
              </div>
            </div>
          )}

          {/* 5. Interactive Moss-Wiping Stone Inscription Reconstruction */}
          {sceneId === 'vestibule_inscription' && (
            <div className="cu-inscription-wrap">
              <div className="cu-stone-slab">
                <div className="cu-engraved-text">
                  <div className="cu-engrave-hanja">雪 伊</div>
                  <div className="cu-engrave-sub">눈(雪) 설 · 아이 이(伊)</div>
                  <div className="cu-engrave-desc">지워졌던 열세 번째 이름 — 「설이」</div>
                </div>
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={320}
                  className={`cu-moss-canvas ${revealed ? 'is-cleared' : ''}`}
                  onPointerDown={(e) => {
                    scratchingRef.current = true
                    wipeAt(e.clientX, e.clientY)
                  }}
                  onPointerMove={(e) => {
                    if (scratchingRef.current) wipeAt(e.clientX, e.clientY)
                  }}
                  onPointerUp={() => {
                    scratchingRef.current = false
                  }}
                  onPointerLeave={() => {
                    scratchingRef.current = false
                  }}
                />
              </div>
              <div className="cu-inscription-meta">
                {revealed
                  ? '✓ 석벽의 이끼 아래에서 지워진 열세 번째 이름 [설이]가 온전히 드러났습니다.'
                  : `마우스로 석벽의 이끼를 문질러 닦아내세요. (${mossPct}%)`}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
