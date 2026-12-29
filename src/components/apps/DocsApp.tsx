import React, { useMemo, useState } from 'react'
import { OFFICIAL_DOCS } from '../../data/officialDocs'
import { retroAudio } from '../../utils/audio'
import { ImageLightbox } from '../ImageLightbox'
import { RichText } from '../RichText'

interface DocsAppProps {
  collectedClues: string[]
  unlockedDocs: string[]
  readDocs: string[]
  currentChapter: number
  focusDocId?: string | null
  onSelectDoc?: (id: string) => void
  onCollectClue: (id: string) => void
  onUnlockDoc: (id: string) => void
  onMarkRead: (id: string) => void
}

const CATEGORIES = ['전체', '체신·전파', '행정·토목', '보건·기상', '인사·사건', '목련사업'] as const

export const DocsApp: React.FC<DocsAppProps> = ({
  collectedClues,
  unlockedDocs,
  readDocs,
  currentChapter,
  focusDocId,
  onSelectDoc,
  onCollectClue,
  onUnlockDoc,
  onMarkRead,
}) => {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('전체')
  const [selectedId, setSelectedId] = useState<string>(OFFICIAL_DOCS[0].id)
  const [pwInput, setPwInput] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const visibleAll = useMemo(
    () => OFFICIAL_DOCS.filter((d) => (d.minChapter ?? 1) <= currentChapter),
    [currentChapter]
  )
  const hiddenCount = OFFICIAL_DOCS.length - visibleAll.length

  const focusedDoc = focusDocId ? visibleAll.find((d) => d.id === focusDocId) || null : null
  const effectiveCat: (typeof CATEGORIES)[number] =
    focusedDoc && cat !== '전체' && focusedDoc.category !== cat ? '전체' : cat

  const list = useMemo(
    () => (effectiveCat === '전체' ? visibleAll : visibleAll.filter((d) => d.category === effectiveCat)),
    [effectiveCat, visibleAll]
  )
  const effectiveId = focusedDoc ? focusedDoc.id : selectedId
  const doc = useMemo(
    () => visibleAll.find((d) => d.id === effectiveId) || visibleAll[0] || OFFICIAL_DOCS[0],
    [visibleAll, effectiveId]
  )

  const isLocked = doc.password !== undefined && !unlockedDocs.includes(doc.id)

  const handleSelect = (id: string) => {
    retroAudio.playIeTick()
    setSelectedId(id)
    onSelectDoc?.(id)
    setPwInput('')
    setPwErr('')
    setLightboxOpen(false)
    onMarkRead(id)
  }

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!doc.password) return
    if (pwInput.trim() === doc.password.answer) {
      retroAudio.playSuccess()
      onUnlockDoc(doc.id)
      setPwErr('')
      setPwInput('')
    } else {
      retroAudio.playError()
      setPwErr('암호가 일치하지 않습니다.')
    }
  }

  return (
    <div className="docs-app">
      <div className="docs-toolbar">
        <span className="docs-tb-label">분류:</span>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={`win98-btn docs-cat-btn ${effectiveCat === c ? 'is-pressed' : ''}`}
            onClick={() => {
              retroAudio.playIeTick()
              setCat(c)
            }}
          >
            {c}
          </button>
        ))}
        <span className="docs-tb-count">공개 {visibleAll.length}/{OFFICIAL_DOCS.length}</span>
      </div>

      <div className="docs-layout">
        <aside className="docs-sidebar">
          {list.map((d) => {
            const locked = d.password && !unlockedDocs.includes(d.id)
            const read = readDocs.includes(d.id)
            return (
              <button
                key={d.id}
                type="button"
                className={`docs-list-item ${d.id === doc.id ? 'is-active' : ''}`}
                onClick={() => handleSelect(d.id)}
              >
                <div className="docs-list-code">
                  {locked ? '🔒 ' : read ? '✓ ' : '· '}
                  {d.code}
                </div>
                <div className="docs-list-title">{d.title}</div>
                <div className="docs-list-date">
                  {d.date} · {d.classification}
                </div>
              </button>
            )
          })}
          {hiddenCount > 0 && (
            <div className="locked-batch-note">
              🔒 미공개 문서 {hiddenCount}건<br />
              (보고서 장 완료 시 순차 해금)
            </div>
          )}
        </aside>

        <main className="docs-viewer">
          <div className="paper-sheet">
            <div className="paper-top">
              <div className="paper-meta-left">
                <div>문서번호: {doc.code}</div>
                <div>발행기관: {doc.agency}</div>
                <div>작성일자: {doc.date}</div>
              </div>
              <div className="paper-classification">{doc.classification}</div>
            </div>

            <h2 className="paper-title">{doc.title}</h2>
            <hr className="paper-hr" />

            {isLocked && doc.password ? (
              <div className="lock-panel paper-lock">
                <div className="lock-icon">🔒</div>
                <h3>폐기보류 문서 — 열람 암호 필요</h3>
                <p className="lock-hint">봉인 메모: {doc.password.hint}</p>
                <form className="lock-form" onSubmit={handleUnlock}>
                  <input
                    type="text"
                    className="win98-input"
                    value={pwInput}
                    onChange={(e) => setPwInput(e.target.value)}
                    placeholder="4자리 암호"
                  />
                  <button type="submit" className="win98-btn win98-btn-primary">
                    봉인 해제
                  </button>
                </form>
                {pwErr && <div className="lock-error">{pwErr}</div>}
              </div>
            ) : (
              <>
                {doc.image && (
                  <figure className="evidence-figure evidence-figure--paper" onClick={() => { retroAudio.playIeTick(); setLightboxOpen(true) }}>
                    <img src={doc.image} alt={doc.imageCaption || doc.title} className="evidence-img" />
                    <figcaption className="evidence-caption">
                      <span className="evidence-cap-text">📎 첨부 자료: {doc.imageCaption || doc.title}</span>
                      <span className="evidence-zoom-hint">클릭해서 확대</span>
                    </figcaption>
                    {doc.imageSource && <div className="evidence-source">출처: {doc.imageSource}</div>}
                  </figure>
                )}

                <RichText
                  text={doc.body}
                  collectedClues={collectedClues}
                  onCollectClue={onCollectClue}
                  theme="paper"
                />

                {lightboxOpen && doc.image && (
                  <ImageLightbox
                    src={doc.image}
                    title={doc.title}
                    caption={doc.imageCaption}
                    source={doc.imageSource}
                    onClose={() => setLightboxOpen(false)}
                  />
                )}

                {doc.table && (
                  <div className="rt-table-wrap paper-table-wrap">
                    <table className="rt-table paper-table">
                      <thead>
                        <tr>
                          {doc.table.headers.map((h, hi) => (
                            <th key={hi}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {doc.table.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td key={ci}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {doc.footnote && <div className="paper-footnote">{doc.footnote}</div>}

                <div className="paper-stamp-row">
                  <div className="korean-stamp">{doc.stamp}</div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
