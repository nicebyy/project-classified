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
      ['시작 날짜', '1992-07-14'],
      ['마을 이름', '운암군'],
      ['라디오 채널', '1143 kHz'],
      ['방송 길이', '13분'],
      ['정부 공식 해명', '대남 난수 혼선 (북한 암호방송)'],
      ['시작 벨소리', '4음 차임벨'],
      ['1983 비밀 사업', '목련 사업'],
    ],
  },
  {
    ch: 2,
    answers: [
      ['1983 책임자', '권오성'],
      ['철거 조작', '허위 철거'],
      ['감춘 비리', '공금 횡령'],
      ['1992 군수', '오병철'],
      ['원인 공사', '무허가 발파'],
      ['오염된 곳', '운암저수지'],
      ['검출된 기름', '냉각제 PCB (독성 기름)'],
    ],
  },
  {
    ch: 3,
    answers: [
      ['보조 전원', '예비 UPS (비상 배터리)'],
      ['지하 공간', '지하 B2 제어실'],
      ['숫자의 뜻', '상태 계측 보고 (자동 수치)'],
      ['갇힌 사람', '장태식'],
      ['인원 01 날짜', '1992-07-15'],
      ['수동 스위치', 'CW TEST 접점 (모스 버튼)'],
      ['보낸 신호', '생존 신호'],
    ],
  },
  {
    ch: 4,
    answers: [
      ['실종 대학생', '박도현'],
      ['동호회 별명', 'HL0-DHY'],
      ['안테나 종류', '야기 안테나 (방향 탐지)'],
      ['실종 날짜', '1992-07-21'],
      ['지도 칸', 'E-7'],
      ['숲속 입구', '상부 보수 수직구'],
      ['막은 날짜', '1992-07-22'],
      ['막은 방식', '용접 봉쇄'],
    ],
  },
  {
    ch: 5,
    answers: [
      ['조사관', '정해강'],
      ['아나운서', '윤서연'],
      ['숨긴 장부', '목련 원부 (원본 장부)'],
      ['사망 기록일', '1983-11-12'],
      ['녹음 칩', 'ROM-83A (녹음 칩)'],
      ['03 상승일', '1992-07-31'],
      ['인원 숫자', '03'],
      ['마지막 신호', '문밖 아님 아래 03'],
    ],
  },
  {
    ch: 6,
    answers: [
      ['위키 개설자', '박민수'],
      ['원래 지역', '서울 영등포'],
      ['삭제 시각', '1999-12-30 02:18'],
      ['지역번호', '033'],
      ['발생한 일', '문서 무단 삭제'],
      ['9초 음성', '9초 음성 (다음 확인 2000년)'],
      ['예고된 시각', '2000-01-01 02:17'],
    ],
  },
]

