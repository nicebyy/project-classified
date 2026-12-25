import React, { useEffect } from 'react'

interface ImageLightboxProps {
  src: string
  title: string
  caption?: string
  source?: string
  onClose: () => void
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  src,
  title,
  caption,
  source,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onClose])

  return (
    <div className="lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lightbox-window win98-window" onClick={(e) => e.stopPropagation()}>
        <div className="win98-titlebar">
          <div className="win98-titlebar-text">🔍 증거 사진 확대 — {title}</div>
          <div className="win98-titlebar-controls">
            <button type="button" className="win98-btn win98-ctrl win98-ctrl-close" onClick={onClose} title="닫기">
              ×
            </button>
          </div>
        </div>
        <div className="lightbox-body">
          <div className="lightbox-img-wrap">
            <img src={src} alt={title} className="lightbox-img" />
          </div>
          {(caption || source) && (
            <div className="lightbox-meta">
              {caption && <p className="lightbox-caption">{caption}</p>}
              {source && <div className="lightbox-source">출처: {source}</div>}
            </div>
          )}
          <div className="lightbox-actions">
            <button type="button" className="win98-btn win98-btn-primary" onClick={onClose}>
              닫기 (ESC)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
