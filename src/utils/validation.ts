import { CLUE_MAP } from '../data/clues'
import type { ReportBlank } from '../types'

export function normalizeAnswer(s: string): string {
  return s.replace(/[\s\-·]/g, '').toLowerCase()
}

export function isBlankValueCorrect(blank: ReportBlank, rawValue: string): boolean {
  const val = normalizeAnswer(rawValue)
  if (!val) return false
  for (const cid of blank.acceptedClueIds) {
    const clue = CLUE_MAP[cid]
    if (!clue) continue
    if (normalizeAnswer(clue.label) === val) return true
    if (clue.aliases?.some((al) => normalizeAnswer(al) === val)) return true
  }
  if (blank.acceptedTexts?.some((t) => normalizeAnswer(t) === val)) return true
  return false
}