const RELATIONS = [
  ['1983 목련 사업 책임자', '권오성'],
  ['1992 운암군수', '오병철'],
  ['1983 아나운서', '윤서연'],
  ['1983 문 용접', '장태식'],
  ['1992 전파 조사관', '정해강'],
  ['보건소 간호조무사', '김순희'],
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

    assert.equal(await page.locator('.ach-panel').count(), 0, '메인 화면 케이스 카드에는 업적 패널이 없어야 함')
    assert.equal(await page.getByText(/엔딩 \d+\/\d+|업적 \d+\/\d+/).count(), 0, '메인 화면에 업적/엔딩 달성도가 보이지 않아야 함')
    await page.locator('.menu-nav-btn', { hasText: '업적 보관함' }).click()
    await page.getByRole('heading', { name: '엔딩 & 업적 보관함' }).waitFor()
    const hiddenCard = page.locator('.vault-card--hidden')
    await hiddenCard.hover()
    await hiddenCard.locator('.vault-tooltip', { hasText: 'CW 모스 부호 4건 전량 해독' }).waitFor()
    await page.getByRole('button', { name: '← 돌아가기' }).click()

    await page.locator('.menu-nav-btn', { hasText: '환경 설정' }).click()
    await page.locator('.modal-window', { hasText: '환경 설정 (옵션)' }).waitFor()
    await page.getByRole('button', { name: /크게 \(15px/ }).click()
    await page.getByRole('button', { name: /보통 \(13px/ }).click()
    await page.getByRole('button', { name: /크게 \(15px/ }).click()
    await page.getByRole('button', { name: '확인 / 닫기' }).click()

    await page.locator('.menu-nav-btn', { hasText: '새로하기' }).click()
    await page.getByText('새로하기 — 에피소드 선택').waitFor()
    await page.getByText('열세 번째 쇠말뚝: 뽑지 말았어야 할 못').waitFor()
    assert.equal(await page.getByText('제작 예정').count(), 0, '예정 에피소드는 제거되어야 함')
    assert.equal(await page.getByText(/엔딩 \d+\/\d+|업적 \d+\/\d+/).count(), 0, '새로하기 화면에 업적/엔딩 달성도가 보이지 않아야 함')
    await page.locator('.ep-card.is-playable').first().getByRole('button', { name: /이 에피소드 시작/ }).click()

    await page.getByText('꺼져 있어야 할 중계소의 13분').waitFor()
    await page.getByRole('button', { name: '다음 →' }).click()
    await page.getByText('공식 결론: “북한 대남 난수 혼선”').waitFor()
    await page.getByRole('button', { name: '다음 →' }).click()
    await page.getByText('7년 뒤, 형 박민수가 남긴 백업').waitFor()
    await page.getByRole('button', { name: '다음 →' }).click()
    await page.getByText('수신된 의뢰: 버디톡 99 · 이수진 기자').waitFor()
    await page.getByRole('button', { name: /데스크탑 접속/ }).click()

    await page.getByText('사건 파일: EP.01 운암 1143 kHz').waitFor()
    assert.equal(await page.locator('.tray-esc-btn').count(), 0, '우측 하단 ESC 메뉴 버튼이 없어야 함')

    // Verify clean empty desktop (0 open windows) with only messenger, mail, notepad initially
    assert.equal(await page.locator('.win98-window').count(), 0, '초기 바탕화면에는 열린 창이 없어야 함')
    assert.equal(await page.locator('.desktop-icon', { hasText: '운암 위키' }).count(), 0, '초기에는 위키가 잠겨 있어야 함')
    assert.equal(await page.locator('.desktop-icon', { hasText: '메모장' }).count(), 1, '초기부터 메모장이 있어야 함')

    // Wait for delayed BuddyTalk 99 notification ping (desktop + tray + bottom-right popup)
    await page.locator('.desktop-icon.is-alert', { hasText: '버디톡 99' }).waitFor({ timeout: 3000 })
    await page.locator('.tray-msg-btn.is-alert').waitFor()
    await page.locator('.buddy-noti', { hasText: '이수진 기자' }).waitFor()
    console.log('✓ Clean empty desktop + BuddyTalk bottom popup, tray alert & notification ping OK')

    // Test Notepad scratchpad
    await page.locator('.desktop-icon', { hasText: '메모장' }).click()
    await page.locator('.notepad-textarea').fill('메모 테스트: 정파 시각 0217')
    await page.locator('.notepad-statusbar', { hasText: '18자' }).waitFor()
    await page.locator('.win98-window', { hasText: '메모장' }).locator('.win98-ctrl-close').click()
    console.log('✓ Notepad scratchpad input & close OK')

    // Open BuddyTalk 99 -> unlocks Wiki & Report (pure chat UI without dashboard panels)
    await page.locator('.desktop-icon', { hasText: '버디톡 99' }).click()
    await page.locator('.msg-name', { hasText: '이수진 기자' }).waitFor()
    assert.equal(await page.locator('.msg-next-goal').count(), 0, '지금 할 일 배너가 없어야 함')
    assert.equal(await page.locator('.msg-route-box').count(), 0, '취재 동선 박스가 없어야 함')
    assert.equal(await page.locator('.msg-checklist').count(), 0, '초기 조사 절차 체크리스트가 없어야 함')
    assert.equal(await page.locator('.msg-actions .win98-btn').count(), 0, '힌트 요청 버튼이 없어야 함')
    await page.locator('.desktop-icon', { hasText: '운암 위키' }).waitFor()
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

    assert.equal(await page.locator('.msg-inline-link').count(), 0, '버디톡 말풍선 안에 직접 이동 링크가 없어야 함')
    assert.equal(await page.getByRole('button', { name: /힌트 요청/ }).count(), 0, '힌트 요청 버튼이 제거되어야 함')
    await page.locator('.msg-bubble-text', { hasText: '운암 위키' }).first().waitFor()
    console.log('✓ Pure BuddyTalk text-only chat UI (no hints) & mouse window resize OK')

    // 2. Wiki (Ch1): Verify progressive gating (4 core + 7 mundane town articles = 11 visible, 15 gated) & zero yellow/green clue highlights!
    await page.locator('.desktop-icon', { hasText: '운암 위키' }).click()
    const ch1WikiCount = await page.locator('.wiki-nav-item').count()
    assert.equal(ch1WikiCount, 11, `제1장 시작 시 위키는 11개 문서(핵심 4 + 일상 7)가 보여야 함 (현재 ${ch1WikiCount})`)
    await page.locator('.wiki-sidebar .locked-batch-note', { hasText: '15건' }).waitFor()
    await page.locator('.wiki-nav-item', { hasText: '시작 벨소리 비교표' }).click()
    assert.equal(await page.locator('.clue-token').count(), 0, '노란/초록 단서 하이라이트(.clue-token)가 전혀 없어야 함')
    // Verify inline archival image renders and opens Lightbox!
    const inlineOk = await page.locator('.wiki-paper .evidence-img').evaluate((img) => img.complete && img.naturalWidth > 0)
    assert.equal(inlineOk, true, '위키 본문 첨부 사진 로딩 실패')
    await page.locator('.wiki-paper .evidence-figure').click()
    await page.locator('.lightbox-window').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.lightbox-window').waitFor({ state: 'detached' })
    console.log('✓ Wiki inline archival image & click-to-zoom Lightbox OK!')

    // Opening a second wiki article unlocks Community, BBS, Docs (no clue-click needed)
    await page.locator('.desktop-icon', { hasText: '한울통신' }).waitFor()
    await page.locator('.desktop-icon', { hasText: '문서함' }).waitFor()
    console.log('✓ Progressive unlock OK: Ch1 wiki shows 11/26 docs (4 core + 7 noise), pure prose (0 clue tokens) → BBS & Docs revealed!')

    // Check Wiki URL brand, main talk + Ch1 Diff spoiler gate!
    await page.locator('.wiki-nav-item', { hasText: '운암 기록보관소' }).first().click()
    const wikiUrl = await page.locator('.ie-address').inputValue()
    assert.ok(wikiUrl.includes('unam-archive.co.kr'), `위키 URL 브랜드 불일치: ${wikiUrl}`)
    await page.locator('.wiki-tab', { hasText: '토론' }).click()
    await page.getByText('HL0-PMS (박민수)').waitFor()
    await page.locator('.wiki-tab', { hasText: '변경 이력(Diff)' }).click()
    await page.getByText('변경 이력 복원 대기').waitFor()
    console.log('✓ Wiki URL (unam-archive.co.kr) & Ch1 Diff spoiler gate OK!')

    // 2b. Community Gallery (DC/FMK style): all 28 posts (18 core + 10 noise) unlocked from start, comment search works, upvote & reply work!
    await page.locator('.desktop-icon', { hasText: '운암 갤러리' }).click()
    const ch1CommCount = await page.locator('.comm-row').count()
    assert.equal(ch1CommCount, 28, `운암 갤러리는 처음부터 28개 글(핵심 18 + 노이즈 10)이 모두 열려 있어야 함 (현재 ${ch1CommCount})`)
    assert.equal(await page.locator('.comm-hidden-note').count(), 0, '갤러리 순차 공개 잠금 안내가 없어야 함')
    // Search a keyword that appears inside a comment ("기름띠" in cm_03 reply!)
    await page.locator('.comm-search-input').fill('기름띠')
    await page.locator('.comm-search-form button[type="submit"]').click()
    await page.locator('.comm-row', { hasText: '순대국밥집' }).waitFor()
    await page.locator('.comm-cmt-hit', { hasText: '댓글일치' }).first().waitFor()
    await page.locator('.comm-row', { hasText: '순대국밥집' }).click()
    await page.locator('.comm-cmt-item.is-hit', { hasText: '기름띠' }).waitFor()
    await page.locator('.comm-vote-btn').click()
    await page.locator('.comm-vote-btn.is-voted').waitFor()
    await page.locator('.comm-cmt-input').fill('테스트 메모 댓글입니다')
    await page.locator('.comm-cmt-form button[type="submit"]').click()
    await page.locator('.comm-cmt-item', { hasText: '테스트 메모 댓글입니다' }).waitFor()
    await page.locator('.comm-search-form').getByRole('button', { name: '초기화' }).click()
    console.log('✓ Community Gallery OK: all 28/28 posts unlocked (18 core + 10 noise), comment search, upvote & live reply verified!')

    // 3. BBS (Ch1): Only 2 posts visible initially, opening unlocks Media app!
    await page.locator('.desktop-icon', { hasText: '한울통신' }).click()
    await page.locator('.desktop-icon', { hasText: '전파·자료실' }).waitFor()
    const ch1BbsCount = await page.locator('.bbs-row').count()
    assert.equal(ch1BbsCount, 2, `제1장 시작 시 한울통신 전파연구는 2개 글만 보여야 함 (현재 ${ch1BbsCount})`)
    await page.locator('.bbs-hidden-note', { hasText: '12건' }).waitFor()
    console.log('✓ Progressive unlock OK: BBS Ch1 shows 2/14 posts → Media app revealed!')

    // 4. Docs (Ch1): Only 1 doc visible initially (with inline evidence image)!
    await page.locator('.desktop-icon', { hasText: '문서함' }).click()
    const ch1DocCount = await page.locator('.docs-list-item').count()
    assert.equal(ch1DocCount, 1, `제1장 시작 시 문서함은 1개만 보여야 함 (현재 ${ch1DocCount})`)
    await page.locator('.docs-tb-count', { hasText: '공개 1/14' }).waitFor()
    const docImgOk = await page.locator('.docs-viewer .evidence-img').evaluate((img) => img.complete && img.naturalWidth > 0)
    assert.equal(docImgOk, true, '문서함 첨부 사진 로딩 실패')

    // Set Docs filter to 보건·기상 to test auto-reset on Report jump!
    await page.locator('.docs-cat-btn', { hasText: '보건·기상' }).click()

    // 5. Media (Ch1): Logs show only Days 1-7 (no Ch5/Ch6 spoiler!), Morse/Map/Photos gated until Ch4!
    await page.locator('.desktop-icon', { hasText: '전파·자료실' }).click()
    const ch1LogRows = await page.locator('.log-table tbody tr').count()
    assert.equal(ch1LogRows, 7, `제1장 수신 기록은 7일치만 보여야 함 (현재 ${ch1LogRows})`)
    await page.locator('.media-tab', { hasText: '🔒 CW 모스 분석기 (4장)' }).click()
    await page.getByText('제4장 자료 — 아직 열리지 않았습니다').waitFor()
    await page.getByRole('button', { name: '난수 해독기로 돌아가기' }).click()
    await page.locator('.decoder-input').fill('0218')
    await page.getByRole('button', { name: '해독', exact: true }).click()
    await page.locator('.decoder-result', { hasText: '지하 B2 제어실' }).waitFor()
    console.log('✓ Media Ch1 gating OK: 7/20 logs open, Morse/Map/Photos locked until Ch4!')

    // 6. Report: Complete ALL 6 chapters strictly in progressive unlock order!
    await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()

    // Future chapters must be locked in Ch1
    await page.locator('.report-ch-btn.is-locked', { hasText: '🔒 제2장' }).waitFor()

    // Report must NOT spoon-feed objectives, reference lists, hint buttons, or clue chips
    assert.equal(await page.locator('.report-objective').count(), 0, '조사 보고서에 이번 장 목표 박스가 없어야 함')
    assert.equal(await page.locator('.chapter-refs').count(), 0, '조사 보고서에 이번 장 볼 자료 박스가 없어야 함')
    assert.equal(await page.getByRole('button', { name: /힌트 보기/ }).count(), 0, '조사 보고서에 힌트 버튼이 없어야 함')
    assert.equal(await page.locator('.picker-chip').count(), 0, '조사 보고서에 객관식 단서 칩이 없어야 함')
    console.log('✓ Report UI cleaned: pure subjective direct input (no hints/chips/objective boxes)!')

    // Test wrong answer rejected first in Ch1
    await page.locator('.blank-slot', { hasText: '마을 이름' }).click()
    await page.locator('.picker-direct-row input').fill('엉뚱한지역')
    await page.getByRole('button', { name: '✓ 이 장 검증하기' }).click()
    await page.getByText('아직 새로 맞은 항목이 없습니다').waitFor()
    await page.locator('.picker-direct-row input').fill('')

    for (const { ch, answers } of CHAPTER_ANSWERS) {
      await page.locator('.report-ch-btn', { hasText: `제${ch}장` }).click()
      for (const [placeholder, value] of answers) {
        await page.locator('.blank-slot', { hasText: placeholder }).click()
        await page.locator('.picker-direct-row input').fill(value)
      }
      await page.getByRole('button', { name: '✓ 이 장 검증하기' }).click()
      const expectedBanner = ch === 6 ? '최종 조사 보고서 완성' : `제${ch}장 완료!`
      await page.locator('.report-feedback', { hasText: expectedBanner }).waitFor()
      console.log(`✓ Report Chapter ${ch}/6 verified`)

      // Ch1 solved -> Ch2 opens: test Docs doc_06 unlock with 0217!
      if (ch === 1) {
        await page.locator('.desktop-icon', { hasText: '문서함' }).click()
        await page.locator('.docs-tb-count', { hasText: '공개 5/14' }).waitFor()
        await page.locator('.docs-cat-btn', { hasText: '목련사업' }).click()
        await page.locator('.docs-list-item', { hasText: '내무-83-M01' }).click()
        await page.getByText('폐기보류 문서 — 열람 암호 필요').waitFor()
        const d06Lock = await page.locator('.docs-viewer .lock-panel').textContent()
        assert.ok(!d06Lock?.includes('0217'), 'D-06 잠금 화면에 암호 0217이 직접 노출되면 안 됨')
        await page.locator('.docs-viewer .lock-form input').fill('0217')
        await page.locator('.docs-viewer .lock-form button[type="submit"]').click()
        await page.getByText('실제 철거 인원 0명').waitFor()
        console.log('✓ Ch1→Ch2 unlock verified: Docs 5/14 open & doc_06 0217 seal unlocked!')
        await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
      }

      // Ch3 solved -> Ch4 opens: Media Morse/Map/Photos & BBS 쪽지함 #2 정해강!
      if (ch === 3) {
        await page.locator('.desktop-icon', { hasText: '한울통신' }).click()
        await page.locator('.bbs-tab', { hasText: '쪽지함' }).click()
        await page.locator('.bbs-row', { hasText: '정해강' }).click()
        await page.locator('.bbs-article-body', { hasText: '권오성 쪽이 대선 전까지' }).waitFor()
        console.log('✓ Ch3→Ch4 unlock verified: BBS 쪽지함 #2 (정해강) restored!')

        await page.locator('.desktop-icon', { hasText: '전파·자료실' }).click()
        await page.locator('.media-tab', { hasText: 'CW 모스 분석기' }).click()
        const decodeBtns = page.getByRole('button', { name: '해독 결과 보기' })
        const dc = await decodeBtns.count()
        assert.equal(dc, 4, 'CW 모스 샘플 4개여야 함')
        for (let i = 0; i < dc; i++) {
          await decodeBtns.first().click()
        }
        await page.getByText('B3 NOT US 03').waitFor()

        await page.locator('.media-tab', { hasText: '삼각측량 지도' }).click()
        const sketchOk = await page.locator('.cutaway-sketch-img').evaluate((img) => img.complete && img.naturalWidth > 0)
        assert.equal(sketchOk, true, '지하 단면 스케치 로딩 실패')
        await page.locator('.post-btn-row button').nth(0).click()
        await page.locator('.post-btn-row button').nth(1).click()
        await page.locator('.post-btn-row button').nth(2).click()
        await page.getByText('교차 완료! 지도 칸').waitFor()
        const svgText = await page.locator('.topo-svg').textContent()
        assert.ok(svgText?.includes('N') && svgText?.includes('E-7'), '삼각측량 지도 북쪽 화살표 및 E-7 표시 확인')

        await page.locator('.media-tab', { hasText: '현장 사진' }).click()
        const photoItems = page.locator('.photo-list-item')
        const pc = await photoItems.count()
        assert.equal(pc, 9, `현장 사진 9장이어야 함 (현재 ${pc})`)
        for (let i = 0; i < pc; i++) {
          await photoItems.nth(i).click()
          await page.waitForTimeout(100)
          const ok = await page.locator('.archival-img').evaluate((img) => img.complete && img.naturalWidth > 0)
          assert.equal(ok, true, `현장 사진 #${i + 1} 로딩 실패`)
        }
        console.log('✓ Ch4 Media unlocked: 4 Morse samples, 3-post north-up map E-7 + sketch, 9/9 photos loaded!')
        await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
      }

      // Ch4 solved -> Ch5 opens: Wiki archive_0217 (password 0217) & b3_record!
      if (ch === 4) {
        await page.locator('.desktop-icon', { hasText: '운암 위키' }).click()
        await page.locator('.wiki-nav-item', { hasText: '비공개 목련 폴더' }).click()
        await page.getByText('제한된 위키 디렉터리').waitFor()
        const lockText = await page.locator('.lock-panel').textContent()
        assert.ok(!lockText?.includes('0217'), '잠긴 폴더 화면에 암호 0217이 직접 노출되면 안 됨')
        await page.locator('.lock-form input').fill('9999')
        await page.locator('.lock-form button[type="submit"]').click()
        await page.getByText('암호가 일치하지 않습니다').waitFor()
        await page.locator('.lock-form input').fill('0217')
        await page.locator('.lock-form button[type="submit"]').click()
        await page.getByText('암호가 열렸습니다').waitFor()

        await page.locator('.wiki-nav-item', { hasText: '지하 B3 구역 (비공개)' }).click()
        await page.locator('.wiki-paper', { hasText: '방음 콘크리트 녹음실이 숨겨져' }).waitFor()
        console.log('✓ Ch4→Ch5 unlock verified: archive_0217 (0217) & b3_record unlocked!')
        await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
      }

      // Ch5 solved -> Ch6 opens: Wiki log_1999 & main Diff unlocked!
      if (ch === 5) {
        await page.locator('.desktop-icon', { hasText: '운암 위키' }).click()
        await page.locator('.wiki-nav-item', { hasText: '접속 및 수정 기록' }).click()
        await page.locator('.wiki-paper', { hasText: '033-741' }).waitFor()
        await page.locator('.wiki-nav-item', { hasText: '운암 기록보관소' }).first().click()
        await page.locator('.wiki-tab', { hasText: '변경 이력(Diff)' }).click()
        await page.locator('.diff-header', { hasText: '033-741' }).waitFor()
        assert.equal(await page.locator('.diff-header .clue-token').count(), 0, '변경 이력에 단서 하이라이트 버튼이 없어야 함')
        console.log('✓ Ch5→Ch6 unlock verified: Wiki [접속 및 수정 기록] & [변경 이력(Diff)] unlocked (plain text)!')
        await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
      }
    }

    // 7. Complete Relationship Tree (7/7) via pure subjective direct text input!
    await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
    await page.getByRole('button', { name: /인물 관계도/ }).click()
    for (const [roleSnippet, personName] of RELATIONS) {
      await page.locator('.rel-node', { hasText: roleSnippet }).click()
      await page.locator('.rel-direct-form input').fill(personName)
      await page.locator('.rel-direct-form button[type="submit"]').click()
    }
    await page.getByText('인물 관계도 (7/7)').waitFor()
    await page.getByText(/100%/).first().waitFor()
    console.log('✓ Relationship tree 7/7 completed via subjective input — Progress reached 100%!')

    // 8. Verify Mail inbox received all 7 mails
    await page.locator('.desktop-icon', { hasText: '편지·수첩' }).click()
    const mailCount = await page.locator('.mail-item').count()
    assert.equal(mailCount, 7, `편지함에 7개 메일이 있어야 함 (현재 ${mailCount})`)
    console.log('✓ Mail inbox contains all 7 progression mails!')

    // 9. Trigger Open Ending -> pick choice -> 2000-01-01 02:17:00 -> Credits
    await page.locator('.desktop-icon', { hasText: '조사 보고서' }).click()
    await page.locator('.ending-trigger-btn').click()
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

    // 13. Smoke-test Alt+Enter fullscreen shortcut (no errors thrown)
    await page.keyboard.press('Alt+Enter')
    await page.waitForTimeout(150)
    await page.keyboard.press('Alt+Enter')
    console.log('✓ Alt+Enter fullscreen toggle shortcut dispatched with 0 errors!')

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
