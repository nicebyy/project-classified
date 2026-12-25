import React, { useRef } from 'react'
import type { WindowState } from '../types'

interface WindowFrameProps {
  win: WindowState
  isActive: boolean
  icon: string
  minW?: number
  minH?: number
  onFocus: () => void
  onClose: () => void
  onMinimize: () => void
  onToggleMaximize: () => void
  onMove: (x: number, y: number) => void
  onResize: (x: number, y: number, w: number, h: number) => void
  children: React.ReactNode
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const RESIZE_DIRS: ResizeDir[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

export const WindowFrame: React.FC<WindowFrameProps> = ({
  win,
  isActive,
  icon,
  minW = 360,
  minH = 260,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  onResize,
  children,
}) => {
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)
  const resizeRef = useRef<{
    dir: ResizeDir
    startX: number
    startY: number
    origX: number
    origY: number
    origW: number
    origH: number
  } | null>(null)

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
      const nx = Math.max(-180, Math.min(window.innerWidth - 120, dragRef.current.origX + (ev.clientX - dragRef.current.startX)))
      const ny = Math.max(0, Math.min(window.innerHeight - 68, dragRef.current.origY + (ev.clientY - dragRef.current.startY)))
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

  const handleResizeMouseDown = (dir: ResizeDir, e: React.MouseEvent<HTMLDivElement>) => {
    if (win.isMaximized) return
    e.preventDefault()
    e.stopPropagation()
    onFocus()

    const maxBottom = window.innerHeight - 36
    const maxRight = window.innerWidth

    resizeRef.current = {
      dir,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.w,
      origH: win.h,
    }

    const handleMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return
      const r = resizeRef.current
      const dx = ev.clientX - r.startX
      const dy = ev.clientY - r.startY

      let nx = r.origX
      let ny = r.origY
      let nw = r.origW
      let nh = r.origH

      if (r.dir.includes('e')) {
        nw = Math.max(minW, Math.min(maxRight - r.origX, r.origW + dx))
      }
      if (r.dir.includes('s')) {
        nh = Math.max(minH, Math.min(maxBottom - r.origY, r.origH + dy))
      }
      if (r.dir.includes('w')) {
        const clampedDx = Math.max(-r.origX, Math.min(r.origW - minW, dx))
        nx = r.origX + clampedDx
        nw = r.origW - clampedDx
      }
      if (r.dir.includes('n')) {
        const clampedDy = Math.max(-r.origY, Math.min(r.origH - minH, dy))
        ny = r.origY + clampedDy
        nh = r.origH - clampedDy
      }

      onResize(nx, ny, nw, nh)
    }

    const handleUp = () => {
      resizeRef.current = null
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
        width: Math.max(minW, Math.min(win.w, window.innerWidth - 16)),
        height: Math.max(minH, Math.min(win.h, window.innerHeight - 52)),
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

      {!win.isMaximized && (
        <>
          {RESIZE_DIRS.map((dir) => (
            <div
              key={dir}
              className={`win98-resize-handle win98-resize-handle--${dir}`}
              onMouseDown={(e) => handleResizeMouseDown(dir, e)}
            />
          ))}
          <div className="win98-resize-grip" aria-hidden="true" />
        </>
      )}
    </div>
  )
}
