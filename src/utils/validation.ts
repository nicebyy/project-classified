import { CLUE_MAP } from '../data/clues'
import { MORSE_SAMPLES } from '../data/radioAndMap'
import { RELATION_SLOTS, REPORT_CHAPTERS } from '../data/reports'
import type { EndingTier, GameSave, ReportBlank } from '../types'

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
