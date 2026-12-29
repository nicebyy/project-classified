// Photorealistic artifact image mapping for EVERY EP.02 and EP.03 inventory item.
// Zero Unicode emojis in escape-room bags or artifact viewers.

export interface ItemVisualAsset {
  src: string
  filter?: string
}

export const ITEM_VISUALS: Record<string, ItemVisualAsset> = {
  // ── EP.02 (말뚝) ──
  brass_key: { src: './images/items/brass_key.jpg' },
  battery: { src: './images/items/uv_lamp.jpg', filter: 'saturate(0.15) brightness(0.92) contrast(1.18)' },
  map_1995: { src: './images/items/map_1995.jpg', filter: 'contrast(1.12) saturate(0.85)' },
  wire_brush: { src: './images/items/wire_brush.jpg' },
  acetone: { src: './images/items/acetone.jpg' },
  hanji: { src: './images/items/hanji.jpg', filter: 'brightness(1.06) contrast(0.96)' },
  ink_pad: { src: './images/items/cinnabar_ink.jpg', filter: 'saturate(0) contrast(1.35) brightness(0.75)' },
  rubbing_kit: { src: './images/items/hanji.jpg', filter: 'sepia(0.35) contrast(1.22)' },
  uv_body: { src: './images/items/uv_lamp.jpg', filter: 'saturate(0) brightness(0.78) contrast(1.08)' },
  uv_lamp: { src: './images/items/uv_lamp.jpg' },
  stake_rubbing: { src: './images/items/stake_rubbing.jpg', filter: 'grayscale(0.75) contrast(1.28)' },
  map_1938: { src: './images/items/map_1938.jpg', filter: 'sepia(0.45) contrast(1.08)' },
  compass: { src: './images/items/compass.jpg' },
  ledger_1938: { src: './images/items/ledger_1938.jpg' },
  box_key: { src: './images/items/brass_key.jpg', filter: 'hue-rotate(-14deg) saturate(1.2) brightness(0.92)' },
  seal_talisman: { src: './images/items/talisman.jpg', filter: 'saturate(1.2) contrast(1.12)' },
  blueprint_13: { src: './images/items/blueprint_13.jpg', filter: 'contrast(1.18) brightness(0.95)' },

  // ── EP.03 (해원: 열세 번째 제령) ──
  manual_book: { src: './images/items/manual_book.jpg', filter: 'sepia(0.28) contrast(1.12)' },
  clean_water: { src: './images/items/clean_water.jpg', filter: 'saturate(0.75) brightness(1.08)' },
  coarse_salt: { src: './images/items/coarse_salt.jpg' },
  red_beans: { src: './images/items/red_beans.jpg' },
  white_rice: { src: './images/items/white_rice.jpg', filter: 'brightness(1.12) saturate(0.6)' },
  incense: { src: './images/items/incense.jpg' },
  broken_bell: { src: './images/items/spirit_bell.jpg', filter: 'saturate(0.18) brightness(0.72) contrast(1.15)' },
  brass_ring: { src: './images/items/compass.jpg', filter: 'sepia(0.5) brightness(0.9)' },
  red_cord: { src: './images/items/spirit_bell.jpg', filter: 'saturate(1.65) hue-rotate(-8deg) contrast(1.12)' },
  spirit_bell: { src: './images/items/spirit_bell.jpg' },
  pure_hanji: { src: './images/items/hanji.jpg', filter: 'brightness(1.12)' },
  cinnabar_ink: { src: './images/items/cinnabar_ink.jpg' },
  obang_talismans: { src: './images/items/talisman.jpg', filter: 'saturate(1.3) contrast(1.15)' },
  cassette_tape: { src: './images/items/cassette_tape.jpg' },
  purify_pouch: { src: './images/items/talisman.jpg', filter: 'hue-rotate(15deg) saturate(1.1)' },
}

export function getItemVisual(id: string): ItemVisualAsset {
  return ITEM_VISUALS[id] ?? { src: './images/items/brass_key.jpg' }
}
