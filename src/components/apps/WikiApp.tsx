import React, { useMemo, useState } from 'react'
import { WIKI_ARTICLES } from '../../data/wikiArticles'
import { retroAudio } from '../../utils/audio'
import { ImageLightbox } from '../ImageLightbox'
import { RichText } from '../RichText'

interface WikiAppProps {
  currentArticleId: string
  onNavigate: (id: string) => void
  collectedClues: string[]
  visitedWiki: string[]
  unlockedWiki: string[]
  solvedChapters: number[]
  currentChapter: number
  onCollectClue: (id: string) => void
  onUnlockWiki: (id: string) => void
}

export const WikiApp: React.FC<WikiAppProps> = ({
  currentArticleId,
  onNavigate,
  collectedClues,
  visitedWiki,
  unlockedWiki,
  solvedChapters,
  currentChapter,
  onCollectClue,
  onUnlockWiki,
}) => {
  const [history, setHistory] = useState<string[]>([currentArticleId || 'main'])
  const [histIdx, setHistIdx] = useState(0)
  const [tabState, setTabState] = useState<{ articleId: string; tab: 'body' | 'talk' | 'diff' }>({
    articleId: currentArticleId || 'main',
    tab: 'body',
  })
  const [search, setSearch] = useState('')
  const [pwInput, setPwInput] = useState('')
  const [pwError, setPwError] = useState('')
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const activeId = currentArticleId || 'main'
  const visibleArticles = useMemo(
    () => WIKI_ARTICLES.filter((a) => (a.minChapter ?? 1) <= currentChapter),
    [currentChapter]
  )
  const hiddenCount = WIKI_ARTICLES.length - visibleArticles.length

  const article = useMemo(
    () => visibleArticles.find((a) => a.id === activeId) || visibleArticles[0] || WIKI_ARTICLES[0],
    [visibleArticles, activeId]
  )
  const tab: 'body' | 'talk' | 'diff' = tabState.articleId === article.id ? tabState.tab : 'body'
  const setTab = (t: 'body' | 'talk' | 'diff') => setTabState({ articleId: article.id, tab: t })
  const diffUnlocked = currentChapter >= 6

  const go = (id: string) => {
    retroAudio.playIeTick()
    setTabState({ articleId: id, tab: 'body' })
    setPwInput('')
    setPwError('')
    setLightboxOpen(false)
    const nextHist = [...history.slice(0, histIdx + 1), id]
    setHistory(nextHist)
    setHistIdx(nextHist.length - 1)
    onNavigate(id)
  }

  const goBack = () => {
    if (histIdx <= 0) return
    retroAudio.playIeTick()
    const nextIdx = histIdx - 1
    setHistIdx(nextIdx)
    setTabState({ articleId: history[nextIdx], tab: 'body' })
    setLightboxOpen(false)
    onNavigate(history[nextIdx])
  }

  const goForward = () => {
    if (histIdx >= history.length - 1) return
    retroAudio.playIeTick()
    const nextIdx = histIdx + 1
    setHistIdx(nextIdx)
    setTabState({ articleId: history[nextIdx], tab: 'body' })
    setLightboxOpen(false)
    onNavigate(history[nextIdx])
  }

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return visibleArticles
    return visibleArticles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q)
    )
  }, [search, visibleArticles])

  const isChapterLocked =
    article.unlockChapter !== undefined && !solvedChapters.includes(article.unlockChapter)
  const isPasswordLocked =
    article.password !== undefined && !unlockedWiki.includes(article.id)

  const handleUnlockPw = (e: React.FormEvent) => {
    e.preventDefault()
    if (!article.password) return
    if (pwInput.trim().toLowerCase() === article.password.answer.toLowerCase()) {
      retroAudio.playSuccess()
      onUnlockWiki(article.id)
      setPwError('')
      setPwInput('')
      if (article.autoClues) {
        article.autoClues.forEach((cid) => onCollectClue(cid))
      }
    } else {
      retroAudio.playError()
      setPwError('암호가 일치하지 않습니다. 힌트를 확인하세요.')
    }
  }

  return (
    <div className="wiki-app">
      {/* IE4-style Toolbar */}
      <div className="ie-toolbar">
        <button type="button" className="win98-btn" onClick={goBack} disabled={histIdx <= 0}>
          ◀ 뒤로
        </button>
        <button type="button" className="win98-btn" onClick={goForward} disabled={histIdx >= history.length - 1}>
          앞으로 ▶
        </button>
        <button type="button" className="win98-btn" onClick={() => go('main')}>
          ⌂ 대문
        </button>
        <div className="ie-address-wrap">
          <span className="ie-address-label">주소(D)</span>
          <input
            type="text"
            className="win98-input ie-address"
            readOnly
            value={`http://unam-archive.co.kr/wiki/${article.id}`}
          />
        </div>
      </div>

      <div className="wiki-layout">
        {/* Sidebar index */}
        <aside className="wiki-sidebar">
          <div className="wiki-logo-box">
            <div className="wiki-logo-title">운암 기록보관소</div>
            <div className="wiki-logo-sub">공개 {visibleArticles.length}/{WIKI_ARTICLES.length}문서</div>
          </div>
          <div className="wiki-search-box">
            <input
              type="text"
              className="win98-input"
              placeholder="문서 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="wiki-nav-list">
            {filteredArticles.map((a) => {
              const locked =
                (a.unlockChapter !== undefined && !solvedChapters.includes(a.unlockChapter)) ||
                (a.password !== undefined && !unlockedWiki.includes(a.id))
              return (
                <button
                  key={a.id}
                  type="button"
                  className={`wiki-nav-item ${a.id === article.id ? 'is-active' : ''}`}
                  onClick={() => go(a.id)}
                >
                  <span className="wiki-nav-cat">
                    {locked ? '🔒' : diffUnlocked && a.diffMeta ? 'Δ' : '·'}
                  </span>
                  <span className="wiki-nav-label">{a.title.replace('대문: ', '')}</span>
                </button>
              )
            })}
            {hiddenCount > 0 && (
              <div className="locked-batch-note">
                🔒 미공개 문서 {hiddenCount}건<br />
                (보고서 장 완료 시 순차 해금)
              </div>
            )}
            {filteredArticles.length === 0 && (
              <div className="wiki-empty">검색 결과 없음</div>
            )}
          </div>
        </aside>

        {/* Main article pane */}
        <main className="wiki-main">
          <div className="wiki-tabs">
            <button
              type="button"
              className={`wiki-tab ${tab === 'body' ? 'is-active' : ''}`}
              onClick={() => { retroAudio.playIeTick(); setTab('body') }}
            >
              문서 본문
            </button>
            <button
              type="button"
              className={`wiki-tab ${tab === 'talk' ? 'is-active' : ''}`}
              onClick={() => { retroAudio.playIeTick(); setTab('talk') }}
            >
              토론 ({article.talk?.length ?? 0})
            </button>
            <button
              type="button"
              className={`wiki-tab ${tab === 'diff' ? 'is-active' : ''} ${diffUnlocked && article.diffMeta ? 'has-diff' : ''}`}
              onClick={() => { retroAudio.playIeTick(); setTab('diff') }}
            >
              변경 이력(Diff) {diffUnlocked && article.diffMeta ? '★' : ''}
            </button>
          </div>

          <div className="wiki-paper">
            <header className="wiki-article-header">
              <div className="wiki-article-meta">
                분류: {article.category} · 최종 수정: {article.lastEdited} · 편집자: {article.editor}
              </div>
              <h1 className="wiki-article-title">{article.title}</h1>
            </header>

            {isChapterLocked ? (
              <div className="lock-panel">
                <div className="lock-icon">🔒</div>
                <h3>보고서 검증 후 열람 가능</h3>
                <p>
                  이 문서는 <strong>조사 보고서 제{article.unlockChapter}장</strong>을 완료해야 열람할 수 있습니다.
                </p>
              </div>
            ) : isPasswordLocked && article.password ? (
              <div className="lock-panel">
                <div className="lock-icon">🔑</div>
                <h3>제한된 위키 디렉터리</h3>
                <p>{article.password.label}</p>
                <p className="lock-hint">힌트: {article.password.hint}</p>
                <form className="lock-form" onSubmit={handleUnlockPw}>
                  <input
                    type="text"
                    className="win98-input"
                    placeholder="암호 입력"
                    value={pwInput}
                    onChange={(e) => setPwInput(e.target.value)}
                  />
                  <button type="submit" className="win98-btn win98-btn-primary">
                    확인
                  </button>
                </form>
                {pwError && <div className="lock-error">{pwError}</div>}
              </div>
            ) : tab === 'body' ? (
              <>
                {article.image && (
                  <figure className="evidence-figure" onClick={() => { retroAudio.playIeTick(); setLightboxOpen(true) }}>
                    <img src={article.image} alt={article.imageCaption || article.title} className="evidence-img" />
                    <figcaption className="evidence-caption">
                      <span className="evidence-cap-text">📷 {article.imageCaption || article.title}</span>
                      <span className="evidence-zoom-hint">클릭해서 확대</span>
                    </figcaption>
                    {article.imageSource && <div className="evidence-source">출처: {article.imageSource}</div>}
                  </figure>
                )}
                <RichText
                  text={article.body}
                  collectedClues={collectedClues}
                  visitedWiki={visitedWiki}
                  onCollectClue={onCollectClue}
                  onOpenWiki={go}
                  theme="wiki"
                />
                {lightboxOpen && article.image && (
                  <ImageLightbox
                    src={article.image}
                    title={article.title}
                    caption={article.imageCaption}
                    source={article.imageSource}
                    onClose={() => setLightboxOpen(false)}
                  />
                )}
              </>
            ) : tab === 'talk' ? (
              <div className="wiki-talk">
                {article.talk && article.talk.length > 0 ? (
                  article.talk.map((c, idx) => (
                    <div key={idx} className="wiki-talk-item">
                      <div className="wiki-talk-meta">
                        <strong>{c.author}</strong> <span>({c.date})</span>
                      </div>
                      <p>{c.text}</p>
                    </div>
                  ))
                ) : (
                  <p className="muted-note">등록된 토론 의견이 없습니다.</p>
                )}
              </div>
            ) : (
              <div className="wiki-diff">
                {article.diffMeta && !diffUnlocked ? (
                  <div className="lock-panel">
                    <div className="lock-icon">🔒</div>
                    <h3>변경 이력 복원 대기</h3>
                    <p className="lock-hint">
                      1999년 12월 30일 수정 기록은 <strong>제5장 완료 후(제6장 진입 시)</strong> 복원됩니다.
                    </p>
                  </div>
                ) : article.diffMeta ? (
                  <>
                    <div className="diff-header">
                      <div>
                        <strong>변경 시각:</strong> {article.diffMeta.date}
                      </div>
                      <div>
                        <strong>편집자/회선:</strong> {article.diffMeta.editor} —{' '}
                        <button
                          type="button"
                          className="clue-token clue-token--wiki"
                          onClick={() => {
                            onCollectClue('code_area_033')
                            onCollectClue('date_1999_1230')
                            onCollectClue('evt_wiki_wipe')
                          }}
                        >
                          + {article.diffMeta.ipOrRegion}
                        </button>
                      </div>
                      <div>
                        <strong>요약:</strong> {article.diffMeta.summary}
                      </div>
                    </div>
                    <div className="diff-lines">
                      {article.diffMeta.lines.map((ln, idx) => (
                        <div key={idx} className={`diff-line diff-line--${ln.type}`}>
                          {ln.text}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="muted-note">이 문서는 초기 백업 이후 변경된 이력이 없습니다.</p>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
