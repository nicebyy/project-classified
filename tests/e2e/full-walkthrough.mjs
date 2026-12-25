import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
]
const executablePath = BROWSER_CANDIDATES.find((p) => fs.existsSync(p))
if (!executablePath) {
  throw new Error('Chrome 또는 Edge 실행 파일을 찾을 수 없습니다.')
}

const PORT = 4183
const URL = `http://localhost:${PORT}/`

const CHAPTER_ANSWERS = [
  {
    ch: 1,
    answers: [
      ['최초 송출일', '1992-07-14'],
      ['발생 지역', '령하군'],
      ['주파수', '1143 kHz'],
      ['송출 길이', '13분'],
      ['공식 결론', '대남 난수 혼선'],
      ['시작 신호음', '4음 차임벨'],
      ['1983년 사업명', '목련 사업'],
    ],
  },
  {
    ch: 2,
    answers: [
      ['1983 총괄자', '권오성'],
      ['철거 조작', '허위 철거'],
      ['은폐된 비리', '공금 횡령'],
      ['1992 령하군수', '오병철'],
      ['원인 공사', '무허가 발파'],
      ['오염 장소', '령하저수지'],
      ['검출 물질', '변압기 냉각제(PCB)'],
    ],
  },
  {
    ch: 3,
    answers: [
      ['전원 장치', '예비 UPS'],
      ['지하 공간', '지하 B2 제어실'],
      ['숫자의 정체', '상태 계측 보고'],
      ['고립된 인물', '장태식'],
      ['인원 01 시작일', '1992-07-15'],
      ['송신 스위치', 'CW TEST 접점'],
      ['보낸 신호', '생존 신호'],
    ],
  },
  {
    ch: 4,
    answers: [
      ['실종된 학생', '박도현'],
      ['호출부호', 'HL0-DHY'],
      ['수신 장비', '지향성 안테나'],
      ['입산 실종일', '1992-07-21'],
      ['지도 격자', 'E-7'],
      ['숨겨진 출입구', '상부 보수 수직구'],
      ['봉쇄 날짜', '1992-07-22'],
      ['봉쇄 방식', '용접 봉쇄'],
    ],
  },
  {
    ch: 5,
    answers: [
      ['감리관', '정해강'],
      ['아나운서', '윤서연'],
      ['숨겨진 장부', '목련 원부'],
      ['검안서 사망일', '1983-11-12'],
      ['음성 모듈명', 'ROM-83A'],
      ['03 상승일', '1992-07-31'],
      ['인원 코드', '03'],
      ['마지막 CW 조각', '문밖 아님 아래 03'],
    ],
  },
  {
    ch: 6,
    answers: [
      ['위키 개설자', '박민수'],
      ['원래 접속지', '서울 영등포'],
      ['삭제 일시', '1999-12-30 02:18'],
      ['접속 국번', '033'],
      ['발생한 일', '문서 무단 삭제'],
      ['9초 음성 내용', '다음 확인 2000년'],
      ['예고된 일시', '2000-01-01 02:17'],
    ],
  },
]

const RELATIONS = [
  ['1983 목련 사업 총괄', '권오성'],
  ['1992 령하군수', '오병철'],
  ['1983 아나운서', '윤서연'],
  ['1983 방화문 용접', '장태식'],
  ['1992 체신부 감리관', '정해강'],
  ['보건지소 간호조무사', '김순희'],
  ['1992-07-21 실종', '박도현'],
]

