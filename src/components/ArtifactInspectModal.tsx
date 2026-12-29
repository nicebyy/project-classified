import React, { useRef, useState } from 'react'
import { CloseIcon } from './icons/EscapeIcons'

interface ArtifactInspectModalProps {
  title: string
  image: string
  imageFilter?: string
  body: string
  detail?: string
  primaryAction?: {
    label: string
    onClick: () => void
  }
  onClose: () => void
}

export const ArtifactInspectModal: React.FC<ArtifactInspectModalProps> = ({
  title,
  image,
  imageFilter,
  body,
  detail,
  primaryAction,
  onClose,
}) => {
  const frameRef = useRef<HTMLDivElement | null>(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = frameRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / Math.max(1, rect.width)
    const py = (e.clientY - rect.top) / Math.max(1, rect.height)
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
    })
  }

  return (
    <div className="ep2-modal-backdrop" onClick={onClose}>
      <div className="artifact-inspect-modal" onClick={(e) => e.stopPropagation()}>
        <div className="artifact-modal-head">
          <div>
            <span className="bag-kicker">ARTIFACT EXAMINATION · 3D VIEW</span>
            <h3>{title}</h3>
          </div>
          <button type="button" className="bag-close-btn" onClick={onClose} aria-label="닫기">
            <CloseIcon size={14} /> 닫기
          </button>
        </div>

        <div
          ref={frameRef}
          className="artifact-stage-3d"
          onPointerMove={handleMove}
          onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })}
        >
          <div
            className="artifact-card-3d"
            style={{
              transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.02)`,
            }}
          >
            <img
              src={image}
              alt={title}
              className="artifact-photo"
              style={imageFilter ? { filter: imageFilter } : undefined}
              draggable={false}
            />
            <div
              className="artifact-sheen"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,244,214,0.22) 0%, transparent 56%)`,
              }}
            />
          </div>
        </div>

        <div className="artifact-desc-box">
          <p>{body}</p>
          {detail && <div className="artifact-detail-tag">{detail}</div>}
        </div>

        <div className="artifact-actions">
          {primaryAction && (
            <button type="button" className="ep2-primary-btn" onClick={primaryAction.onClick}>
              {primaryAction.label}
            </button>
          )}
          <button type="button" className="win98-btn" onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  )
}
