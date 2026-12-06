/**
 * "Jarvis" voice processing with the Web Audio API.
 *
 * Chain:
 *   source → highpass (cut the lows, "radio") → lowpass (darker voice) →
 *   peakingEQ (boost the mids for clarity) → compressor (density) →
 *   ┬─ dry (direct signal) ─┐
 *   └─ convolver (reverb) ──┴→ output
 *
 * intensity (0..1) sets the dry/wet mix and how strong the filters are.
 */

let sharedCtx: AudioContext | null = null
let sharedIR: AudioBuffer | null = null
let currentSource: AudioBufferSourceNode | null = null

function getCtx(): AudioContext {
  if (!sharedCtx) {
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)
    sharedCtx = new AC()
  }
  return sharedCtx
}

/** Resume the AudioContext inside a user gesture (browser autoplay policy).
 *  Called from onClick before asking the core for speech. */
export async function ensureCtx(): Promise<void> {
  const ctx = getCtx()
  if (ctx.state === 'suspended') {
    try { await ctx.resume() } catch {}
  }
}

/** Synthetic impulse response for the reverb: short and metallic. */
function buildImpulse(ctx: AudioContext, duration = 0.7, decay = 2.5): AudioBuffer {
  const rate = ctx.sampleRate
  const length = Math.floor(rate * duration)
  const impulse = ctx.createBuffer(2, length, rate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      // exponential decay plus noise gives the metallic tail
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
    }
  }
  return impulse
}

function getIR(ctx: AudioContext): AudioBuffer {
  if (!sharedIR || sharedIR.sampleRate !== ctx.sampleRate) {
    sharedIR = buildImpulse(ctx)
  }
  return sharedIR
}

export interface PlayOptions {
  /** 0 = clean voice, 1 = full effect */
  intensity?: number
  onEnded?: () => void
  onError?: (err: unknown) => void
}

export async function playJarvisTTS(
  audioBytes: ArrayBuffer,
  { intensity = 0.7, onEnded, onError }: PlayOptions = {},
): Promise<void> {
  const ctx = getCtx()
  if (ctx.state === 'suspended') {
    try { await ctx.resume() } catch {}
  }

  let buffer: AudioBuffer
  try {
    buffer = await ctx.decodeAudioData(audioBytes.slice(0))
  } catch (e) {
    onError?.(e)
    return
  }

  // stop the previous clip if it is still playing
  stop()

  const src = ctx.createBufferSource()
  src.buffer = buffer

  // 1. Highpass: remove chest resonance
  const highpass = ctx.createBiquadFilter()
  highpass.type = 'highpass'
  highpass.frequency.value = 120 + 100 * intensity   // 120-220 Hz

  // 2. Lowpass: soften the studio highs
  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 6000 - 2200 * intensity  // 6000 → 3800 Hz

  // 3. Peaking EQ on the mids: clearer speech
  const peakingEQ = ctx.createBiquadFilter()
  peakingEQ.type = 'peaking'
  peakingEQ.frequency.value = 2200
  peakingEQ.Q.value = 1.2
  peakingEQ.gain.value = 4 * intensity               // up to +4 dB

  // 4. Compressor: even, synthetic level
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -22
  comp.knee.value = 18
  comp.ratio.value = 3.5
  comp.attack.value = 0.005
  comp.release.value = 0.18

  // 5. Convolution reverb
  const conv = ctx.createConvolver()
  conv.buffer = getIR(ctx)

  // mix dry/wet
  const dry = ctx.createGain()
  const wet = ctx.createGain()
  dry.gain.value = 1.0 - 0.5 * intensity              // 1.0 → 0.5
  wet.gain.value = 0.0 + 0.35 * intensity             // 0 → 0.35

  // master gain
  const master = ctx.createGain()
  master.gain.value = 1.05

  // chain
  src.connect(highpass)
  highpass.connect(lowpass)
  lowpass.connect(peakingEQ)
  peakingEQ.connect(comp)
  comp.connect(dry)
  comp.connect(conv)
  conv.connect(wet)
  dry.connect(master)
  wet.connect(master)
  master.connect(ctx.destination)

  src.onended = () => {
    if (currentSource === src) currentSource = null
    onEnded?.()
  }

  currentSource = src
  src.start()
}

export function stop(): void {
  if (currentSource) {
    try { currentSource.stop() } catch {}
    currentSource = null
  }
}

export function isPlaying(): boolean {
  return currentSource !== null
}
