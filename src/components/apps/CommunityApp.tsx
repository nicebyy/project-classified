import React, { useMemo, useState } from 'react'
import { COMMUNITY_POSTS } from '../../data/communityPosts'
import type { CommunityComment, CommunityTag } from '../../types'
import { retroAudio } from '../../utils/audio'
import { ImageLightbox } from '../ImageLightbox'
import { RichText } from '../RichText'

interface CommunityAppProps {
  collectedClues: string[]
  currentChapter: number
  focusPostId?: string | null
  onSelectPost?: (id: string | null) => void
  onCollectClue: (id: string) => void
}

const TAGS: ('전체' | CommunityTag)[] = ['전체', '공지', '제보', '목격', '분석', '질문', '잡담']

export const CommunityApp: React.FC<CommunityAppProps> = ({
  collectedClues,
  currentChapter,
  focusPostId,
  onSelectPost,
  onCollectClue,
}) => {
  const [selectedTag, setSelectedTag] = useState<'전체' | CommunityTag>('전체')
  const [onlyHot, setOnlyHot] = useState(false)
  const [sortBy, setSortBy] = useState<'latest' | 'votes' | 'comments'>('latest')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [upvotedIds, setUpvotedIds] = useState<string[]>([])
  const [userComments, setUserComments] = useState<Record<string, CommunityComment[]>>({})
  const [commentDraft, setCommentDraft] = useState('')
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const visibleAll = useMemo(
    () => COMMUNITY_POSTS.filter((p) => (p.minChapter ?? 1) <= currentChapter),
    [currentChapter]
  )
  const hiddenCount = COMMUNITY_POSTS.length - visibleAll.length

  const effectiveSelectedId =
    focusPostId && visibleAll.some((p) => p.id === focusPostId) ? focusPostId : selectedId
  const selectedPost = useMemo(
    () => (effectiveSelectedId ? visibleAll.find((p) => p.id === effectiveSelectedId) || null : null),
    [visibleAll, effectiveSelectedId]
  )

  const q = searchQuery.trim().toLowerCase()

  const filteredPosts = useMemo(() => {
    const base = visibleAll.filter((p) => {
      if (selectedTag !== '전체' && p.tag !== selectedTag) return false
      if (onlyHot && !p.isHot && p.votes < 15) return false
      if (!q) return true
      const allComments = [...p.comments, ...(userComments[p.id] || [])]
      const inTitle = p.title.toLowerCase().includes(q)
      const inBody = p.body.toLowerCase().includes(q)
      const inAuthor = p.author.toLowerCase().includes(q) || (p.ip || '').toLowerCase().includes(q)
      const inComments = allComments.some(
        (c) =>
          c.text.toLowerCase().includes(q) ||
          c.author.toLowerCase().includes(q) ||
          (c.ip || '').toLowerCase().includes(q)
      )
      return inTitle || inBody || inAuthor || inComments
    })

    return [...base].sort((a, b) => {
      // Keep 공지 pinned at top when browsing latest without search
      if (!q && sortBy === 'latest' && !onlyHot && selectedTag === '전체') {
        if (a.tag === '공지' && b.tag !== '공지') return -1
        if (b.tag === '공지' && a.tag !== '공지') return 1
      }
      if (sortBy === 'votes') return b.votes - a.votes
      if (sortBy === 'comments') {
        const ca = a.comments.length + (userComments[a.id]?.length || 0)
        const cb = b.comments.length + (userComments[b.id]?.length || 0)
        return cb - ca
      }
      return b.number - a.number
    })
  }, [visibleAll, selectedTag, onlyHot, q, sortBy, userComments])

  const openPost = (id: string) => {
    retroAudio.playClick()
    setSelectedId(id)
    onSelectPost?.(id)
    setLightboxOpen(false)
    setCommentDraft('')
  }

  const goList = () => {
    retroAudio.playClick()
    setSelectedId(null)
    onSelectPost?.(null)
    setLightboxOpen(false)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    retroAudio.playClick()
    setSearchQuery(searchInput)
    setSelectedId(null)
    onSelectPost?.(null)
  }

  const toggleUpvote = (id: string) => {
    retroAudio.playClick()
    setUpvotedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const submitComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPost || !commentDraft.trim()) return
    retroAudio.playSuccess()
    const newComment: CommunityComment = {
      id: `user-${Date.now()}`,
      author: '조사파트너(나)',
      ip: '127.0',
      date: '방금',
      text: commentDraft.trim(),
    }
    setUserComments((prev) => ({
      ...prev,
      [selectedPost.id]: [...(prev[selectedPost.id] || []), newComment],
    }))
    setCommentDraft('')
  }

  const hasCommentMatch = (postId: string) => {
    if (!q) return false
    const p = visibleAll.find((x) => x.id === postId)
    if (!p) return false
    const allComments = [...p.comments, ...(userComments[p.id] || [])]
    return allComments.some((c) => c.text.toLowerCase().includes(q) || c.author.toLowerCase().includes(q))
  }

  const postComments = selectedPost
    ? [...selectedPost.comments, ...(userComments[selectedPost.id] || [])]
    : []
  const displayVotes = selectedPost
    ? selectedPost.votes + (upvotedIds.includes(selectedPost.id) ? 1 : 0)
    : 0

  return (
    <div className="comm-app">
      {/* Classic Korean Web Community Portal Header */}
      <div className="comm-header">
        <div className="comm-brand" onClick={goList}>
          <span className="comm-logo-badge">갤</span>
          <div>
            <div className="comm-title">운암 미스터리 갤러리</div>
            <div className="comm-sub">
              http://gall.unam-net.co.kr/mystery · 공개 {visibleAll.length}/{COMMUNITY_POSTS.length}글
            </div>
          </div>
        </div>
        <form className="comm-search-form" onSubmit={handleSearch}>
          <input
            type="text"
            className="win98-input comm-search-input"
            placeholder="제목 · 본문 · 댓글 통합 검색..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="win98-btn win98-btn-primary">
            검색
          </button>
          {searchQuery && (
            <button
              type="button"
              className="win98-btn"
              onClick={() => {
                setSearchInput('')
                setSearchQuery('')
              }}
            >
              초기화
            </button>
          )}
        </form>
      </div>

      {/* Tag & Sort Bar */}
      <div className="comm-toolbar">
        <div className="comm-tags">
          {TAGS.map((t) => (
            <button
              key={t}
              type="button"
              className={`comm-tag-btn ${selectedTag === t ? 'is-active' : ''}`}
              onClick={() => {
                retroAudio.playClick()
                setSelectedTag(t)
                goList()
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="comm-controls">
          <button
            type="button"
            className={`comm-hot-btn ${onlyHot ? 'is-active' : ''}`}
            onClick={() => {
              retroAudio.playClick()
              setOnlyHot((v) => !v)
              goList()
            }}
          >
            ★ 인기글
          </button>
          <select
            className="win98-input comm-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'latest' | 'votes' | 'comments')}
            aria-label="정렬 기준"
          >
            <option value="latest">최신순</option>
            <option value="votes">추천순</option>
            <option value="comments">댓글순</option>
          </select>
        </div>
      </div>

      <div className="comm-body">
        {!selectedPost ? (
          <div className="comm-list-wrap">
            {searchQuery && (
              <div className="comm-search-banner">
                <strong>“{searchQuery}”</strong> 통합 검색 결과: <strong>{filteredPosts.length}건</strong> (제목·본문·작성자·댓글 포함)
              </div>
            )}

            <table className="comm-table">
              <thead>
                <tr>
                  <th style={{ width: 46 }}>번호</th>
                  <th style={{ width: 52 }}>말머리</th>
                  <th>제목</th>
                  <th style={{ width: 120 }}>글쓴이</th>
                  <th style={{ width: 92 }}>작성일</th>
                  <th style={{ width: 48 }}>조회</th>
                  <th style={{ width: 44 }}>추천</th>
                </tr>
              </thead>
              <tbody>
                {filteredPosts.map((p) => {
                  const totalCmt = p.comments.length + (userComments[p.id]?.length || 0)
                  const votes = p.votes + (upvotedIds.includes(p.id) ? 1 : 0)
                  const matchedInCmt = hasCommentMatch(p.id)
                  return (
                    <tr
                      key={p.id}
                      className={`comm-row ${p.tag === '공지' ? 'is-notice' : ''}`}
                      onClick={() => openPost(p.id)}
                    >
                      <td className="comm-col-center">{p.tag === '공지' ? '공지' : p.number}</td>
                      <td className="comm-col-center">
                        <span className={`comm-badge comm-badge--${p.tag}`}>{p.tag}</span>
                      </td>
                      <td className="comm-col-title">
                        {p.isHot && <span className="comm-hot-icon">★</span>}
                        <span className="comm-title-text">{p.title}</span>
                        {p.image && <span className="comm-img-icon" title="사진 첨부">📷</span>}
                        <span className="comm-cmt-count">[{totalCmt}]</span>
                        {matchedInCmt && <span className="comm-cmt-hit">댓글일치</span>}
                      </td>
                      <td className="comm-col-author">
                        {p.author}
                        {p.ip && <span className="comm-ip">({p.ip})</span>}
                      </td>
                      <td className="comm-col-center comm-col-date">{p.date.slice(5, 16)}</td>
                      <td className="comm-col-center">{p.views}</td>
                      <td className="comm-col-center comm-col-votes">{votes}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {filteredPosts.length === 0 && (
              <div className="comm-empty">
                검색 조건에 맞는 게시글이 없습니다. 다른 키워드(예: 차임벨, 0217, 발파, 용접, 033)로 검색해 보세요.
              </div>
            )}

            {hiddenCount > 0 && (
              <div className="comm-hidden-note">
                🔒 아직 작성되지 않은 다음 장 게시글 {hiddenCount}건 (조사 보고서 장 완료 시 순차 공개)
              </div>
            )}
          </div>
        ) : (
          <article className="comm-article">
            <div className="comm-art-head">
              <div className="comm-art-title-row">
                <span className={`comm-badge comm-badge--${selectedPost.tag}`}>{selectedPost.tag}</span>
                <h3>{selectedPost.title}</h3>
              </div>
              <div className="comm-art-meta">
                <span>
                  <strong>{selectedPost.author}</strong>
                  {selectedPost.ip && <span className="comm-ip"> ({selectedPost.ip})</span>}
                  {' · '}
                  {selectedPost.date}
                </span>
                <span>
                  조회 {selectedPost.views} · 추천 <strong>{displayVotes}</strong> · 댓글{' '}
                  <strong>{postComments.length}</strong>
                </span>
              </div>
            </div>

            <div className="comm-art-body">
              {selectedPost.image && (
                <figure
                  className="evidence-figure"
                  onClick={() => {
                    retroAudio.playClick()
                    setLightboxOpen(true)
                  }}
                >
                  <img
                    src={selectedPost.image}
                    alt={selectedPost.imageCaption || selectedPost.title}
                    className="evidence-img"
                  />
                  <figcaption className="evidence-caption">
                    <span className="evidence-cap-text">
                      📷 {selectedPost.imageCaption || selectedPost.title}
                    </span>
                    <span className="evidence-zoom-hint">클릭해서 확대</span>
                  </figcaption>
                  {selectedPost.imageSource && (
                    <div className="evidence-source">출처: {selectedPost.imageSource}</div>
                  )}
                </figure>
              )}

              <RichText
                text={selectedPost.body}
                collectedClues={collectedClues}
                onCollectClue={onCollectClue}
                theme="wiki"
              />

              <div className="comm-vote-box">
                <button
                  type="button"
                  className={`comm-vote-btn ${upvotedIds.includes(selectedPost.id) ? 'is-voted' : ''}`}
                  onClick={() => toggleUpvote(selectedPost.id)}
                >
                  ▲ 추천 <strong>{displayVotes}</strong>
                </button>
                <button type="button" className="win98-btn" onClick={goList}>
                  ≡ 목록으로
                </button>
              </div>
            </div>

            {/* Comments & Replies */}
            <div className="comm-comments">
              <div className="comm-cmt-header">
                전체 댓글 <strong>{postComments.length}</strong>개
                {searchQuery && hasCommentMatch(selectedPost.id) && (
                  <span className="comm-cmt-hit" style={{ marginLeft: 8 }}>
                    “{searchQuery}” 일치 댓글 포함
                  </span>
                )}
              </div>

              <div className="comm-cmt-list">
                {postComments.map((c) => {
                  const hit = q && (c.text.toLowerCase().includes(q) || c.author.toLowerCase().includes(q))
                  return (
                    <div
                      key={c.id}
                      className={`comm-cmt-item ${c.isReply ? 'is-reply' : ''} ${hit ? 'is-hit' : ''}`}
                    >
                      <div className="comm-cmt-author">
                        {c.isReply && <span className="comm-reply-arrow">└ </span>}
                        <strong>{c.author}</strong>
                        {c.isOp && <span className="comm-op-badge">글쓴이</span>}
                        {c.ip && <span className="comm-ip">({c.ip})</span>}
                        <span className="comm-cmt-date">{c.date}</span>
                        {c.votes && c.votes > 0 && (
                          <span className="comm-cmt-votes">▲ {c.votes}</span>
                        )}
                      </div>
                      <div className="comm-cmt-text">
                        <RichText
                          text={c.text}
                          collectedClues={collectedClues}
                          onCollectClue={onCollectClue}
                          theme="wiki"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <form className="comm-cmt-form" onSubmit={submitComment}>
                <input
                  type="text"
                  className="win98-input comm-cmt-input"
                  placeholder="메모 겸 댓글 남기기 (현재 세션에 저장됩니다)..."
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                />
                <button type="submit" className="win98-btn win98-btn-primary">
                  등록
                </button>
              </form>
            </div>

            {lightboxOpen && selectedPost.image && (
              <ImageLightbox
                src={selectedPost.image}
                title={selectedPost.title}
                caption={selectedPost.imageCaption}
                source={selectedPost.imageSource}
                onClose={() => setLightboxOpen(false)}
              />
            )}
          </article>
        )}
      </div>
    </div>
  )
}
