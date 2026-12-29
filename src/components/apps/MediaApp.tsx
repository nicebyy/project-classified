import React, { useState } from 'react'
import {
  BROADCAST_LOGS,
  decodeMagnoliaCode,
  MORSE_SAMPLES,
  MORSE_TABLE,
  PHOTO_RECORDS,
  TARGET_POINT,
  TRIANGULATION_POSTS,
} from '../../data/radioAndMap'
import { retroAudio } from '../../utils/audio'
import { ImageLightbox } from '../ImageLightbox'

interface MediaAppProps {
  collectedClues: string[]
  currentChapter?: number
  focusTab?: string | null
  decodedMorse?: string[]
  triangulatedSaved?: boolean
  onTabChange?: (tab: string) => void
  onCollectClue: (id: string) => void
  onDecodeMorse?: (sampleId: string) => void
  onTriangulated?: () => void
}

type Tab = 'logs' | 'morse' | 'map' | 'photos'

export const MediaApp: React.FC<MediaAppProps> = ({
  currentChapter = 6,
  focusTab,
  decodedMorse = [],
  triangulatedSaved = false,
  onTabChange,
  onCollectClue,
  onDecodeMorse,
  onTriangulated,
}) => {
  const [tab, setTab] = useState<Tab>('logs')
  const effectiveTab: Tab =
    focusTab && ['logs', 'morse', 'map', 'photos'].includes(focusTab) ? (focusTab as Tab) : tab
  const [codeInput, setCodeInput] = useState('0218')
  const [decodeResult, setDecodeResult] = useState(() => decodeMagnoliaCode('0218'))
  const [playingMorseId, setPlayingMorseId] = useState<string | null>(null)
  const [revealedMorse, setRevealedMorse] = useState<string[]>(decodedMorse)
  const [activePosts, setActivePosts] = useState<string[]>(
    triangulatedSaved ? TRIANGULATION_POSTS.map((p) => p.id) : []
  )
  const [selectedFloor, setSelectedFloor] = useState<'B1' | 'B2' | 'B3'>('B2')
  const [selectedPhotoId, setSelectedPhotoId] = useState(PHOTO_RECORDS[0].id)
  const [sketchZoom, setSketchZoom] = useState(false)

  const ch4Unlocked = currentChapter >= 4
  const mergedRevealedMorse = Array.from(new Set([...revealedMorse, ...decodedMorse]))

  const selectTab = (t: Tab) => {
    retroAudio.playClick()
    setTab(t)
    onTabChange?.(t)
  }

  const handleDecode = (val: string) => {
    setCodeInput(val)
    setDecodeResult(decodeMagnoliaCode(val))
    retroAudio.playClick()
  }

  const togglePost = (id: string) => {
    retroAudio.playClick()
    setActivePosts((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      if (next.length === 3) {
        retroAudio.playSuccess()
        onCollectClue('coord_e7')
        onCollectClue('vent_shaft')
        onTriangulated?.()
      }
      return next
    })
  }

  const playSample = (id: string, morse: string, wpm: number, freqHz: number) => {
    if (playingMorseId === id) {
      retroAudio.stopAll()
      setPlayingMorseId(null)
      return
    }
    setPlayingMorseId(id)
    retroAudio.playMorse(morse, wpm, freqHz, () => setPlayingMorseId(null))
  }

  const selectedPhoto = PHOTO_RECORDS.find((p) => p.id === selectedPhotoId) || PHOTO_RECORDS[0]
  const triangulated = activePosts.length === 3

  return (
    <div className="media-app">
      <div className="media-tabs">
        <button type="button" className={`media-tab ${effectiveTab === 'logs' ? 'is-active' : ''}`} onClick={() => selectTab('logs')}>
          📻 난수 해독기 (4자리 코드)
        </button>
        <button type="button" className={`media-tab ${effectiveTab === 'morse' ? 'is-active' : ''}`} onClick={() => selectTab('morse')}>
          {ch4Unlocked ? '··— CW 모스 분석기' : '🔒 CW 모스 분석기 (4장)'}
        </button>
        <button type="button" className={`media-tab ${effectiveTab === 'map' ? 'is-active' : ''}`} onClick={() => selectTab('map')}>
          {ch4Unlocked ? '🗺 삼각측량 지도 (3곳 방향)' : '🔒 삼각측량 지도 (4장)'}
        </button>
        <button type="button" className={`media-tab ${effectiveTab === 'photos' ? 'is-active' : ''}`} onClick={() => selectTab('photos')}>
          {ch4Unlocked ? `📷 현장 사진 (${PHOTO_RECORDS.length})` : '🔒 현장 사진 (4장)'}
        </button>
      </div>

      <div className="media-body">
        {effectiveTab !== 'logs' && !ch4Unlocked && (
          <div className="lock-panel">
            <div className="lock-icon">🔒</div>
            <h3>제4장 자료 — 아직 열리지 않았습니다</h3>
            <p className="lock-hint">
              [조사 보고서] <strong>제3장</strong>까지 완료하면 CW 모스 분석기, 삼각측량 지도, 현장 사진 {PHOTO_RECORDS.length}장이 순서대로 공개됩니다.
            </p>
            <button type="button" className="win98-btn win98-btn-primary" onClick={() => selectTab('logs')}>
              난수 해독기로 돌아가기
            </button>
          </div>
        )}

        {effectiveTab === 'logs' && (
          <div className="logs-pane">
            <div className="decoder-box">
              <div className="decoder-title">난수 해독기 — 4자리 상태 코드 (지하 자동 수치)</div>
              <div className="decoder-row">
                <input
                  type="text"
                  maxLength={4}
                  className="win98-input decoder-input"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="4자리 숫자"
                />
                <button type="button" className="win98-btn win98-btn-primary" onClick={() => handleDecode(codeInput)}>
                  해독
                </button>
                <button type="button" className="win98-btn" onClick={() => { retroAudio.playChime4(); onCollectClue('code_4note') }}>
                  ♪ 4음 차임벨 듣기
                </button>
              </div>
              <div className="decoder-result">{decodeResult.summary}</div>
            </div>

            <div className="log-table-wrap">
              <table className="rt-table log-table">
                <thead>
                  <tr>
                    <th>일</th>
                    <th>일자</th>
                    <th>층/물높이</th>
                    <th>산소/기름</th>
                    <th>배터리/상태</th>
                    <th>일차/인원</th>
                    <th>기록 메모</th>
                  </tr>
                </thead>
                <tbody>
                  {BROADCAST_LOGS.filter((l) =>
                    currentChapter <= 2 ? l.day <= 7 : currentChapter === 3 ? l.day <= 15 : true
                  ).map((l) => (
                    <tr key={l.day} className={l.anomaly ? 'is-anomaly' : ''}>
                      <td>{String(l.day).padStart(2, '0')}</td>
                      <td>
                        <button
                          type="button"
                          className="log-date-btn"
                          onClick={() => {
                            if (l.date === '1992-07-15') onCollectClue('date_0715')
                            if (l.date === '1992-07-22') onCollectClue('date_0722')
                            if (l.date === '1992-07-29') onCollectClue('date_0729')
                            if (l.date === '1992-07-31') { onCollectClue('date_0731'); onCollectClue('code_sensor_03') }
                            if (l.date === '1992-08-02') { onCollectClue('date_0802'); onCollectClue('evt_y2k_rollover') }
                            handleDecode(l.code4)
                          }}
                        >
                          {l.date}
                        </button>
                      </td>
                      <td><button type="button" className="code-chip" onClick={() => handleDecode(l.code1)}>{l.code1}</button></td>
                      <td><button type="button" className="code-chip" onClick={() => handleDecode(l.code2)}>{l.code2}</button></td>
                      <td><button type="button" className="code-chip" onClick={() => handleDecode(l.code3)}>{l.code3}</button></td>
                      <td>
                        <button
                          type="button"
                          className={`code-chip ${l.code4.endsWith('03') ? 'is-danger' : ''}`}
                          onClick={() => {
                            handleDecode(l.code4)
                            if (l.code4.endsWith('03')) onCollectClue('code_sensor_03')
                          }}
                        >
                          {l.code4}
                        </button>
                      </td>
                      <td className="log-note-cell">
                        {l.hasCw && <span className="cw-badge">모스</span>}
                        {l.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {currentChapter <= 3 && (
                <div className="locked-batch-note">
                  🔒 {currentChapter <= 2 ? '8~20일차(7/21~8/2)' : '16~20일차(7/29~8/2)'} 수신 기록은 다음 장 진행 시 순차 복원됩니다.
                </div>
              )}
            </div>
          </div>
        )}

        {effectiveTab === 'morse' && ch4Unlocked && (
          <div className="morse-pane">
            <div className="morse-list">
              {MORSE_SAMPLES.map((s) => {
                const isPlaying = playingMorseId === s.id
                const revealed = mergedRevealedMorse.includes(s.id)
                return (
                  <div key={s.id} className="morse-card">
                    <div className="morse-card-top">
                      <div>
                        <div className="morse-title">{s.title}</div>
                        <div className="morse-meta">{s.date} · {s.style}</div>
                      </div>
                      <div className="morse-actions">
                        <button
                          type="button"
                          className={`win98-btn ${isPlaying ? 'is-pressed' : 'win98-btn-primary'}`}
                          onClick={() => playSample(s.id, s.morse, s.wpm, s.freqHz)}
                        >
                          {isPlaying ? '■ 정지' : '▶ 오디오 재생'}
                        </button>
                        <button
                          type="button"
                          className="win98-btn"
                          onClick={() => {
                            retroAudio.playSuccess()
                            if (!revealed) setRevealedMorse((p) => [...p, s.id])
                            onDecodeMorse?.(s.id)
                            if (s.clueId) onCollectClue(s.clueId)
                          }}
                        >
                          {revealed ? '해독됨 ✓' : '해독 결과 보기'}
                        </button>
                      </div>
                    </div>
                    <div className={`morse-wave ${isPlaying ? 'is-playing' : ''}`}>
                      <code>{s.morse}</code>
                    </div>
                    {revealed && (
                      <div className="morse-decoded">
                        <strong>평문:</strong> <code>{s.decodedText}</code> — {s.hint}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="morse-ref">
              <div className="morse-ref-title">국제 모스 부호 참고표</div>
              <div className="morse-grid">
                {MORSE_TABLE.map(([ch, code]) => (
                  <div key={ch} className="morse-grid-item">
                    <strong>{ch}</strong> <span>{code}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {effectiveTab === 'map' && ch4Unlocked && (
          <div className="map-pane">
            <div className="map-col">
              <div className="map-head">
                <strong>운암산 3곳 방향 지도</strong>
                <span>아래 3곳을 모두 클릭하면 선이 만나는 지도 칸이 드러납니다.</span>
              </div>
              <div className="map-svg-wrap">
                <svg viewBox="0 0 100 100" className="topo-svg">
                  {/* Grid */}
                  {Array.from({ length: 10 }).map((_, i) => (
                    <g key={i}>
                      <line x1={i * 10} y1={0} x2={i * 10} y2={100} stroke="#b6c4b0" strokeWidth="0.25" />
                      <line x1={0} y1={i * 10} x2={100} y2={i * 10} stroke="#b6c4b0" strokeWidth="0.25" />
                    </g>
                  ))}
                  {/* Grid labels: X = A..J (left→right), Y = 10..1 (north-up northing so cell E-7 is x=40..50, y=30..40) */}
                  {['A','B','C','D','E','F','G','H','I','J'].map((col, idx) => (
                    <text key={col} x={idx * 10 + 5} y={4.2} fontSize="2.8" fill="#496045" textAnchor="middle" fontWeight="bold">{col}</text>
                  ))}
                  {[10,9,8,7,6,5,4,3,2,1].map((r, idx) => (
                    <text key={r} x={2.4} y={idx * 10 + 6} fontSize="2.6" fill="#496045" fontWeight="bold">{r}</text>
                  ))}

                  {/* North arrow & scale */}
                  <g transform="translate(91, 9)">
                    <polygon points="0,-4.2 -1.8,1.2 0,0 1.8,1.2" fill="#2c4428" />
                    <text x="0" y="4.2" fontSize="2.6" fill="#2c4428" textAnchor="middle" fontWeight="bold">N</text>
                  </g>
                  <text x="97.5" y="97.5" fontSize="2.2" fill="#375130" textAnchor="end">1칸 ≈ 200m</text>

                  {/* Highlight cell E-7 when triangulated */}
                  {triangulated && (
                    <rect x={40} y={30} width={10} height={10} fill="rgba(185,28,28,0.12)" stroke="#b91c1c" strokeWidth="0.45" strokeDasharray="1.2 0.8" />
                  )}

                  {/* Contour ellipses centered around relay ridge (45, 42) */}
                  <ellipse cx="45" cy="42" rx="34" ry="25" fill="none" stroke="#89a180" strokeWidth="0.5" strokeDasharray="1.5 1.2" />
                  <ellipse cx="45" cy="42" rx="23" ry="17" fill="none" stroke="#6f8d65" strokeWidth="0.6" />
                  <ellipse cx="45" cy="42" rx="13" ry="9.5" fill="none" stroke="#53734a" strokeWidth="0.7" />
                  <rect x="43.6" y="42.6" width="2.8" height="2.8" fill="#444" />
                  <text x="45" y="49.2" fontSize="2.5" fill="#375130" textAnchor="middle">제3중계소 방송탑 (1,100m)</text>

                  {/* Reservoir (dam edge matches post_dam at x=43, y=85; labeled by post marker) */}
                  <path d="M 32 82 Q 44 77 56 83 Q 53 91 41 90 Q 30 89 32 82 Z" fill="#9bc2cf" stroke="#5c8a99" strokeWidth="0.5" />

                  {/* Bearing Rays */}
                  {TRIANGULATION_POSTS.filter((p) => activePosts.includes(p.id)).map((p) => (
                    <line
                      key={`ray-${p.id}`}
                      x1={p.x}
                      y1={p.y}
                      x2={TARGET_POINT.x}
                      y2={TARGET_POINT.y}
                      stroke="#b91c1c"
                      strokeWidth="0.7"
                      strokeDasharray="2 1"
                    />
                  ))}

                  {/* Target revealed at exact center of E-7 (45, 35) */}
                  {triangulated && (
                    <g>
                      <circle cx={TARGET_POINT.x} cy={TARGET_POINT.y} r="3.4" fill="rgba(185,28,28,0.2)" stroke="#b91c1c" strokeWidth="0.7" />
                      <circle cx={TARGET_POINT.x} cy={TARGET_POINT.y} r="1.2" fill="#b91c1c" />
                      <text x={TARGET_POINT.x} y={TARGET_POINT.y - 6.8} fontSize="3.0" fontWeight="bold" fill="#8b0000" textAnchor="middle">
                        ★ E-7 (숲속 입구 · 북쪽 180m)
                      </text>
                    </g>
                  )}

                  {/* Listening Posts */}
                  {TRIANGULATION_POSTS.map((p) => {
                    const active = activePosts.includes(p.id)
                    return (
                      <g key={p.id} style={{ cursor: 'pointer' }} onClick={() => togglePost(p.id)}>
                        <circle cx={p.x} cy={p.y} r="2.6" fill={active ? '#b91c1c' : '#1d4ed8'} stroke="#fff" strokeWidth="0.7" />
                        <text x={p.x} y={p.y + 6.0} fontSize="2.5" fill="#111" textAnchor="middle" fontWeight="bold">
                          {p.name.split(' ')[0]}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>
              <div className="post-btn-row">
                {TRIANGULATION_POSTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`win98-btn ${activePosts.includes(p.id) ? 'is-pressed' : ''}`}
                    onClick={() => togglePost(p.id)}
                  >
                    {activePosts.includes(p.id) ? '✓ ' : ''}{p.name} ({p.bearing})
                  </button>
                ))}
              </div>
              {triangulated && (
                <div className="tri-success">
                  ★ 교차 완료! 지도 칸 <strong>E-7</strong> (방송탑 북쪽 약 180m 숲속) — <strong>상부 보수 수직구</strong> 위치를 확인했습니다.
                </div>
              )}
            </div>

            <div className="cutaway-col">
              <div className="map-head">
                <strong>제3중계소 지하 단면도</strong>
                <span>도면을 클릭해 확대하거나 층을 눌러 설명을 확인하세요.</span>
              </div>
              <div
                className="cutaway-sketch-wrap"
                onClick={() => { retroAudio.playClick(); setSketchZoom(true) }}
                title="클릭해서 지하 단면 스케치 확대"
              >
                <img
                  src="./images/bunker_blueprint_sketch.jpg"
                  alt="운암산 제3중계소 지하 단면 스케치"
                  className="cutaway-sketch-img"
                />
                <div className="cutaway-sketch-cap">🔍 지하 B1 / B2 / B3 단면 스케치 (클릭 확대)</div>
              </div>
              <div className="floor-stack">
                <button type="button" className={`floor-btn ${selectedFloor === 'B1' ? 'is-active' : ''}`} onClick={() => setSelectedFloor('B1')}>
                  <strong>지상 / B1</strong> — 방송탑 &amp; 예비 UPS (비상 배터리)
                </button>
                <button type="button" className={`floor-btn ${selectedFloor === 'B2' ? 'is-active' : ''}`} onClick={() => { setSelectedFloor('B2'); onCollectClue('b2_control') }}>
                  <strong>지하 B2 (은폐)</strong> — 제어실 · CW TEST 접점 (모스 버튼)
                </button>
                <button type="button" className={`floor-btn floor-b3 ${selectedFloor === 'B3' ? 'is-active' : ''}`} onClick={() => { setSelectedFloor('B3'); onCollectClue('b3_vault') }}>
                  <strong>지하 B3 (도면 누락)</strong> — 방음 녹음실 · ???
                </button>
              </div>
              <div className="floor-detail">
                {selectedFloor === 'B1' && (
                  <p>공식 서류상 유일한 건물. 매일 02:17~02:30(13분) 정파(방송 중단) 동안 <strong>예비 UPS (비상 배터리)</strong>가 지하 2층 회선과 자동으로 이어진다. 1992년 7월 22일 북쪽 E-7 칸의 <strong>상부 보수 수직구 (숲속 지하 사다리 입구, 14m)</strong>가 용접 봉쇄됐다.</p>
                )}
                {selectedFloor === 'B2' && (
                  <p>1983년 서류에는 철거된 걸로 적혔지만 실제로 남아 있던 <strong>지하 B2 제어실</strong>. 방화문 고장으로 7월 14일 장태식이 갇혔고, 7월 21일 박도현이 수직구로 내려간 공간. <strong>냉각제 PCB (독성 기름)</strong>가 새어 산소가 급격히 줄었다.</p>
                )}
                {selectedFloor === 'B3' && (
                  <p>1983년 B2보다 먼저 막힌 맨 아래 방음실. 1992년 7월 31일 인원 숫자가 <code>02 → 03</code>으로 뛰고 층 번호가 <code>03</code>으로 찍혔다. 8월 2일 9초 음성의 울림도 이곳과 닮았다.</p>
                )}
              </div>
              {sketchZoom && (
                <ImageLightbox
                  src="./images/bunker_blueprint_sketch.jpg"
                  title="운암산 제3중계소 지하 단면 스케치"
                  caption="지상 중계탑(B1) 아래로 은폐된 지하 B2 제어실과 도면에서 누락된 B3 방음실을 보여주는 비공식 복원 도면입니다."
                  source="비공식 복원 도면 (1984 메모 사본)"
                  onClose={() => setSketchZoom(false)}
                />
              )}
            </div>
          </div>
        )}

        {effectiveTab === 'photos' && ch4Unlocked && (
          <div className="photos-pane">
            <div className="photo-list">
              {PHOTO_RECORDS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`photo-list-item ${p.id === selectedPhoto.id ? 'is-active' : ''}`}
                  onClick={() => {
                    retroAudio.playClick()
                    setSelectedPhotoId(p.id)
                    if (p.clueId) onCollectClue(p.clueId)
                  }}
                >
                  <div className="photo-item-code">{p.code}</div>
                  <div className="photo-item-title">{p.title}</div>
                </button>
              ))}
            </div>
            <div className="photo-viewer">
              <div className="photo-frame">
                <img src={selectedPhoto.image} alt={selectedPhoto.title} className="archival-img" />
                <div className="photo-stamp-overlay">{selectedPhoto.code} · {selectedPhoto.date}</div>
              </div>
              <div className="photo-caption-box">
                <h3>{selectedPhoto.title}</h3>
                <div className="photo-source">출처: {selectedPhoto.source}</div>
                <p>{selectedPhoto.caption}</p>
                <div className="photo-hidden">
                  <strong>🔍 확대 메모:</strong> {selectedPhoto.hiddenDetail}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
