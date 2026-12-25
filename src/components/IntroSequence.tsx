import React, { useEffect, useState } from 'react'
import { retroAudio } from '../utils/audio'

interface IntroSlide {
  date: string
  kicker: string
  title: string
  body: string
  image: string
  quote?: string
}

const SLIDES: IntroSlide[] = [
  {
    date: '1992-07-14 · 02:17 AM',
    kicker: 'CASE 01 · PROLOGUE 1/4',
    title: '꺼져 있어야 할 중계소의 13분',
    body:
      '강원도 산간 소도시 운암군. 정규 방송이 끝나고 정적이 내려앉은 새벽 2시 17분, 해발 1,100m의 무인 중계소 대역(AM 1143 kHz)에서 정체불명의 방송이 20일 동안 매일 딱 13분씩 흘러나왔다. 낮은 4음 차임벨, 차분한 여성의 숫자 낭독, 그리고 알 수 없는 잡음.',
    image: './images/relay_tower_1992.jpg',
    quote: '“여기는 제3예비망, 운암입니다. 정파(방송 중단) 시간 기상 및 상태 보고를 시작합니다.”',
  },
  {
    date: '1992-08-02 · COVER-UP',
    kicker: 'CASE 01 · PROLOGUE 2/4',
    title: '공식 결론: “북한 대남 난수 혼선”',
    body:
      '체신부(통신부)는 집중호우로 노후 회로에 북측 난수방송(암호방송)이 반사된 단순 해프닝으로 사건을 종결했다. 하지만 같은 여름, 중계소 설비 반장 장태식이 사라졌고 발신지를 쫓아 산에 올랐던 통신공학과 1학년 박도현마저 자취를 감췄다.',
    image: './images/reservoir_1992.jpg',
    quote: '사건 마지막 날, 레미콘 트럭 네 대가 중계소 지하 입구를 콘크리트로 덮었다.',
  },
  {
    date: '1999-12-26 · 22:14 PM',
    kicker: 'CASE 01 · PROLOGUE 3/4',
    title: '7년 뒤, 형 박민수가 남긴 백업',
    body:
      '박도현의 형 박민수는 7년 동안 위키 기록보관소, 한울통신 PC통신 백업, 관공서 공문서 사본을 끌어모았다. 그런데 2000년 1월 1일 중계소 완전 철거·복토 공고가 뜨자, 그는 운암산으로 직접 가겠다며 모든 자료를 남기고 연락을 끊었다.',
    image: './images/radio_oscilloscope_1992.jpg',
    quote: '“12월 30일 전후에 위키가 바뀌거든, 꼭 접속 국번(지역번호)부터 확인해 주세요.”',
  },
  {
    date: '1999-12-30 · 23:40 PM',
    kicker: 'CASE 01 · PROLOGUE 4/4',
    title: '수신된 의뢰: 버디톡 99 · 이수진 기자',
    body:
      '박민수의 자료를 넘겨받은 지역 신문사 사회부 이수진 기자가 외부 조사 파트너인 당신에게 백업 디스크와 공동 취재 채널 초대를 보냈다. 이제 1999년의 마지막 밤, 운암OS 99 바탕화면에 접속해 흩어진 기록을 함께 검증해야 한다.',
    image: './images/archive_room_1983.jpg',
    quote: '[버디톡 99] 이수진 기자(sujin_92)님이 공동 취재 대화를 요청했습니다.',
  },
]

interface IntroSequenceProps {
  onFinish: () => void
}

export const IntroSequence: React.FC<IntroSequenceProps> = ({ onFinish }) => {
  const [idx, setIdx] = useState(0)
  const slide = SLIDES[idx]
  const isLast = idx === SLIDES.length - 1

  const next = () => {
    retroAudio.playClick()
    if (isLast) {
      retroAudio.playNewMail()
      onFinish()
    } else {
      setIdx((i) => i + 1)
    }
  }

  const prev = () => {
    if (idx === 0) return
    retroAudio.playClick()
    setIdx((i) => i - 1)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        next()
      } else if (e.key === 'Escape') {
        onFinish()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="intro-overlay">
      <div className="intro-card">
        <div className="intro-top-bar">
          <div>
            <span className="intro-kicker">{slide.kicker}</span>
            <span className="intro-date">{slide.date}</span>
          </div>
          <button
            type="button"
            className="win98-btn"
            onClick={() => {
              retroAudio.playClick()
              onFinish()
            }}
          >
            건너뛰기 (ESC)
          </button>
        </div>

        <div className="intro-image-wrap">
          <img src={slide.image} alt={slide.title} className="intro-image" />
          {slide.quote && <div className="intro-quote">{slide.quote}</div>}
        </div>

        <div className="intro-text-box">
          <h2 className="intro-title">{slide.title}</h2>
          <p className="intro-body">{slide.body}</p>
        </div>

        <div className="intro-footer">
          <div className="intro-dots">
            {SLIDES.map((s, i) => (
              <span key={s.kicker} className={`intro-dot ${i === idx ? 'is-active' : ''} ${i < idx ? 'is-done' : ''}`} />
            ))}
          </div>
          <div className="intro-btns">
            <button type="button" className="win98-btn" onClick={prev} disabled={idx === 0}>
              ← 이전
            </button>
            <button type="button" className="win98-btn win98-btn-primary intro-next-btn" onClick={next}>
              {isLast ? '데스크탑 접속 (버디톡 열기) →' : '다음 →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
