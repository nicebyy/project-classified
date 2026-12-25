import React, { useEffect, useState } from 'react'
import type { EndingTier } from '../types'
import { retroAudio } from '../utils/audio'
import type { EndingStatus } from '../utils/validation'

interface EndingOverlayProps {
  endingStatus: EndingStatus
  onCloseToDesktop: () => void
  onGoMainMenu: () => void
  onSelectChoice: (choice: string, tier: EndingTier) => void
  savedChoice: string | null
  onResetGame: () => void
}

const TIER_META: Record<
  EndingTier,
  {
    code: string
    label: string
    title: string
    summaryHeading: string
    summaryBody: string
    creditLine: string
  }
> = {
  normal: {
    code: 'ENDING 1/3 · NORMAL',
    label: '보통 엔딩',
    title: '종결된 사건',
    summaryHeading: '■ 불완전한 제보의 결과',
    summaryBody:
      '6장의 조사 보고서가 지역 신문사에 접수됐지만, 인물 관계도나 잠금 원본(0217)이 일부 빠진 탓에 권오성 측은 “근거 불충분”을 주장하며 재조사를 비켜갔습니다. 바탕화면으로 돌아가 빠진 증거를 채우면 다른 결말을 확인할 수 있습니다.',
    creditLine: '일부 고리가 빠져 진실의 전모는 아직 미완성으로 남았습니다.',
  },
  true: {
    code: 'ENDING 2/3 · TRUE',
    label: '트루 엔딩',
    title: '기록은 남는다',
    summaryHeading: '■ 밝혀진 현실의 비극 — 완전 폭로',
    summaryBody:
      '인물 관계도(7/7)와 봉인된 0217 원본 2종까지 모두 연결되며 1983년 권오성의 허위 철거·공금 횡령, 1992년 오병철 군수의 무허가 발파와 PCB 냉각제 유출, 지하 B2에 고립된 장태식과 박도현(HL0-DHY), 그리고 정해강·김순희·윤서연의 기록이 모두 언론과 외부 백업 서버에 영구 보존됐습니다.',
    creditLine: '1983~1992년의 은폐 전모가 공식 기록으로 복원됐습니다. 다만 02:17의 신호는 아직 멈추지 않았습니다.',
  },
  hidden: {
    code: 'ENDING 3/3 · HIDDEN',
    label: '히든 엔딩',
    title: '제3예비망 응답',
    summaryHeading: '■ 모든 기록의 복원 완료',
    summaryBody:
      '인물 관계도(7/7), 봉인 문서 2종(0217), CW 모스 4건 전량 해독, 삼각측량 교차 확인(E-7)까지 흩어졌던 모든 흔적이 하나로 이어졌습니다. 이수진 기자의 기사와 원본 백업은 외부로 전송됐고, 1999년의 마지막 밤이 지나갑니다.',
    creditLine: '033 회선은 끝이 아니었습니다. 제3예비망은 새벽 02:17마다 여전히 누군가를 세고 있습니다.',
  },
}

const HL0_PMS_MORSE = '.... .-.. ----- -....- .--. -- ...'

const INTERCEPT_LINES = [
  { delayMs: 400, time: '02:17:12', tag: 'TELEMETRY', text: 'CODE: 0345 / 1286 / 0499 / 2004  (감지 인원: 03 → 04)' },
  { delayMs: 1800, time: '02:27:08', tag: 'CW RX', text: `${HL0_PMS_MORSE}   →  HL0-PMS` },
  { delayMs: 3200, time: '02:27:41', tag: 'CW RX', text: '... - .. .-.. .-.. / .... . .-. .   →  STILL HERE' },
  { delayMs: 4600, time: '02:29:10', tag: 'AUDIO', text: '“다음 정기 확인을 대기합니다. — 제3예비망, 운암.”' },
]

