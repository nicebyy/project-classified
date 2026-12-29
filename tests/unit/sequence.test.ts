import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { BBS_POSTS } from '../../src/data/bbsPosts'
import { CLUE_MAP, CLUES, STARTER_CLUE_IDS } from '../../src/data/clues'
import { COMMUNITY_POSTS } from '../../src/data/communityPosts'
import { OFFICIAL_DOCS } from '../../src/data/officialDocs'
import {
  BROADCAST_LOGS,
  decodeMagnoliaCode,
  MORSE_SAMPLES,
  PHOTO_RECORDS,
  TARGET_POINT,
  TRIANGULATION_POSTS,
} from '../../src/data/radioAndMap'
import { INITIAL_MAILS, RELATION_SLOTS, REPORT_CHAPTERS } from '../../src/data/reports'
import { WIKI_ARTICLES } from '../../src/data/wikiArticles'
import {
  buildChapterCheckpoint,
  computeAchievementCounts,
  createFreshSave,
  mergeSaveIntoAchievements,
} from '../../src/utils/storage'
import { computeEndingStatus, isBlankValueCorrect, isRelationValueCorrect } from '../../src/utils/validation'

function extractClueTokens(text: string): string[] {
  return [...text.matchAll(/\{\{clue:([^|}]+)\|/g)].map((m) => m[1].trim())
}

function extractWikiLinks(text: string): string[] {
  return [...text.matchAll(/\[\[([^|\]]+)\|/g)].map((m) => m[1].trim())
}

describe('데이터 무결성 & 참조 검증', () => {
  it('모든 ID가 중복 없이 고유해야 한다', () => {
    const checkUnique = (ids: string[], label: string) => {
      const seen = new Set<string>()
      const dupes: string[] = []
      for (const id of ids) {
        if (seen.has(id)) dupes.push(id)
        seen.add(id)
      }
      expect(dupes, `${label} 중복 ID`).toEqual([])
    }

    checkUnique(CLUES.map((c) => c.id), 'CLUES')
    checkUnique(WIKI_ARTICLES.map((a) => a.id), 'WIKI_ARTICLES')
    checkUnique(BBS_POSTS.map((p) => p.id), 'BBS_POSTS')
    checkUnique(COMMUNITY_POSTS.map((p) => p.id), 'COMMUNITY_POSTS')
    checkUnique(OFFICIAL_DOCS.map((d) => d.id), 'OFFICIAL_DOCS')
    checkUnique(REPORT_CHAPTERS.map((c) => String(c.id)), 'REPORT_CHAPTERS')
    checkUnique(
      REPORT_CHAPTERS.flatMap((c) => c.blanks.map((b) => b.id)),
      'REPORT_BLANKS'
    )
    checkUnique(RELATION_SLOTS.map((r) => r.id), 'RELATION_SLOTS')
    checkUnique(INITIAL_MAILS.map((m) => m.id), 'INITIAL_MAILS')
  })

  it('모든 {{clue:...}} 토큰과 autoClues/clueId가 유효한 단서 ID를 가리켜야 한다', () => {
    const missing: string[] = []
    for (const a of WIKI_ARTICLES) {
      for (const id of extractClueTokens(a.body)) {
        if (!CLUE_MAP[id]) missing.push(`wiki:${a.id}:${id}`)
      }
      for (const id of a.autoClues || []) {
        if (!CLUE_MAP[id]) missing.push(`wiki-auto:${a.id}:${id}`)
      }
    }
    for (const p of BBS_POSTS) {
      for (const id of extractClueTokens(p.body)) {
        if (!CLUE_MAP[id]) missing.push(`bbs:${p.id}:${id}`)
      }
    }
    for (const d of OFFICIAL_DOCS) {
      for (const id of extractClueTokens(d.body)) {
        if (!CLUE_MAP[id]) missing.push(`doc:${d.id}:${id}`)
      }
    }
    for (const s of MORSE_SAMPLES) {
      if (s.clueId && !CLUE_MAP[s.clueId]) missing.push(`morse:${s.id}:${s.clueId}`)
    }
    for (const ph of PHOTO_RECORDS) {
      if (ph.clueId && !CLUE_MAP[ph.clueId]) missing.push(`photo:${ph.id}:${ph.clueId}`)
    }
    for (const r of RELATION_SLOTS) {
      if (!CLUE_MAP[r.clueId]) missing.push(`rel:${r.id}:${r.clueId}`)
    }
    for (const p of COMMUNITY_POSTS) {
      for (const id of extractClueTokens(p.body)) {
        if (!CLUE_MAP[id]) missing.push(`comm:${p.id}:${id}`)
      }
      for (const c of p.comments) {
        for (const id of extractClueTokens(c.text)) {
          if (!CLUE_MAP[id]) missing.push(`comm-cmt:${p.id}:${c.id}:${id}`)
        }
      }
      expect(/\{\{clue:/.test(p.title), `커뮤니티 제목에 생 토큰: ${p.id}`).toBe(false)
      if (p.image) {
        const fullPath = path.resolve(process.cwd(), 'public', p.image.replace(/^\.\//, ''))
        expect(fs.existsSync(fullPath), `커뮤니티 사진 없음: ${fullPath}`).toBe(true)
      }
    }
    expect(missing).toEqual([])

    const backtickWrapped: string[] = []
    for (const a of WIKI_ARTICLES) {
      if (/`\{\{clue:/.test(a.body)) backtickWrapped.push(`wiki:${a.id}`)
    }
    for (const p of BBS_POSTS) {
      if (/`\{\{clue:/.test(p.body)) backtickWrapped.push(`bbs:${p.id}`)
    }
    for (const p of COMMUNITY_POSTS) {
      if (/`\{\{clue:/.test(p.body)) backtickWrapped.push(`comm:${p.id}`)
      if (p.comments.some((c) => /`\{\{clue:/.test(c.text))) backtickWrapped.push(`comm-cmt:${p.id}`)
    }
    for (const d of OFFICIAL_DOCS) {
      if (/`\{\{clue:/.test(d.body)) backtickWrapped.push(`doc:${d.id}`)
    }
    expect(backtickWrapped, '백틱 안에 감싸여 파싱되지 않는 단서 토큰').toEqual([])
  })

  it('모든 위키 [[링크]]가 실제 존재하는 문서를 가리켜야 한다', () => {
    const wikiIds = new Set(WIKI_ARTICLES.map((a) => a.id))
    const broken: string[] = []
    for (const a of WIKI_ARTICLES) {
      for (const target of extractWikiLinks(a.body)) {
        if (!wikiIds.has(target)) broken.push(`${a.id} -> ${target}`)
      }
    }
    expect(broken).toEqual([])
  })

  it('모든 보고서 문단 segment와 blank 목록이 정확히 1:1 대응해야 한다', () => {
    for (const ch of REPORT_CHAPTERS) {
      const segBlankIds = ch.segments
        .filter((s) => s.type === 'blank')
        .map((s) => s.blankId)
      const listBlankIds = ch.blanks.map((b) => b.id)
      expect(segBlankIds, `Ch${ch.id} 빈칸 불일치`).toEqual(listBlankIds)
      expect(ch.blanks.length).toBeGreaterThanOrEqual(6)
    }
  })

  it('모든 현장 사진 파일이 public/images에 존재해야 한다', () => {
    for (const p of PHOTO_RECORDS) {
      const rel = p.image.replace(/^\.\//, '')
      const fullPath = path.resolve(process.cwd(), 'public', rel)
      expect(fs.existsSync(fullPath), `사진 없음: ${fullPath}`).toBe(true)
    }
  })
})

describe('시퀀스 잠금/해제 & 소프트락 없음(진행 가능성) 검증', () => {
  it('1장 → 6장 진행 시 각 장에 필요한 모든 단서가 해당 장 공개 범위(minChapter) 안에서 수집 가능해야 한다', () => {
    const solvedChapters = new Set<number>()
    const collectAccessibleClues = (currentChapter: number) => {
      const found = new Set<string>(STARTER_CLUE_IDS)

      // Always collectible via Radio Widget / Media Logs / Wiki Diff
      found.add('code_4note') // radio widget chime
      found.add('evt_telemetry') // decoder badge
      found.add('date_0715') // broadcast log click
      found.add('date_0722')
      found.add('date_0729')
      found.add('date_0731')
      found.add('date_0802')
      found.add('code_sensor_03')
      found.add('evt_y2k_rollover')
      found.add('code_area_033') // wiki diff click
      found.add('date_1999_1230')
      found.add('evt_wiki_wipe')

      // Media Morse / Map / Cutaway / Photos unlock at Ch4
      if (currentChapter >= 4) {
        found.add('coord_e7')
        found.add('vent_shaft')
        found.add('b2_control')
        found.add('b3_vault')
        for (const s of MORSE_SAMPLES) if (s.clueId) found.add(s.clueId)
        for (const ph of PHOTO_RECORDS) if (ph.clueId) found.add(ph.clueId)
      }

      // Wiki articles visible & unlocked at current chapter
      for (const a of WIKI_ARTICLES) {
        if ((a.minChapter ?? 1) > currentChapter) continue
        if (a.unlockChapter !== undefined && !solvedChapters.has(a.unlockChapter)) continue
        for (const cid of extractClueTokens(a.body)) found.add(cid)
        for (const cid of a.autoClues || []) found.add(cid)
      }
      // BBS posts visible & unlocked at current chapter
      for (const p of BBS_POSTS) {
        if ((p.minChapter ?? 1) > currentChapter) continue
        if (p.unlockChapter !== undefined && !solvedChapters.has(p.unlockChapter)) continue
        for (const cid of extractClueTokens(p.body)) found.add(cid)
      }
      // Official docs visible & unlocked at current chapter (assuming player finds password 0217)
      for (const d of OFFICIAL_DOCS) {
        if ((d.minChapter ?? 1) > currentChapter) continue
        if (d.unlockChapter !== undefined && !solvedChapters.has(d.unlockChapter)) continue
        for (const cid of extractClueTokens(d.body)) found.add(cid)
      }
      return found
    }

    // Verify dawn outage time (02:17) is discoverable before unlocking password-gated items, without spoiling literal password
    const initialRecords =
      WIKI_ARTICLES.filter((a) => !a.password && (a.minChapter ?? 1) <= 2).map((a) => a.body).join('\n') +
      BBS_POSTS.filter((p) => !p.unlockChapter && (p.minChapter ?? 1) <= 2).map((p) => p.body).join('\n') +
      OFFICIAL_DOCS.filter((d) => !d.password && (d.minChapter ?? 1) <= 2).map((d) => d.body).join('\n')
    expect(initialRecords).toContain('02:17')
    const lockHints = [
      ...OFFICIAL_DOCS.filter((d) => d.password).map((d) => d.password!.hint),
      ...WIKI_ARTICLES.filter((a) => a.password).map((a) => `${a.title} ${a.password!.hint}`),
    ].join('\n')
    expect(lockHints).not.toContain('0217')

    for (const ch of REPORT_CHAPTERS) {
      const currentChapter = Math.min(REPORT_CHAPTERS.length, solvedChapters.size + 1)
      const accessible = collectAccessibleClues(currentChapter)
      for (const b of ch.blanks) {
        const canSolve = b.acceptedClueIds.some((cid) => accessible.has(cid))
        expect(canSolve, `Ch${ch.id} 빈칸 ${b.id} 단서 수집 불가!`).toBe(true)
      }
      solvedChapters.add(ch.id)
    }

    // Verify all 7 relationship tree clues are collectible after completing chapters
    const allAccessible = collectAccessibleClues(REPORT_CHAPTERS.length)
    for (const rel of RELATION_SLOTS) {
      expect(allAccessible.has(rel.clueId), `관계도 ${rel.id} (${rel.clueId}) 수집 불가`).toBe(true)
    }
  })

  it('모든 챕터 unlocksMailId, unlockChapter 및 recommendedRefs 참조가 유효해야 한다', () => {
    const mailIds = new Set(INITIAL_MAILS.map((m) => m.id))
    const chIds = new Set(REPORT_CHAPTERS.map((c) => c.id))
    const wikiIds = new Set(WIKI_ARTICLES.map((a) => a.id))
    const bbsIds = new Set(BBS_POSTS.map((p) => p.id))
    const docIds = new Set(OFFICIAL_DOCS.map((d) => d.id))
    const mediaTabs = new Set(['logs', 'morse', 'map', 'photos'])

    for (const ch of REPORT_CHAPTERS) {
      if (ch.unlocksMailId) {
        expect(mailIds.has(ch.unlocksMailId), `존재하지 않는 메일: ${ch.unlocksMailId}`).toBe(true)
      }
      for (const ref of ch.recommendedRefs || []) {
        if (ref.app === 'wiki' && ref.targetId) {
          expect(wikiIds.has(ref.targetId), `Ch${ch.id} 위키 링크 없음: ${ref.targetId}`).toBe(true)
          const art = WIKI_ARTICLES.find((a) => a.id === ref.targetId)!
          expect((art.minChapter ?? 1) <= ch.id, `Ch${ch.id}에서 아직 안 열린 위키 링크: ${ref.targetId}`).toBe(true)
        }
        if (ref.app === 'bbs' && ref.targetId) {
          expect(bbsIds.has(ref.targetId), `Ch${ch.id} BBS 링크 없음: ${ref.targetId}`).toBe(true)
          const post = BBS_POSTS.find((p) => p.id === ref.targetId)!
          expect((post.minChapter ?? 1) <= ch.id, `Ch${ch.id}에서 아직 안 열린 BBS 링크: ${ref.targetId}`).toBe(true)
        }
        if (ref.app === 'community' && ref.targetId) {
          const post = COMMUNITY_POSTS.find((p) => p.id === ref.targetId)
          expect(Boolean(post), `Ch${ch.id} 커뮤니티 링크 없음: ${ref.targetId}`).toBe(true)
          expect((post!.minChapter ?? 1) <= ch.id, `Ch${ch.id}에서 아직 안 열린 커뮤니티 링크: ${ref.targetId}`).toBe(true)
        }
        if (ref.app === 'docs' && ref.targetId) {
          expect(docIds.has(ref.targetId), `Ch${ch.id} 문서 링크 없음: ${ref.targetId}`).toBe(true)
          const doc = OFFICIAL_DOCS.find((d) => d.id === ref.targetId)!
          expect((doc.minChapter ?? 1) <= ch.id, `Ch${ch.id}에서 아직 안 열린 문서 링크: ${ref.targetId}`).toBe(true)
        }
        if (ref.app === 'media' && ref.targetId) {
          expect(mediaTabs.has(ref.targetId), `Ch${ch.id} 잘못된 미디어 탭: ${ref.targetId}`).toBe(true)
        }
      }
    }
    for (const m of INITIAL_MAILS) {
      if (m.unlockChapter !== undefined) {
        expect(chIds.has(m.unlockChapter)).toBe(true)
      }
    }
    for (const a of WIKI_ARTICLES) {
      if (a.unlockChapter !== undefined) expect(chIds.has(a.unlockChapter)).toBe(true)
    }
    for (const p of BBS_POSTS) {
      if (p.unlockChapter !== undefined) expect(chIds.has(p.unlockChapter)).toBe(true)
    }
    expect(TRIANGULATION_POSTS).toHaveLength(3)
  })
})

describe('정답 검증기 및 난수 해독기 로직', () => {
  it('44개 모든 빈칸이 정답 라벨·별칭을 통과시키고 오답/빈값을 거부한다', () => {
    for (const ch of REPORT_CHAPTERS) {
      for (const b of ch.blanks) {
        const clue = CLUE_MAP[b.acceptedClueIds[0]]
        expect(isBlankValueCorrect(b, clue.label), `${b.id} canonical`).toBe(true)
        expect(isBlankValueCorrect(b, `  ${clue.label}  `), `${b.id} trimmed`).toBe(true)
        for (const alias of clue.aliases || []) {
          expect(isBlankValueCorrect(b, alias), `${b.id} alias ${alias}`).toBe(true)
        }
        expect(isBlankValueCorrect(b, ''), `${b.id} empty`).toBe(false)
        expect(isBlankValueCorrect(b, '완전틀린단어999'), `${b.id} wrong`).toBe(false)
      }
    }
  })

  it('목련 4자리 상태 코드 해독기가 4개 세트와 오류 입력을 정확히 판독한다', () => {
    expect(BROADCAST_LOGS).toHaveLength(20)
    expect(decodeMagnoliaCode('0218').summary).toContain('지하 B2 제어실')
    // Ensure cleaned display phrases work as direct typed inputs
    const allBlanks = REPORT_CHAPTERS.flatMap((c) => c.blanks)
    expect(isBlankValueCorrect(allBlanks.find((b) => b.id === 'c2_pcb')!, '냉각제 PCB')).toBe(true)
    expect(isBlankValueCorrect(allBlanks.find((b) => b.id === 'c6_last9')!, '9초 음성')).toBe(true)
    expect(isBlankValueCorrect(allBlanks.find((b) => b.id === 'c5_cw4')!, 'B3 NOT US 03')).toBe(true)
    expect(isBlankValueCorrect(allBlanks.find((b) => b.id === 'c5_cw4')!, 'B3(아래) · 우리 아님 · 03')).toBe(true)
    expect(decodeMagnoliaCode('0218').summary).toContain('18cm')
    expect(decodeMagnoliaCode('0344').summary).toContain('지하 B3 구역')
    expect(decodeMagnoliaCode('2114').summary).toContain('산소 농도: 21%')
    expect(decodeMagnoliaCode('9840').summary).toContain('침수경보')
    expect(decodeMagnoliaCode('0499').summary).toContain('영구 차단')
    expect(decodeMagnoliaCode('1803').summary).toContain('18일차')
    expect(decodeMagnoliaCode('1803').summary).toContain('03명')
    expect(decodeMagnoliaCode('9999').valid).toBe(true)
    expect(decodeMagnoliaCode('12ab').valid).toBe(false)
    expect(decodeMagnoliaCode('12').valid).toBe(false)
  })

  it('3종 조건부 엔딩(normal / true / hidden) 판정이 정확하게 분기한다', () => {
    const base = createFreshSave()
    base.solvedChapters = [1, 2, 3, 4, 5, 6]
    expect(computeEndingStatus(base).tier).toBe('normal')

    const trueSave = {
      ...base,
      solvedRelations: RELATION_SLOTS.map((r) => r.id),
      unlockedDocs: ['doc_06'],
      unlockedWiki: ['archive_0217'],
    }
    expect(computeEndingStatus(trueSave).tier).toBe('true')

    const almostHidden = {
      ...trueSave,
      decodedMorse: MORSE_SAMPLES.map((s) => s.id),
      triangulated: false,
    }
    expect(computeEndingStatus(almostHidden).tier).toBe('true')

    const hiddenSave = {
      ...almostHidden,
      triangulated: true,
    }
    expect(computeEndingStatus(hiddenSave).tier).toBe('hidden')
  })

  it('챕터 체크포인트 스냅샷이 독립 복사되고 업적이 누적 병합된다', () => {
    const s = createFreshSave()
    s.solvedChapters = [1, 2]
    const cp = buildChapterCheckpoint(3, s)
    s.solvedChapters.push(3)
    expect(cp.chapter).toBe(3)
    expect(cp.data.solvedChapters).toEqual([1, 2])
    expect(cp.label).toContain('제3장 시작')

    const ach1 = mergeSaveIntoAchievements(undefined, { ...s, endingSeen: true, endingTier: 'normal' }, 'normal')
    expect(computeAchievementCounts(ach1).endingsCount).toBe(1)

    const ach2 = mergeSaveIntoAchievements(ach1, createFreshSave(), 'hidden')
    expect(ach2.unlockedEndings).toEqual(['normal', 'hidden'])
    expect(computeAchievementCounts(ach2).endingsCount).toBe(2)

    const fullSave = {
      ...createFreshSave(),
      solvedRelations: RELATION_SLOTS.map((r) => r.id),
      unlockedDocs: ['doc_06'],
      unlockedWiki: ['archive_0217'],
      decodedMorse: MORSE_SAMPLES.map((m) => m.id),
      triangulated: true,
    }
    const ach3 = mergeSaveIntoAchievements(ach2, fullSave, 'true')
    const counts = computeAchievementCounts(ach3)
    expect(counts.endingsCount).toBe(3)
    expect(counts.bonusCount).toBe(4)
    expect(counts.totalCount).toBe(7)
  })

  it('주관식 유사 정답(날짜·조사·경미 오타·관계도)은 인정하고 다른 날짜/코드는 거부한다', () => {
    const allBlanks = REPORT_CHAPTERS.flatMap((c) => c.blanks)
    const dateBlank = allBlanks.find((b) => b.id === 'c1_date')!
    expect(isBlankValueCorrect(dateBlank, '1992년 7월 14일')).toBe(true)
    expect(isBlankValueCorrect(dateBlank, '92.7.14')).toBe(true)
    expect(isBlankValueCorrect(dateBlank, '7월 14일')).toBe(true)
    expect(isBlankValueCorrect(dateBlank, '1992-07-15')).toBe(false)

    const blastBlank = allBlanks.find((b) => b.id === 'c2_blast')!
    expect(isBlankValueCorrect(blastBlank, '불법 발파')).toBe(true)
    expect(isBlankValueCorrect(blastBlank, '무허가발바')).toBe(true)

    const fakeDemolish = allBlanks.find((b) => b.id === 'c2_demo')!
    expect(isBlankValueCorrect(fakeDemolish, '가짜 철거')).toBe(true)
    expect(isBlankValueCorrect(fakeDemolish, '허위 철거로')).toBe(true)

    const sensorBlank = allBlanks.find((b) => b.id === 'c5_s03')!
    expect(isBlankValueCorrect(sensorBlank, '03')).toBe(true)
    expect(isBlankValueCorrect(sensorBlank, '3명')).toBe(true)
    expect(isBlankValueCorrect(sensorBlank, '02')).toBe(false)

    const kwonSlot = RELATION_SLOTS.find((r) => r.clueId === 'kwon_oseong')!
    expect(isRelationValueCorrect(kwonSlot, '권오성')).toBe(true)
    expect(isRelationValueCorrect(kwonSlot, '권오성 실장')).toBe(true)
    expect(isRelationValueCorrect(kwonSlot, '권 실장')).toBe(true)
    expect(isRelationValueCorrect(kwonSlot, '박도현')).toBe(false)
  })

  it('삼각측량 관측소 좌표·방위각이 E-7 격자 중앙과 수학적으로 일치한다', () => {
    expect(TARGET_POINT.grid).toBe('E-7')
    // E column = x in [40, 50], north-up row 7 = y in [30, 40]
    expect(TARGET_POINT.x).toBeGreaterThan(40)
    expect(TARGET_POINT.x).toBeLessThan(50)
    expect(TARGET_POINT.y).toBeGreaterThan(30)
    expect(TARGET_POINT.y).toBeLessThan(40)

    for (const post of TRIANGULATION_POSTS) {
      const m = post.bearing.match(/(\d+)/)
      expect(m, `${post.id} bearing format`).toBeTruthy()
      const expectedDeg = Number(m![1])
      const dx = TARGET_POINT.x - post.x
      const dyNorth = post.y - TARGET_POINT.y
      const actualDeg = ((Math.atan2(dx, dyNorth) * 180) / Math.PI + 360) % 360
      const diff = Math.min(Math.abs(actualDeg - expectedDeg), 360 - Math.abs(actualDeg - expectedDeg))
      expect(diff, `${post.id} (${post.bearing}) actual=${actualDeg.toFixed(1)}°`).toBeLessThanOrEqual(1.0)
    }
  })
})

