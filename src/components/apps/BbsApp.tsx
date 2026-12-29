import React, { useMemo, useState } from 'react'
import { BBS_POSTS } from '../../data/bbsPosts'
import { retroAudio } from '../../utils/audio'
import { RichText } from '../RichText'

interface BbsAppProps {
  collectedClues: string[]
  solvedChapters: number[]
  currentChapter: number
  readBbs: string[]
  focusPostId?: string | null
  onSelectPost?: (id: string | null) => void
  onCollectClue: (id: string) => void
  onMarkRead: (id: string) => void
}

type Board = '전파연구' | '자유게시판' | '쪽지함'

export const BbsApp: React.FC<BbsAppProps> = ({
  collectedClues,
  solvedChapters,
  currentChapter,
  readBbs,
  focusPostId,
  onSelectPost,
  onCollectClue,
  onMarkRead,
}) => {
  const [board, setBoard] = useState<Board>('전파연구')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [cmd, setCmd] = useState('')
  const [statusMsg, setStatusMsg] = useState('한울통신(HANUL) 백업 터미널 연결됨. [게시글을 읽고 메모장에 핵심 내용을 기록하세요]')

  const visibleAll = useMemo(
    () => BBS_POSTS.filter((p) => (p.minChapter ?? 1) <= currentChapter),
    [currentChapter]
  )
  const hiddenTotal = BBS_POSTS.length - visibleAll.length
  const focusedPost = useMemo(
    () => (focusPostId ? visibleAll.find((p) => p.id === focusPostId) || null : null),
    [visibleAll, focusPostId]
  )
  const effectiveBoard: Board = focusedPost ? focusedPost.board : board
  const posts = useMemo(() => visibleAll.filter((p) => p.board === effectiveBoard), [visibleAll, effectiveBoard])
  const selected = useMemo(() => {
    if (focusedPost && !(focusedPost.unlockChapter && !solvedChapters.includes(focusedPost.unlockChapter))) {
      return focusedPost
    }
    return selectedId ? visibleAll.find((p) => p.id === selectedId) || null : null
  }, [visibleAll, selectedId, focusedPost, solvedChapters])

  const openPost = (id: string) => {
    const p = visibleAll.find((x) => x.id === id)
    if (!p) return
    if (p.unlockChapter && !solvedChapters.includes(p.unlockChapter)) {
      retroAudio.playError()
      setStatusMsg(`손상된 쪽지: 조사 보고서 제${p.unlockChapter}장 완료 시 복원됩니다.`)
      return
    }
    retroAudio.playIeTick()
    setBoard(p.board)
    setSelectedId(id)
    onSelectPost?.(id)
    onMarkRead(id)
    setStatusMsg(`열람 중: [${p.board}] #${p.number} ${p.title}`)
  }

  const handleCmd = (e: React.FormEvent) => {
    e.preventDefault()
    const raw = cmd.trim()
    setCmd('')
    if (!raw) return
    if (raw === 'ls' || raw === 'list' || raw === 'p') {
      setSelectedId(null)
      onSelectPost?.(null)
      setStatusMsg(`[${effectiveBoard}] 목록으로 돌아왔습니다.`)
    } else if (raw === 'b1') {
      setBoard('전파연구'); setSelectedId(null); onSelectPost?.(null)
      setStatusMsg('[전파연구] 게시판으로 이동했습니다.')
    } else if (raw === 'b2') {
      setBoard('자유게시판'); setSelectedId(null); onSelectPost?.(null)
      setStatusMsg('[자유게시판] 게시판으로 이동했습니다.')
    } else if (raw === 'b3' || raw === 'mail') {
      setBoard('쪽지함'); setSelectedId(null); onSelectPost?.(null)
      setStatusMsg('[쪽지함] 게시판으로 이동했습니다.')
    } else if (/^\d+$/.test(raw)) {
      const idx = Number(raw)
      const target = posts.find((p) => p.number === idx)
      if (target) openPost(target.id)
      else setStatusMsg(`#${idx} 번 게시물이 없습니다.`)
    } else {
      setStatusMsg(`알 수 없는 명령: ${raw} (사용 가능: list, b1~b3, mail, 글번호)`)
    }
  }

  return (
    <div className="bbs-screen">
      <div className="bbs-header">
        <div>
          ==================================================================<br />
          &nbsp;&nbsp;한울통신(HANUL-NET) &gt;&gt; 동호회: 전파/무선연구회 &gt;&gt; [{effectiveBoard}] (복원 {visibleAll.length}/{BBS_POSTS.length})<br />
          ==================================================================
        </div>
      </div>

      <div className="bbs-tabs">
        {(['전파연구', '자유게시판', '쪽지함'] as Board[]).map((b, i) => {
          const cnt = visibleAll.filter((p) => p.board === b).length
          return (
            <button
              key={b}
              type="button"
              className={`bbs-tab ${effectiveBoard === b ? 'is-active' : ''}`}
              onClick={() => {
                retroAudio.playIeTick()
                setBoard(b)
                setSelectedId(null)
                onSelectPost?.(null)
              }}
            >
              [{i + 1}] {b} ({cnt})
            </button>
          )
        })}
        {selected && (
          <button
            type="button"
            className="bbs-tab bbs-back-btn"
            onClick={() => {
              retroAudio.playIeTick()
              setSelectedId(null)
              onSelectPost?.(null)
            }}
          >
            [P] 목록으로
          </button>
        )}
      </div>

      <div className="bbs-content">
        {!selected ? (
          <>
            <table className="bbs-table">
              <thead>
                <tr>
                  <th>번호</th>
                  <th>제목</th>
                  <th>작성자</th>
                  <th>날짜</th>
                  <th>조회</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => {
                  const locked = p.unlockChapter !== undefined && !solvedChapters.includes(p.unlockChapter)
                  const isRead = readBbs.includes(p.id)
                  return (
                    <tr
                      key={p.id}
                      className={`bbs-row ${locked ? 'is-locked' : ''} ${isRead ? 'is-read' : ''}`}
                      onClick={() => openPost(p.id)}
                    >
                      <td>{String(p.number).padStart(2, '0')}</td>
                      <td className="bbs-title-cell">
                        {locked ? `[잠금: 제${p.unlockChapter}장 완료 후 복원] ` : isRead ? '✓ ' : '● '}
                        {p.title}
                      </td>
                      <td>
                        {p.author}({p.handle})
                      </td>
                      <td>{p.date.slice(0, 8)}</td>
                      <td>{p.views}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {posts.length === 0 && (
              <div className="bbs-empty-note">이 게시판에는 아직 도착한 글이 없습니다. 보고서 장을 진행하면 새 글이 복원됩니다.</div>
            )}
            {hiddenTotal > 0 && (
              <div className="bbs-hidden-note">
                ※ 아직 복원되지 않은 게시물 {hiddenTotal}건 (조사 보고서 완료 시 순차 공개)
              </div>
            )}
          </>
        ) : (
          <div className="bbs-article">
            <div className="bbs-article-meta">
              <div>제  목: {selected.title}</div>
              <div>
                작성자: {selected.author} ({selected.handle}) &nbsp;|&nbsp; 등록일: {selected.date}
              </div>
              <div className="bbs-divider">
                ------------------------------------------------------------------
              </div>
            </div>
            <div className="bbs-article-body">
              <RichText
                text={selected.body}
                collectedClues={collectedClues}
                onCollectClue={onCollectClue}
                theme="bbs"
              />
            </div>
          </div>
        )}
      </div>

      <div className="bbs-status">{statusMsg}</div>
      <form className="bbs-prompt" onSubmit={handleCmd}>
        <span>명령 (list / b1~b3 / mail / 글번호) &gt;</span>
        <input
          type="text"
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          placeholder="여기에 입력 후 Enter"
        />
      </form>
    </div>
  )
}
