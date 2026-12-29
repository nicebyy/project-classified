import { CLUE_MAP } from '../data/clues'
import { MORSE_SAMPLES } from '../data/radioAndMap'
import { RELATION_SLOTS, REPORT_CHAPTERS } from '../data/reports'
import type { EndingTier, GameSave, RelationSlot, ReportBlank } from '../types'

export function normalizeAnswer(s: string): string {
  return s
    .replace(/[\s\-·_/,.:;'"“”‘’()[\]{}]/g, '')
    .toLowerCase()
}

function stripParenthetical(s: string): string {
  return s.replace(/\([^)]*\)/g, '').trim()
}

function stripKoreanSuffix(s: string): string {
  const suffixes = ['에서', '부터', '까지', '으로', '라는', '이란', '이었', '였다', '이다', '은', '는', '이', '가', '을', '를', '에', '의', '로', '도', '만']
  for (const suf of suffixes) {
    if (s.length >= suf.length + 2 && s.endsWith(suf)) {
      return s.slice(0, -suf.length)
    }
  }
  return s
}

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= n; j++) {
      const temp = dp[j]
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
      prev = temp
    }
  }
  return dp[n]
}

/** Normalize Korean date formats like "1992년 7월 14일", "92.7.14", "1992/07/14", "2000년 1월 1일 2시 17분" */
function normalizeDateLike(s: string): string | null {
  const cleaned = s.trim()
  const full = cleaned.match(/^(?:(\d{2,4})\s*[.\-/년]\s*)?(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?(?:\s*(?:새벽|오전|오후)?\s*(\d{1,2})\s*[:시]\s*(\d{1,2})\s*분?)?$/)
  if (!full) return null
  let [, y, mo, d, h, mi] = full
  if (y) {
    if (y.length === 2) {
      y = Number(y) >= 50 ? `19${y}` : `20${y}`
    }
  }
  const mm = mo.padStart(2, '0')
  const dd = d.padStart(2, '0')
  const base = y ? `${y}-${mm}-${dd}` : `${mm}-${dd}`
  if (h !== undefined && mi !== undefined) {
    return `${base} ${h.padStart(2, '0')}:${mi.padStart(2, '0')}`
  }
  return base
}

/** Determine whether a string should be matched strictly (dates, numbers, codes) vs allowing minor Hangul typos */
function isStrictToken(norm: string): boolean {
  if (!norm) return true
  const digitCount = (norm.match(/\d/g) || []).length
  // Purely numeric, dates, short codes like E7, B2, 03, 033, 1143khz, hl0dhy
  if (digitCount > 0 && norm.length <= 5) return true
  if (digitCount / norm.length >= 0.45) return true
  return false
}

export function isCandidateMatch(candidate: string, rawValue: string, allowFuzzy = true): boolean {
  const trimmedRaw = rawValue.trim()
  if (!trimmedRaw) return false

  const normInput = normalizeAnswer(trimmedRaw)
  const normCand = normalizeAnswer(candidate)
  if (!normInput || !normCand) return false

  // 1. Exact normalized match
  if (normInput === normCand) return true

  // 2. Match ignoring parenthetical explanations on candidate (e.g. "냉각제 PCB (독성 기름)" -> "냉각제 PCB")
  const bareCand = normalizeAnswer(stripParenthetical(candidate))
  if (bareCand && normInput === bareCand) return true

  // 3. Date normalization equivalence (strict digits — no fuzzy errors on dates!)
  const dInput = normalizeDateLike(trimmedRaw)
  const dCand = normalizeDateLike(candidate)
  if (dInput && dCand) {
    if (dInput === dCand) return true
    // Allow omitting year only when candidate has a date & input matches MM-DD (or MM-DD HH:MM)
    if (dCand.length >= 10 && dCand.endsWith(dInput) && dInput.length >= 5) return true
    // Allow omitting time when matching full timestamp date (e.g. "1999-12-30" vs "1999-12-30 02:18")
    if (dCand.length > 10 && dInput.length === 10 && dCand.startsWith(dInput)) return true
  }

  // 4. Korean trailing particle tolerance (e.g. "운암저수지에", "권오성이", "목련사업을")
  const strippedInput = stripKoreanSuffix(normInput)
  if (strippedInput !== normInput) {
    if (strippedInput === normCand || (bareCand && strippedInput === bareCand)) return true
  }

  // 5. Fuzzy match (typo tolerance) for non-numeric Hangul/English phrase answers
  if (allowFuzzy && !isStrictToken(bareCand || normCand) && !isStrictToken(normInput)) {
    const targets = bareCand && bareCand !== normCand ? [normCand, bareCand] : [normCand]
    for (const target of targets) {
      const len = target.length
      if (len < 3) continue
      const maxDist = len >= 6 ? 2 : 1
      if (Math.abs(strippedInput.length - len) <= maxDist && levenshtein(strippedInput, target) <= maxDist) {
        return true
      }
      if (Math.abs(normInput.length - len) <= maxDist && levenshtein(normInput, target) <= maxDist) {
        return true
      }
    }
  }

  return false
}

export function isBlankValueCorrect(blank: ReportBlank, rawValue: string): boolean {
  const trimmed = rawValue.trim()
  if (!trimmed) return false
  const allowFuzzy = blank.category !== '날짜' && blank.category !== '코드'

  for (const cid of blank.acceptedClueIds) {
    const clue = CLUE_MAP[cid]
    if (!clue) continue
    if (isCandidateMatch(clue.label, trimmed, allowFuzzy)) return true
    if (clue.aliases?.some((al) => isCandidateMatch(al, trimmed, allowFuzzy))) return true
  }
  if (blank.acceptedTexts?.some((t) => isCandidateMatch(t, trimmed, allowFuzzy))) return true
  return false
}

export function isRelationValueCorrect(slot: RelationSlot, rawValue: string): boolean {
  const trimmed = rawValue.trim()
  if (!trimmed) return false
  const clue = CLUE_MAP[slot.clueId]
  if (!clue) return false
  if (isCandidateMatch(clue.label, trimmed, true)) return true
  if (clue.aliases?.some((al) => isCandidateMatch(al, trimmed, true))) return true
  return false
}

export interface EndingStatus {
  tier: EndingTier
  allChaptersDone: boolean
  relationsComplete: boolean
  ciphersUnlocked: boolean
  allMorseDecoded: boolean
  triangulationDone: boolean
  decodedMorseCount: number
  totalMorseCount: number
  doc06Unlocked: boolean
  archive0217Unlocked: boolean
}

export function computeEndingStatus(save: GameSave): EndingStatus {
  const allChaptersDone = REPORT_CHAPTERS.every((c) => save.solvedChapters.includes(c.id))
  const relationsComplete = save.solvedRelations.length >= RELATION_SLOTS.length
  const doc06Unlocked = save.unlockedDocs.includes('doc_06')
  const archive0217Unlocked = save.unlockedWiki.includes('archive_0217')
  const ciphersUnlocked = doc06Unlocked && archive0217Unlocked
  const decodedList = save.decodedMorse ?? []
  const decodedMorseCount = MORSE_SAMPLES.filter((s) => decodedList.includes(s.id)).length
  const allMorseDecoded = decodedMorseCount >= MORSE_SAMPLES.length
  const triangulationDone = Boolean(save.triangulated)

  let tier: EndingTier = 'normal'
  if (relationsComplete && ciphersUnlocked && allMorseDecoded && triangulationDone) {
    tier = 'hidden'
  } else if (relationsComplete && ciphersUnlocked) {
    tier = 'true'
  }

  return {
    tier,
    allChaptersDone,
    relationsComplete,
    ciphersUnlocked,
    allMorseDecoded,
    triangulationDone,
    decodedMorseCount,
    totalMorseCount: MORSE_SAMPLES.length,
    doc06Unlocked,
    archive0217Unlocked,
  }
}
