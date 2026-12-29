import React, { useEffect, useMemo, useState } from 'react'
import { retroAudio } from '../../utils/audio'
import { EP3_MANUAL_PAGES, EP3_MESSENGER_EVENTS, EP3_ROSTER_FAKES, EP3_ROSTER_REAL_12 } from '../data'
import type { Ep3LaptopAppId, Ep3Save } from '../types'

interface Ep3LaptopOSProps {
  save: Ep3Save
  onClose: () => void
  onUpdateSave: (updater: (prev: Ep3Save) => Ep3Save) => void
}

export const Ep3LaptopOS: React.FC<Ep3LaptopOSProps> = ({ save, onClose, onUpdateSave }) => {
  const [app, setApp] = useState<Ep3LaptopAppId>('messenger')

  const msgs = useMemo(() => EP3_MESSENGER_EVENTS.filter((m) => m.cond(save)), [save])
  const unread = msgs.filter((m) => !save.seenMsgIds.includes(m.id)).length

  useEffect(() => {
    if (app === 'messenger' && unread > 0) {
      onUpdateSave((prev) => ({
        ...prev,
        seenMsgIds: Array.from(new Set([...prev.seenMsgIds, ...msgs.map((m) => m.id)])),
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, msgs.length])

  return (
    <div className="ep2-laptop-backdrop">
      <div className="ep2-laptop-bezel">
        <div className="ep2-laptop-screen">
          <div className="ep2-os-topbar">
            <span>💻 WOLLYEONG-BOOK 99 — 제령 현장 통신 단말</span>
            <div className="ep2-os-topbar-actions">
              <span className="ep2-os-clock">2000-03-06 02:38</span>
              <button type="button" className="win98-btn" onClick={onClose}>
                ↩ 은신처로 돌아가기
              </button>
            </div>
          </div>

          <div className="ep2-os-body">
            <aside className="ep2-os-dock">
              {(
                [
                  { id: 'messenger', icon: '💬', label: '버디톡 99', badge: unread },
                  { id: 'roster', icon: '📜', label: '1879 명단' },
                  { id: 'archive', icon: '📚', label: '제례 요약' },
                  { id: 'gallery', icon: '🗨', label: '오컬트갤' },
                  { id: 'notepad', icon: '🗒', label: '메모장' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ep2-os-icon ${app === item.id ? 'is-active' : ''}`}
                  onClick={() => {
                    retroAudio.playIeTick()
                    setApp(item.id)
                  }}
                >
                  <span className="ep2-os-emoji">{item.icon}</span>
                  <span>{item.label}</span>
                  {'badge' in item && item.badge > 0 && (
                    <span className="ep2-os-badge">{item.badge}</span>
                  )}
                </button>
              ))}
            </aside>

            <main className="ep2-os-window">
              {app === 'messenger' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>💬 버디톡 99 — 이수진 기자 (긴급 대기 중)</span>
                  </div>
                  <div className="ep2-chat-log">
                    {msgs.map((m) => (
                      <div key={m.id} className="ep2-chat-bubble">
                        <div className="ep2-chat-meta">
                          <strong>이수진 기자</strong>
                          <span>{m.time}</span>
                        </div>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {app === 'roster' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>📜 1879년 월령읍지 산역 인부 12인 명단 (원본 대조)</span>
                  </div>
                  <div className="ep2-doc-view">
                    <h3>1879년 생매장 기록 — 실명 12인</h3>
                    <div className="ep2-doc-meta">※ 아래 명단에 없는 이름(예: 한재철·구본석·사토겐지)은 1995년 조작/오염 위패입니다.</div>
                    <div className="ep3-roster-grid">
                      {EP3_ROSTER_REAL_12.map((n, i) => (
                        <div key={n} className="ep3-roster-real">
                          <span>#{String(i + 1).padStart(2, '0')}</span> {n}
                        </div>
                      ))}
                    </div>
                    <div className="ep2-diff-box" style={{ marginTop: 16 }}>
                      <div className="ep2-diff-head">삭제·도려내진 제13호 항목 (원본 하단)</div>
                      <p>
                        “열두 명의 산역 인부를 달래려 함께 내려갔던 어린 만신 [ ██████ ].
                        성씨도 남기지 말고 지우라 명하였으나, 부적 뒷면에 초성 ‘ㅅㅇ’과 눈(雪) 자의 흔적이 남았다.”
                      </p>
                    </div>
                    <div style={{ marginTop: 12, fontSize: 12, color: '#7f1d1d' }}>
                      위패 선반에서 제외해야 할 조작 이름: {EP3_ROSTER_FAKES.join(' · ')}
                    </div>
                  </div>
                </div>
              )}

              {app === 'archive' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>📚 민속·무속 제례 디지털 요약</span>
                  </div>
                  <div className="ep2-doc-stack">
                    {EP3_MANUAL_PAGES.map((p) => (
                      <div key={p.title} className="ep2-official-sheet">
                        <h4>{p.title}</h4>
                        <div className="ep2-doc-meta">{p.summary}</div>
                        <pre className="ep2-pre" style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.diagram.join('\n')}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {app === 'gallery' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>🗨 오컬트·민속 갤러리 (실시간 떡밥 백업)</span>
                  </div>
                  <div className="ep2-doc-view">
                    <h3>[속보] 새벽 2시 17분 이후 월령산 온도 6도 급락 실화냐?</h3>
                    <div className="ep2-doc-meta">ㅇㅇ(211.36) · 2000-03-06 02:35</div>
                    <p className="ep2-pre">
                      기상청 자동관측소 다 얼어붙음. 95년에 구본석 반장이 산신각에 밤마다 올라가서 제사상 차려놓고 굿 하려다 쫓겨났다고 함.
                      그 아저씨 말로는 쇠말뚝으로 억지로 누르는 건 답이 아니고, 무당 방울 세 번 울리고 이름 불러줘야 끝난대.
                    </p>
                    <div className="ep2-comm-comments">
                      <h5>댓글 (3)</h5>
                      <div className="ep2-comm-item"><strong>민속학도</strong>: 제사상은 북-물 / 서-소금 / 남-팥 / 동-쌀 기본이다. 촛불은 음에서 양(북→서→남→동) 순서.</div>
                      <div className="ep2-comm-item"><strong>ㅇㅇ(59.11)</strong>: 오방색도 몰라서 버벅이는 애들 있냐? 동청 남적 중황 서백 북흑이잖아</div>
                      <div className="ep2-comm-item"><strong>운암산귀신</strong>: 근데 저기 카세트 잡음 끝자락에 AM 1143 kHz 차임벨 들린다던데 진짜임?</div>
                    </div>
                  </div>
                </div>
              )}

              {app === 'notepad' && (
                <div className="ep2-app-pane">
                  <div className="ep2-app-titlebar">
                    <span>🗒 메모장</span>
                  </div>
                  <textarea
                    className="ep2-notepad-area"
                    placeholder="제례 순서, 13번째 이름 단서 등을 기록하세요..."
                    value={save.notepadText}
                    onChange={(e) => {
                      const t = e.target.value
                      onUpdateSave((prev) => ({ ...prev, notepadText: t }))
                    }}
                  />
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}
