export interface SoundEngine {
  isEnabled(): boolean;
  setEnabled(enabled: boolean): void;
  playStepNote(stepIndex: number): void;
  playWiggle(): void;
  playCelebrate(): void;
  speak(text: string): void;
  stopSpeech(): void;
}

export interface SoundEnv {
  AudioContextCtor?: typeof AudioContext;
  speechSynthesis?: SpeechSynthesis;
  UtteranceCtor?: typeof SpeechSynthesisUtterance;
}

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51] as const;
const CELEBRATE_HZ = [523.25, 659.25, 783.99, 1046.5] as const;

function resolveDefaultEnv(): SoundEnv {
  if (typeof window === 'undefined') {
    return {};
  }
  const win = window as Window & {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return {
    AudioContextCtor: win.AudioContext ?? win.webkitAudioContext,
    speechSynthesis: 'speechSynthesis' in window ? window.speechSynthesis : undefined,
    UtteranceCtor:
      typeof SpeechSynthesisUtterance !== 'undefined' ? SpeechSynthesisUtterance : undefined,
  };
}

export function createSoundEngine(customEnv?: SoundEnv): SoundEngine {
  const env = customEnv ?? resolveDefaultEnv();
  let enabled = false;
  let audioCtx: AudioContext | null = null;

  function ensureContext(): AudioContext | null {
    if (!enabled) return null;
    const Ctor = env.AudioContextCtor;
    if (!Ctor) return null;
    try {
      if (!audioCtx) {
        audioCtx = new Ctor();
      }
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        void Promise.resolve(audioCtx.resume()).catch(() => {});
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playTone(
    freq: number,
    startOffsetSec: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
  ): void {
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + startOffsetSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Degrade silently on restricted audio environments
    }
  }

  function stopSpeech(): void {
    const synth = env.speechSynthesis;
    if (!synth || typeof synth.cancel !== 'function') return;
    try {
      synth.cancel();
    } catch {
      // Ignore speech cancellation errors
    }
  }

  return {
    isEnabled() {
      return enabled;
    },

    setEnabled(next: boolean) {
      enabled = next;
      if (!next) {
        stopSpeech();
      }
    },

    playStepNote(stepIndex: number) {
      if (!enabled) return;
      const clamped = Math.max(0, Math.floor(stepIndex)) % PENTATONIC_HZ.length;
      playTone(PENTATONIC_HZ[clamped], 0, 0.22, 'triangle', 0.14);
    },

    playWiggle() {
      if (!enabled) return;
      playTone(220, 0, 0.16, 'sine', 0.11, 185);
    },

    playCelebrate() {
      if (!enabled) return;
      CELEBRATE_HZ.forEach((hz, i) => {
        playTone(hz, i * 0.09, 0.26, 'triangle', 0.14);
      });
    },

    speak(text: string) {
      if (!enabled) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      const synth = env.speechSynthesis;
      const Utterance = env.UtteranceCtor;
      if (!synth || !Utterance || typeof synth.speak !== 'function') return;
      try {
        if (typeof synth.cancel === 'function') {
          synth.cancel();
        }
        const utterance = new Utterance(trimmed);
        utterance.lang = 'en-US';
        utterance.rate = 0.92;
        utterance.pitch = 1.08;
        synth.speak(utterance);
      } catch {
        // Degrade silently if Safari PWA speech fails
      }
    },

    stopSpeech,
  };
}

export const soundEngine: SoundEngine = createSoundEngine();
