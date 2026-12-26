import React from 'react'
import type { CrtIntensity, DisplayMode, GameSettings, TextScale } from '../types'
import { retroAudio } from '../utils/audio'

interface OptionsModalProps {
  settings: GameSettings
  onChange: (next: Partial<GameSettings>) => void
  onClose: () => void
  onApplyWindowSize: (w: number, h: number) => void
  onApplyDisplayMode: (mode: DisplayMode) => void
}

const SIZE_PRESETS: { label: string; w: number; h: number }[] = [
  { label: '1280 × 820 (기본)', w: 1280, h: 820 },
  { label: '1440 × 900', w: 1440, h: 900 },
  { label: '1600 × 900 (와이드)', w: 1600, h: 900 },
]

export const OptionsModal: React.FC<OptionsModalProps> = ({
  settings,
  onChange,
  onClose,
  onApplyWindowSize,
  onApplyDisplayMode,
}) => {
  const isElectron = Boolean(window.electronAPI?.isElectron)

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="win98-window modal-window" onMouseDown={(e) => e.stopPropagation()}>
        <div className="win98-titlebar is-active">
          <div className="win98-titlebar-left">
            <span className="win98-title-icon">⚙</span>
            <span className="win98-title-text">환경 설정 (옵션)</span>
          </div>
          <div className="win98-title-buttons">
            <button type="button" className="win98-ctrl-btn" onClick={onClose} title="닫기">
              ×
            </button>
          </div>
        </div>

        <div className="modal-body">
          {/* Audio */}
          <fieldset className="opt-group">
            <legend>🔊 사운드</legend>
            <div className="opt-row">
              <label className="opt-label">
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => onChange({ muted: e.target.checked })}
                />{' '}
                전체 음소거
              </label>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => retroAudio.playIeTick()}
                  disabled={settings.muted || settings.masterVolume === 0}
                >
                  IE 틱
                </button>
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => retroAudio.playNewMail()}
                  disabled={settings.muted || settings.masterVolume === 0}
                >
                  알림
                </button>
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => retroAudio.playError()}
                  disabled={settings.muted || settings.masterVolume === 0}
                >
                  오류
                </button>
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => retroAudio.playStartup()}
                  disabled={settings.muted || settings.masterVolume === 0}
                >
                  부팅
                </button>
                <button
                  type="button"
                  className="win98-btn"
                  onClick={() => retroAudio.playChime4(0.085)}
                  disabled={settings.muted || settings.masterVolume === 0}
                >
                  ♪ 차임벨
                </button>
              </div>
            </div>
            <div className="opt-row">
              <span className="opt-label">마스터 볼륨</span>
              <div className="opt-slider-wrap">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={settings.masterVolume}
                  onChange={(e) => onChange({ masterVolume: Number(e.target.value), muted: false })}
                />
                <span className="opt-val">{settings.muted ? '음소거' : `${settings.masterVolume}%`}</span>
              </div>
            </div>
          </fieldset>

          {/* Display */}
          <fieldset className="opt-group">
            <legend>🖥 화면 모드</legend>
            <div className="opt-row">
              <span className="opt-label">표시 방식</span>
              <div className="opt-btn-group">
                <button
                  type="button"
                  className={`win98-btn ${settings.displayMode === 'windowed' ? 'is-pressed' : ''}`}
                  onClick={() => {
                    retroAudio.playClick()
                    onApplyDisplayMode('windowed')
                  }}
                >
                  창 모드
                </button>
                <button
                  type="button"
                  className={`win98-btn ${settings.displayMode === 'fullscreen' ? 'is-pressed' : ''}`}
                  onClick={() => {
                    retroAudio.playClick()
                    onApplyDisplayMode('fullscreen')
                  }}
                >
                  전체화면
                </button>
              </div>
            </div>
            <div className="opt-row">
              <span className="opt-label">창 해상도 {isElectron ? '' : '(데스크탑 앱 전용)'}</span>
              <div className="opt-btn-group">
                {SIZE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    disabled={!isElectron}
                    className={`win98-btn ${settings.windowWidth === p.w && settings.windowHeight === p.h && settings.displayMode === 'windowed' ? 'is-pressed' : ''}`}
                    onClick={() => {
                      retroAudio.playClick()
                      onApplyWindowSize(p.w, p.h)
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </fieldset>

          {/* Visual */}
          <fieldset className="opt-group">
            <legend>📺 그래픽 · 가독성</legend>
            <div className="opt-row">
              <label className="opt-label">
                <input
                  type="checkbox"
                  checked={settings.crtEnabled}
                  onChange={(e) => {
                    retroAudio.playClick()
                    onChange({ crtEnabled: e.target.checked })
                  }}
                />{' '}
                CRT 주사선 효과 켜기
              </label>
              <div className="opt-btn-group">
                {(['low', 'mid', 'high'] as CrtIntensity[]).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    disabled={!settings.crtEnabled}
                    className={`win98-btn ${settings.crtIntensity === lv ? 'is-pressed' : ''}`}
                    onClick={() => onChange({ crtIntensity: lv })}
                  >
                    {lv === 'low' ? '은은함' : lv === 'mid' ? '보통' : '강함'}
                  </button>
                ))}
              </div>
            </div>
            <div className="opt-row">
              <span className="opt-label">문서 글자 크기</span>
              <div className="opt-btn-group">
                {(['normal', 'large'] as TextScale[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    className={`win98-btn ${settings.textScale === sc ? 'is-pressed' : ''}`}
                    onClick={() => {
                      retroAudio.playClick()
                      onChange({ textScale: sc })
                    }}
                  >
                    {sc === 'normal' ? '보통 (13px)' : '크게 (15px)'}
                  </button>
                ))}
              </div>
            </div>
          </fieldset>

          <div className="modal-footer">
            <span className="muted-note">설정은 자동 저장됩니다.</span>
            <button type="button" className="win98-btn win98-btn-primary" onClick={() => { retroAudio.playClick(); onClose() }}>
              확인 / 닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
