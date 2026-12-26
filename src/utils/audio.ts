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

  private noiseBuffer: AudioBuffer | null = null

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer
    }
    const len = Math.floor(ctx.sampleRate * 1.5)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1
    }
    this.noiseBuffer = buf
    return buf
  }

  private trackNode(node: AudioNode) {
    this.activeNodes.push(node)
    if (this.activeNodes.length > 180) {
      this.activeNodes.splice(0, this.activeNodes.length - 120)
    }
  }

  private releaseNode(node: AudioNode) {
    const idx = this.activeNodes.indexOf(node)
    if (idx !== -1) this.activeNodes.splice(idx, 1)
  }

  /** Short filtered noise impulse (foundation for tactile Win98 mechanical ticks & clicks) */
  private noiseTick(
    duration: number,
    centerFreq: number,
    q: number,
    gainLevel: number,
    startOffset = 0,
    filterType: BiquadFilterType = 'bandpass'
  ) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const vol = Math.max(0.0002, gainLevel * this.masterVolume)
    const now = ctx.currentTime + startOffset
    const src = ctx.createBufferSource()
    src.buffer = this.getNoiseBuffer(ctx)
    const offset = Math.random() * Math.max(0.01, src.buffer.duration - duration - 0.05)

    const filter = ctx.createBiquadFilter()
    filter.type = filterType
    filter.frequency.setValueAtTime(centerFreq, now)
    filter.Q.setValueAtTime(q, now)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(vol, now + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    src.start(now, offset, duration + 0.01)
    this.trackNode(src)
    src.onended = () => {
      try {
        src.disconnect()
        filter.disconnect()
        gain.disconnect()
      } catch {
        // already disconnected
      }
      this.releaseNode(src)
    }
  }

  private tone(
    freq: number,
    duration: number,
    startOffset = 0,
    type: OscillatorType = 'sine',
    gainLevel = 0.08,
    endFreq?: number,
    attack = 0.012
  ) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const vol = Math.max(0.0002, gainLevel * this.masterVolume)
    const now = ctx.currentTime + startOffset
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration)
    }
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(vol, now + Math.min(attack, duration * 0.4))
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration + 0.025)
    this.trackNode(osc)
    osc.onended = () => {
      try {
        osc.disconnect()
        gain.disconnect()
      } catch {
        // already disconnected
      }
      this.releaseNode(osc)
    }
  }

  /** Warm FM-ish electric piano / bell note (late-90s Windows chimes & messenger vibe) */
  private bell(
    freq: number,
    duration: number,
    startOffset = 0,
    gainLevel = 0.06,
    brightness = 2.0
  ) {
    this.tone(freq, duration, startOffset, 'sine', gainLevel, undefined, 0.006)
    this.tone(freq * brightness, duration * 0.42, startOffset, 'sine', gainLevel * 0.24, undefined, 0.004)
    this.tone(freq * 1.003, duration * 0.85, startOffset, 'triangle', gainLevel * 0.16, undefined, 0.01)
  }

  /** Classic Windows 98 crisp UI button click */
  public playClick() {
    this.noiseTick(0.008, 3100, 2.1, 0.16, 0, 'bandpass')
    this.tone(1680, 0.02, 0, 'triangle', 0.085, 640, 0.0015)
  }

  /** Iconic Windows 98 / Internet Explorer 5 navigation "start.wav" crisp dry "틱!" */
  public playIeTick() {
    // 1. Razor-tight high-mid consonant snap ("ㅌ")
    this.noiseTick(0.006, 3600, 2.4, 0.24, 0, 'bandpass')
    // 2. Bright woody-metallic rim flick
    this.tone(3100, 0.011, 0, 'sine', 0.095, 1380, 0.001)
    // 3. Dry hollow body knock ("ㅣ→ㄱ")
    this.tone(1480, 0.024, 0.002, 'triangle', 0.145, 520, 0.0015)
    // 4. Tight muted wooden release tail (zero reverb)
    this.noiseTick(0.014, 1550, 2.0, 0.055, 0.006, 'bandpass')
  }

  /** Soft ascending Win98 popup / folder open tick */
  public playWindowOpen() {
    this.noiseTick(0.014, 1900, 1.5, 0.07, 0, 'bandpass')
    this.tone(480, 0.048, 0, 'triangle', 0.048, 780, 0.004)
    this.tone(960, 0.055, 0.018, 'sine', 0.032, 1180, 0.004)
  }

  /** Soft descending Win98 window close / minimize tuck */
  public playWindowClose() {
    this.noiseTick(0.012, 1400, 1.6, 0.06, 0, 'bandpass')
    this.tone(620, 0.046, 0, 'triangle', 0.042, 320, 0.003)
  }

  /** Whisper-soft 1999 PC messenger keystroke tick during BuddyTalk streaming */
  public playMessengerType() {
    const jitter = 0.86 + Math.random() * 0.28
    this.noiseTick(0.009, 2600 * jitter, 2.2, 0.026, 0, 'bandpass')
    this.tone(1100 * jitter, 0.011, 0, 'triangle', 0.01, 680 * jitter, 0.001)
  }

  /** Original late-90s warm FM chord swell on desktop boot */
  public playStartup() {
    const chord = [311.13, 392.0, 466.16, 587.33, 698.46] // Eb4 - G4 - Bb4 - D5 - F5 (warm 9th)
    chord.forEach((f, idx) => {
      const t = idx * 0.075
      this.bell(f, 1.05 - idx * 0.08, t, 0.036, 2.0)
      this.tone(f * 0.5, 1.2, t, 'sine', 0.018, undefined, 0.08)
    })
    this.noiseTick(0.08, 1200, 0.8, 0.012, 0, 'lowpass')
  }

  /** Crisp floppy/bell confirmation when collecting a clue */
  public playCollect() {
    this.noiseTick(0.01, 2800, 2.0, 0.055, 0, 'bandpass')
    this.bell(783.99, 0.16, 0, 0.055, 2.0) // G5
    this.bell(1174.66, 0.26, 0.065, 0.05, 2.0) // D6
  }

  /** Classic restrained 90s major chord chime */
  public playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5] // C5 - E5 - G5 - C6
    notes.forEach((f, i) => {
      this.bell(f, 0.28 + i * 0.06, i * 0.055, 0.048, 2.0)
    })
  }

  /** Warm late-90s PC mystery chapter-clear arpeggio */
  public playChapterClear() {
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0] // D major 90s fanfare
    notes.forEach((f, i) => {
      this.bell(f, i === notes.length - 1 ? 0.72 : 0.34, i * 0.085, 0.046, 2.0)
    })
    this.tone(293.66, 0.9, 0.12, 'triangle', 0.028, undefined, 0.08)
  }

  /** Iconic Win98 "chord.wav"-inspired dull electric-piano error thud */
  public playError() {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const now = ctx.currentTime
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(980, now)
    lp.frequency.exponentialRampToValueAtTime(420, now + 0.28)
    lp.connect(ctx.destination)

    // Dull minor-2nd/diminished electric-piano chord thud
    const chord = [196.0, 233.08, 261.63, 311.13]
    const vol = Math.max(0.0002, 0.036 * this.masterVolume)
    chord.forEach((f) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32)
      osc.connect(gain)
      gain.connect(lp)
      osc.start(now)
      osc.stop(now + 0.34)
      this.trackNode(osc)
      osc.onended = () => {
        try {
          osc.disconnect()
          gain.disconnect()
        } catch {
          // already disconnected
        }
        this.releaseNode(osc)
      }
    })
    this.noiseTick(0.018, 460, 1.0, 0.055, 0, 'lowpass')
    window.setTimeout(() => {
      try {
        lp.disconnect()
      } catch {
        // already disconnected
      }
    }, 450)
  }

  /** Classic 90s Messenger / BuddyTalk / Outlook "딩-동" notification chime */
  public playNewMail() {
    this.bell(659.25, 0.26, 0, 0.055, 2.0) // E5
    this.bell(987.77, 0.42, 0.11, 0.052, 2.0) // B5
    // faint vintage desktop speaker echo
    this.tone(987.77, 0.28, 0.28, 'sine', 0.012, undefined, 0.01)
  }

  /** Eerie 1983 4-note Magnolia Station Chime with vintage AM radio character */
  public playChime4(volume = 0.09) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const notes = [392.0, 523.25, 493.88, 329.63] // G4 - C5 - B4 - E4 (melancholic, uncanny)
    const now = ctx.currentTime
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(980, now)
    bp.Q.setValueAtTime(0.65, now)
    bp.connect(ctx.destination)

    notes.forEach((f, idx) => {
      const start = now + idx * 0.48
      const vol = Math.max(0.0002, volume * this.masterVolume)
      const osc = ctx.createOscillator()
      const wobble = ctx.createOscillator()
      const gain = ctx.createGain()
      const wGain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, start)
      wobble.type = 'triangle'
      wobble.frequency.setValueAtTime(f * 1.004, start)

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.016)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.62)

      wGain.gain.setValueAtTime(0.0001, start)
      wGain.gain.exponentialRampToValueAtTime(vol * 0.28, start + 0.016)
      wGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.56)

      osc.connect(gain)
      wobble.connect(wGain)
      gain.connect(bp)
      wGain.connect(bp)
      osc.start(start)
      wobble.start(start)
      osc.stop(start + 0.65)
      wobble.stop(start + 0.6)
      this.trackNode(osc)
      this.trackNode(wobble)
      osc.onended = () => {
        try {
          osc.disconnect()
          wobble.disconnect()
          gain.disconnect()
          wGain.disconnect()
        } catch {
          // already disconnected
        }
        this.releaseNode(osc)
        this.releaseNode(wobble)
      }
    })
    window.setTimeout(() => {
      try {
        bp.disconnect()
      } catch {
        // already disconnected
      }
    }, 2800)
  }

  public playStaticBurst(duration = 1.4, volume = 0.045) {
    const ctx = this.ensureCtx()
    if (!ctx) return
    const scaledVol = Math.max(0.0002, volume * this.masterVolume)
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
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.15)
    gain.gain.setValueAtTime(scaledVol, now + duration - 0.2)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    source.start(now)
    this.trackNode(source)
    source.onended = () => {
      try {
        source.disconnect()
        filter.disconnect()
        gain.disconnect()
      } catch {
        // already disconnected
      }
      this.releaseNode(source)
    }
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
