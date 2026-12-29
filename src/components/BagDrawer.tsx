import React from 'react'

export interface BagItemEntry {
  id: string
  name: string
  icon: string
  shortDesc: string
  equipped?: boolean
  combinable?: boolean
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
            <h3>🎒 {title}</h3>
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
            <button type="button" className="bag-close-btn" onClick={onClose}>✕ 닫기</button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="bag-empty">
            <span>🎒</span>
            <p>가방이 비어 있습니다. 방 안의 사물을 클릭해 조사해 보세요.</p>
          </div>
        ) : (
          <div className="bag-grid">
            {items.map((item) => (
              <div
                key={item.id}
                className={`bag-slot-card ${item.equipped ? 'is-equipped' : ''}`}
              >
                <button
                  type="button"
                  className="bag-slot-main"
                  onClick={() => onSelect(item.id)}
                >
                  <div className="bag-slot-art">
                    <span className="bag-slot-icon">{item.icon}</span>
                    {item.equipped && <span className="bag-eq-tag">장착됨</span>}
                    {item.badge && !item.equipped && (
                      <span className="bag-badge-tag">{item.badge}</span>
                    )}
                  </div>
                  <div className="bag-slot-info">
                    <strong>{item.name}</strong>
                    <small>{item.shortDesc}</small>
                  </div>
                </button>
                {onInspect && (
                  <button
                    type="button"
                    className="bag-slot-inspect"
                    onClick={() => onInspect(item.id)}
                  >
                    상세 보기
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
