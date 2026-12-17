import { describe, expect, it, vi } from 'vitest';
import { createSoundEngine, type SoundEnv } from '../audio/soundEngine';

function createFakeAudioEnv() {
  const createdOscillators: Array<{
    type: OscillatorType;
    frequencies: number[];
    started: boolean;
    stopped: boolean;
  }> = [];
  const audioCtorCalls = vi.fn();
  const resumeSpy = vi.fn(() => Promise.resolve());

  class FakeAudioContext {
    state: AudioContextState = 'suspended';
    currentTime = 1.0;
    destination = {} as AudioDestinationNode;

    constructor() {
      audioCtorCalls();
    }

    resume() {
      this.state = 'running';
      return resumeSpy();
    }

    createOscillator() {
      const record = {
        type: 'sine' as OscillatorType,
        frequencies: [] as number[],
        started: false,
        stopped: false,
      };
      createdOscillators.push(record);
      return {
        get type() {
          return record.type;
        },
        set type(v: OscillatorType) {
          record.type = v;
        },
        frequency: {
          setValueAtTime: (freq: number) => {
            record.frequencies.push(freq);
          },
          exponentialRampToValueAtTime: (freq: number) => {
            record.frequencies.push(freq);
          },
        },
        connect: vi.fn(),
        start: () => {
          record.started = true;
        },
        stop: () => {
          record.stopped = true;
        },
      };
    }

    createGain() {
      return {
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
    }
  }

  const speechOrder: string[] = [];
  const spokenTexts: string[] = [];
  const cancelSpy = vi.fn(() => {
    speechOrder.push('cancel');
  });
  const speakSpy = vi.fn((u: { text: string }) => {
    speechOrder.push(`speak:${u.text}`);
    spokenTexts.push(u.text);
  });

  class FakeUtterance {
    text: string;
    lang = '';
    rate = 1;
    pitch = 1;
    constructor(text: string) {
      this.text = text;
    }
  }

  const env: SoundEnv = {
    AudioContextCtor: FakeAudioContext as unknown as SoundEnv['AudioContextCtor'],
    speechSynthesis: {
      cancel: cancelSpy,
      speak: speakSpy,
    } as unknown as SpeechSynthesis,
    UtteranceCtor: FakeUtterance as unknown as typeof SpeechSynthesisUtterance,
  };

  return {
    env,
    audioCtorCalls,
    resumeSpy,
    createdOscillators,
    cancelSpy,
    speakSpy,
    speechOrder,
    spokenTexts,
  };
}

describe('soundEngine', () => {
  it('starts muted by default and ignores localStorage', () => {
    window.localStorage.setItem('math-playbox-audio', 'true');
    const fake = createFakeAudioEnv();
    const engine = createSoundEngine(fake.env);

    expect(engine.isEnabled()).toBe(false);

    engine.playStepNote(0);
    engine.playWiggle();
    engine.playCelebrate();
    engine.speak('19');

    expect(fake.audioCtorCalls).not.toHaveBeenCalled();
    expect(fake.createdOscillators).toHaveLength(0);
    expect(fake.speakSpy).not.toHaveBeenCalled();
  });

  it('setEnabled(true) enables synthesized chimes and speech; setEnabled(false) cancels active speech', () => {
    const fake = createFakeAudioEnv();
    const engine = createSoundEngine(fake.env);

    engine.setEnabled(true);
    expect(engine.isEnabled()).toBe(true);

    engine.playStepNote(0);
    engine.playStepNote(1);
    engine.playStepNote(2);

    const stepFreqs = fake.createdOscillators.slice(0, 3).map((o) => o.frequencies[0]);
    expect(stepFreqs[0]).toBeLessThan(stepFreqs[1]);
    expect(stepFreqs[1]).toBeLessThan(stepFreqs[2]);

    const beforeWiggle = fake.createdOscillators.length;
    engine.playWiggle();
    expect(fake.createdOscillators.length).toBeGreaterThan(beforeWiggle);

    const beforeCelebrate = fake.createdOscillators.length;
    engine.playCelebrate();
    expect(fake.createdOscillators.length - beforeCelebrate).toBe(4);

    engine.speak('two plus one equals three');
    expect(fake.spokenTexts).toEqual(['two plus one equals three']);

    const cancelsBeforeOff = fake.cancelSpy.mock.calls.length;
    engine.setEnabled(false);
    expect(engine.isEnabled()).toBe(false);
    expect(fake.cancelSpy.mock.calls.length).toBe(cancelsBeforeOff + 1);
  });

  it('rapid speak() calls cancel previous utterance before speaking latest', () => {
    const fake = createFakeAudioEnv();
    const engine = createSoundEngine(fake.env);
    engine.setEnabled(true);

    engine.speak('1');
    engine.speak('2');
    engine.speak('3');

    expect(fake.speechOrder).toEqual([
      'cancel',
      'speak:1',
      'cancel',
      'speak:2',
      'cancel',
      'speak:3',
    ]);
  });

  it('missing or throwing AudioContext and speechSynthesis degrade silently', () => {
    const emptyEngine = createSoundEngine({
      AudioContextCtor: undefined,
      speechSynthesis: undefined,
      UtteranceCtor: undefined,
    });
    emptyEngine.setEnabled(true);
    expect(() => {
      emptyEngine.playStepNote(0);
      emptyEngine.playWiggle();
      emptyEngine.playCelebrate();
      emptyEngine.speak('42');
      emptyEngine.stopSpeech();
    }).not.toThrow();

    const throwingEngine = createSoundEngine({
      AudioContextCtor: function ThrowingCtx() {
        throw new Error('blocked');
      } as unknown as SoundEnv['AudioContextCtor'],
      speechSynthesis: {
        cancel: () => {
          throw new Error('speech fail');
        },
        speak: () => {
          throw new Error('speech fail');
        },
      } as unknown as SpeechSynthesis,
      UtteranceCtor: function ThrowingUtterance() {
        throw new Error('utterance fail');
      } as unknown as typeof SpeechSynthesisUtterance,
    });
    throwingEngine.setEnabled(true);
    expect(() => {
      throwingEngine.playStepNote(1);
      throwingEngine.playWiggle();
      throwingEngine.playCelebrate();
      throwingEngine.speak('10');
      throwingEngine.setEnabled(false);
    }).not.toThrow();
  });
});
