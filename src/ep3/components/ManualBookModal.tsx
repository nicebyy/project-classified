import React, { useState } from 'react'
import { EP3_MANUAL_PAGES } from '../data'
import { ep3Audio } from '../ep3Audio'

interface ManualBookModalProps {
  readPages: number[]
  onReadPage: (pageIdx: number) => void
  onClose: () => void
}

export const ManualBookModal: React.FC<ManualBookModalProps> = ({
  readPages,
  onReadPage,
  onClose,
}) => {
  const [pageIdx, setPageIdx] = useState(0)
  const page = EP3_MANUAL_PAGES[pageIdx]

  const goPage = (idx: number) => {
    ep3Audio.playPageFlip()
    setPageIdx(idx)
    onReadPage(idx)
  }

  // Mark initial page read when opened
  React.useEffect(() => {
    if (!readPages.includes(0)) onReadPage(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="ep3-modal-backdrop" onClick={onClose}>
      <div className="ep3-manual-book" onClick={(e) => e.stopPropagation()}>
        <div className="ep3-manual-head">
          <div>
            <span className="ep3-kicker">입문자용 그림 해설서 · {page.tag}</span>
            <h3>📖 월령 무속·제례 편람</h3>
          </div>
          <button type="button" className="ep3-close-btn" onClick={onClose}>✕ 덮기</button>
        </div>

        <div className="ep3-manual-tabs">
          {EP3_MANUAL_PAGES.map((p, i) => (
            <button
              key={p.title}
              type="button"
              className={i === pageIdx ? 'is-active' : readPages.includes(i) ? 'is-read' : ''}
              onClick={() => goPage(i)}
            >
              {i + 1}장 {readPages.includes(i) ? '✓' : ''}
            </button>
          ))}
        </div>

        <article className="ep3-manual-page">
          <h4>{page.title}</h4>
          <p className="ep3-manual-summary">{page.summary}</p>
          <pre className="ep3-manual-diagram">{page.diagram.join('\n')}</pre>
          <p className="ep3-manual-body">{page.body}</p>
        </article>

        <div className="ep3-manual-foot">
          <button
            type="button"
            className="ep3-btn"
            disabled={pageIdx === 0}
            onClick={() => goPage(pageIdx - 1)}
          >
            ← 이전 장
          </button>
          <span className="ep3-manual-count">
            {pageIdx + 1} / {EP3_MANUAL_PAGES.length} (열람 완료 {readPages.length}/4)
          </span>
          <button
            type="button"
            className="ep3-btn"
            disabled={pageIdx === EP3_MANUAL_PAGES.length - 1}
            onClick={() => goPage(pageIdx + 1)}
          >
            다음 장 →
          </button>
        </div>
      </div>
    </div>
  )
}
