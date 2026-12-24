import React, { useRef } from 'react'
import type { WindowState } from '../types'

interface WindowFrameProps {
  win: WindowState
  isActive: boolean
  icon: string
  onFocus: () => void
  onClose: () => void
  onMinimize: () => void
  onToggleMaximize: () => void
  onMove: (x: number, y: number) => void
  children: React.ReactNode
}

export const WindowFrame: React.FC<WindowFrameProps> = ({
  win,
  isActive,
  icon,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  children,
}) => {
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)

  if (!win.isOpen || win.isMinimized) return null

  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (win.isMaximized) return
    if ((e.target as HTMLElement).closest('button')) return
    onFocus()
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    }

    const handleMove = (ev: MouseEvent) => {
      if (!dragRef.current) return
      const nx = Math.max(-120, Math.min(window.innerWidth - 160, dragRef.current.origX + (ev.clientX - dragRef.current.startX)))
      const ny = Math.max(0, Math.min(window.innerHeight - 90, dragRef.current.origY + (ev.clientY - dragRef.current.startY)))
      onMove(nx, ny)
    }

    const handleUp = () => {
      dragRef.current = null
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
  }

  const style: React.CSSProperties = win.isMaximized
    ? {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 36,
        width: 'auto',
        height: 'auto',
        zIndex: win.zIndex,
      }
    : {
        position: 'fixed',
        top: win.y,
        left: win.x,
        width: Math.min(win.w, window.innerWidth - 16),
        height: Math.min(win.h, window.innerHeight - 54),
        zIndex: win.zIndex,
      }

  return (
    <div
      className={`win98-window ${isActive ? 'is-active' : 'is-inactive'}`}
      style={style}
      onMouseDown={onFocus}
    >
      <div
        className={`win98-titlebar ${isActive ? 'is-active' : ''}`}
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={onToggleMaximize}
      >
        <div className="win98-titlebar-left">
          <span className="win98-title-icon">{icon}</span>
          <span className="win98-title-text">{win.title}</span>
        </div>
        <div className="win98-title-buttons">
          <button type="button" className="win98-ctrl-btn" onClick={onMinimize} title="최소화">
            _
          </button>
          <button type="button" className="win98-ctrl-btn" onClick={onToggleMaximize} title={win.isMaximized ? '이전 크기로' : '최대화'}>
            {win.isMaximized ? '❐' : '□'}
          </button>
          <button type="button" className="win98-ctrl-btn win98-ctrl-close" onClick={onClose} title="닫기">
            ×
          </button>
        </div>
      </div>
      <div className="win98-window-body">{children}</div>
    </div>
  )
}
