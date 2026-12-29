export type AppId = 'wiki' | 'community' | 'bbs' | 'docs' | 'media' | 'report' | 'mail' | 'messenger' | 'notepad'

export type ClueCategory = '인물' | '지명' | '날짜' | '코드' | '장비' | '사건'

export interface Clue {
  id: string
  label: string
  category: ClueCategory
  shortDesc: string
  /** Optional alternate text forms accepted when typing manually */
  aliases?: string[]
  /** If true, already unlocked when starting the game */
  starter?: boolean
}

export interface WikiTalkComment {
  author: string
  date: string
  text: string
}

export interface WikiDiffLine {
  type: 'same' | 'removed' | 'added'
  text: string
}

export interface WikiArticle {
  id: string
  title: string
  category: string
  lastEdited: string
  editor: string
  body: string // supports [[id|label]] links and {{clue:id|label}} collectible clues
  talk?: WikiTalkComment[]
  diffMeta?: {
    date: string
    editor: string
    ipOrRegion: string
    summary: string
    lines: WikiDiffLine[]
  }
  /** Locked until player enters this password (case/space insensitive) */
  password?: {
    answer: string
    hint: string
    label: string
  }
  /** Locked until a specific chapter is solved */
  unlockChapter?: number
  /** Progressive chapter batch (1..6) when this article arrives */
  minChapter?: number
  /** Clue IDs automatically flagged when this article is viewed */
  autoClues?: string[]
  /** Optional inline archival photo / sketch displayed with the article */
  image?: string
  imageCaption?: string
  imageSource?: string
}

export interface BbsPost {
  id: string
  board: '전파연구' | '자유게시판' | '쪽지함'
  number: number
  title: string
  author: string
  handle: string
  date: string
  views: number
  body: string // supports {{clue:id|label}}
  unlockChapter?: number
  minChapter?: number
  isPrivate?: boolean
}

export type CommunityTag = '공지' | '제보' | '목격' | '분석' | '질문' | '잡담'

export interface CommunityComment {
  id: string
  author: string
  ip?: string
  date: string
  text: string // supports {{clue:id|label}}
  isReply?: boolean
  isOp?: boolean
  votes?: number
}

export interface CommunityPost {
  id: string
  number: number
  tag: CommunityTag
  title: string
  author: string
  ip?: string
  date: string
  views: number
  votes: number
  isHot?: boolean
  minChapter?: number
  body: string // supports {{clue:id|label}}
  image?: string
  imageCaption?: string
  imageSource?: string
  comments: CommunityComment[]
}

export interface OfficialDocTable {
  headers: string[]
  rows: string[][]
}

export interface OfficialDoc {
  id: string
  code: string
  title: string
  agency: string
  date: string
  classification: '일반' | '대외비' | '폐기보류' | '비공개사본' | '개인기록'
  stamp: string
  category: '체신·전파' | '행정·토목' | '보건·기상' | '인사·사건' | '목련사업'
  body: string // supports {{clue:id|label}} and [REDACTED:설명]
  table?: OfficialDocTable
  footnote?: string
  unlockChapter?: number
  minChapter?: number
  password?: {
    answer: string
    hint: string
  }
  /** Optional attached archival photo / blueprint displayed inside the document */
  image?: string
  imageCaption?: string
  imageSource?: string
}

export interface BroadcastLog {
  day: number
  date: string
  code1: string // 구역+수위
  code2: string // 공기/산소+압력
  code3: string // 전원+상태
  code4: string // 인원카운트 (XXYY)
  note: string
  hasCw?: boolean
  cwAuthor?: string
  anomaly?: boolean
}

export interface MorseSample {
  id: string
  date: string
  title: string
  style: string
  wpm: number
  freqHz: number
  morse: string // space separated letters, ' / ' between words
  decodedText: string
  hint: string
  clueId?: string
  unlockChapter?: number
}

export interface PhotoRecord {
  id: string
  code: string
  title: string
  date: string
  source: string
  image: string
  caption: string
  hiddenDetail: string
  clueId?: string
  unlockChapter?: number
}