export const EndingOverlay: React.FC<EndingOverlayProps> = ({
  endingStatus,
  onCloseToDesktop,
  onGoMainMenu,
  onSelectChoice,
  savedChoice,
  onResetGame,
}) => {
  const { tier } = endingStatus
  const meta = TIER_META[tier]
  const [phase, setPhase] = useState<'summary' | 'signal' | 'intercept' | 'credits'>('summary')
  const [clock, setClock] = useState('1999-12-31 23:59:57')
  const [choice, setChoice] = useState<string>(savedChoice || '판단 보류')
  const [interceptCount, setInterceptCount] = useState(0)

  useEffect(() => {
    if (phase !== 'signal') return
    retroAudio.playStaticBurst(5.2, 0.04)
    const t1 = window.setTimeout(() => setClock('2000-01-01 02:16:58'), 900)
    const t2 = window.setTimeout(() => setClock('2000-01-01 02:16:59'), 1900)
    const t3 = window.setTimeout(() => {
      setClock('2000-01-01 02:17:00')
      retroAudio.playChime4(0.11)
    }, 2900)
    const t4 = window.setTimeout(() => {
      if (tier === 'hidden') {
        setInterceptCount(0)
        setPhase('intercept')
      } else {
        setPhase('credits')
      }
    }, 6200)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.clearTimeout(t4)
    }
  }, [phase, tier])

  useEffect(() => {
    if (phase !== 'intercept') return
    retroAudio.playStaticBurst(6.4, 0.03)
    const timers: number[] = []
    INTERCEPT_LINES.forEach((line, idx) => {
      timers.push(
        window.setTimeout(() => {
          setInterceptCount(idx + 1)
          if (idx === 1) {
            retroAudio.playMorse(HL0_PMS_MORSE, 14, 780)
          } else if (idx === 3) {
            retroAudio.playChime4(0.09)
          }
        }, line.delayMs)
      )
    })
    timers.push(window.setTimeout(() => setPhase('credits'), 6800))
    return () => {
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [phase])

  const submitFinal = () => {
    onSelectChoice(choice, tier)
    setPhase('signal')
  }

  const skipSequence = () => {
    retroAudio.stopAll()
    if (phase === 'signal' && tier === 'hidden') {
      setInterceptCount(INTERCEPT_LINES.length)
      setPhase('intercept')
    } else {
      setPhase('credits')
    }
  }

  return (
    <div className="ending-overlay">
      {phase === 'summary' && (
        <div className="ending-card">
          <div className={`ending-tier-badge ending-tier-badge--${tier}`}>
            {meta.code} · {meta.label} — {meta.title}
          </div>
          <div className="ending-kicker">최종 조사 보고서 전송 완료 · 1999-12-31</div>
          <h1 className="ending-title">정파 후 13분: 1143 kHz</h1>

          <div className="ending-section">
            <h3>{meta.summaryHeading}</h3>
            <p>{meta.summaryBody}</p>
          </div>

          <div className="ending-checklist">
            <div className="ending-checklist-title">엔딩 분기 판정 조건</div>
            <div className="ending-checklist-grid">
              <div className={endingStatus.allChaptersDone ? 'is-ok' : ''}>
                {endingStatus.allChaptersDone ? '☑' : '☐'} 보고서 6장 완료 (노멀)
              </div>
              <div className={endingStatus.relationsComplete ? 'is-ok' : ''}>
                {endingStatus.relationsComplete ? '☑' : '☐'} 인물 관계도 7/7 (트루)
              </div>
              <div className={endingStatus.doc06Unlocked ? 'is-ok' : ''}>
                {endingStatus.doc06Unlocked ? '☑' : '☐'} 문서함 D-06 봉인 해제 (0217)
              </div>
              <div className={endingStatus.archive0217Unlocked ? 'is-ok' : ''}>
                {endingStatus.archive0217Unlocked ? '☑' : '☐'} 위키 비밀 폴더 해제 (0217)
              </div>
              <div className={endingStatus.allMorseDecoded ? 'is-ok' : ''}>
                {endingStatus.allMorseDecoded ? '☑' : '☐'} CW 모스 해독 {endingStatus.decodedMorseCount}/{endingStatus.totalMorseCount} (히든)
              </div>
              <div className={endingStatus.triangulationDone ? 'is-ok' : ''}>
                {endingStatus.triangulationDone ? '☑' : '☐'} 삼각측량 E-7 교차 (히든)
              </div>
            </div>
          </div>

          <div className="ending-section ending-open-qs">
            <h3>■ 끝내 닫히지 않은 세 개의 틈</h3>
            <ol>
              <li>
                <strong>1992년 7월 31일의 ‘03’</strong> — 습기에 고장 난 센서였는가, 아니면 박도현이 마지막으로 타건한{' '}
                <code>B3 NOT US 03</code>은 지하 B3에서 올라온 실제 반응이었는가?
              </li>
              <li>
                <strong>8월 2일 02:29:10의 9초 음성</strong> — ROM-83A 규격에 없는 문장{' '}
                <em>“1992년 8월 2일. 수신을 확인했습니다. 다음 정기 확인은… 00년 1월 1일, 02시 17분입니다.”</em>는
                미공개 합성 모듈의 오류였는가, 아니면 검안서 날짜가 어긋난 <strong>윤서연</strong>의 목소리였는가?
              </li>
              <li>
                <strong>1999년 12월 30일 02:18의 ‘033’ 접속</strong> — 운암군 다이얼업 회선(<code>guest_033</code>)에서 위키를 지운 자는
                진실에 닿은 박민수였는가, 권오성 측인가, 아니면 아직 1143 kHz를 듣고 있는 제3자인가?
              </li>
            </ol>
          </div>

          <div className="ending-choice-box">
            <div className="ending-choice-label">당신의 마지막 기록 결론을 선택하세요:</div>
            <div className="ending-choices">
              {[
                '관료주의 은폐론 — 모든 이상은 오류와 조작의 산물이다',
                '미해결 이상론 — B3와 8월 2일의 음성은 아직 끝나지 않았다',
                '판단 보류 — 확인된 사실만 남기고 판단은 독자에게 맡긴다',
              ].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`ending-choice-btn ${choice === opt ? 'is-active' : ''}`}
                  onClick={() => {
                    retroAudio.playClick()
                    setChoice(opt)
                  }}
                >
                  {choice === opt ? '● ' : '○ '}
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="ending-actions">
            <button type="button" className="win98-btn win98-btn-primary ending-go-btn" onClick={submitFinal}>
              보고서 최종 발송 및 2000년 맞이하기 →
            </button>
            <button type="button" className="win98-btn" onClick={onCloseToDesktop}>
              바탕화면으로 돌아가기
            </button>
          </div>
        </div>
      )}

      {phase === 'signal' && (
        <div className="ending-signal-screen">
          <div className="ending-clock">{clock}</div>
          <div className={`ending-carrier ${clock === '2000-01-01 02:17:00' ? 'is-live' : ''}`}>
            {clock === '2000-01-01 02:17:00'
              ? 'AM 1143 kHz — CARRIER DETECTED'
              : 'AM 1143 kHz — SCANNING...'}
          </div>
          {clock === '2000-01-01 02:17:00' && (
            <div className="ending-quote">
              “여기는 제3예비망, 운암입니다. 정파 시간 확인을 시작합니다.”
            </div>
          )}
          <button type="button" className="win98-btn ending-skip-btn" onClick={skipSequence}>
            건너뛰기 →
          </button>
        </div>
      )}

      {phase === 'intercept' && (
        <div className="ending-intercept-screen">
          <div className="ending-kicker">UNSCHEDULED TRANSMISSION INTERCEPT · 2000-01-01</div>
          <h2 className="ending-intercept-title">AM 1143 kHz — UNKNOWN SIGNAL OVERRIDE</h2>
          <div className="ending-intercept-log">
            {INTERCEPT_LINES.slice(0, interceptCount).map((line) => (
              <div key={line.time} className="ending-intercept-row">
                <span className="ending-intercept-time">[{line.time}]</span>
                <span className="ending-intercept-tag">{line.tag}</span>
                <span className="ending-intercept-text">{line.text}</span>
              </div>
            ))}
          </div>
          <div className="ending-intercept-skip-row">
            <button type="button" className="win98-btn ending-skip-btn" onClick={skipSequence}>
              크레딧으로 →
            </button>
          </div>
        </div>
      )}

      {phase === 'credits' && (
        <div className="ending-credits">
          <div className={`ending-tier-badge ending-tier-badge--${tier}`}>
            {meta.code} · {meta.label} — {meta.title}
          </div>
          <div className="ending-kicker">END OF TRANSMISSION</div>
          <h2>정파(停波) 후 13분: 1143 kHz</h2>
          <p className="ending-saved-choice">
            기록된 결론: <strong>{choice}</strong>
          </p>
          <p className="ending-credit-line">{meta.creditLine}</p>
          <p className="ending-note">
            본 게임은 가상의 지명(강원도 운암군)·기관·인물로 재구성된 픽션 미스터리입니다.
          </p>
          <div className="ending-actions">
            <button type="button" className="win98-btn win98-btn-primary" onClick={onGoMainMenu}>
              메인 메뉴 (업적 확인)
            </button>
            <button type="button" className="win98-btn" onClick={onCloseToDesktop}>
              기록 계속 둘러보기
            </button>
            <button type="button" className="win98-btn" onClick={onResetGame}>
              처음부터 다시 조사하기
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
