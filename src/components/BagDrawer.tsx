import React, { useState } from 'react'
import { BagIcon, CloseIcon } from './icons/EscapeIcons'

export interface BagItemEntry {
  id: string
  name: string
  image: string
  imageFilter?: string
  shortDesc: string
  equipped?: boolean
  badge?: string
}

interface BagDrawerProps {
  title?: string
  subtitle?: string
  items: BagItemEntry[]
  equippedName?: string | null
  onSelect: (id: string) => void
  onInspect?: (id: string) => void
  onClose: () => void
  extraAction?: {
    label: string
    onClick: () => void
  }
}

const BagCard: React.FC<{
  item: BagItemEntry
  onSelect: () => void
  onInspect?: () => void
}> = ({ item, onSelect, onInspect }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false })

  return (
    <div
      className={`bag-slot-card ${item.equipped ? 'is-equipped' : ''}`}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const px = (e.clientX - rect.left) / Math.max(1, rect.width)
        const py = (e.clientY - rect.top) / Math.max(1, rect.height)
        setTilt({ rx: (0.5 - py) * 12, ry: (px - 0.5) * 12, gx: px * 100, gy: py * 100, hovering: true })
      }}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false })}
      style={{
        transform: tilt.hovering
          ? `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-3px)`
          : undefined,
      }}
    >
      <button type="button" className="bag-slot-main" onClick={onSelect}>
        <div className="bag-slot-art">
          <img
            src={item.image}
            alt={item.name}
            className="bag-slot-photo"
            style={item.imageFilter ? { filter: item.imageFilter } : undefined}
            draggable={false}
          />
          <div
            className="bag-slot-sheen"
            style={{
              opacity: tilt.hovering ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,244,210,0.28) 0%, transparent 62%)`,
            }}
          />
          {item.equipped && <span className="bag-eq-tag">장착됨</span>}
          {item.badge && !item.equipped && <span className="bag-badge-tag">{item.badge}</span>}
        </div>
        <div className="bag-slot-info">
          <strong>{item.name}</strong>
          <small>{item.shortDesc}</small>
        </div>
      </button>
      {onInspect && (
        <button type="button" className="bag-slot-inspect" onClick={onInspect}>
          상세 조사 (3D)
        </button>
      )}
    </div>
  )
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  title = '가방 (소지품)',
  subtitle = '아이템을 눌러 장착하거나 다른 아이템과 조합하세요.',
  items,
  equippedName,
  onSelect,
  onInspect,
  onClose,
  extraAction,
}) => {
  return (
    <div className="bag-modal-backdrop" onClick={onClose}>
      <div className="bag-drawer-card" onClick={(e) => e.stopPropagation()}>
        <div className="bag-header">
          <div>
            <div className="bag-kicker">INVENTORY · {items.length}점 보관 중</div>
            <h3 className="bag-title-row">
              <BagIcon size={18} /> {title}
            </h3>
            <p className="bag-sub">
              {equippedName ? `현재 손에 든 도구: [${equippedName}]` : subtitle}
            </p>
          </div>
          <div className="bag-head-actions">
            {extraAction && (
              <button type="button" className="bag-extra-btn" onClick={extraAction.onClick}>
                {extraAction.label}
              </button>
            )}
            <button type="button" className="bag-close-btn" onClick={onClose} aria-label="닫기">
              <CloseIcon size={14} /> 닫기
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="bag-empty">
            <BagIcon size={38} />
            <p>가방이 비어 있습니다. 방 안의 사물을 클릭해 조사해 보세요.</p>
          </div>
        ) : (
          <div className="bag-grid">
            {items.map((item) => (
              <BagCard
                key={item.id}
                item={item}
                onSelect={() => onSelect(item.id)}
                onInspect={onInspect ? () => onInspect(item.id) : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
