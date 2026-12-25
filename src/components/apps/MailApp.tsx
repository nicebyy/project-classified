import React, { useMemo, useState } from 'react'
import { CLUES } from '../../data/clues'
import { INITIAL_MAILS } from '../../data/reports'
import type { ClueCategory } from '../../types'
import { retroAudio } from '../../utils/audio'

interface MailAppProps {
  collectedClues: string[]
  solvedChapters: number[]
  readMails: string[]
  onMarkMailRead: (id: string) => void
}

export const MailApp: React.FC<MailAppProps> = ({
  collectedClues,
  solvedChapters,
  readMails,
  onMarkMailRead,
}) => {
  const [tab, setTab] = useState<'mail' | 'clues'>('mail')
  const [selectedMailId, setSelectedMailId] = useState<string>('mail_start')
  const [cat, setCat] = useState<'ALL' | ClueCategory>('ALL')

  const availableMails = useMemo(
    () =>
      INITIAL_MAILS.filter(
        (m) => m.unlockChapter === undefined || solvedChapters.includes(m.unlockChapter)
      ).reverse(),
    [solvedChapters]
  )
  const selectedMail =
    availableMails.find((m) => m.id === selectedMailId) || availableMails[0]

  const collectedList = useMemo(() => {
    const base = CLUES.filter((c) => collectedClues.includes(c.id))
    return cat === 'ALL' ? base : base.filter((c) => c.category === cat)
  }, [collectedClues, cat])

  return (
    <div className="mail-app">
      <div className="mail-tabs">
        <button
          type="button"
          className={`win98-btn ${tab === 'mail' ? 'is-pressed' : ''}`}
          onClick={() => { retroAudio.playClick(); setTab('mail') }}
        >
          ✉ 받은 편지함 ({availableMails.length})
        </button>
        <button
          type="button"
          className={`win98-btn ${tab === 'clues' ? 'is-pressed' : ''}`}
          onClick={() => { retroAudio.playClick(); setTab('clues') }}
        >
          📒 단서 수첩 ({collectedClues.length}/{CLUES.length})
        </button>
      </div>

      {tab === 'mail' ? (
        <div className="mail-layout">
          <aside className="mail-list">
            {availableMails.map((m) => {
              const isRead = readMails.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`mail-item ${selectedMail?.id === m.id ? 'is-active' : ''} ${!isRead ? 'is-unread' : ''}`}
                  onClick={() => {
                    retroAudio.playClick()
                    setSelectedMailId(m.id)
                    onMarkMailRead(m.id)
                  }}
                >
                  <div className="mail-item-subj">
                    {!isRead ? '● ' : ''}
                    {m.subject}
                  </div>
                  <div className="mail-item-meta">
                    {m.from} · {m.date}
                  </div>
                </button>
              )
            })}
          </aside>
          <main className="mail-viewer">
            {selectedMail && (
              <div className="mail-paper">
                <div className="mail-head">
                  <div><strong>보낸 사람:</strong> {selectedMail.from}</div>
                  <div><strong>수신 일시:</strong> {selectedMail.date}</div>
                  <div><strong>제목:</strong> {selectedMail.subject}</div>
                </div>
                <div className="mail-body">
                  {selectedMail.body.split('\n').map((line, li) => (
                    <div key={li} className={line.trim() === '' ? 'mail-spacer' : 'mail-line'}>
                      {line.split(/(\*\*[^*]+\*\*)/g).map((part, pi) =>
                        part.startsWith('**') && part.endsWith('**') ? (
                          <strong key={pi}>{part.slice(2, -2)}</strong>
                        ) : (
                          part
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      ) : (
        <div className="cluebook-pane">
          <div className="picker-cats">
            {(['ALL', '인물', '지명', '날짜', '코드', '장비', '사건'] as const).map((c) => (
              <button
                key={c}
                type="button"
                className={`picker-cat-btn ${cat === c ? 'is-active' : ''}`}
                onClick={() => setCat(c)}
              >
                {c === 'ALL' ? '전체' : c}
              </button>
            ))}
          </div>
          <div className="cluebook-grid">
            {collectedList.map((c) => (
              <div key={c.id} className="cluebook-card">
                <div className="cluebook-cat">{c.category}</div>
                <div className="cluebook-label">{c.label}</div>
                <div className="cluebook-desc">{c.shortDesc}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
