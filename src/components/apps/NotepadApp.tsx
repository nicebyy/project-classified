import React, { useState } from 'react'
import { retroAudio } from '../../utils/audio'

interface NotepadAppProps {
  text: string
  onChange: (next: string) => void
}

export const NotepadApp: React.FC<NotepadAppProps> = ({ text, onChange }) => {
  const [copied, setCopied] = useState(false)

  const insertTimestamp = () => {
    retroAudio.playClick()
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const stamp = `[1999-12-30 ${pad(d.getHours())}:${pad(d.getMinutes())}] `
    onChange(text ? `${text}${text.endsWith('\n') ? '' : '\n'}${stamp}` : stamp)
  }

  const handleCopy = async () => {
    retroAudio.playClick()
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // clipboard unavailable
    }
  }

  const handleClear = () => {
    if (!text.trim()) return
    if (!window.confirm('작성 중인 메모 내용을 모두 지울까요?')) return
    retroAudio.playClick()
    onChange('')
  }

  const lines = text ? text.split('\n').length : 0

  return (
    <div className="notepad-app">
      <div className="notepad-toolbar">
        <button type="button" className="win98-btn" onClick={insertTimestamp}>
          🕒 시각 삽입
        </button>
        <button type="button" className="win98-btn" onClick={handleCopy} disabled={!text}>
          {copied ? '복사됨 ✓' : '📋 전체 복사'}
        </button>
        <button type="button" className="win98-btn" onClick={handleClear} disabled={!text}>
          🗑 지우기
        </button>
        <span className="notepad-autosave">자동 저장됨</span>
      </div>

      <textarea
        className="notepad-textarea"
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          '자유롭게 추리 내용, 날짜, 암호, 의문점을 메모해 보세요.\n' +
          '작성한 메모는 게임 저장/불러오기에 함께 저장됩니다.\n\n' +
          '예) 정파 시각 0217 / 7월 22일 수직구 봉쇄...'
        }
        spellCheck={false}
      />

      <div className="notepad-statusbar">
        <span>{lines}줄</span>
        <span>{text.length}자</span>
      </div>
    </div>
  )
}
