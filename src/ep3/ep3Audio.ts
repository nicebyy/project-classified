// Spatial Stereo 3D Atmosphere & Korean Shamanic Foley Engine for EP.03 (해원: 열세 번째 제령)
// Strictly ZERO jumpscares: slow-burn stereo dread, brass bells (무령), wooden gong (징), wind & embers.
import { retroAudio } from '../utils/audio'

class Ep3SpatialAudioEngine {
  private ctx: AudioContext | null = null
  private ambGain: GainNode | null = null
  private ambNodes: AudioNode[] = []
  private currentAmb: 'none' | 'shrine' | 'hideout' | 'vestibule' | 'sanctum' = 'none'
  private windPanner: StereoPannerNode | null = null
  private panTimer: number | null = null
  private panPhase = 0
  private lastSaltAt = 0

  private ensureCtx(): AudioContext | null {
    if (retroAudio.isMuted() || retroAudio.getVolume() <= 0) return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!this.ctx) this.ctx = new AudioCtx()
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    return this.ctx
  }

  private vol(base: number): number {
    if (retroAudio.isMuted()) return 0
    return base * (retroAudio.getVolume() / 100)
  }

  private noiseBuffer(ctx: AudioContext, sec: number): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * sec))
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    return buf
  }

  /** Continuous 3D stereo-sweeping room ambience */
  public setAmbience(kind: 'none' | 'shrine' | 'hideout' | 'vestibule' | 'sanctum') {
    if (kind === this.currentAmb && this.ambGain) {
      this.syncGain()
      return
    }
    this.stopAmbience()
    this.currentAmb = kind
    if (kind === 'none') return

    const ctx = this.ensureCtx()
    if (!ctx) return

    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, ctx.currentTime)
    master.connect(ctx.destination)
    this.ambGain = master
    this.ambNodes = []

    const panner = ctx.createStereoPanner()
    panner.pan.value = 0
    panner.connect(master)
    this.windPanner = panner

    // Sweeping filtered night wind
    const wind = ctx.createBufferSource()
    wind.buffer = this.noiseBuffer(ctx, 4)
    wind.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = kind === 'shrine' ? 360 : kind === 'hideout' ? 260 : kind === 'vestibule' ? 210 : 180
    bp.Q.value = kind === 'vestibule' ? 2.4 : 1.5
    const wg = ctx.createGain()
    wg.gain.value = kind === 'sanctum' ? 0.16 : 0.2
    wind.connect(bp)
    bp.connect(wg)
    wg.connect(panner)
    wind.start()
    this.ambNodes.push(wind)

    // Deep resonant harmonic bed (calm-ominous, never loud)
    const baseFreq = kind === 'shrine' ? 73.42 : kind === 'hideout' ? 65.41 : kind === 'vestibule' ? 55.0 : 49.0
    ;[1, 1.498].forEach((mult, idx) => {
      const o = ctx.createOscillator()
      o.type = idx === 0 ? 'sine' : 'triangle'
      o.frequency.value = baseFreq * mult
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = kind === 'sanctum' ? 240 : 180
      const g = ctx.createGain()
      g.gain.value = idx === 0 ? 0.22 : 0.08
      o.connect(lp)
      lp.connect(g)
      g.connect(master)
      o.start()
      this.ambNodes.push(o)
    })

    // Slow left-right stereo breeze drift
    this.panTimer = window.setInterval(() => {
      if (!this.windPanner || !this.ctx) return
      this.panPhase += 0.06
      const panVal = Math.sin(this.panPhase) * 0.72
      this.windPanner.pan.setTargetAtTime(panVal, this.ctx.currentTime, 0.25)
    }, 180)

    this.syncGain()
  }

  public syncGain() {
    if (!this.ambGain || !this.ctx) return
    const target = this.currentAmb === 'none' ? 0.0001 : Math.max(0.0001, this.vol(0.18))
    this.ambGain.gain.cancelScheduledValues(this.ctx.currentTime)
    this.ambGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3)
  }

  public stopAmbience() {
    if (this.panTimer !== null) {
      window.clearInterval(this.panTimer)
      this.panTimer = null
    }
    const oldG = this.ambGain
    const oldNodes = this.ambNodes
    this.ambGain = null
    this.ambNodes = []
    this.windPanner = null
    if (oldG && this.ctx) {
      try {
        oldG.gain.cancelScheduledValues(this.ctx.currentTime)
        oldG.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08)
        window.setTimeout(() => {
          oldNodes.forEach((n) => {
            try {
              if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
                ;(n as OscillatorNode).stop()
              }
              n.disconnect()
            } catch {}
          })
          try {
            oldG.disconnect()
          } catch {}
        }, 280)
      } catch {}
    }
    this.currentAmb = 'none'
  }

  /** Traditional Korean brass shaman bell (무령) with rich stereo shimmer */
  public playSpiritBell(pan = 0, pitchShift = 1) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const panner = ctx.createStereoPanner()
    panner.pan.value = Math.max(-0.9, Math.min(0.9, pan))
    panner.connect(ctx.destination)

    const partials = [
      { f: 1180 * pitchShift, g: 0.14, d: 1.4 },
      { f: 2375 * pitchShift, g: 0.09, d: 1.1 },
      { f: 3590 * pitchShift, g: 0.05, d: 0.75 },
      { f: 4740 * pitchShift, g: 0.025, d: 0.45 },
    ]
    partials.forEach((p, idx) => {
      const o = ctx.createOscillator()
      o.type = idx % 2 === 0 ? 'sine' : 'triangle'
      o.frequency.setValueAtTime(p.f, now)
      o.frequency.exponentialRampToValueAtTime(p.f * 0.992, now + p.d)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(this.vol(p.g), now + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.d)
      o.connect(g)
      g.connect(panner)
      o.start(now)
      o.stop(now + p.d + 0.05)
    })
  }

  /** Low solemn Korean brass gong / jing (징) for major ritual milestones */
  public playGong(intensity = 1) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    ;[110, 165.4, 241, 318].forEach((f, idx) => {
      const o = ctx.createOscillator()
      o.type = idx === 0 ? 'sine' : 'triangle'
      o.frequency.setValueAtTime(f * 1.01, now)
      o.frequency.exponentialRampToValueAtTime(f * 0.985, now + 2.8)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(this.vol((idx === 0 ? 0.22 : 0.09) * intensity), now + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.9)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now)
      o.stop(now + 3.0)
    })
  }

  /** Soft wooden page flip for the Shamanic Manual book */
  public playPageFlip() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.14)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1600, now)
    bp.frequency.exponentialRampToValueAtTime(2900, now + 0.12)
    bp.Q.value = 1.2
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(this.vol(0.09), now + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.14)
  }

  /** Talisman slap onto stone/wood */
  public playTalismanStick(pan = 0) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const panner = ctx.createStereoPanner()
    panner.pan.value = pan
    panner.connect(ctx.destination)
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.08)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1150
    bp.Q.value = 1.4
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.16), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)
    src.connect(bp)
    bp.connect(g)
    g.connect(panner)
    src.start(now)
    src.stop(now + 0.08)
  }

  /** Match strike / candle or incense ignition */
  public playMatchIgnite() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.25)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(2400, now)
    bp.frequency.exponentialRampToValueAtTime(900, now + 0.24)
    bp.Q.value = 1.0
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(this.vol(0.15), now + 0.025)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.25)
  }

  /** Coarse salt sprinkling while drawing the protection circle */
  public playSaltPour() {
    const t = performance.now()
    if (t - this.lastSaltAt < 75) return
    this.lastSaltAt = t
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.065)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 3400
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.07), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06)
    src.connect(hp)
    hp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.065)
  }

  /** Soft gentle chime when a soul is appeased & released (pure catharsis!) */
  public playSpiritRelease() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.setValueAtTime(f, now + idx * 0.14)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now + idx * 0.14)
      g.gain.linearRampToValueAtTime(this.vol(0.09), now + idx * 0.14 + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 1.2)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now + idx * 0.14)
      o.stop(now + idx * 0.14 + 1.25)
    })
  }

  /** Realistic stereo 4-step walking sequence for EP.03 room transitions */
  public playFootstep(surface: 'wood' | 'dirt' | 'stone') {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    let cursor = 0.02
    for (let idx = 0; idx < 4; idx++) {
      const t = now + cursor
      const panner = ctx.createStereoPanner()
      panner.pan.value = idx % 2 === 0 ? -0.32 : 0.32
      panner.connect(ctx.destination)
      const pitch = 0.92 + Math.random() * 0.16
      const volScale = idx === 3 ? 0.6 : 0.9 + Math.random() * 0.14

      const heel = ctx.createBufferSource()
      heel.buffer = this.noiseBuffer(ctx, 0.085)
      const hf = ctx.createBiquadFilter()
      hf.type = 'bandpass'
      hf.frequency.value = (surface === 'wood' ? 410 : surface === 'dirt' ? 1750 : 620) * pitch
      hf.Q.value = surface === 'dirt' ? 0.85 : 2.3
      const hg = ctx.createGain()
      hg.gain.setValueAtTime(0.0001, t)
      hg.gain.linearRampToValueAtTime(this.vol((surface === 'dirt' ? 0.13 : 0.15) * volScale), t + 0.007)
      hg.gain.exponentialRampToValueAtTime(0.0001, t + (surface === 'dirt' ? 0.08 : 0.06))
      heel.connect(hf)
      hf.connect(hg)
      hg.connect(panner)
      heel.start(t)
      heel.stop(t + 0.085)

      const toeT = t + 0.06 + Math.random() * 0.014
      const toe = ctx.createBufferSource()
      toe.buffer = this.noiseBuffer(ctx, 0.08)
      const tf = ctx.createBiquadFilter()
      tf.type = 'bandpass'
      tf.frequency.value = (surface === 'wood' ? 560 : surface === 'dirt' ? 2450 : 940) * pitch
      tf.Q.value = surface === 'dirt' ? 0.75 : 1.9
      const tg = ctx.createGain()
      tg.gain.setValueAtTime(0.0001, toeT)
      tg.gain.linearRampToValueAtTime(this.vol(0.085 * volScale), toeT + 0.01)
      tg.gain.exponentialRampToValueAtTime(0.0001, toeT + 0.07)
      toe.connect(tf)
      tf.connect(tg)
      tg.connect(panner)
      toe.start(toeT)
      toe.stop(toeT + 0.08)

      cursor += 0.35 + Math.random() * 0.05
    }
  }

  /** Crisp mechanical cassette button click */
  public playCassetteClick() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const snap = ctx.createBufferSource()
    snap.buffer = this.noiseBuffer(ctx, 0.025)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2600
    bp.Q.value = 3.0
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.14), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022)
    snap.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    snap.start(now)
    snap.stop(now + 0.025)
  }

  /** Subtle cold stone whisper / distant air draft (NOT a jumpscare or booming thump) */
  public playDreadPulse() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.55)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(320, now)
    bp.frequency.exponentialRampToValueAtTime(160, now + 0.5)
    bp.Q.value = 3.2
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(this.vol(0.11), now + 0.14)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.55)
  }
}

export const ep3Audio = new Ep3SpatialAudioEngine()
