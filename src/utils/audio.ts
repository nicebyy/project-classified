// Retro Web Audio synthesizer for AM 1143 kHz chimes, Morse CW, and Win98 UI sounds

class RetroAudioEngine {
  private ctx: AudioContext | null = null
  private muted = false
  private masterVolume = 0.8
  private activeNodes: AudioNode[] = []
  private timers: number[] = []

  public setMuted(m: boolean) {
    this.muted = m
    if (m) this.stopAll()
  }

  public setVolume(percent: number) {
    const clamped = Math.max(0, Math.min(100, percent))
    this.masterVolume = clamped / 100
  }

  public getVolume() {
    return Math.round(this.masterVolume * 100)
  }

  public isMuted() {
    return this.muted
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0) return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  public stopAll() {
    this.timers.forEach((t) => window.clearTimeout(t))
    this.timers = []
    this.activeNodes.forEach((n) => {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop()
        }
        n.disconnect()
      } catch {
        // already stopped
      }
    })
    this.activeNodes = []
  }

  private tone(
    freq: number,
    duration: number,
    startOffset = 0,
    type: OscillatorType = 'sine',
    gainLevel = 0.08
  ) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const vol = Math.max(0.0002, gainLevel * this.masterVolume)
    const now = ctx.currentTime + startOffset
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
    this.activeNodes.push(osc, gain)
  }

  public playClick() {
    this.tone(920, 0.035, 0, 'square', 0.025)
  }

  public playCollect() {
    this.tone(587, 0.07, 0, 'triangle', 0.07)
    this.tone(880, 0.11, 0.06, 'triangle', 0.07)
  }

  public playSuccess() {
    this.tone(523.25, 0.11, 0, 'triangle', 0.08)
    this.tone(659.25, 0.11, 0.09, 'triangle', 0.08)
    this.tone(783.99, 0.22, 0.18, 'triangle', 0.09)
  }

  public playChapterClear() {
    this.tone(440, 0.14, 0, 'triangle', 0.08)
    this.tone(554.37, 0.14, 0.11, 'triangle', 0.08)
    this.tone(659.25, 0.14, 0.22, 'triangle', 0.08)
    this.tone(880, 0.42, 0.33, 'sine', 0.1)
  }

  public playError() {
    this.tone(210, 0.14, 0, 'sawtooth', 0.05)
    this.tone(175, 0.2, 0.12, 'sawtooth', 0.045)
  }

  public playNewMail() {
    this.tone(740, 0.12, 0, 'sine', 0.06)
    this.tone(987.77, 0.18, 0.12, 'sine', 0.06)
  }

  /** Eerie 1983 4-note Magnolia Station Chime */
  public playChime4(volume = 0.09) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const notes = [392.0, 523.25, 493.88, 329.63] // G4 - C5 - B4 - E4 (melancholic, uncanny)
    notes.forEach((f, idx) => {
      this.tone(f, 0.58, idx * 0.48, 'sine', volume)
      // subtle detuned overtone for old tape wobble
      this.tone(f * 1.004, 0.52, idx * 0.48, 'triangle', volume * 0.28)
    })
  }

  public playStaticBurst(duration = 1.4, volume = 0.045) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 800))
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1143
    filter.Q.value = 1.2

    const gain = ctx.createGain()
    const now = ctx.currentTime
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.15)
    gain.gain.setValueAtTime(volume, now + duration - 0.2)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    source.start(now)
    this.activeNodes.push(source, filter, gain)
  }

  /** Play real Morse CW audio with faint AM carrier hiss */
  public playMorse(morse: string, wpm = 12, freqHz = 760, onDone?: () => void) {
    this.stopAll()
    const ctx = this.ensureCtx()
    if (!ctx) {
      if (onDone) onDone()
      return
    }
    const unit = 1.2 / Math.max(6, wpm) // seconds per dot
    let cursor = 0.18

    // calculate total duration for background static
    for (const ch of morse) {
      if (ch === '.') cursor += unit * 2
      else if (ch === '-') cursor += unit * 4
      else if (ch === '/') cursor += unit * 4
      else if (ch === ' ') cursor += unit * 2.4
    }
    const total = cursor + 0.3
    this.playStaticBurst(total, 0.025)

    let t = 0.18
    for (const ch of morse) {
      if (ch === '.') {
        this.tone(freqHz, unit * 0.92, t, 'sine', 0.09)
        t += unit * 2
      } else if (ch === '-') {
        this.tone(freqHz, unit * 2.85, t, 'sine', 0.09)
        t += unit * 4
      } else if (ch === '/') {
        t += unit * 4
      } else if (ch === ' ') {
        t += unit * 2.4
      }
    }

    const timer = window.setTimeout(() => {
      if (onDone) onDone()
    }, total * 1000)
    this.timers.push(timer)
  }
}

export const retroAudio = new RetroAudioEngine()
