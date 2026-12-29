import React, { useEffect, useRef, useState } from 'react'
import { EP3_ROSTER_REAL_12 } from '../data'
import { ep3Audio } from '../ep3Audio'
import type { Ep3EndingId, Ep3Save } from '../types'

interface ExorcismRitualOverlayProps {
  save: Ep3Save
  onUpdateSave: (updater: (prev: Ep3Save) => Ep3Save) => void
  onCalmnessChange: (val: number) => void
  onTriggerEnding: (ending: Ep3EndingId) => void
  onNotice: (msg: string) => void
  onClose: () => void
}

const OBANG_DIRS = [
  { id: 'east', label: '동(東) · 청(靑)', color: '#2563eb', x: 82, y: 50 },
  { id: 'south', label: '남(南) · 적(赤)', color: '#dc2626', x: 50, y: 83 },
  { id: 'center', label: '중(中) · 황(黃)', color: '#eab308', x: 50, y: 50 },
  { id: 'west', label: '서(西) · 백(白)', color: '#f1f5f9', x: 18, y: 50 },
  { id: 'north', label: '북(北) · 흑(黑)', color: '#334155', x: 50, y: 17 },
]

const W = 440
const H = 300

export const ExorcismRitualOverlay: React.FC<ExorcismRitualOverlayProps> = ({
  save,
  onUpdateSave,
  onCalmnessChange,
  onTriggerEnding,
  onNotice,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const [saltPct, setSaltPct] = useState(save.flags.saltCirclePct)
  const [nameInput, setNameInput] = useState('')
  const [wrongAttempts, setWrongAttempts] = useState(0)
  const [bellPulse, setBellPulse] = useState(0)

  const hasSalt = save.inventory.includes('coarse_salt')
  const hasTalismans = save.flags.talismansCrafted
  const hasIncense = save.inventory.includes('incense')
  const hasBell = save.flags.bellRepaired
  const tabletsDone = save.flags.tabletsSolved

  const talismansPlaced = save.flags.ritualTalismansPlaced
  const incenseLit = save.flags.ritualIncenseLit
  const callsDone = save.flags.ritualCallsDone
  const bellRung = save.flags.ritualBellRung

  const stage1Done = saltPct >= 80 && talismansPlaced.length >= 5 && incenseLit >= 3
  const stage2Done = callsDone >= 3

  // Compute calmness 0..1 to morph Three.js 3D atmosphere from cold ash-blue to serene warm gold!
  useEffect(() => {
    const score =
      (Math.min(100, saltPct) / 100) * 0.2 +
      (talismansPlaced.length / 5) * 0.25 +
      (incenseLit / 3) * 0.15 +
      (callsDone / 3) * 0.4
    onCalmnessChange(score)
  }, [saltPct, talismansPlaced.length, incenseLit, callsDone, onCalmnessChange])

  // Draw guide ring + saved salt circle
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, W, H)
    if (saltPct >= 80) {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)'
      ctx.lineWidth = 10
      ctx.setLineDash([6, 4])
      ctx.beginPath()
      ctx.arc(W / 2, H / 2, 108, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sprinkleSalt = (clientX: number, clientY: number) => {
    if (saltPct >= 80) return
    if (!hasSalt) {
      ep3Audio.playDreadPulse()
      onNotice('[굵은 소금]이 없습니다. 산신각 제사상 주변에서 먼저 챙겨오세요.')
      drawingRef.current = false
      return
    }
    const c = canvasRef.current
    if (!c) return
    const rect = c.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * W
    const y = ((clientY - rect.top) / rect.height) * H
    const ctx = c.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)'
    for (let i = 0; i < 8; i++) {
      ctx.beginPath()
      ctx.arc(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18, 2 + Math.random() * 2.5, 0, Math.PI * 2)
      ctx.fill()
    }
    ep3Audio.playSaltPour()
    const nextPct = Math.min(100, saltPct + 4)
    setSaltPct(nextPct)
    if (nextPct >= 80) {
      ep3Audio.playSpiritBell(-0.3, 1.0)
      onUpdateSave((prev) => ({
        ...prev,
        impurity: Math.max(0, prev.impurity - 18),
        flags: { ...prev.flags, saltCirclePct: 100 },
      }))
      onNotice('✓ 굵은 소금 원형 결계가 닫혔습니다! 이제 오방 부적 5장을 방위대로 부착하세요.')
    }
  }

  const placeTalisman = (dirId: string, idx: number) => {
    if (talismansPlaced.includes(dirId)) return
    if (!hasTalismans) {
      ep3Audio.playDreadPulse()
      onNotice('[오방 제령 부적]이 없습니다. 구본석 은신처 작업대에서 한지+경면주사로 제작하세요.')
      return
    }
    ep3Audio.playTalismanStick((idx - 2) * 0.35)
    const next = [...talismansPlaced, dirId]
    onUpdateSave((prev) => ({
      ...prev,
      impurity: Math.max(0, prev.impurity - 5),
      flags: { ...prev.flags, ritualTalismansPlaced: next },
    }))
    if (next.length === 5) {
      ep3Audio.playSpiritBell(0.35, 1.05)
      onNotice('✓ 오방 제령 부적 5장이 모두 세워졌습니다! 이제 향로 3개를 점화하세요.')
    }
  }

  const lightIncense = () => {
    if (incenseLit >= 3) return
    if (!hasIncense) {
      ep3Audio.playDreadPulse()
      onNotice('[향 묶음]이 없습니다. 산신각에서 챙겨오세요.')
      return
    }
    ep3Audio.playMatchIgnite()
    const next = incenseLit + 1
    onUpdateSave((prev) => ({
      ...prev,
      impurity: Math.max(0, prev.impurity - 4),
      flags: { ...prev.flags, ritualIncenseLit: next },
    }))
    if (next === 3) {
      ep3Audio.playGong(0.75)
      onNotice('✓ 1단계 결계 정화 완료! 이제 2단계 [12인 해원 호명 + 방울 삼타]로 이어갑니다.')
    }
  }

  const ringBellForBatch = () => {
    if (!hasBell) {
      ep3Audio.playDreadPulse()
      onNotice('[수리된 신령 방울]이 없습니다. 은신처 작업대에서 무령+황동 고리+붉은 끈을 결합하세요.')
      return
    }
    if (!tabletsDone) {
      ep3Audio.playDreadPulse()
      onNotice('12인의 진짜 이름이 확정되지 않았습니다. 은신처 위패 선반에서 먼저 대조하세요.')
      return
    }
    const nextBell = bellRung + 1
    setBellPulse((p) => p + 1)
    ep3Audio.playSpiritBell(nextBell % 2 === 0 ? 0.5 : -0.5, 0.96 + nextBell * 0.04)

    if (nextBell >= 3) {
      ep3Audio.playSpiritRelease()
      const nextCalls = callsDone + 1
      onUpdateSave((prev) => ({
        ...prev,
        impurity: Math.max(0, prev.impurity - 20),
        flags: {
          ...prev.flags,
          ritualBellRung: 0,
          ritualCallsDone: nextCalls,
        },
      }))
      if (nextCalls === 3) {
        ep3Audio.playGong(1.0)
        onNotice('✓ 12명의 산역 인부가 모두 평온히 떠났습니다. 이제 마지막 13번째 이름을 부르십시오.')
      } else {
        onNotice(`✓ 제${nextCalls}차 4명 해원 완료! 다음 4명을 호명하며 방울을 세 번 울리세요.`)
      }
    } else {
      onUpdateSave((prev) => ({
        ...prev,
        flags: { ...prev.flags, ritualBellRung: nextBell },
      }))
    }
  }

  const submit13thName = () => {
    const cleaned = nameInput.replace(/\s+/g, '')
    if (cleaned === '설이' || cleaned === '雪伊') {
      ep3Audio.playGong(1.1)
      ep3Audio.playSpiritRelease()
      const isCrossover =
        save.flags.manualPagesRead.length >= 4 && save.flags.cassetteCrossoverHeard
      onTriggerEnding(isCrossover ? 'hidden_echo' : 'true_exorcism')
    } else {
      const nextWrong = wrongAttempts + 1
      setWrongAttempts(nextWrong)
      ep3Audio.playDreadPulse()
      onUpdateSave((prev) => ({ ...prev, impurity: Math.min(100, prev.impurity + 18) }))
      if (nextWrong >= 3) {
        onTriggerEnding('bad_impure')
      } else {
        onNotice(`그 이름이 아닙니다. (${nextWrong}/3 — 카세트 녹음 끝자락과 석실 벽면 음각을 확인하세요)`)
      }
    }
  }

  const batchNames = EP3_ROSTER_REAL_12.slice(callsDone * 4, callsDone * 4 + 4)

  return (
    <div className="ep3-modal-backdrop" onClick={onClose}>
      <div className="ep3-ritual-card" onClick={(e) => e.stopPropagation()}>
        <div className="ep3-manual-head">
          <div>
            <span className="ep3-kicker">최심부 제단 · 참여형 해원 의식</span>
            <h3>열세 번째 제령(除靈)</h3>
          </div>
          <button type="button" className="ep3-close-btn" onClick={onClose}>✕ 물러나기</button>
        </div>

        <div className="ep3-ritual-steps">
          <span className={stage1Done ? 'is-done' : 'is-active'}>1. 결계 정화 {stage1Done ? '✓' : ''}</span>
          <span className={stage2Done ? 'is-done' : stage1Done ? 'is-active' : ''}>2. 12인 호명 {callsDone}/3</span>
          <span className={stage2Done ? 'is-active' : ''}>3. 열세 번째 이름</span>
        </div>

        {/* STAGE 1: Salt Circle + 5-Direction Talismans + 3 Incense */}
        {!stage1Done && (
          <div className="ep3-r1-grid">
            <div className="ep3-salt-wrap">
              <div className="ep3-subhead">
                ① 굵은 소금 원형 결계 ({saltPct >= 80 ? '완료 ✓' : `${saltPct}%`})
              </div>
              <div
                className="ep3-salt-stage"
                onPointerDown={(e) => {
                  drawingRef.current = true
                  sprinkleSalt(e.clientX, e.clientY)
                }}
                onPointerMove={(e) => {
                  if (!drawingRef.current) return
                  sprinkleSalt(e.clientX, e.clientY)
                }}
                onPointerUp={() => { drawingRef.current = false }}
                onPointerLeave={() => { drawingRef.current = false }}
              >
                <div className="ep3-salt-guide" />
                <div className="ep3-salt-center-stake">13</div>
                <canvas ref={canvasRef} width={W} height={H} className="ep3-salt-canvas" />
              </div>
              <small className="ep3-hint">마우스로 점선 원을 따라 천천히 소금을 뿌리세요.</small>
            </div>

            <div className="ep3-talisman-col">
              <div className="ep3-subhead">② 오방 부적 5장 부착 ({talismansPlaced.length}/5)</div>
              <div className="ep3-obang-map">
                {OBANG_DIRS.map((d, i) => {
                  const placed = talismansPlaced.includes(d.id)
                  return (
                    <button
                      key={d.id}
                      type="button"
                      className={`ep3-obang-node ${placed ? 'is-placed' : ''}`}
                      style={{
                        left: `${d.x}%`,
                        top: `${d.y}%`,
                        borderColor: d.color,
                        background: placed ? d.color : 'rgba(15, 20, 28, 0.85)',
                        color: placed && d.id === 'west' ? '#111' : '#fff',
                      }}
                      onClick={() => placeTalisman(d.id, i)}
                    >
                      {placed ? '符 ✓' : d.label.split(' · ')[0]}
                    </button>
                  )
                })}
              </div>

              <div className="ep3-subhead" style={{ marginTop: 12 }}>③ 향로 점화 ({incenseLit}/3)</div>
              <div className="ep3-incense-row">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`ep3-incense-btn ${idx < incenseLit ? 'is-lit' : ''}`}
                    onClick={lightIncense}
                  >
                    {idx < incenseLit ? '🔥 점화됨' : '🪔 향 피우기'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STAGE 2: Call out 12 buried workers with 3-beat brass bell (삼타) */}
        {stage1Done && !stage2Done && (
          <div className="ep3-r2-panel">
            <h4>12인의 원혼 호명 — 제 {callsDone + 1} / 3 차</h4>
            <p className="ep3-r2-desc">
              아래 네 분의 이름을 마음속으로 부르며, <b>[신령 방울 울리기 (三打)]</b>를 세 번 눌러 길을 여십시오.
            </p>
            <div className="ep3-name-chips">
              {batchNames.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
            <div className="ep3-bell-wrap">
              {bellPulse > 0 && <span key={bellPulse} className="ep3-bell-ripple" aria-hidden="true" />}
              <button
                key={`bell-${bellPulse}`}
                type="button"
                className={`ep3-bell-action ${bellPulse > 0 ? 'ep3-bell-swing' : ''}`}
                onClick={ringBellForBatch}
              >
                🔔 신령 방울 울리기 ({bellRung} / 3 타)
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: Confront the 13th unnamed shaman */}
        {stage2Done && (
          <div className="ep3-r3-panel">
            <h4>열세 번째 대면 — 지워진 어린 만신</h4>
            <p>
              열두 명의 기운이 빠져나가며 차가운 바람이 멎었다. 이제 가운데 뽑힌 자리에서 희미하고 어린 숨결 하나만 남아 당신을 바라본다.
            </p>
            <div className="ep3-name-input-row">
              <input
                type="text"
                autoFocus
                className="ep3-name-input"
                placeholder="지워졌던 13번째 이름"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submit13thName()
                }}
              />
              <button type="button" className="ep3-primary-btn" onClick={submit13thName}>
                이름을 불러 해원하기
              </button>
            </div>
            <div className="ep3-r3-alt">
              <button
                type="button"
                className="ep3-btn"
                onClick={() => onTriggerEnding('normal_incomplete')}
              >
                이름을 부르지 않고 부적으로 다시 닫기 (노말)
              </button>
            </div>
          </div>
        )}

        {/* Always-available reckless shortcut for players curious about the BAD ending */}
        {!stage1Done && (
          <div className="ep3-ritual-foot">
            <span>※ 모든 준비를 마쳐야 안전한 해원이 가능합니다.</span>
            <button
              type="button"
              className="ep3-danger-link"
              onClick={() => {
                ep3Audio.playDreadPulse()
                onTriggerEnding('bad_impure')
              }}
            >
              준비 없이 쇠말뚝 자리에 손 대기 (위험)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
