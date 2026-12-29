import React, { useEffect, useRef, useState } from 'react'
import { ep2Audio } from '../ep2Audio'
import type { Ep2ItemId } from '../types'

interface StakeRubbingOverlayProps {
  equippedItem: Ep2ItemId | null
  inventory: Ep2ItemId[]
  rustProgress: number
  tarProgress: number
  rubbingDone: boolean
  onSelectTool: (id: Ep2ItemId) => void
  onProgress: (rust: number, tar: number, done: boolean) => void
  onNotice: (msg: string) => void
  onClose: () => void
}

const W = 760
const H = 300

export const StakeRubbingOverlay: React.FC<StakeRubbingOverlayProps> = ({
  equippedItem,
  inventory,
  rustProgress,
  tarProgress,
  rubbingDone,
  onSelectTool,
  onProgress,
  onNotice,
  onClose,
}) => {
  const rustCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const tarCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const rubCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDownRef = useRef(false)
  const lastCheckRef = useRef(0)

  const [rustPct, setRustPct] = useState(rustProgress)
  const [tarPct, setTarPct] = useState(tarProgress)
  const [rubPct, setRubPct] = useState(rubbingDone ? 100 : 0)

  const stage: 'rust' | 'tar' | 'rubbing' | 'done' = rubbingDone
    ? 'done'
    : rustPct < 72
      ? 'rust'
      : tarPct < 72
        ? 'tar'
        : 'rubbing'

  // Paint initial rust & tar layers onto scratch canvases
  useEffect(() => {
    const tar = tarCanvasRef.current
    if (tar && tarProgress < 72) {
      const ctx = tar.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, W, H)
        const grad = ctx.createLinearGradient(110, 96, 620, 200)
        grad.addColorStop(0, 'rgba(18, 15, 13, 0.72)')
        grad.addColorStop(0.5, 'rgba(26, 20, 17, 0.86)')
        grad.addColorStop(1, 'rgba(14, 12, 11, 0.74)')
        ctx.fillStyle = grad
        ctx.fillRect(118, 108, 495, 84)
        for (let i = 0; i < 2200; i++) {
          const x = 112 + Math.random() * 508
          const y = 104 + Math.random() * 92
          const sz = 1 + Math.random() * 4.5
          ctx.fillStyle = `rgba(${10 + Math.floor(Math.random() * 24)},${8 + Math.floor(Math.random() * 18)},${7 + Math.floor(Math.random() * 14)},${0.3 + Math.random() * 0.45})`
          ctx.fillRect(x, y, sz * 1.4, sz)
        }
      }
    }

    const rust = rustCanvasRef.current
    if (rust && rustProgress < 72) {
      const ctx = rust.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, W, H)
        const rGrad = ctx.createLinearGradient(110, 100, 620, 200)
        rGrad.addColorStop(0, 'rgba(116, 48, 22, 0.62)')
        rGrad.addColorStop(0.35, 'rgba(138, 58, 24, 0.80)')
        rGrad.addColorStop(0.7, 'rgba(104, 42, 18, 0.78)')
        rGrad.addColorStop(1, 'rgba(128, 52, 22, 0.60)')
        ctx.fillStyle = rGrad
        ctx.fillRect(118, 106, 496, 88)
        for (let i = 0; i < 3600; i++) {
          const x = 110 + Math.random() * 512
          const y = 102 + Math.random() * 96
          const sz = 1 + Math.random() * 4
          const r = 95 + Math.floor(Math.random() * 75)
          const g = 34 + Math.floor(Math.random() * 38)
          const b = 12 + Math.floor(Math.random() * 20)
          ctx.fillStyle = `rgba(${r},${g},${b},${0.28 + Math.random() * 0.5})`
          ctx.fillRect(x, y, sz, sz * 0.85)
        }
        // Dark pitted scale flecks
        for (let i = 0; i < 650; i++) {
          const x = 118 + Math.random() * 496
          const y = 108 + Math.random() * 84
          ctx.fillStyle = `rgba(38, 16, 10, ${0.25 + Math.random() * 0.45})`
          ctx.fillRect(x, y, 2 + Math.random() * 5, 1 + Math.random() * 3)
        }
      }
    }

    const rub = rubCanvasRef.current
    if (rub) {
      const ctx = rub.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, W, H)
        if (rubbingDone) {
          paintRubbingSheet(ctx, 1)
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const paintRubbingSheet = (ctx: CanvasRenderingContext2D, alpha: number) => {
    ctx.save()
    ctx.fillStyle = `rgba(232, 221, 194, ${0.88 * alpha})`
    ctx.fillRect(115, 76, 510, 148)
    ctx.strokeStyle = `rgba(110, 90, 62, ${0.6 * alpha})`
    ctx.lineWidth = 2
    ctx.strokeRect(115, 76, 510, 148)
    ctx.fillStyle = `rgba(20, 18, 16, ${0.95 * alpha})`
    ctx.font = 'bold 42px "Batang", "Noto Serif KR", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('封 · 壓 · 十三之一', 370, 134)
    ctx.font = 'bold 21px "Courier New", monospace'
    ctx.fillStyle = `rgba(142, 34, 26, ${0.92 * alpha})`
    ctx.fillText('1938-11-04  /  午  ·  NO.12', 370, 184)
    ctx.restore()
  }

  const computeClearedPct = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return 0
    const img = ctx.getImageData(120, 100, 500, 96).data
    let transparent = 0
    let total = 0
    for (let i = 3; i < img.length; i += 16) {
      total++
      if (img[i] < 40) transparent++
    }
    return Math.min(100, Math.round((transparent / Math.max(1, total)) * 100))
  }

  const scrubAt = (clientX: number, clientY: number) => {
    const refCanvas =
      stage === 'rust'
        ? rustCanvasRef.current
        : stage === 'tar'
          ? tarCanvasRef.current
          : rubCanvasRef.current
    if (!refCanvas || stage === 'done') return

    const rect = refCanvas.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * W
    const y = ((clientY - rect.top) / rect.height) * H

    if (stage === 'rust') {
      if (equippedItem !== 'wire_brush') {
        onNotice('두꺼운 붉은 녹을 벗기려면 [철솔]을 선택해서 문지르세요.')
        ep2Audio.playWrong()
        isDownRef.current = false
        return
      }
      const ctx = refCanvas.getContext('2d')
      if (!ctx) return
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath()
      ctx.arc(x, y, 30, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      ep2Audio.playWireBrush()
    } else if (stage === 'tar') {
      if (equippedItem !== 'acetone') {
        onNotice('검은 기름때와 콜타르를 녹이려면 [아세톤 병]을 선택해 닦으세요.')
        ep2Audio.playWrong()
        isDownRef.current = false
        return
      }
      const ctx = refCanvas.getContext('2d')
      if (!ctx) return
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath()
      ctx.arc(x, y, 32, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      ep2Audio.playAcetoneWipe()
    } else if (stage === 'rubbing') {
      if (equippedItem !== 'rubbing_kit') {
        onNotice('각인을 뜨려면 인벤토리에서 [낡은 한지] + [먹물]을 결합한 [탁본 도구]가 필요합니다.')
        ep2Audio.playWrong()
        isDownRef.current = false
        return
      }
      ep2Audio.playRubbingPaper()
      const nextRub = Math.min(100, rubPct + 6)
      setRubPct(nextRub)
      const ctx = refCanvas.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, W, H)
        paintRubbingSheet(ctx, nextRub / 100)
      }
      if (nextRub >= 100) {
        ep2Audio.playSealSuccess()
        onProgress(100, 100, true)
      }
      return
    }

    const now = performance.now()
    if (now - lastCheckRef.current > 110) {
      lastCheckRef.current = now
      if (stage === 'rust') {
        const p = computeClearedPct(refCanvas)
        setRustPct(p)
        if (p >= 72) {
          refCanvas.getContext('2d')?.clearRect(0, 0, W, H)
          ep2Audio.playPickup()
          onProgress(100, tarPct, false)
          onNotice('거친 녹이 벗겨졌습니다! 아래 검은 기름때는 [아세톤 병]으로 닦아내세요.')
        }
      } else if (stage === 'tar') {
        const p = computeClearedPct(refCanvas)
        setTarPct(p)
        if (p >= 72) {
          refCanvas.getContext('2d')?.clearRect(0, 0, W, H)
          ep2Audio.playPickup()
          onProgress(100, 100, false)
          onNotice('표면 각인이 노출됐습니다! [탁본 도구]로 한지를 두드려 기록을 뜨세요.')
        }
      }
    }
  }

  return (
    <div className="ep2-modal-backdrop" onClick={onClose}>
      <div className="ep2-puzzle-card ep2-puzzle-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="ep2-puzzle-header">
          <div>
            <span className="ep2-kicker">현장 작업대 · 유물 표면 복원</span>
            <h3>12번 녹슨 쇠말뚝 — 녹 제거 & 탁본</h3>
          </div>
          <button type="button" className="ep2-close-btn" onClick={onClose}>✕ 닫기</button>
        </div>

        <div className="ep2-stage-pills">
          <span className={stage === 'rust' ? 'is-active' : 'is-done'}>
            1. 철솔 녹 제거 {rustPct >= 72 ? '✓' : `${rustPct}%`}
          </span>
          <span className={stage === 'tar' ? 'is-active' : tarPct >= 72 ? 'is-done' : ''}>
            2. 아세톤 세척 {tarPct >= 72 ? '✓' : `${tarPct}%`}
          </span>
          <span className={stage === 'rubbing' ? 'is-active' : stage === 'done' ? 'is-done' : ''}>
            3. 한지 탁본 {stage === 'done' ? '✓' : `${rubPct}%`}
          </span>
        </div>

        <div
          className="ep2-stake-stage"
          onPointerDown={(e) => {
            isDownRef.current = true
            scrubAt(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => {
            if (!isDownRef.current) return
            scrubAt(e.clientX, e.clientY)
          }}
          onPointerUp={() => {
            isDownRef.current = false
          }}
          onPointerLeave={() => {
            isDownRef.current = false
          }}
        >
          <img src="./images/ep2/stake_closeup.jpg" alt="12번 쇠말뚝" className="ep2-stake-bg" draggable={false} />
          {/* Underlying engraved text revealed once rust & tar are wiped */}
          <div className="ep2-stake-engraving">
            <div className="ep2-engraving-main">封 · 壓 · 十三之一</div>
            <div className="ep2-engraving-sub">1938-11-04 · 午 · NO.12</div>
          </div>
          <canvas ref={tarCanvasRef} width={W} height={H} className="ep2-stake-canvas" />
          <canvas ref={rustCanvasRef} width={W} height={H} className="ep2-stake-canvas" />
          <canvas ref={rubCanvasRef} width={W} height={H} className="ep2-stake-canvas" />
          <div className="ep2-stage-overlay-hint">
            {stage === 'rust' && '마우스를 눌러 좌우로 문지르세요 (필요: 철솔)'}
            {stage === 'tar' && '검은 기름때를 문질러 닦아내세요 (필요: 아세톤 병)'}
            {stage === 'rubbing' && '한지 위에 문질러 탁본을 뜨세요 (필요: 탁본 도구)'}
            {stage === 'done' && '✓ 탁본 확보 완료 — [쇠말뚝 탁본]이 인벤토리에 추가되었습니다'}
          </div>
        </div>

        <div className="ep2-tool-bar">
          <span className="ep2-tool-label">작업 도구 빠른 선택:</span>
          {(['wire_brush', 'acetone', 'rubbing_kit'] as Ep2ItemId[]).map((toolId) => {
            const owned = inventory.includes(toolId)
            const active = equippedItem === toolId
            const label = toolId === 'wire_brush' ? '🪥 철솔' : toolId === 'acetone' ? '🧴 아세톤 병' : '🖋 탁본 도구'
            return (
              <button
                key={toolId}
                type="button"
                disabled={!owned}
                className={`ep2-tool-btn ${active ? 'is-equipped' : ''}`}
                onClick={() => {
                  ep2Audio.playEquip()
                  onSelectTool(toolId)
                }}
              >
                {label} {!owned && '(미보유)'}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
