import React, { useState } from 'react'
import { ep2Audio } from '../ep2Audio'

interface UvScannerOverlayProps {
  mode: 'wall' | 'ledger'
  hasUvLamp: boolean
  alreadyDone: boolean
  boxKeyTaken: boolean
  onReveal: () => void
  onTakeBoxKey: () => void
  onClose: () => void
}

export const UvScannerOverlay: React.FC<UvScannerOverlayProps> = ({
  mode,
  hasUvLamp,
  alreadyDone,
  boxKeyTaken,
  onReveal,
  onTakeBoxKey,
  onClose,
}) => {
  const [lampOn, setLampOn] = useState(hasUvLamp)
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const [foundSpot, setFoundSpot] = useState(alreadyDone)

  const handleToggleLamp = () => {
    if (!hasUvLamp) {
      ep2Audio.playWrong()
      return
    }
    const next = !lampOn
    setLampOn(next)
    ep2Audio.playUvSwitch(next)
  }

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setPos({ x, y })

    if (!lampOn || foundSpot) return
    const dist = mode === 'wall' ? Math.hypot(x - 68, y - 62) : Math.hypot(x - 52, y - 56)
    if (dist < 18) {
      setFoundSpot(true)
      ep2Audio.playSealSuccess()
      onReveal()
    }
  }

  return (
    <div className="ep2-modal-backdrop" onClick={onClose}>
      <div className="ep2-puzzle-card ep2-puzzle-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="ep2-puzzle-header">
          <div>
            <span className="ep2-kicker">
              {mode === 'wall' ? '폐 측량 막사 · 좌측 석벽' : '1938년 기록철 · 자외선 감식'}
            </span>
            <h3>
              {mode === 'wall' ? '어두운 석벽 UV 탐색' : '사토 겐지 현장 기록철'}
            </h3>
          </div>
          <button type="button" className="ep2-close-btn" onClick={onClose}>✕ 닫기</button>
        </div>

        <div className="ep2-uv-toolbar">
          <button
            type="button"
            className={`ep2-tool-btn ${lampOn ? 'is-equipped' : ''}`}
            disabled={!hasUvLamp}
            onClick={handleToggleLamp}
          >
            🟣 UV 손전등 {hasUvLamp ? (lampOn ? 'ON' : 'OFF') : '(미보유 — 본체+건전지 결합 필요)'}
          </button>
          <span className="ep2-uv-note">
            {hasUvLamp
              ? '마우스를 움직여 어두운 표면을 비춰 숨겨진 자외선 흔적을 찾으세요.'
              : '현장 창고 캐비닛의 UV 손전등 본체와 조사실 서랍의 건전지를 결합하세요.'}
          </span>
        </div>

        <div
          className={`ep2-uv-stage ${mode === 'wall' ? 'ep2-uv-stage--wall' : 'ep2-uv-stage--ledger'}`}
          onPointerMove={handleMove}
        >
          {/* Normal visible base layer */}
          {mode === 'wall' ? (
            <div className="ep2-uv-base-wall">
              <div className="ep2-wall-cracks">
                {Array.from({ length: 18 }).map((_, i) => (
                  <span key={i} className="ep2-stone-block" />
                ))}
              </div>
              <div className="ep2-wall-normal-note">축축한 현무암·화강암 석벽. 맨눈으로는 희미한 긁힌 자국만 보인다.</div>
            </div>
          ) : (
            <div className="ep2-uv-base-ledger">
              <div className="ep2-ledger-page">
                <h4>昭和 13年 (1938) 月嶺山 臨時測量 日誌</h4>
                <p>11월 1일 — 북동 사면 삼각점 설치 측량 개시. 안개가 짙음.</p>
                <p>11월 2일 — 암반 발파 준비 완료. 작업반 인원 이상 무.</p>
                <p>11월 3일 — 오후 4시 발파 후 지반 이상 발생. 본래 계획된 공사 전면 중단.</p>
                <p>11월 4일 — 상부 지시로 철도 레일 규격 말뚝 13본 반입 및 매설 완료. 대외적으로는 「영구 측량점」으로 공표함.</p>
                <div className="ep2-ledger-stamp">臨時測量班長 · 佐藤</div>
              </div>
            </div>
          )}

          {/* Secret UV fluorescent layer masked by cursor spotlight */}
          <div
            className="ep2-uv-secret"
            style={{
              opacity: lampOn ? 1 : 0,
              clipPath: `circle(${lampOn ? '92px' : '0px'} at ${pos.x}% ${pos.y}%)`,
            }}
          >
            {mode === 'wall' ? (
              <div className="ep2-uv-wall-secret">
                <div className="ep2-uv-glyph-ring">封 · 壓 · 十三</div>
                <div className="ep2-uv-arrow" style={{ left: '68%', top: '62%' }}>
                  <span>▽ 느슨한 돌 틈</span>
                  <small>1938 유물함 열쇠 은닉</small>
                </div>
                <div className="ep2-uv-whisper" style={{ left: '22%', top: '34%' }}>
                  “돌 아래 숨김 — 군청 놈들에게 절대 넘기지 마라”
                </div>
              </div>
            ) : (
              <div className="ep2-uv-ledger-secret">
                <div className="ep2-uv-red-line" style={{ top: '24%' }}>
                  ※ 오영택의 기록에서 확인됨 — 끊는 못이 아니다. 누르는 못이다.
                </div>
                <div className="ep2-uv-red-line" style={{ top: '48%', fontSize: '18px' }}>
                  유물함 12지 3축 해제 순서: 【 子 · 午 · 亥 】
                </div>
                <div className="ep2-uv-red-line" style={{ top: '70%' }}>
                  13번째 중심 못을 뽑으면 1879년 석실이 열린다. 절대 손대지 말라.
                </div>
              </div>
            )}
          </div>

          {/* Visible purple beam glow */}
          {lampOn && (
            <div
              className="ep2-uv-beam"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
              }}
            />
          )}

          {/* Loose stone key pickup button after revealed */}
          {mode === 'wall' && foundSpot && !boxKeyTaken && (
            <button
              type="button"
              className="ep2-floating-pickup"
              style={{ left: '68%', top: '62%' }}
              onClick={() => {
                ep2Audio.playPickup()
                onTakeBoxKey()
              }}
            >
              🗝 1938 황동 유물함 열쇠 획득
            </button>
          )}
        </div>

        <div className="ep2-puzzle-footer">
          <span className="ep2-align-status">
            {foundSpot
              ? mode === 'wall'
                ? boxKeyTaken
                  ? '✓ 석벽의 숨은 표식과 [1938 황동 유물함 열쇠]를 모두 확보했습니다.'
                  : '● 빛나는 돌 틈을 찾았습니다! 열쇠를 회수하세요.'
                : '✓ 적색 UV 메모 판독 완료 — 해제 3축 【 子 · 午 · 亥 】 기록됨!'
              : '아직 숨겨진 자외선 흔적이 확인되지 않았습니다.'}
          </span>
        </div>
      </div>
    </div>
  )
}
