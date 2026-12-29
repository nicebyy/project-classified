export type Ep3RoomId = 'shrine' | 'hideout' | 'vestibule' | 'sanctum'

export type Ep3ItemId =
  | 'manual_book'
  | 'clean_water'
  | 'coarse_salt'
  | 'red_beans'
  | 'white_rice'
  | 'incense'
  | 'broken_bell'
  | 'brass_ring'
  | 'red_cord'
  | 'spirit_bell'
  | 'pure_hanji'
  | 'cinnabar_ink'
  | 'obang_talismans'
  | 'cassette_tape'
  | 'purify_pouch'

export type Ep3OverlayMode =
  | 'none'
  | 'manual'
  | 'laptop'
  | 'altar_setup'
  | 'candles'
  | 'cassette'
  | 'obang_board'
  | 'tablets_puzzle'
  | 'craft_bench'
  | 'ritual_sanctum'

export type Ep3EndingId = 'true_exorcism' | 'normal_incomplete' | 'bad_impure' | 'hidden_echo'

export type Ep3LaptopAppId = 'messenger' | 'archive' | 'gallery' | 'roster' | 'notepad'

export interface Ep3ItemDef {
  id: Ep3ItemId
  name: string
  icon: string
  shortDesc: string
  inspectTitle: string
  inspectBody: string
  isManual?: boolean
}

export interface Ep3Hotspot {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  polygon?: string
  verb: string
  zoomInspect?: {
    title: string
    caption: string
  }
}

export interface Ep3RoomDef {
  id: Ep3RoomId
  name: string
  subtitle: string
  eraTag: string
  image: string
  surface: 'wood' | 'dirt' | 'stone'
  ambience: 'shrine' | 'hideout' | 'vestibule' | 'sanctum'
  mood: 'cold' | 'warm' | 'dread' | 'sacred'
  hotspots: Ep3Hotspot[]
}

export interface Ep3Save {
  episodeId: 'ep03_exorcism'
  started: boolean
  introSeen: boolean
  currentRoom: Ep3RoomId
  visitedRooms: Ep3RoomId[]
  inventory: Ep3ItemId[]
  obtainedItems: Ep3ItemId[]
  /** Corruption / Unease meter (0..100). Never causes cheap jumpscares — builds slow tension. */
  impurity: number
  flags: {
    manualTaken: boolean
    manualPagesRead: number[]
    shrineMaterialsTaken: boolean
    altarSetupDone: boolean
    candlesDone: boolean
    chestLooted: boolean
    hideoutMaterialsTaken: boolean
    cassetteListened: boolean
    cassetteCrossoverHeard: boolean
    obangSolved: boolean
    tabletsSolved: boolean
    bellRepaired: boolean
    talismansCrafted: boolean
    pouchCrafted: boolean
    vestibuleEntered: boolean
    sanctumUnlocked: boolean
    saltCirclePct: number
    ritualTalismansPlaced: string[]
    ritualIncenseLit: number
    ritualCallsDone: number // 0..3 batches (12 workers)
    ritualBellRung: number // 0..3 rhythm counts
  }
  seenMsgIds: string[]
  notepadText: string
  endingId: Ep3EndingId | null
  endingSeen: boolean
}
