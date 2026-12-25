// Retro Web Audio synthesizer for AM 1143 kHz chimes, Morse CW, and Win98 UI sounds

class RetroAudioEngine {
  private ctx: AudioContext | null = null
  private muted = false
  private masterVolume = 0.8
  private activeNodes: AudioNode[] = []
  private timers: number[] = []
  private bgmGain: GainNode | null = null
  private bgmNodes: AudioNode[] = []
  private bgmInterval: number | null = null
  private bgmStep = 0
  private bgmWanted = false

  private syncBgmGain() {
    if (!this.bgmGain || !this.ctx) return
    const target = this.muted || !this.bgmWanted ? 0.0001 : Math.max(0.0001, 0.22 * this.masterVolume)
    const now = this.ctx.currentTime
    this.bgmGain.gain.cancelScheduledValues(now)
    this.bgmGain.gain.setTargetAtTime(target, now, 0.25)
  }

  public setMuted(m: boolean) {
    this.muted = m
    if (m) this.stopAll()
    this.syncBgmGain()
  }

  public setVolume(percent: number) {
    const clamped = Math.max(0, Math.min(100, percent))
    this.masterVolume = clamped / 100
    this.syncBgmGain()
  }

  public getVolume() {
    return Math.round(this.masterVolume * 100)
  }

  public isMuted() {
    return this.muted
  }

  public isBgmPlaying() {
    return this.bgmWanted && !this.muted && this.masterVolume > 0 && this.ctx?.state === 'running'
  }

  /** Ambient analog thriller BGM for the Main Menu (drone + faint hiss + sparse distant chimes) */
  public startMenuBgm() {
    this.bgmWanted = true
    if (this.muted || this.masterVolume <= 0) return
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!this.ctx) this.ctx = new AudioCtx()
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    if (this.bgmGain) {
      this.syncBgmGain()
      return
    }

    const ctx = this.ctx
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, ctx.currentTime)
    master.connect(ctx.destination)
    this.bgmGain = master

    // Low-pass filter for warm late-90s tape feel
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 520
    lp.Q.value = 0.8
    lp.connect(master)

    // Slow breathing LFO on filter cutoff
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.08
    lfoGain.gain.value = 140
    lfo.connect(lfoGain)
    lfoGain.connect(lp.frequency)
    lfo.start()

    // Deep atmospheric fifth drone (D2 + A2 + subtle detuned F2)
    const freqs = [73.42, 110.0, 87.31]
    const oscs: OscillatorNode[] = freqs.map((f, idx) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = idx === 2 ? 'triangle' : 'sine'
      o.frequency.setValueAtTime(f * (idx === 1 ? 1.003 : 1), ctx.currentTime)
      g.gain.value = idx === 0 ? 0.36 : idx === 1 ? 0.2 : 0.08
      o.connect(g)
      g.connect(lp)
      o.start()
      return o
    })

    // Very soft analog tape hiss
    const bufLen = ctx.sampleRate * 3
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
    const ch = noiseBuf.getChannelData(0)
    for (let i = 0; i < bufLen; i++) ch[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuf
    noise.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1400
    bp.Q.value = 1.1
    const nGain = ctx.createGain()
    nGain.gain.value = 0.025
    noise.connect(bp)
    bp.connect(nGain)
    nGain.connect(master)
    noise.start()

    // Simple subtle delay for distant chime echo
    const delay = ctx.createDelay(1.0)
    delay.delayTime.value = 0.55
    const fb = ctx.createGain()
    fb.gain.value = 0.32
    delay.connect(fb)
    fb.connect(delay)
    delay.connect(master)

    this.bgmNodes = [master, lp, lfo, lfoGain, ...oscs, noise, bp, nGain, delay, fb]
    this.syncBgmGain()

    // Sparse melancholic motif every ~2.8s
    const motif = [440, 0, 349.23, 329.63, 0, 293.66, 0, 392.0, 329.63, 0, 261.63, 0]
    this.bgmInterval = window.setInterval(() => {
      if (!this.bgmWanted || this.muted || !this.ctx || !this.bgmGain || this.ctx.state !== 'running') return
      const f = motif[this.bgmStep % motif.length]
      this.bgmStep += 1
      if (!f) return
      const now = this.ctx.currentTime
      const bell = this.ctx.createOscillator()
      const bellGain = this.ctx.createGain()
      bell.type = 'sine'
      bell.frequency.setValueAtTime(f, now)
      bellGain.gain.setValueAtTime(0.0001, now)
      bellGain.gain.exponentialRampToValueAtTime(0.11, now + 0.08)
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2)
      bell.connect(bellGain)
      bellGain.connect(delay)
      bellGain.connect(this.bgmGain)
      bell.start(now)
      bell.stop(now + 2.3)
    }, 2600)
  }

  public stopMenuBgm() {
    this.bgmWanted = false
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval)
      this.bgmInterval = null
    }
    const master = this.bgmGain
    const nodes = this.bgmNodes
    this.bgmGain = null
    this.bgmNodes = []
    if (master && this.ctx) {
      const now = this.ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setTargetAtTime(0.0001, now, 0.18)
      window.setTimeout(() => {
        nodes.forEach((n) => {
          try {
            if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
              (n as OscillatorNode).stop()
            }
            n.disconnect()
          } catch {
            // already stopped
          }
        })
      }, 650)
    }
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
