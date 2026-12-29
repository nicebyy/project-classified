export type Ep2RoomId = 'office' | 'storage' | 'survey' | 'chamber'

export type Ep2ItemId =
  | 'brass_key'
  | 'battery'
  | 'map_1995'
  | 'wire_brush'
  | 'acetone'
  | 'hanji'
  | 'ink_pad'
  | 'rubbing_kit'
  | 'uv_body'
  | 'uv_lamp'
  | 'stake_rubbing'
  | 'map_1938'
  | 'compass'
  | 'ledger_1938'
  | 'box_key'
  | 'seal_talisman'
  | 'blueprint_13'

export type Ep2OverlayMode =
  | 'none'
  | 'laptop'
  | 'workbench_stake'
  | 'map_board'
  | 'uv_ledger'
  | 'uv_wall'
  | 'relic_box'
  | 'cabinet_lock'
  | 'survey_padlock'
  | 'chamber_altar'

export type Ep2EndingId = 'normal' | 'true' | 'hidden_reseal' | 'hidden_pull'

export type Ep2LaptopAppId = 'messenger' | 'wiki' | 'community' | 'docs' | 'report' | 'notepad'

export interface Ep2ItemDef {
  id: Ep2ItemId
  name: string
  icon: string
  shortDesc: string
  inspectTitle: string
  inspectBody: string
  inspectDetail?: string
  uvRevealText?: string
  combinableWith?: Ep2ItemId
  combineResult?: Ep2ItemId
  combineLabel?: string
}

export interface Ep2Hotspot {
  id: string
  label: string
  /** Percentage bounding box (0..100) fallback & zoom origin center */
  x: number
  y: number
  w: number
  h: number
  /** Exact SVG polygon points (0..100 coordinate space) tracing the real object silhouette */
  polygon?: string
  cursor?: 'inspect' | 'move' | 'use' | 'laptop' | 'pickup'
  hintVerb?: string
  /** If true, clicking smoothly zooms the room camera into this object before inspecting */
  zoomInspect?: {
    title: string
    caption: string
  }
}

export interface Ep2RoomDef {
  id: Ep2RoomId
  name: string
  subtitle: string
  eraTag: string
  image: string
  footstepSurface: 'wood' | 'concrete' | 'gravel' | 'stone'
  ambience: 'office' | 'storage' | 'survey' | 'chamber'
  hotspots: Ep2Hotspot[]
}

export interface Ep2Save {
  episodeId: 'ep02_ironstake'
  started: boolean
  introSeen: boolean
  currentRoom: Ep2RoomId
  visitedRooms: Ep2RoomId[]
  /** Items currently carried by the player (removed when combined) */
  inventory: Ep2ItemId[]
  /** Items ever picked up / crafted (prevents re-pickup loops) */
  obtainedItems: Ep2ItemId[]
  /** World puzzle flags */
  flags: {
    keyFoundOnBoard: boolean
    drawerUnlocked: boolean
    drawerLooted: boolean
    shelfBrushTaken: boolean
    shelfAcetoneTaken: boolean
    shelfHanjiTaken: boolean
    cabinetUnlocked: boolean
    cabinetLooted: boolean
    stakeRustProgress: number // 0..100
    stakeTarProgress: number // 0..100
    stakeRubbingDone: boolean
    surveyPadlockUnlocked: boolean
    tableMapTaken: boolean
    tableCompassTaken: boolean
    tableLedgerTaken: boolean
    uvWallRevealed: boolean
    boxKeyTaken: boolean
    uvLedgerScanned: boolean
    mapAligned: boolean
    boxTapeRipped: boolean
    boxClaspsOpen: boolean
    boxZodiacUnlocked: boolean
    boxOpened: boolean
    chamberUnlocked: boolean
    reportSubmitted: boolean
    laptopBootedOnce: boolean
    seismicChecked: boolean
    wikiChecked: boolean
    galleryChecked: boolean
  }
  /** Laptop state */
  unlockedLaptopApps: Ep2LaptopAppId[]
  seenMsgIds: string[]
  notepadText: string
  draftReport: Record<string, string>
  solvedReportBlanks: string[]
  solvedReportChapters: number[]
  collectedClues: string[]
  readCommunityIds: string[]
  readWikiIds: string[]
  readDocIds: string[]
  /** Ending state */
  endingId: Ep2EndingId | null
  endingSeen: boolean
}

export interface Ep2MsgEvent {
  id: string
  time: string
  sender: 'sujin' | 'system'
  text: string
  condition: (save: Ep2Save) => boolean
}

export interface Ep2ReportBlank {
  id: string
  acceptedTexts: string[]
  placeholder: string
}

export interface Ep2ReportChapter {
  id: number
  title: string
  segments: Array<{ type: 'text'; text: string } | { type: 'blank'; blankId: string }>
  blanks: Ep2ReportBlank[]
  completionMessage: string
}
