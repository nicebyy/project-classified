import { STARTER_CLUE_IDS } from '../data/clues'
import { RELATION_SLOTS, REPORT_CHAPTERS } from '../data/reports'
import type { AppId, GameSave, GameSettings, SaveSlotRecord } from '../types'

export const AUTOSAVE_KEY = 'ryeongha_1143khz_save_v1'
export const SETTINGS_KEY = 'ryeongha_settings_v1'
export const SLOTS_KEY = 'ryeongha_save_slots_v1'

export const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  masterVolume: 80,
  displayMode: 'windowed',
  windowWidth: 1280,
  windowHeight: 820,
  crtEnabled: true,
  crtIntensity: 'mid',
  textScale: 'normal',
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
