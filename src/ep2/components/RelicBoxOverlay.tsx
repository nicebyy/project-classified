import React, { useState } from 'react'
import { ep2Audio } from '../ep2Audio'

interface RelicBoxOverlayProps {
  tapeRipped: boolean
  claspsOpen: boolean
  zodiacUnlocked: boolean
  boxOpened: boolean
  hasBoxKey: boolean
  hasEquippedKey: boolean
  onRipTape: () => void
  onOpenClasps: () => void
  onUnlockZodiac: () => void
  onOpenBox: () => void
  onNotice: (msg: string) => void
  onClose: () => void
}

const ZODIAC = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
// Answer from 1938 UV ledger + 1995 seismic spikes: 子 (0), 午 (6), 亥 (11)
const TARGET = [0, 6, 11]

export const RelicBoxOverlay: React.FC<RelicBoxOverlayProps> = ({
  tapeRipped,
  claspsOpen,
  zodiacUnlocked,
  boxOpened,
  hasBoxKey,
  hasEquippedKey,
  onRipTape,
  onOpenClasps,
  onUnlockZodiac,
  onOpenBox,
  onNotice,
  onClose,
}) => {
  const [leftClasp, setLeftClasp] = useState(claspsOpen)
  const [rightClasp, setRightClasp] = useState(claspsOpen)
  const [rings, setRings] = useState<[number, number, number]>(
    zodiacUnlocked ? [0, 6, 11] : [2, 9, 4]
  )

  const handleTapeClick = () => {
    if (tapeRipped) return
    ep2Audio.playTapeRip()
    onRipTape()
    onNotice('붉은 봉인 테이프를 뜯어냈습니다. 양쪽 황동 걸쇠를 풀어보세요.')
  }

  const toggleClasp = (side: 'left' | 'right') => {
    if (!tapeRipped) {
      ep2Audio.playWrong()
      onNotice('먼저 붉은 봉인 테이프를 뜯어야 합니다.')
      return
    }
    if (claspsOpen) return
    ep2Audio.playKeyUnlock()
    const nextL = side === 'left' ? true : leftClasp
    const nextR = side === 'right' ? true : rightClasp
    setLeftClasp(nextL)
    setRightClasp(nextR)
    if (nextL && nextR) {
      onOpenClasps()
      onNotice('양쪽 걸쇠가 열렸습니다. 이제 12지 3단 방위 다이얼을 맞추세요.')
    }
  }

  const spinRing = (idx: 0 | 1 | 2, delta: number) => {
    if (!claspsOpen) {
      ep2Audio.playWrong()
      onNotice('양쪽 걸쇠를 먼저 풀어야 다이얼이 돌아갑니다.')
      return
    }
    if (zodiacUnlocked) return
    ep2Audio.playDialTick()
    setRings((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number]
      next[idx] = (next[idx] + delta + 12) % 12
      return next
    })
  }

  const checkZodiac = () => {
    if (rings[0] === TARGET[0] && rings[1] === TARGET[1] && rings[2] === TARGET[2]) {
      ep2Audio.playSealSuccess()
      onUnlockZodiac()
      onNotice('묵직한 쇠 빗장이 풀렸습니다! 이제 중앙 열쇠구멍에 [1938 황동 유물함 열쇠]를 사용하세요.')
    } else {
      ep2Audio.playWrong()
      onNotice('맞지 않습니다. 지진파 그래프와 1938 기록철(UV)의 3개 방위를 대조해 보세요.')
    }
  }

  const handleKeyhole = () => {
    if (boxOpened) return
    if (!zodiacUnlocked) {
      ep2Audio.playWrong()
      onNotice('다이얼 잠금장치가 먼저 풀려야 열쇠가 들어갑니다.')
      return
    }
    if (!hasBoxKey) {
      ep2Audio.playWrong()
      onNotice('[1938 황동 유물함 열쇠]가 없습니다. 폐 측량 막사의 석벽을 UV 등으로 비춰 찾아보세요.')
      return
    }
    ep2Audio.playKeyUnlock()
    ep2Audio.playBoxOpen()
    ep2Audio.playEarthTremor(0.6)
    onOpenBox()
    onNotice(
      hasEquippedKey
        ? '열쇠를 돌리자 유물함이 열렸습니다!'
        : '인벤토리의 [1938 황동 유물함 열쇠]가 맞물려 유물함이 열렸습니다!'
    )
  }

  return (
    <div className="ep2-modal-backdrop" onClick={onClose}>
      <div className="ep2-puzzle-card ep2-puzzle-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="ep2-puzzle-header">
          <div>
            <span className="ep2-kicker">현장 창고 · 물리 봉인 해제</span>
            <h3>1995년 압수 · 밀폐 양철 유물함</h3>
          </div>
          <button type="button" className="ep2-close-btn" onClick={onClose}>✕ 닫기</button>
        </div>

        <div className="ep2-stage-pills">
          <span className={tapeRipped ? 'is-done' : 'is-active'}>1. 봉인 테이프 {tapeRipped ? '✓' : ''}</span>
          <span className={claspsOpen ? 'is-done' : tapeRipped ? 'is-active' : ''}>2. 황동 걸쇠 {claspsOpen ? '✓' : ''}</span>
          <span className={zodiacUnlocked ? 'is-done' : claspsOpen ? 'is-active' : ''}>3. 12지 다이얼 {zodiacUnlocked ? '✓' : ''}</span>
          <span className={boxOpened ? 'is-done' : zodiacUnlocked ? 'is-active' : ''}>4. 유물함 열쇠 {boxOpened ? '✓' : ''}</span>
        </div>

        <div className="ep2-box-stage">
          <img src="./images/ep2/relic_box.jpg" alt="밀폐 유물함" className="ep2-box-bg" draggable={false} />

          {/* Red Seal Tape */}
          {!tapeRipped && (
            <button type="button" className="ep2-red-tape" onClick={handleTapeClick}>
              月嶺郡 封印 · 1995-08-16 (클릭해 뜯기)
            </button>
          )}

          {/* Left & Right Brass Clasps */}
          <button
            type="button"
            className={`ep2-clasp-btn ep2-clasp-btn--left ${leftClasp ? 'is-open' : ''}`}
            onClick={() => toggleClasp('left')}
            title="왼쪽 황동 걸쇠"
          >
            {leftClasp ? '열림 ✓' : '걸쇠 풀기'}
          </button>
          <button
            type="button"
            className={`ep2-clasp-btn ep2-clasp-btn--right ${rightClasp ? 'is-open' : ''}`}
            onClick={() => toggleClasp('right')}
            title="오른쪽 황동 걸쇠"
          >
            {rightClasp ? '열림 ✓' : '걸쇠 풀기'}
          </button>

          {/* Center Brass Keyhole */}
          <button
            type="button"
            className={`ep2-keyhole-btn ${zodiacUnlocked ? 'is-ready' : ''} ${boxOpened ? 'is-open' : ''}`}
            onClick={handleKeyhole}
          >
            {boxOpened ? '개방됨 ✓' : zodiacUnlocked ? '🗝 열쇠 돌리기' : '잠김'}
          </button>

          {/* Opened box contents overlay */}
          {boxOpened && (
            <div className="ep2-box-contents">
              <h4>✓ 밀폐 유물함 개방 완료</h4>
              <p>이중 바닥에서 1938년 오영택·사토 겐지가 숨겨 둔 봉인 문서 두 점이 나왔다.</p>
              <div className="ep2-loot-chips">
                <span>📐 13번째 말뚝 설계도 (획득)</span>
                <span>🧧 붉은 봉인 부적 조각 (획득)</span>
              </div>
              <p className="ep2-box-sub">
                ※ 이제 폐 측량 막사 바닥의 <b>화강암 해치</b>가 열릴 준비가 되었습니다.
              </p>
            </div>
          )}
        </div>

        {/* 12-Zodiac 3-Ring Lock Controls */}
        {!boxOpened && (
          <div className={`ep2-zodiac-panel ${claspsOpen ? '' : 'is-dim'}`}>
            <div className="ep2-zodiac-title">
              12지 3축 회전 다이얼 {zodiacUnlocked ? '— 해제 완료 ✓' : ''}
            </div>
            <div className="ep2-zodiac-rings">
              {([0, 1, 2] as const).map((idx) => (
                <div key={idx} className="ep2-ring-slot">
                  <small>{idx + 1}축</small>
                  <div className="ep2-ring-ctrl">
                    <button type="button" disabled={!claspsOpen || zodiacUnlocked} onClick={() => spinRing(idx, -1)}>◀</button>
                    <span className={zodiacUnlocked ? 'is-unlocked' : ''}>{ZODIAC[rings[idx]]}</span>
                    <button type="button" disabled={!claspsOpen || zodiacUnlocked} onClick={() => spinRing(idx, 1)}>▶</button>
                  </div>
                </div>
              ))}
              {!zodiacUnlocked && (
                <button
                  type="button"
                  className="ep2-primary-btn"
                  disabled={!claspsOpen}
                  onClick={checkZodiac}
                >
                  다이얼 맞춤 확인
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
