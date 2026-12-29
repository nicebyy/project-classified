// Procedural Foley & Ambience Synthesizer for EP.02 (13번째 쇠말뚝)
// Uses Web Audio API directly so zero external audio assets can fail to load.
import { retroAudio } from '../utils/audio'

class Ep2FoleyEngine {
  private ctx: AudioContext | null = null
  private ambientGain: GainNode | null = null
  private ambientNodes: AudioNode[] = []
  private currentAmbience: 'none' | 'office' | 'storage' | 'survey' | 'chamber' = 'none'
  private lastScrubAt = 0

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

  private makeNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec))
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1
    return buf
  }

  /** Room atmospheric soundscape (subtle, non-fatiguing) */
  public setAmbience(kind: 'none' | 'office' | 'storage' | 'survey' | 'chamber') {
    if (kind === this.currentAmbience && this.ambientGain) {
      this.syncAmbienceGain()
      return
    }
    this.stopAmbience()
    this.currentAmbience = kind
    if (kind === 'none') return

    const ctx = this.ensureCtx()
    if (!ctx) return

    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, ctx.currentTime)
    master.connect(ctx.destination)
    this.ambientGain = master
    this.ambientNodes = []

    const addNode = (n: AudioNode) => this.ambientNodes.push(n)

    if (kind === 'office') {
      // Quiet midnight inn room + soft CRT/laptop fan hum
      const noise = ctx.createBufferSource()
      noise.buffer = this.makeNoiseBuffer(ctx, 2.5)
      noise.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 340
      const g = ctx.createGain()
      g.gain.value = 0.08
      noise.connect(lp)
      lp.connect(g)
      g.connect(master)
      noise.start()
      addNode(noise)

      const hum = ctx.createOscillator()
      hum.type = 'sine'
      hum.frequency.value = 60
      const hg = ctx.createGain()
      hg.gain.value = 0.04
      hum.connect(hg)
      hg.connect(master)
      hum.start()
      addNode(hum)
    } else if (kind === 'storage') {
      // Dim basement fluorescent buzz + damp stillness
      const buzz = ctx.createOscillator()
      buzz.type = 'sawtooth'
      buzz.frequency.value = 120
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 240
      bp.Q.value = 2.5
      const bg = ctx.createGain()
      bg.gain.value = 0.035
      buzz.connect(bp)
      bp.connect(bg)
      bg.connect(master)
      buzz.start()
      addNode(buzz)

      const room = ctx.createBufferSource()
      room.buffer = this.makeNoiseBuffer(ctx, 3)
      room.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 280
      const rg = ctx.createGain()
      rg.gain.value = 0.09
      room.connect(lp)
      lp.connect(rg)
      rg.connect(master)
      room.start()
      addNode(room)
    } else if (kind === 'survey') {
      // Cold mountain night wind sweeping through cracked window
      const wind = ctx.createBufferSource()
      wind.buffer = this.makeNoiseBuffer(ctx, 4)
      wind.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 420
      bp.Q.value = 1.6
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.14
      const lfoG = ctx.createGain()
      lfoG.gain.value = 210
      lfo.connect(lfoG)
      lfoG.connect(bp.frequency)
      const wg = ctx.createGain()
      wg.gain.value = 0.22
      wind.connect(bp)
      bp.connect(wg)
      wg.connect(master)
      wind.start()
      lfo.start()
      addNode(wind)
      addNode(lfo)
    } else if (kind === 'chamber') {
      // Subterranean low harmonic resonance (unsettling earthen hum)
      const o1 = ctx.createOscillator()
      o1.type = 'sine'
      o1.frequency.value = 42
      const o2 = ctx.createOscillator()
      o2.type = 'triangle'
      o2.frequency.value = 63.4
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 180
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.09
      const lfoG = ctx.createGain()
      lfoG.gain.value = 0.12
      const g = ctx.createGain()
      g.gain.value = 0.26
      lfo.connect(lfoG)
      lfoG.connect(g.gain)
      o1.connect(lp)
      o2.connect(lp)
      lp.connect(g)
      g.connect(master)
      o1.start()
      o2.start()
      lfo.start()
      addNode(o1)
      addNode(o2)
      addNode(lfo)
    }

    this.syncAmbienceGain()
  }

  public syncAmbienceGain() {
    if (!this.ambientGain || !this.ctx) return
    const target =
      this.currentAmbience === 'none' ? 0.0001 : Math.max(0.0001, this.vol(0.16))
    this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime)
    this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25)
  }

  public stopAmbience() {
    const oldGain = this.ambientGain
    const oldNodes = this.ambientNodes
    this.ambientGain = null
    this.ambientNodes = []
    if (oldGain && this.ctx) {
      try {
        oldGain.gain.cancelScheduledValues(this.ctx.currentTime)
        oldGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08)
        window.setTimeout(() => {
          oldNodes.forEach((n) => {
            try {
              if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
                ;(n as OscillatorNode).stop()
              }
              n.disconnect()
            } catch {
              // ignore
            }
          })
          try {
            oldGain.disconnect()
          } catch {
            // ignore
          }
        }, 300)
      } catch {
        // ignore
      }
    }
    this.currentAmbience = 'none'
  }

  /** Realistic stereo 4-step walking sequence (heel + toe layering, surface-specific EQ) */
  public playFootstep(surface: 'wood' | 'concrete' | 'gravel' | 'stone') {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const stepCount = 4
    let cursor = 0.02
    for (let idx = 0; idx < stepCount; idx++) {
      const t = now + cursor
      const pan = idx % 2 === 0 ? -0.34 : 0.34
      const panner = ctx.createStereoPanner()
      panner.pan.value = pan
      panner.connect(ctx.destination)

      const pitchJitter = 0.92 + Math.random() * 0.18
      const volScale = (idx === stepCount - 1 ? 0.62 : 0.9 + Math.random() * 0.16)

      // Heel contact (crisp localized impact)
      const heel = ctx.createBufferSource()
      heel.buffer = this.makeNoiseBuffer(ctx, 0.08)
      const hFilt = ctx.createBiquadFilter()
      if (surface === 'wood') {
        hFilt.type = 'bandpass'
        hFilt.frequency.value = 390 * pitchJitter
        hFilt.Q.value = 2.6
      } else if (surface === 'concrete') {
        hFilt.type = 'bandpass'
        hFilt.frequency.value = 1150 * pitchJitter
        hFilt.Q.value = 1.9
      } else if (surface === 'gravel') {
        hFilt.type = 'bandpass'
        hFilt.frequency.value = 2150 * pitchJitter
        hFilt.Q.value = 0.75
      } else {
        hFilt.type = 'bandpass'
        hFilt.frequency.value = 640 * pitchJitter
        hFilt.Q.value = 2.1
      }
      const hg = ctx.createGain()
      hg.gain.setValueAtTime(0.0001, t)
      hg.gain.linearRampToValueAtTime(
        this.vol((surface === 'gravel' ? 0.13 : 0.16) * volScale),
        t + 0.006
      )
      hg.gain.exponentialRampToValueAtTime(0.0001, t + (surface === 'gravel' ? 0.075 : 0.055))
      heel.connect(hFilt)
      hFilt.connect(hg)
      hg.connect(panner)
      heel.start(t)
      heel.stop(t + 0.08)

      // Toe roll / scuff slightly delayed for human gait realism
      const toeT = t + 0.058 + Math.random() * 0.015
      const toe = ctx.createBufferSource()
      toe.buffer = this.makeNoiseBuffer(ctx, 0.095)
      const tFilt = ctx.createBiquadFilter()
      tFilt.type = 'bandpass'
      tFilt.frequency.value =
        surface === 'gravel' ? 2800 * pitchJitter : surface === 'wood' ? 540 * pitchJitter : 920 * pitchJitter
      tFilt.Q.value = surface === 'gravel' ? 0.7 : 1.8
      const tg = ctx.createGain()
      tg.gain.setValueAtTime(0.0001, toeT)
      tg.gain.linearRampToValueAtTime(this.vol(0.095 * volScale), toeT + 0.012)
      tg.gain.exponentialRampToValueAtTime(0.0001, toeT + (surface === 'gravel' ? 0.09 : 0.068))
      toe.connect(tFilt)
      tFilt.connect(tg)
      tg.connect(panner)
      toe.start(toeT)
      toe.stop(toeT + 0.095)

      // Subtle dry floorboard creak on wood
      if (surface === 'wood' && idx === 1) {
        const creak = ctx.createBufferSource()
        creak.buffer = this.makeNoiseBuffer(ctx, 0.14)
        const cf = ctx.createBiquadFilter()
        cf.type = 'bandpass'
        cf.frequency.setValueAtTime(780, t + 0.02)
        cf.frequency.linearRampToValueAtTime(640, t + 0.13)
        cf.Q.value = 11
        const cg = ctx.createGain()
        cg.gain.setValueAtTime(0.0001, t + 0.02)
        cg.gain.linearRampToValueAtTime(this.vol(0.04), t + 0.05)
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
        creak.connect(cf)
        cf.connect(cg)
        cg.connect(panner)
        creak.start(t + 0.02)
        creak.stop(t + 0.15)
      }

      cursor += 0.34 + Math.random() * 0.05
    }
  }

  /** Dry mechanical door latch & hinge friction (zero booming triangle thump) */
  public playDoor(kind: 'wood' | 'iron' | 'stone') {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    // 1. Crisp metallic latch snap
    const snap = ctx.createBufferSource()
    snap.buffer = this.makeNoiseBuffer(ctx, 0.03)
    const sf = ctx.createBiquadFilter()
    sf.type = 'bandpass'
    sf.frequency.value = kind === 'iron' ? 2400 : 1850
    sf.Q.value = 3.2
    const sg = ctx.createGain()
    sg.gain.setValueAtTime(this.vol(0.11), now)
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.026)
    snap.connect(sf)
    sf.connect(sg)
    sg.connect(ctx.destination)
    snap.start(now)
    snap.stop(now + 0.03)

    // 2. Short hinge rub noise
    if (kind === 'wood') {
      const rub = ctx.createBufferSource()
      rub.buffer = this.makeNoiseBuffer(ctx, 0.16)
      const rf = ctx.createBiquadFilter()
      rf.type = 'bandpass'
      rf.frequency.setValueAtTime(920, now + 0.02)
      rf.frequency.linearRampToValueAtTime(680, now + 0.16)
      rf.Q.value = 7
      const rg = ctx.createGain()
      rg.gain.setValueAtTime(0.0001, now + 0.02)
      rg.gain.linearRampToValueAtTime(this.vol(0.055), now + 0.05)
      rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.17)
      rub.connect(rf)
      rf.connect(rg)
      rg.connect(ctx.destination)
      rub.start(now + 0.02)
      rub.stop(now + 0.18)
    } else if (kind === 'iron') {
      const rub = ctx.createBufferSource()
      rub.buffer = this.makeNoiseBuffer(ctx, 0.24)
      const rf = ctx.createBiquadFilter()
      rf.type = 'bandpass'
      rf.frequency.setValueAtTime(1250, now + 0.02)
      rf.frequency.linearRampToValueAtTime(840, now + 0.24)
      rf.Q.value = 10
      const rg = ctx.createGain()
      rg.gain.setValueAtTime(0.0001, now + 0.02)
      rg.gain.linearRampToValueAtTime(this.vol(0.075), now + 0.06)
      rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
      rub.connect(rf)
      rf.connect(rg)
      rg.connect(ctx.destination)
      rub.start(now + 0.02)
      rub.stop(now + 0.26)
    } else {
      const scrape = ctx.createBufferSource()
      scrape.buffer = this.makeNoiseBuffer(ctx, 0.34)
      const rf = ctx.createBiquadFilter()
      rf.type = 'bandpass'
      rf.frequency.setValueAtTime(420, now + 0.02)
      rf.frequency.linearRampToValueAtTime(260, now + 0.32)
      rf.Q.value = 2.4
      const rg = ctx.createGain()
      rg.gain.setValueAtTime(0.0001, now + 0.02)
      rg.gain.linearRampToValueAtTime(this.vol(0.11), now + 0.08)
      rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
      scrape.connect(rf)
      rf.connect(rg)
      rg.connect(ctx.destination)
      scrape.start(now + 0.02)
      scrape.stop(now + 0.36)
    }
  }

  public playPickup() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const notes = [523.25, 659.25]
    notes.forEach((f, idx) => {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.setValueAtTime(f, now + idx * 0.065)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now + idx * 0.065)
      g.gain.linearRampToValueAtTime(this.vol(0.14), now + idx * 0.065 + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.16)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now + idx * 0.065)
      o.stop(now + idx * 0.065 + 0.18)
    })
  }

  public playCombine() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    ;[440, 554.37, 659.25, 880].forEach((f, idx) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.setValueAtTime(f, now + idx * 0.055)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now + idx * 0.055)
      g.gain.linearRampToValueAtTime(this.vol(0.12), now + idx * 0.055 + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.24)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now + idx * 0.055)
      o.stop(now + idx * 0.055 + 0.26)
    })
  }

  public playEquip() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'square'
    o.frequency.setValueAtTime(640, now)
    o.frequency.exponentialRampToValueAtTime(860, now + 0.035)
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.06), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
    o.connect(g)
    g.connect(ctx.destination)
    o.start(now)
    o.stop(now + 0.055)
  }

  public playWrong() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(140, now)
    o.frequency.linearRampToValueAtTime(95, now + 0.14)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 380
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.14), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    o.connect(lp)
    lp.connect(g)
    g.connect(ctx.destination)
    o.start(now)
    o.stop(now + 0.2)
  }

  public playDrawer() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.makeNoiseBuffer(ctx, 0.28)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(340, now)
    bp.frequency.linearRampToValueAtTime(190, now + 0.26)
    bp.Q.value = 1.6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(this.vol(0.2), now + 0.05)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.3)
  }

  public playKeyUnlock() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    ;[0, 0.09, 0.19].forEach((offset, i) => {
      const o = ctx.createOscillator()
      o.type = i === 2 ? 'triangle' : 'square'
      o.frequency.setValueAtTime(i === 0 ? 1100 : i === 1 ? 880 : 1480, now + offset)
      const g = ctx.createGain()
      g.gain.setValueAtTime(this.vol(i === 2 ? 0.14 : 0.08), now + offset)
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.09)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now + offset)
      o.stop(now + offset + 0.1)
    })
  }

  public playLaptopBoot() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    ;[392, 523.25, 659.25].forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.setValueAtTime(f, now + i * 0.08)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now + i * 0.08)
      g.gain.linearRampToValueAtTime(this.vol(0.09), now + i * 0.08 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.35)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now + i * 0.08)
      o.stop(now + i * 0.08 + 0.38)
    })
  }

  /** Throttled gritty bristle sound while scrubbing rust on canvas */
  public playWireBrush() {
    const tMs = performance.now()
    if (tMs - this.lastScrubAt < 75) return
    this.lastScrubAt = tMs
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.makeNoiseBuffer(ctx, 0.07)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2600 + Math.random() * 900
    bp.Q.value = 1.9
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.09), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.07)
  }

  public playAcetoneWipe() {
    const tMs = performance.now()
    if (tMs - this.lastScrubAt < 85) return
    this.lastScrubAt = tMs
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.makeNoiseBuffer(ctx, 0.08)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 950 + Math.random() * 350
    bp.Q.value = 0.7
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.08), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.078)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.08)
  }

  public playRubbingPaper() {
    const tMs = performance.now()
    if (tMs - this.lastScrubAt < 90) return
    this.lastScrubAt = tMs
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.makeNoiseBuffer(ctx, 0.085)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1800
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.065), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
    src.connect(hp)
    hp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.085)
  }

  public playUvSwitch(on: boolean) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'square'
    o.frequency.setValueAtTime(on ? 1500 : 900, now)
    o.frequency.exponentialRampToValueAtTime(on ? 2100 : 420, now + 0.03)
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.08), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)
    o.connect(g)
    g.connect(ctx.destination)
    o.start(now)
    o.stop(now + 0.045)
  }

  public playDialTick() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.setValueAtTime(980, now)
    o.frequency.exponentialRampToValueAtTime(340, now + 0.035)
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.11), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)
    o.connect(g)
    g.connect(ctx.destination)
    o.start(now)
    o.stop(now + 0.045)
  }

  public playTapeRip() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.makeNoiseBuffer(ctx, 0.34)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(2200, now)
    bp.frequency.exponentialRampToValueAtTime(3800, now + 0.28)
    bp.Q.value = 1.4
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(this.vol(0.16), now + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32)
    src.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    src.start(now)
    src.stop(now + 0.34)
  }

  public playBoxOpen() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(290, now)
    o.frequency.exponentialRampToValueAtTime(110, now + 0.48)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 620
    bp.Q.value = 3.2
    const g = ctx.createGain()
    g.gain.setValueAtTime(this.vol(0.14), now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
    o.connect(bp)
    bp.connect(g)
    g.connect(ctx.destination)
    o.start(now)
    o.stop(now + 0.52)
  }

  public playEarthTremor(intensity = 1) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const dur = 1.15 * Math.max(0.5, intensity)
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(52, now)
    o.frequency.exponentialRampToValueAtTime(28, now + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(this.vol(0.32 * Math.min(1.2, intensity)), now + 0.14)
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    o.connect(g)
    g.connect(ctx.destination)
    o.start(now)
    o.stop(now + dur + 0.05)

    const rumble = ctx.createBufferSource()
    rumble.buffer = this.makeNoiseBuffer(ctx, dur)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 140
    const rg = ctx.createGain()
    rg.gain.setValueAtTime(0.0001, now)
    rg.gain.linearRampToValueAtTime(this.vol(0.22 * Math.min(1.2, intensity)), now + 0.12)
    rg.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    rumble.connect(lp)
    lp.connect(rg)
    rg.connect(ctx.destination)
    rumble.start(now)
    rumble.stop(now + dur)
  }

  public playSealSuccess() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    ;[293.66, 369.99, 440, 587.33].forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.setValueAtTime(f, now + i * 0.09)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now + i * 0.09)
      g.gain.linearRampToValueAtTime(this.vol(0.14), now + i * 0.09 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.5)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now + i * 0.09)
      o.stop(now + i * 0.09 + 0.55)
    })
  }
}

export const ep2Audio = new Ep2FoleyEngine()
