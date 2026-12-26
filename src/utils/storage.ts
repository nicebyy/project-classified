import { STARTER_CLUE_IDS } from '../data/clues'
import { MORSE_SAMPLES } from '../data/radioAndMap'
import { RELATION_SLOTS, REPORT_CHAPTERS } from '../data/reports'
import type {
  AppId,
  ChapterCheckpoint,
  EndingTier,
  EpisodeAchievements,
  GameSave,
  GameSettings,
  SaveSlotRecord,
} from '../types'

export const AUTOSAVE_KEY = 'ryeongha_1143khz_save_v1'
export const SETTINGS_KEY = 'ryeongha_settings_v1'
export const SLOTS_KEY = 'ryeongha_save_slots_v1'
export const CHECKPOINTS_KEY = 'ryeongha_chapter_checkpoints_v1'
export const ACHIEVEMENTS_KEY = 'ryeongha_achievements_v1'

export const CHAPTER_CHECKPOINT_LABELS: Record<number, string> = {
  1: '제1장 시작 · 시작 벨소리',
  2: '제2장 시작 · 운암저수지',
  3: '제3장 시작 · 4자리 계측 코드',
  4: '제4장 시작 · 박도현과 E-7',
  5: '제5장 시작 · 윤서연과 B3',
  6: '제6장 시작 · 12월 30일 새벽',
  7: '최종 · 6장 완료 (결말 직전)',
}

export const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  masterVolume: 80,
  displayMode: 'windowed',
  windowWidth: 1280,
  windowHeight: 820,
  crtEnabled: true,
  crtIntensity: 'mid',
  textScale: 'normal',
  uiScale: 100,
}

export const ALL_APP_IDS: AppId[] = [
  'messenger',
  'wiki',
  'community',
  'bbs',
  'docs',
  'media',
  'report',
  'mail',
  'notepad',
]

export const INITIAL_UNLOCKED_APPS: AppId[] = ['messenger', 'mail', 'notepad']

export function createFreshSave(episodeId = 'ep01_ryeongha', started = true): GameSave {
  return {
    episodeId,
    started,
    introSeen: false,
    visitedApps: [],
    unlockedApps: [...INITIAL_UNLOCKED_APPS],
    notepadText: '',
    collectedClues: [...STARTER_CLUE_IDS],
    visitedWiki: ['main'],
    unlockedWiki: [],
    unlockedDocs: [],
    readBbs: [],
    readCommunity: [],
    communityUpvotes: [],
    communityComments: {},
    readDocs: [],
    readMails: [],
    draftAnswers: {},
    solvedBlanks: [],
    solvedChapters: [],
    relationAnswers: {},
    solvedRelations: [],
    endingChoice: null,
    endingSeen: false,
    endingTier: null,
    decodedMorse: [],
    triangulated: false,
  }
}

export function computeProgressPct(save: GameSave): number {
  const totalBlanks = REPORT_CHAPTERS.reduce((s, c) => s + c.blanks.length, 0)
  return Math.round(
    ((save.solvedBlanks.length + save.solvedRelations.length) /
      (totalBlanks + RELATION_SLOTS.length)) *
      100
  )
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function persistSettings(settings: GameSettings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage errors
  }
}

export function loadAutosave(): GameSave | null {
  try {
    const raw = window.localStorage.getItem(AUTOSAVE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<GameSave>
    return {
      ...createFreshSave(parsed.episodeId || 'ep01_ryeongha', Boolean(parsed.started)),
      ...parsed,
      // Backward compatibility for older saves created before progressive app unlock / community addition
      unlockedApps: (() => {
        if (!parsed.unlockedApps) return [...ALL_APP_IDS]
        if (parsed.unlockedApps.includes('bbs') && !parsed.unlockedApps.includes('community')) {
          return [...parsed.unlockedApps, 'community']
        }
        return parsed.unlockedApps
      })(),
      notepadText: parsed.notepadText ?? '',
      readCommunity: parsed.readCommunity ?? [],
      communityUpvotes: parsed.communityUpvotes ?? [],
      communityComments: parsed.communityComments ?? {},
      decodedMorse: parsed.decodedMorse ?? [],
      triangulated: Boolean(parsed.triangulated),
      endingTier: parsed.endingTier ?? null,
      collectedClues: Array.from(new Set([...STARTER_CLUE_IDS, ...(parsed.collectedClues || [])])),
    }
  } catch {
    return null
  }
}

export function persistAutosave(save: GameSave) {
  try {
    window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(save))
  } catch {
    // ignore
  }
}

export function clearAutosave() {
  try {
    window.localStorage.removeItem(AUTOSAVE_KEY)
  } catch {
    // ignore
  }
}

export function loadSaveSlots(): (SaveSlotRecord | null)[] {
  try {
    const raw = window.localStorage.getItem(SLOTS_KEY)
    if (!raw) return [null, null, null]
    const parsed = JSON.parse(raw) as (SaveSlotRecord | null)[]
    return [parsed[0] || null, parsed[1] || null, parsed[2] || null]
  } catch {
    return [null, null, null]
  }
}

export function persistSaveSlots(slots: (SaveSlotRecord | null)[]) {
  try {
    window.localStorage.setItem(SLOTS_KEY, JSON.stringify(slots))
  } catch {
    // ignore
  }
}