export interface ReportBlank {
  id: string
  /** Accepted clue IDs or exact normalized strings */
  acceptedClueIds: string[]
  acceptedTexts?: string[]
  placeholder: string
  category: ClueCategory
}

export interface ReportSegment {
  type: 'text' | 'blank'
  text?: string
  blankId?: string
}

export interface ReportRefLink {
  app: AppId
  label: string
  targetId?: string // wiki article id, doc id, bbs id, or media tab
}

export interface ReportChapter {
  id: number
  title: string
  subtitle: string
  objective: string
  hint: string
  recommendedRefs?: ReportRefLink[]
  segments: ReportSegment[]
  blanks: ReportBlank[]
  completionTitle: string
  completionMessage: string
  unlocksMailId?: string
}

export interface RelationSlot {
  id: string
  clueId: string
  role: string
  x: number
  y: number
  hint: string
}

export interface MailItem {
  id: string
  from: string
  date: string
  subject: string
  body: string
  unlockChapter?: number // undefined = available at start
  isAlert?: boolean
}

export interface WindowState {
  id: AppId
  title: string
  isOpen: boolean
  isMinimized: boolean
  isMaximized: boolean
  zIndex: number
  x: number
  y: number
  w: number
  h: number
}

export interface GameSave {
  episodeId?: string
  started: boolean
  introSeen?: boolean
  visitedApps?: AppId[]
  unlockedApps?: AppId[]
  notepadText?: string
  collectedClues: string[]
  visitedWiki: string[]
  unlockedWiki: string[]
  unlockedDocs: string[]
  readBbs: string[]
  readCommunity?: string[]
  communityUpvotes?: string[]
  communityComments?: Record<string, CommunityComment[]>
  readDocs: string[]
  readMails: string[]
  draftAnswers: Record<string, string> // blankId -> text or clue label
  solvedBlanks: string[]
  solvedChapters: number[]
  relationAnswers: Record<string, string> // slotId -> clue label
  solvedRelations: string[]
  endingChoice: string | null
  endingSeen: boolean
  endingTier?: EndingTier | null
  decodedMorse?: string[]
  triangulated?: boolean
}

export type EndingTier = 'normal' | 'true' | 'hidden'

export interface EpisodeMeta {
  id: string
  code: string
  title: string
  subtitle: string
  era: string
  location: string
  status: 'playable' | 'coming_soon'
  playtime: string
  summary: string
  coverImage?: string
}

export type DisplayMode = 'windowed' | 'fullscreen'
export type CrtIntensity = 'low' | 'mid' | 'high'
export type TextScale = 'normal' | 'large' | 'xlarge' | 'xxlarge'
export type UiScale = 100 | 115 | 125 | 150

export interface GameSettings {
  muted: boolean
  masterVolume: number // 0 to 100
  displayMode: DisplayMode
  windowWidth: number
  windowHeight: number
  crtEnabled: boolean
  crtIntensity: CrtIntensity
  textScale: TextScale
  uiScale?: UiScale
}

export interface SaveSlotRecord {
  slot: 1 | 2 | 3
  savedAt: string
  episodeId: string
  episodeTitle: string
  progressPct: number
  chaptersDone: number
  cluesCount: number
  data: GameSave
}

export interface ChapterCheckpoint {
  episodeId: string
  chapter: number // 1..6 (제N장 시작 시점), 7 (6장 완료 / 최종)
  label: string
  savedAt: string
  progressPct: number
  chaptersDone: number
  cluesCount: number
  data: GameSave
}

export interface EpisodeAchievements {
  unlockedEndings: EndingTier[]
  completedChapters: number[]
  relationsComplete: boolean
  ciphersUnlocked: boolean
  allMorseDecoded: boolean
  triangulationDone: boolean
  ep3Unlocked?: boolean
}

export interface ElectronAPI {
  isElectron: boolean
  setFullscreen: (flag: boolean) => Promise<boolean>
  isFullscreen: () => Promise<boolean>
  setWindowSize: (width: number, height: number) => Promise<boolean>
  setZoomFactor?: (factor: number) => Promise<number>
  quit: () => Promise<void>
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}
