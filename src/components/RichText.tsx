import React from 'react'

interface RichTextProps {
  text: string
  collectedClues: string[]
  visitedWiki?: string[]
  onCollectClue: (id: string) => void
  onOpenWiki?: (id: string) => void
  theme?: 'wiki' | 'bbs' | 'paper'
}

function renderInline(
  line: string,
  collectedClues: string[],
  visitedWiki: string[],
  onCollectClue: (id: string) => void,
  onOpenWiki?: (id: string) => void,
  theme: 'wiki' | 'bbs' | 'paper' = 'wiki'
): React.ReactNode[] {
  // Match tokens: {{clue:id|label}}, [[wikiId|label]], [REDACTED:desc], **bold**, `code`
  const tokenRegex = /(\{\{clue:([^|}]+)\|([^}]+)\}\}|\[\[([^|\]]+)\|([^\]]+)\]\]|\[REDACTED:([^\]]+)\]|\*\*([^*]+)\*\*|`([^`]+)`)/g
  const nodes: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  let keyIdx = 0

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index))
    }

    if (match[2] && match[3]) {
      const clueId = match[2].trim()
      const label = match[3]
      const collected = collectedClues.includes(clueId)
      nodes.push(
        <button
          key={`clue-${keyIdx++}`}
          type="button"
          className={`clue-token clue-token--${theme} ${collected ? 'is-collected' : ''}`}
          title={collected ? '수집된 단서 (보고서에서 사용 가능)' : '클릭하여 단서 수첩에 수집'}
          onClick={(e) => {
            e.stopPropagation()
            onCollectClue(clueId)
          }}
        >
          {collected ? '✓ ' : '+ '}
          {label}
        </button>
      )
    } else if (match[4] && match[5]) {
      const wikiId = match[4].trim()
      const label = match[5]
      const visited = visitedWiki.includes(wikiId)
      nodes.push(
        <button
          key={`link-${keyIdx++}`}
          type="button"
          className={`wiki-link ${visited ? 'is-visited' : ''}`}
          onClick={() => onOpenWiki?.(wikiId)}
        >
          {label}
        </button>
      )
    } else if (match[6]) {
      nodes.push(
        <span key={`red-${keyIdx++}`} className="redacted-block" title={`검열됨: ${match[6]}`}>
          {match[6]}
        </span>
      )
    } else if (match[7]) {
      nodes.push(
        <strong key={`b-${keyIdx++}`}>
          {renderInline(match[7], collectedClues, visitedWiki, onCollectClue, onOpenWiki, theme)}
        </strong>
      )
    } else if (match[8]) {
      nodes.push(
        <code key={`c-${keyIdx++}`} className="inline-code">
          {match[8]}
        </code>
      )
    }

    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex))
  }

  return nodes
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  const cells: string[] = []
  let buf = ''
  let braceDepth = 0
  let bracketDepth = 0

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]
    const next = trimmed[i + 1]
    if (ch === '{' && next === '{') {
      braceDepth++
      buf += '{{'
      i++
      continue
    }
    if (ch === '}' && next === '}' && braceDepth > 0) {
      braceDepth--
      buf += '}}'
      i++
      continue
    }
    if (ch === '[' && next === '[') {
      bracketDepth++
      buf += '[['
      i++
      continue
    }
    if (ch === ']' && next === ']' && bracketDepth > 0) {
      bracketDepth--
      buf += ']]'
      i++
      continue
    }
    if (ch === '|' && braceDepth === 0 && bracketDepth === 0) {
      cells.push(buf.trim())
      buf = ''
      continue
    }
    buf += ch
  }
  cells.push(buf.trim())
  return cells
}

export const RichText: React.FC<RichTextProps> = ({
  text,
  collectedClues,
  visitedWiki = [],
  onCollectClue,
  onOpenWiki,
  theme = 'wiki',
}) => {
  const lines = text.split('\n')
  const blocks: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Markdown Table
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|---')) {
      const headerCells = splitTableRow(line)
      i += 2
      const bodyRows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(splitTableRow(lines[i]))
        i++
      }
      blocks.push(
        <div key={`tbl-${i}`} className="rt-table-wrap">
          <table className="rt-table">
            <thead>
              <tr>
                {headerCells.map((h, hi) => (
                  <th key={hi}>{renderInline(h.trim(), collectedClues, visitedWiki, onCollectClue, onOpenWiki, theme)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci}>{renderInline(cell.trim(), collectedClues, visitedWiki, onCollectClue, onOpenWiki, theme)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      continue
    }

    // Heading
    if (line.startsWith('### ')) {
      blocks.push(
        <h3 key={`h-${i}`} className="rt-h3">
          {renderInline(line.slice(4), collectedClues, visitedWiki, onCollectClue, onOpenWiki, theme)}
        </h3>
      )
      i++
      continue
    }

    // Blockquote
    if (line.startsWith('> ')) {
      blocks.push(
        <blockquote key={`q-${i}`} className="rt-quote">
          {renderInline(line.slice(2), collectedClues, visitedWiki, onCollectClue, onOpenWiki, theme)}
        </blockquote>
      )
      i++
      continue
    }

    // Bullet list
    if (line.startsWith('- ') || /^\d+\.\s/.test(line)) {
      const items: { ordered: boolean; content: string }[] = []
      const ordered = /^\d+\.\s/.test(line)
      while (i < lines.length && (ordered ? /^\d+\.\s/.test(lines[i]) : lines[i].startsWith('- '))) {
        items.push({
          ordered,
          content: ordered ? lines[i].replace(/^\d+\.\s/, '') : lines[i].slice(2),
        })
        i++
      }
      const Tag = ordered ? 'ol' : 'ul'
      blocks.push(
        <Tag key={`ul-${i}`} className="rt-list">
          {items.map((it, ii) => (
            <li key={ii}>{renderInline(it.content, collectedClues, visitedWiki, onCollectClue, onOpenWiki, theme)}</li>
          ))}
        </Tag>
      )
      continue
    }

    // Empty line
    if (line.trim() === '') {
      blocks.push(<div key={`sp-${i}`} className="rt-spacer" />)
      i++
      continue
    }

    // Paragraph
    blocks.push(
      <p key={`p-${i}`} className="rt-p">
        {renderInline(line, collectedClues, visitedWiki, onCollectClue, onOpenWiki, theme)}
      </p>
    )
    i++
  }

  return <div className={`rt-root rt-theme--${theme}`}>{blocks}</div>
}
