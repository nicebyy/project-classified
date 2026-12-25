import React, { useEffect, useState } from 'react'
import { retroAudio } from '../utils/audio'

interface EndingOverlayProps {
  onCloseToDesktop: () => void
  onSelectChoice: (choice: string) => void
  savedChoice: string | null
  onResetGame: () => void
}

export const EndingOverlay: React.FC<EndingOverlayProps> = ({
  onCloseToDesktop,
  onSelectChoice,
  savedChoice,
  onResetGame,
}) => {
  const [phase, setPhase] = useState<'summary' | 'signal' | 'credits'>('summary')
  const [clock, setClock] = useState('1999-12-31 23:59:57')
  const [choice, setChoice] = useState<string>(savedChoice || '판단 보류')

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
      setPhase('credits')
    }, 6200)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.clearTimeout(t4)
    }
  }, [phase])

  const submitFinal = () => {
    onSelectChoice(choice)
    setPhase('signal')
  }

  return (
    <div className="ending-overlay">
      {phase === 'summary' && (
        <div className="ending-card">
          <div className="ending-kicker">최종 조사 보고서 전송 완료 · 1999-12-31</div>
          <h1 className="ending-title">정파 후 13분: 1143 kHz</h1>

          <div className="ending-section">
            <h3>■ 밝혀진 현실의 비극</h3>
            <p>
              1983년 <strong>권오성</strong>의 허위 철거와 공금 횡령, 1992년 <strong>오병철</strong> 군수의 무허가 발파와 PCB 냉각제 유출,
              죄책감 속에 B2로 내려간 <strong>장태식</strong>과 그를 구하려다 봉쇄된 <strong>박도현</strong>(HL0-DHY),
              그리고 보고서 각주에 단서를 숨긴 <strong>정해강</strong>의 기록이 모두 지방 언론과 외부 백업 서버로 전송되었습니다.
            </p>
          </div>

          <div className="ending-section ending-open-qs">
            <h3>■ 끝내 닫히지 않은 세 개의 틈</h3>
            <ol>
              <li>
                <strong>1992년 7월 31일의 ‘03’</strong> — 습기에 고장 난 센서였는가, 아니면 박도현이 마지막으로 타건한
                <code>문밖 / 아님 / 아래 / 03</code>은 지하 B3에서 올라온 실제 반응이었는가?
              </li>
              <li>
                <strong>8월 2일 02:29:10의 9초 음성</strong> — ROM-83A 규격에 없는 문장
                <em>“1992년 8월 2일. 수신을 확인했습니다. 다음 정기 확인은… 00년 1월 1일, 02시 17분입니다.”</em>는
                미공개 합성 모듈의 오류였는가, 아니면 검안서 날짜가 어긋난 <strong>윤서연</strong>의 목소리였는가?
              </li>
              <li>
                <strong>1999년 12월 30일 02:18의 ‘033’ 접속</strong> — 운암군 다이얼업 회선에서 위키를 지운 자는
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
        </div>
      )}

      {phase === 'credits' && (
        <div className="ending-credits">
          <div className="ending-kicker">END OF TRANSMISSION</div>
          <h2>정파(停波) 후 13분: 1143 kHz</h2>
          <p className="ending-saved-choice">
            기록된 결론: <strong>{choice}</strong>
          </p>
          <p className="ending-note">
            본 게임은 가상의 지명(강원도 운암군)·기관·인물로 재구성된 픽션 미스터리입니다.
          </p>
          <div className="ending-actions">
            <button type="button" className="win98-btn win98-btn-primary" onClick={onCloseToDesktop}>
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
