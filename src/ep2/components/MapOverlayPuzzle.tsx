import React, { useState } from 'react'
import { ep2Audio } from '../ep2Audio'

interface MapOverlayPuzzleProps {
  has1938: boolean
  has1995: boolean
  alreadyAligned: boolean
  onAligned: () => void
  onClose: () => void
}

// 12 outer zodiac stake points forming a circle around (260, 175)
const TWELVE_POINTS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 - 90) * (Math.PI / 180)
  return {
    idx: i + 1,
    x: 260 + Math.cos(angle) * 112,
    y: 175 + Math.sin(angle) * 112,
    label: ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][i],
  }
})

export const MapOverlayPuzzle: React.FC<MapOverlayPuzzleProps> = ({
  has1938,
  has1995,
  alreadyAligned,
  onAligned,
  onClose,
}) => {
  // Initial deliberate offset so the player aligns the 1995 OHP film over 1938 map
  const [offsetX, setOffsetX] = useState(alreadyAligned ? 0 : -48)
  const [offsetY, setOffsetY] = useState(alreadyAligned ? 0 : 28)
  const [angle, setAngle] = useState(alreadyAligned ? 0 : 24)
  const [opacity, setOpacity] = useState(0.72)

  const dist = Math.hypot(offsetX, offsetY)
  const angleErr = Math.min(Math.abs(angle % 360), 360 - Math.abs(angle % 360))
  const isLocked = alreadyAligned || (dist <= 12 && angleErr <= 6)

  const handleConfirm = () => {
    if (!has1938 || !has1995) {
      ep2Audio.playWrong()
      return
    }
    if (dist <= 14 && angleErr <= 8) {
      setOffsetX(0)
      setOffsetY(0)
      setAngle(0)
      ep2Audio.playSealSuccess()
      ep2Audio.playEarthTremor(0.55)
      onAligned()
    } else {
      ep2Audio.playWrong()
    }
  }

  return (
    <div className="ep2-modal-backdrop" onClick={onClose}>
      <div className="ep2-puzzle-card ep2-puzzle-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="ep2-puzzle-header">
          <div>
            <span className="ep2-kicker">임시 조사실 벽면 · 지도 중첩 대조</span>
            <h3>1938년 측량 원도 × 1995년 철거 투명지도</h3>
          </div>
          <button type="button" className="ep2-close-btn" onClick={onClose}>✕ 닫기</button>
        </div>

        {!has1938 || !has1995 ? (
          <div className="ep2-empty-lock">
            <div className="ep2-empty-icon">🗺</div>
            <p>두 장의 지도가 모두 있어야 겹쳐 볼 수 있습니다.</p>
            <div className="ep2-req-list">
              <span className={has1938 ? 'ok' : ''}>
                {has1938 ? '✓' : '○'} 1938 측량 원도 (폐 측량 막사)
              </span>
              <span className={has1995 ? 'ok' : ''}>
                {has1995 ? '✓' : '○'} 1995 철거 투명지도 (조사실 책상 서랍)
              </span>
            </div>
          </div>
        ) : (
          <>
            <div className="ep2-map-board">
              {/* Base 1938 Survey Map */}
              <svg viewBox="0 0 520 350" className="ep2-map-svg">
                <rect width="520" height="350" fill="#d9ceb4" />
                {/* Contour rings */}
                {[145, 112, 82, 52, 26].map((r, i) => (
                  <ellipse
                    key={r}
                    cx="260"
                    cy="175"
                    rx={r * 1.12}
                    ry={r * 0.94}
                    fill="none"
                    stroke="rgba(85, 68, 42, 0.35)"
                    strokeWidth={i === 1 ? 1.8 : 1}
                    strokeDasharray={i % 2 === 0 ? undefined : '4 3'}
                  />
                ))}
                {/* Grid lines */}
                {[80, 170, 260, 350, 440].map((gx) => (
                  <line key={gx} x1={gx} y1="0" x2={gx} y2="350" stroke="rgba(68,54,34,0.16)" />
                ))}
                {[70, 140, 210, 280].map((gy) => (
                  <line key={gy} x1="0" y1={gy} x2="520" y2={gy} stroke="rgba(68,54,34,0.16)" />
                ))}
                <text x="16" y="24" fill="#4b3b24" fontSize="11" fontFamily="serif" fontWeight="bold">
                  1938 · 月嶺山 測量原圖 (1:5,000)
                </text>
                {/* Target socket circles */}
                {TWELVE_POINTS.map((p) => (
                  <g key={p.idx}>
                    <circle cx={p.x} cy={p.y} r="7" fill="none" stroke="#3b2f1e" strokeWidth="1.5" strokeDasharray="2 2" />
                    <text
                      x={260 + (p.x - 260) * 1.2}
                      y={175 + (p.y - 175) * 1.2 + 4}
                      fill="#513c21"
                      fontSize="11"
                      textAnchor="middle"
                      fontFamily="serif"
                    >
                      {p.label}
                    </text>
                  </g>
                ))}
                {/* Faint center cross for 13th stake */}
                <circle cx="260" cy="175" r={isLocked ? 12 : 6} fill={isLocked ? 'rgba(200,30,24,0.28)' : 'none'} stroke={isLocked ? '#b91c1c' : '#57462d'} strokeWidth={isLocked ? 2.5 : 1} />
                <line x1="248" y1="175" x2="272" y2="175" stroke={isLocked ? '#dc2626' : '#6b5637'} strokeWidth={isLocked ? 2 : 1} />
                <line x1="260" y1="163" x2="260" y2="187" stroke={isLocked ? '#dc2626' : '#6b5637'} strokeWidth={isLocked ? 2 : 1} />
                {isLocked && (
                  <g>
                    <circle cx="260" cy="175" r="112" fill="none" stroke="#b91c1c" strokeWidth="1.6" strokeDasharray="5 4" />
                    <text x="260" y="156" fill="#991b1b" fontSize="13" fontWeight="bold" textAnchor="middle">
                      第十三 · 中心 壓釘
                    </text>
                    <text x="260" y="205" fill="#7f1d1d" fontSize="10" fontWeight="bold" textAnchor="middle">
                      해발 894m 직하 · 석실 입구 일치
                    </text>
                  </g>
                )}
              </svg>

              {/* Movable 1995 OHP Transparent Film */}
              <svg
                viewBox="0 0 520 350"
                className="ep2-map-svg ep2-map-ohp"
                style={{
                  opacity,
                  transform: `translate(${offsetX}px, ${offsetY}px) rotate(${angle}deg)`,
                }}
              >
                <rect x="8" y="8" width="504" height="334" fill="rgba(18, 42, 68, 0.14)" stroke="rgba(220,38,38,0.5)" strokeDasharray="6 4" strokeWidth="1.5" />
                {TWELVE_POINTS.map((p) => (
                  <g key={p.idx}>
                    <line x1="260" y1="175" x2={p.x} y2={p.y} stroke="rgba(220,38,38,0.32)" strokeWidth="1" />
                    <circle cx={p.x} cy={p.y} r="6.5" fill="rgba(220,38,38,0.85)" stroke="#fff" strokeWidth="1.2" />
                    <text x={p.x} y={p.y + 3} fontSize="8" fill="#fff" textAnchor="middle" fontWeight="bold">
                      {p.idx}
                    </text>
                  </g>
                ))}
                <text x="26" y="330" fill="#b91c1c" fontSize="11" fontWeight="bold" fontFamily="monospace">
                  1995.08.15 철거 필름 (12본)
                </text>
              </svg>
            </div>

            <div className="ep2-map-controls">
              <label>
                가로 이동 ({offsetX}px)
                <input
                  type="range"
                  min={-90}
                  max={90}
                  value={offsetX}
                  disabled={alreadyAligned}
                  onChange={(e) => {
                    ep2Audio.playDialTick()
                    setOffsetX(Number(e.target.value))
                  }}
                />
              </label>
              <label>
                세로 이동 ({offsetY}px)
                <input
                  type="range"
                  min={-70}
                  max={70}
                  value={offsetY}
                  disabled={alreadyAligned}
                  onChange={(e) => {
                    ep2Audio.playDialTick()
                    setOffsetY(Number(e.target.value))
                  }}
                />
              </label>
              <label>
                회전 각도 ({angle}°)
                <input
                  type="range"
                  min={-45}
                  max={45}
                  value={angle}
                  disabled={alreadyAligned}
                  onChange={(e) => {
                    ep2Audio.playDialTick()
                    setAngle(Number(e.target.value))
                  }}
                />
              </label>
              <label>
                필름 투명도 ({Math.round(opacity * 100)}%)
                <input
                  type="range"
                  min={0.25}
                  max={1}
                  step={0.05}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="ep2-puzzle-footer">
              <span className="ep2-align-status">
                {alreadyAligned
                  ? '✓ 12개 외곽 말뚝과 중심 13번째 좌표가 확정되었습니다.'
                  : dist <= 14 && angleErr <= 8
                    ? '● 12개 점이 원도의 홈과 맞물렸습니다! [정렬 확정]을 누르세요.'
                    : `오차: 거리 ${Math.round(dist)}px / 각도 ${Math.round(angleErr)}°`}
              </span>
              {!alreadyAligned && (
                <button type="button" className="ep2-primary-btn" onClick={handleConfirm}>
                  정렬 확정
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