export function formatKoreanNow(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function normalizeLoadedSave(parsed: Partial<GameSave>): GameSave {
  return {
    ...createFreshSave(parsed.episodeId || 'ep01_ryeongha', Boolean(parsed.started)),
    ...parsed,
    unlockedApps: (() => {
      if (!parsed.unlockedApps) return [...ALL_APP_IDS]
      if (parsed.unlockedApps.includes('bbs') && !parsed.unlockedApps.includes('community')) {
        return [...parsed.unlockedApps, 'community']
      }
      return parsed.unlockedApps
    })(),
    notepadText: parsed.notepadText ?? '',
    readCommunity: parsed.readCommunity ?? [],
    communityUpvotes: parsed.communityUpvotes ?? [],
    communityComments: parsed.communityComments ?? {},
    decodedMorse: parsed.decodedMorse ?? [],
    triangulated: Boolean(parsed.triangulated),
    endingTier: parsed.endingTier ?? null,
    collectedClues: Array.from(new Set([...STARTER_CLUE_IDS, ...(parsed.collectedClues || [])])),
  }
}

export function buildChapterCheckpoint(chapter: number, save: GameSave): ChapterCheckpoint {
  const safeChapter = Math.min(7, Math.max(1, chapter))
  const snapshot: GameSave = JSON.parse(JSON.stringify({ ...save, started: true, introSeen: true })) as GameSave
  return {
    episodeId: snapshot.episodeId || 'ep01_ryeongha',
    chapter: safeChapter,
    label: CHAPTER_CHECKPOINT_LABELS[safeChapter] || `제${safeChapter}장`,
    savedAt: formatKoreanNow(),
    progressPct: computeProgressPct(snapshot),
    chaptersDone: snapshot.solvedChapters.length,
    cluesCount: snapshot.collectedClues.length,
    data: snapshot,
  }
}

export function loadCheckpoints(): Record<number, ChapterCheckpoint> {
  try {
    const raw = window.localStorage.getItem(CHECKPOINTS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ChapterCheckpoint>
    const result: Record<number, ChapterCheckpoint> = {}
    for (const [k, v] of Object.entries(parsed)) {
      const ch = Number(k)
      if (!Number.isFinite(ch) || !v?.data) continue
      result[ch] = {
        ...v,
        chapter: ch,
        data: normalizeLoadedSave(v.data),
      }
    }
    return result
  } catch {
    return {}
  }
}

export function persistCheckpoints(map: Record<number, ChapterCheckpoint>) {
  try {
    window.localStorage.setItem(CHECKPOINTS_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors
  }
}

export function createEmptyAchievements(): EpisodeAchievements {
  return {
    unlockedEndings: [],
    completedChapters: [],
    relationsComplete: false,
    ciphersUnlocked: false,
    allMorseDecoded: false,
    triangulationDone: false,
  }
}

export function loadAchievements(): Record<string, EpisodeAchievements> {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, Partial<EpisodeAchievements>>
    const result: Record<string, EpisodeAchievements> = {}
    for (const [epId, val] of Object.entries(parsed)) {
      result[epId] = {
        ...createEmptyAchievements(),
        ...val,
        unlockedEndings: Array.isArray(val.unlockedEndings) ? val.unlockedEndings : [],
        completedChapters: Array.isArray(val.completedChapters) ? val.completedChapters : [],
      }
    }
    return result
  } catch {
    return {}
  }
}

export function persistAchievements(map: Record<string, EpisodeAchievements>) {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors
  }
}

export function mergeSaveIntoAchievements(
  current: EpisodeAchievements | undefined,
  save: GameSave,
  newlySeenEnding?: EndingTier
): EpisodeAchievements {
  const base = current ?? createEmptyAchievements()
  const endings = new Set<EndingTier>(base.unlockedEndings)
  if (newlySeenEnding) endings.add(newlySeenEnding)
  if (save.endingSeen && save.endingTier) endings.add(save.endingTier)

  const chapters = new Set<number>([...base.completedChapters, ...save.solvedChapters])
  const relationsComplete = base.relationsComplete || save.solvedRelations.length >= RELATION_SLOTS.length
  const ciphersUnlocked =
    base.ciphersUnlocked || (save.unlockedDocs.includes('doc_06') && save.unlockedWiki.includes('archive_0217'))
  const decodedList = save.decodedMorse ?? []
  const allMorseDecoded = base.allMorseDecoded || MORSE_SAMPLES.every((s) => decodedList.includes(s.id))
  const triangulationDone = base.triangulationDone || Boolean(save.triangulated)

  return {
    unlockedEndings: Array.from(endings),
    completedChapters: Array.from(chapters).sort((a, b) => a - b),
    relationsComplete,
    ciphersUnlocked,
    allMorseDecoded,
    triangulationDone,
  }
}

export function computeAchievementCounts(ach: EpisodeAchievements | undefined) {
  const a = ach ?? createEmptyAchievements()
  const endingsCount = a.unlockedEndings.length
  const bonusCount = [a.relationsComplete, a.ciphersUnlocked, a.allMorseDecoded, a.triangulationDone].filter(
    Boolean
  ).length
  const totalCount = endingsCount + bonusCount
  const totalMax = 7 // 3 endings + 4 bonus achievements
  return { endingsCount, endingsMax: 3, bonusCount, bonusMax: 4, totalCount, totalMax }
}