async function waitForServer(url, timeoutMs = 10000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Preview server did not start within ${timeoutMs}ms`)
}

async function run() {
  const server = spawn('cmd.exe', ['/c', 'npx', 'vite', 'preview', '--port', String(PORT), '--strictPort'], {
    stdio: 'ignore',
    windowsHide: true,
  })

  const consoleErrors = []
  const pageErrors = []
  const failedRequests = []

  let browser
  try {
    await waitForServer(URL)
    console.log('✓ Preview server ready at', URL)

    browser = await chromium.launch({ executablePath, headless: true })
    const context = await browser.newContext({ viewport: { width: 1280, height: 820 } })
    const page = await context.newPage()

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedRequests.push(`${res.status()} ${res.url()}`)
      }
    })

    // 1. Main Menu -> Options -> New Game (opens Episode Selection) -> CASE 01 -> 4-slide Intro -> Desktop OS + BuddyTalk 99
    await page.goto(URL, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'project-classified' }).waitFor()
    const iconOk = await page.locator('.menu-icon-img').evaluate((img) => img.complete && img.naturalWidth > 0)
    assert.equal(iconOk, true, '커스텀 기밀노트 아이콘 로딩 실패')
    assert.equal(await page.locator('.menu-nav-btn', { hasText: '인트로 스토리' }).count(), 0, '메인 메뉴에 별도 인트로 버튼이 없어야 함')
    assert.equal(await page.locator('.menu-nav-btn > span', { hasText: '에피소드 선택' }).count(), 0, '메인 메뉴에 별도 에피소드 선택 버튼이 없어야 함')
    await page.locator('.menu-bgm-btn').waitFor()

    await page.locator('.menu-nav-btn', { hasText: '환경 설정' }).click()
    await page.locator('.modal-window', { hasText: '환경 설정 (옵션)' }).waitFor()
    await page.getByRole('button', { name: '크게 (15px)' }).click()
    await page.getByRole('button', { name: '보통 (13px)' }).click()
    await page.getByRole('button', { name: '확인 / 닫기' }).click()

    await page.locator('.menu-nav-btn', { hasText: '새로하기' }).click()
    await page.getByText('새로하기 — 에피소드 선택').waitFor()
    await page.getByText('지도에서 지워진 수몰 마을').waitFor()
    await page.getByText('개장 하루 전 폐쇄된 국립 요양원').waitFor()
    await page.locator('.ep-card.is-playable').getByRole('button', { name: /이 에피소드 시작/ }).click()

    await page.getByText('꺼져 있어야 할 중계소의 13분').waitFor()
    await page.getByRole('button', { name: '다음 →' }).click()
    await page.getByText('공식 결론: “북한 대남 난수 혼선”').waitFor()
    await page.getByRole('button', { name: '다음 →' }).click()
    await page.getByText('7년 뒤, 형 박민수가 남긴 백업').waitFor()
    await page.getByRole('button', { name: '다음 →' }).click()
    await page.getByText('수신된 의뢰: 버디톡 99 · 이수진 기자').waitFor()
    await page.getByRole('button', { name: /데스크탑 접속/ }).click()

    await page.getByText('사건 파일: EP.01 령하 1143 kHz').waitFor()
    assert.equal(await page.locator('.tray-esc-btn').count(), 0, '우측 하단 ESC 메뉴 버튼이 없어야 함')

    // Verify clean empty desktop (0 open windows) with only messenger, mail, notepad initially
    assert.equal(await page.locator('.win98-window').count(), 0, '초기 바탕화면에는 열린 창이 없어야 함')
    assert.equal(await page.locator('.desktop-icon', { hasText: '령하 위키' }).count(), 0, '초기에는 위키가 잠겨 있어야 함')
    assert.equal(await page.locator('.desktop-icon', { hasText: '메모장' }).count(), 1, '초기부터 메모장이 있어야 함')

    // Wait for delayed BuddyTalk 99 notification ping
    await page.locator('.desktop-icon.is-alert', { hasText: '버디톡 99' }).waitFor({ timeout: 3000 })
    console.log('✓ Clean empty desktop + delayed BuddyTalk 99 notification ping OK')

    // Test Notepad scratchpad
    await page.locator('.desktop-icon', { hasText: '메모장' }).click()
    await page.locator('.notepad-textarea').fill('메모 테스트: 정파 시각 0217')
    await page.locator('.notepad-statusbar', { hasText: '18자' }).waitFor()
    await page.locator('.win98-window', { hasText: '메모장' }).locator('.win98-ctrl-close').click()
    console.log('✓ Notepad scratchpad input & close OK')

    // Open BuddyTalk 99 -> unlocks Wiki & Report
    await page.locator('.desktop-icon', { hasText: '버디톡 99' }).click()
    await page.locator('.msg-name', { hasText: '이수진 기자' }).waitFor()
    await page.locator('.msg-next-goal', { hasText: 'STEP 1' }).waitFor()
    await page.locator('.desktop-icon', { hasText: '령하 위키' }).waitFor()
    await page.locator('.desktop-icon', { hasText: '조사 보고서' }).waitFor()

    // Test mouse drag resize on active BuddyTalk window
    const msgWin = page.locator('.win98-window', { hasText: '버디톡 99' })
    const beforeBox = await msgWin.boundingBox()
    const seHandle = msgWin.locator('.win98-resize-handle--se')
    const hBox = await seHandle.boundingBox()
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(hBox.x + hBox.width / 2 + 80, hBox.y + hBox.height / 2 + 40, { steps: 5 })
    await page.mouse.up()
    const afterBox = await msgWin.boundingBox()
    assert.ok(afterBox.width > beforeBox.width + 40, `창 가로 크기 조절 실패: ${beforeBox.width} -> ${afterBox.width}`)
    assert.ok(afterBox.height > beforeBox.height + 20, `창 세로 크기 조절 실패: ${beforeBox.height} -> ${afterBox.height}`)

    // Test typewriter hint streaming
    await page.getByRole('button', { name: '? 현재 힌트 요청' }).click()
    await page.waitForTimeout(180)
    await page.locator('.msg-chat-log').click()
    await page.waitForTimeout(60)
    await page.locator('.msg-chat-log').click()
    await page.waitForTimeout(60)
    await page.locator('.msg-chat-log').click()
    await page.locator('.msg-bubble--hint', { hasText: '제1장 참고' }).waitFor()
    console.log('✓ BuddyTalk typewriter, next-goal banner & mouse window resize OK')

    // 2. Wiki: Open via icon, collect a new clue -> unlocks BBS & Docs
    await page.locator('.desktop-icon', { hasText: '령하 위키' }).click()
    await page.locator('.wiki-nav-item', { hasText: '호출 시그널 비교표' }).click()
    await page.locator('.wiki-paper .clue-token', { hasText: '4음 차임벨' }).first().click()
    await page.locator('.desktop-icon', { hasText: '한울통신' }).waitFor()
    await page.locator('.desktop-icon', { hasText: '문서함' }).waitFor()
    console.log('✓ Progressive unlock OK: clue collected → BBS & Docs revealed!')

    await page.locator('.wiki-nav-item', { hasText: '령하 기록보관소' }).first().click()
    await page.locator('.wiki-tab', { hasText: '토론' }).click()
    await page.getByText('HL0-PMS (박민수)').waitFor()
    await page.locator('.wiki-tab', { hasText: '변경 이력(Diff)' }).click()
    await page.getByText(/033-741/).click() // collects 033, 1999-12-30, wiki wipe

    // Password-locked wiki article 0217
    await page.locator('.wiki-nav-item', { hasText: '비공개 분류: 0217 디렉터리' }).click()
    await page.getByText('제한된 위키 디렉터리').waitFor()
    await page.locator('.lock-form input').fill('9999')
    await page.locator('.lock-form button[type="submit"]').click()
    await page.getByText('암호가 일치하지 않습니다').waitFor()
    await page.locator('.lock-form input').fill('0217')
    await page.locator('.lock-form button[type="submit"]').click()
    await page.getByText('암호가 확인되었습니다').waitFor()

    // Confirm b3_record is locked BEFORE Chapter 4
    await page.locator('.wiki-nav-item', { hasText: '지하 B3 구역 (비공개)' }).click()
    await page.getByText('보고서 검증 후 열람 가능').waitFor()
    console.log('✓ Wiki Diff, password lock (reject wrong + accept 0217), and Ch4 gate OK')

    // 3. BBS: Opening BBS unlocks Media app!
    await page.locator('.desktop-icon', { hasText: '한울통신' }).click()
    await page.locator('.desktop-icon', { hasText: '전파·자료실' }).waitFor()
    console.log('✓ Progressive unlock OK: BBS opened → Media app revealed!')
    await page.locator('.bbs-prompt input').fill('mail')
    await page.locator('.bbs-prompt input').press('Enter')
    await page.locator('.bbs-row', { hasText: '손상/잠금: 제3장 후 복원' }).click()
    await page.getByText('손상된 쪽지: 조사 보고서 제3장 완료 시 복원됩니다').waitFor()
    await page.locator('.bbs-prompt input').fill('1')
    await page.locator('.bbs-prompt input').press('Enter')
    await page.getByText('아버지 다락방에 있던 82년 도로 측량 수첩 봤어').waitFor()
    console.log('✓ BBS blue screen, CLI navigation, and Ch3 lock gate OK')

    // 4. Docs: Unlock doc_06 with 0217
    await page.locator('.desktop-icon', { hasText: '문서함' }).click()
    await page.locator('.docs-cat-btn', { hasText: '목련사업' }).click()
    await page.locator('.docs-list-item', { hasText: '내무-83-M01' }).click()
    await page.getByText('폐기보류 문서 — 열람 암호 필요').waitFor()
    await page.locator('.docs-viewer .lock-form input').fill('0217')
    await page.locator('.docs-viewer .lock-form button[type="submit"]').click()
    await page.getByText('실제 철거 인력 투입 0명').waitFor()
    console.log('✓ Official Docs category filter and 0217 seal unlock OK')

    // 5. Media: Decoder, Morse (all 4 samples), Triangulation (3 posts), Photos (all 5 images)
    await page.locator('.desktop-icon', { hasText: '전파·자료실' }).click()
    await page.locator('.decoder-input').fill('0344')
    await page.getByRole('button', { name: '해독', exact: true }).click()
    await page.locator('.decoder-result', { hasText: '지하 B3 구역' }).waitFor()

    await page.locator('.media-tab', { hasText: 'CW 모스 분석기' }).click()
    const decodeBtns = page.getByRole('button', { name: '해독 결과 보기' })
    const dc = await decodeBtns.count()
    assert.equal(dc, 4, 'CW 모스 샘플 4개여야 함')
    for (let i = 0; i < dc; i++) {
      await decodeBtns.first().click()
    }
    await page.getByText('B3 NOT US 03').waitFor()

    await page.locator('.media-tab', { hasText: '삼각측량 지도' }).click()
    await page.locator('.post-btn-row button').nth(0).click()
    await page.locator('.post-btn-row button').nth(1).click()
    await page.locator('.post-btn-row button').nth(2).click()
    await page.getByText('교차 완료! 격자').waitFor()

    await page.locator('.media-tab', { hasText: '현장 사진' }).click()
    const photoItems = page.locator('.photo-list-item')
    const pc = await photoItems.count()
    assert.equal(pc, 5, '현장 사진 5장이어야 함')
    for (let i = 0; i < pc; i++) {
      await photoItems.nth(i).click()
      await page.waitForTimeout(120)
      const ok = await page.locator('.archival-img').evaluate((img) => img.complete && img.naturalWidth > 0)
      assert.equal(ok, true, `현장 사진 #${i + 1} 로딩 실패`)
    }
    console.log('✓ Media app (decoder, 4 Morse samples, 3-post triangulation, 5/5 photos loaded) OK')

    // 6. Report: Complete ALL 6 chapters in order + test wrong answer rejection + verify mid-game unlocks
    await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()

    // Test wrong answer rejected first in Ch1
    await page.locator('.blank-slot', { hasText: '발생 지역' }).click()
    await page.locator('.picker-direct-row input').fill('엉뚱한지역')
    await page.getByRole('button', { name: '✓ 이 장 검증하기' }).click()
    await page.getByText('아직 일치하는 새 항목이 없습니다').waitFor()
    await page.locator('.picker-direct-row input').fill('')

    for (const { ch, answers } of CHAPTER_ANSWERS) {
      await page.locator('.report-ch-btn', { hasText: `제${ch}장` }).click()
      for (const [placeholder, value] of answers) {
        await page.locator('.blank-slot', { hasText: placeholder }).click()
        await page.locator('.picker-direct-row input').fill(value)
      }
      await page.getByRole('button', { name: '✓ 이 장 검증하기' }).click()
      await page.locator('.report-feedback', { hasText: ch === 6 ? '최종 조사 보고서 완성' : `제${ch}장 검증 완료` }).waitFor()
      console.log(`✓ Report Chapter ${ch}/6 verified`)

      // Verify Chapter 3 unlocks BBS mail #2
      if (ch === 3) {
        await page.locator('.desktop-icon', { hasText: '한울통신' }).click()
        await page.locator('.bbs-tab', { hasText: '쪽지함' }).click()
        await page.locator('.bbs-row', { hasText: '정해강' }).click()
        await page.locator('.bbs-article-body', { hasText: '권오성 자문관이 직접 전화해' }).waitFor()
        console.log('✓ Ch3 unlock verified: BBS 쪽지함 #2 (정해강) restored!')
        await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
      }

      // Verify Chapter 4 unlocks Wiki b3_record
      if (ch === 4) {
        await page.locator('.desktop-icon', { hasText: '령하 위키' }).click()
        await page.locator('.wiki-nav-item', { hasText: '지하 B3 구역 (비공개)' }).click()
        await page.locator('.wiki-paper', { hasText: '콘크리트 방음벽으로 둘러싸인 작은 녹음실' }).waitFor()
        console.log('✓ Ch4 unlock verified: Wiki [지하 B3 구역 (비공개)] unlocked!')
        await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
      }
    }

    // 7. Complete Relationship Tree (7/7) using collected person clues
    // Collect any remaining person clues first from wiki/docs (ensure all 7 collected)
    const wikiPersonPages = ['장태식', '박도현', '박민수', '정해강', '윤서연', '권오성', '김순희', '오병철']
    await page.locator('.desktop-icon', { hasText: '령하 위키' }).click()
    for (const name of wikiPersonPages) {
      await page.locator('.wiki-nav-item', { hasText: name }).click()
      const btn = page.locator('.clue-token', { hasText: name }).first()
      if ((await btn.count()) > 0) await btn.click()
    }
    await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
    await page.getByRole('button', { name: /인물 관계도/ }).click()
    for (const [roleSnippet, personName] of RELATIONS) {
      await page.locator('.rel-node', { hasText: roleSnippet }).click()
      await page.locator('.rel-picker-bar .picker-chip', { hasText: personName }).click()
    }
    await page.getByText('인물 관계도 (7/7)').waitFor()
    await page.getByText(/100%/).first().waitFor()
    console.log('✓ Relationship tree 7/7 completed — Progress reached 100%!')

    // 8. Verify Mail inbox received all 7 mails
    await page.locator('.desktop-icon', { hasText: '편지·수첩' }).click()
    const mailCount = await page.locator('.mail-item').count()
    assert.equal(mailCount, 7, `편지함에 7개 메일이 있어야 함 (현재 ${mailCount})`)
    console.log('✓ Mail inbox contains all 7 progression mails!')

    // 9. Trigger Open Ending -> pick choice -> 2000-01-01 02:17:00 -> Credits
    await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
    await page.getByRole('button', { name: /최종 보고서 전송/ }).click()
    await page.getByText('끝내 닫히지 않은 세 개의 틈').waitFor()
    await page.getByRole('button', { name: /미해결 이상론/ }).click()
    await page.getByRole('button', { name: /보고서 최종 발송 및 2000년 맞이하기/ }).click()
    await page.getByText('2000-01-01 02:17:00', { timeout: 6000 }).waitFor()
    await page.getByText('AM 1143 kHz — CARRIER DETECTED').waitFor()
    await page.getByText('END OF TRANSMISSION', { timeout: 6000 }).waitFor()
    await page.getByText('기록된 결론:').waitFor()
    console.log('✓ Open Ending sequence (2000-01-01 02:17:00 → CARRIER DETECTED → Credits) OK!')

    // 10. Reload persistence check (Main Menu shows Continue 6/6장 · 100%)
    await page.reload({ waitUntil: 'networkidle' })
    await page.locator('.menu-nav-btn', { hasText: '▶ 이어하기' }).waitFor()
    await page.locator('.menu-nav-btn', { hasText: '100%' }).waitFor()
    await page.locator('.menu-nav-btn', { hasText: '▶ 이어하기' }).click()
    await page.locator('.desktop-hud', { hasText: '6 / 6장' }).waitFor()
    await page.locator('.desktop-hud', { hasText: '100%' }).waitFor()
    await page.locator('.desktop-hud', { hasText: '7 / 7명' }).waitFor()
    console.log('✓ localStorage reload persistence verified (Main Menu 이어하기 → 6/6장, 100%, 7/7명)!')

    // 10b. Verify Start menu only contains in-universe apps (no meta actions)
    await page.locator('.start-btn').click()
    assert.equal(await page.locator('.start-menu-item', { hasText: '환경 설정' }).count(), 0, '시작 메뉴에 환경 설정이 없어야 함')
    assert.equal(await page.locator('.start-menu-item', { hasText: '게임 종료' }).count(), 0, '시작 메뉴에 게임 종료가 없어야 함')
    await page.keyboard.press('Escape')
    await page.locator('.pause-modal').waitFor()
    console.log('✓ Start menu cleaned & ESC centered Pause Menu opened OK!')

    // 10c. Manual Save Slot 01 via ESC Pause Menu
    await page.locator('.pause-modal').getByRole('button', { name: /저장 \/ 불러오기/ }).click()
    await page.locator('.slot-card', { hasText: 'SLOT 01' }).getByRole('button', { name: '저장' }).click()
    await page.locator('.slot-card', { hasText: 'SLOT 01' }).getByText('100%').waitFor()
    await page.keyboard.press('Escape') // closes SaveLoadModal
    await page.locator('.pause-modal').waitFor() // back to Pause Menu
    await page.keyboard.press('Escape') // closes Pause Menu
    console.log('✓ Manual Save SLOT 01 via ESC Pause Menu verified (100%)!')

    // 11. Reset check via ESC Pause Menu (shows Intro -> Skip -> 0/6장, 0%)
    page.once('dialog', (dialog) => dialog.accept())
    await page.keyboard.press('Escape')
    await page.locator('.pause-modal').getByRole('button', { name: /처음부터 다시 시작/ }).click()
    await page.getByRole('button', { name: /건너뛰기/ }).click()
    await page.locator('.desktop-hud', { hasText: '0 / 6장' }).waitFor()
    await page.locator('.desktop-hud', { hasText: '0%' }).waitFor()
    console.log('✓ ESC Pause Menu fresh reset + Intro skip verified (0 / 6장, 0%)!')

    // 12. Load back from Manual Save Slot 01 via ESC Pause Menu
    await page.keyboard.press('Escape')
    await page.locator('.pause-modal').getByRole('button', { name: /저장 \/ 불러오기/ }).click()
    await page.locator('.slot-card', { hasText: 'SLOT 01' }).getByRole('button', { name: '불러오기' }).click()
    await page.locator('.desktop-hud', { hasText: '100%' }).waitFor()
    console.log('✓ Manual Save SLOT 01 reload via ESC Pause Menu verified (0% → 100%)!')

    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`)
    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`)
    assert.deepEqual(failedRequests, [], `Failed requests: ${failedRequests.join('; ')}`)
    console.log('\n🎉 ALL E2E CHECKS PASSED WITH 0 CONSOLE/PAGE/NETWORK ERRORS!')
  } finally {
    if (browser) await browser.close()
    server.kill()
    // Ensure lingering preview server on PORT is stopped on Windows
    spawn('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Get-NetTCPConnection -LocalPort ${PORT} -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }`,
    ], { stdio: 'ignore', windowsHide: true })
  }
}

run().catch((err) => {
  console.error('❌ E2E FAILED:', err)
  process.exit(1)
})
