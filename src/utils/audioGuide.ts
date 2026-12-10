/**
 * Sound synthesis and Text-to-Speech audio guide for eye training
 * Supports specialized '서현씨' (Seohyun) coaching voice with natural pitch and rate tuning
 */

import { VoicePersona } from '../types';

class AudioGuideManager {
  private ctx: AudioContext | null = null;
  private voiceEnabled: boolean = true;
  private soundEnabled: boolean = true;
  private voicePersona: VoicePersona = 'seohyun';
  private voiceSpeed: number = 0.95;
  private currentLanguage: string = 'ko';
  private cachedVoices: SpeechSynthesisVoice[] = [];

  // Soothing ambient music state (pre-rendered seamless stereo WAV via HTMLAudioElement)
  private relaxAudioEl: HTMLAudioElement | null = null;
  private relaxWavUrl: string | null = null;
  private relaxFadeTimer: ReturnType<typeof setInterval> | null = null;
  private relaxDuckTimer: ReturnType<typeof setTimeout> | null = null;
  private relaxStartPromise: Promise<boolean> | null = null;
  private relaxIsPlaying: boolean = false;
  private relaxTargetVolume: number = 0.85;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        this.refreshVoices();
      };
    }
  }

  private refreshVoices() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.cachedVoices = window.speechSynthesis.getVoices();
    }
  }

  private initContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Call inside user gestures (e.g. button clicks) to keep audio unlocked on mobile WebViews
   */
  public unlockAudio(): boolean {
    const ctx = this.initContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx.state === 'running';
  }

  public isAudioContextRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public setPreferences(
    sound: boolean,
    voice: boolean,
    persona: VoicePersona = 'seohyun',
    speed: number = 0.95,
    lang: string = 'ko'
  ) {
    this.soundEnabled = sound;
    this.voiceEnabled = voice;
    this.voicePersona = persona;
    this.voiceSpeed = speed;
    this.currentLanguage = lang;
  }

  public setLanguage(lang: string) {
    this.currentLanguage = lang;
  }

  public getCurrentLanguage(): string {
    return this.currentLanguage;
  }

  public getVoicePersona(): VoicePersona {
    return this.voicePersona;
  }

  public getVoiceSpeed(): number {
    return this.voiceSpeed;
  }

  /**
   * Finds the best matching voice for the selected persona and language.
   */
  public getMatchedVoice(
    persona: VoicePersona = this.voicePersona,
    lang: string = 'ko'
  ): {
    voice: SpeechSynthesisVoice | null;
    isNativeSeohyun: boolean;
    voiceName: string;
  } {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return { voice: null, isNativeSeohyun: false, voiceName: '음성 합성 미지원' };
    }

    const voices =
      this.cachedVoices.length > 0 ? this.cachedVoices : window.speechSynthesis.getVoices();

    if (!voices || voices.length === 0) {
      return { voice: null, isNativeSeohyun: false, voiceName: '음성 로딩 중...' };
    }

    // Filter by requested language (ko, en, ja, zh, es, fr)
    const targetVoices = voices.filter((v) => {
      const vLang = v.lang.toLowerCase();
      if (lang === 'en') return vLang.startsWith('en');
      if (lang === 'ja') return vLang.startsWith('ja');
      if (lang === 'zh') return vLang.startsWith('zh');
      if (lang === 'es') return vLang.startsWith('es');
      if (lang === 'fr') return vLang.startsWith('fr');
      return vLang.includes('ko') || vLang.includes('kor');
    });

    if (targetVoices.length === 0) {
      return { voice: voices[0] || null, isNativeSeohyun: false, voiceName: '기본 시스템 음성' };
    }

    if (lang === 'ko') {
      const seohyunVoice = targetVoices.find((v) => {
        const name = v.name.toLowerCase();
        return name.includes('seohyun') || name.includes('서현');
      });

      if (persona === 'seohyun') {
        if (seohyunVoice) {
          return { voice: seohyunVoice, isNativeSeohyun: true, voiceName: seohyunVoice.name };
        }
        const preferredFemale = targetVoices.find((v) => {
          const name = v.name.toLowerCase();
          return (
            name.includes('sunhi') ||
            name.includes('sun-hi') ||
            name.includes('선희') ||
            name.includes('yuna') ||
            name.includes('유나') ||
            name.includes('sora') ||
            name.includes('female')
          );
        });
        const chosen = preferredFemale || targetVoices[0];
        return {
          voice: chosen,
          isNativeSeohyun: false,
          voiceName: `${chosen.name} (서현 보이스 튜닝 적용)`,
        };
      }
    }

    return {
      voice: targetVoices[0],
      isNativeSeohyun: false,
      voiceName: targetVoices[0].name,
    };
  }

  /**
   * Plays a crisp, gentle chime for a correct match
   */
  public playSuccessChime() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12); // A5

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.36);
  }

  /**
   * Plays a soft error sound when wrong patch selected
   */
  public playErrorChime() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.21);
  }

  /**
   * Plays a celebratory fanfare when completing daily 3-minute or stage
   */
  public playCelebrationFanfare() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    const startTime = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const noteTime = startTime + idx * 0.11;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.18, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(noteTime);
      osc.stop(noteTime + 0.32);
    });
  }

  /**
   * Plays gentle timer tick
   */
  public playTick() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * Speaks audio guidance using Web Speech API with language support
   */
  public speak(text: string, customPitch?: number, customRate?: number, lang?: string) {
    if (!this.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const targetLang = lang || this.currentLanguage || 'ko';

    try {
      window.speechSynthesis.cancel(); // cancel previous utterance
      const utterance = new SpeechSynthesisUtterance(text);

      const langMap: Record<string, string> = {
        ko: 'ko-KR',
        en: 'en-US',
        ja: 'ja-JP',
        zh: 'zh-CN',
        es: 'es-ES',
        fr: 'fr-FR',
      };
      utterance.lang = langMap[targetLang] || 'ko-KR';

      const matched = this.getMatchedVoice(this.voicePersona, targetLang);
      if (matched.voice) {
        utterance.voice = matched.voice;
      }

      // Persona voice calibration
      if (this.voicePersona === 'seohyun' || targetLang !== 'ko') {
        utterance.rate = customRate !== undefined ? customRate : this.voiceSpeed;
        utterance.pitch =
          customPitch !== undefined ? customPitch : matched.isNativeSeohyun ? 1.0 : 1.05;
      } else if (this.voicePersona === 'bright') {
        utterance.rate = customRate !== undefined ? customRate : Math.min(1.15, this.voiceSpeed * 1.1);
        utterance.pitch = customPitch !== undefined ? customPitch : 1.16;
      } else {
        // gentle
        utterance.rate = customRate !== undefined ? customRate : Math.max(0.85, this.voiceSpeed * 0.92);
        utterance.pitch = customPitch !== undefined ? customPitch : 0.98;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Graceful fallback if speech synthesis is disabled or errors
    }
  }

  /**
   * Voice preview for voice coach in current language
   */
  public previewSeohyunVoice(lang?: string) {
    const targetLang = lang || this.currentLanguage || 'ko';
    const previewPhrases: Record<string, string> = {
      ko: '안녕하세요! 여러분의 눈 건강 파트너 서현입니다. 매일 3분씩 저와 함께 맑고 건강한 눈을 만들어보세요.',
      en: 'Hello! I am your vision health coach. Spend 3 minutes a day with me to restore clear and healthy sight.',
      ja: 'こんにちは！あなたの目の健康パートナーです。毎日3分間、一緒に視力回復を始めましょう。',
      zh: '您好！我是您的视力健康教练。每天坚持3分钟，让我们一起守护清晰明亮的视界。',
      es: '¡Hola! Soy su entrenadora de salud visual. Dedique 3 minutos al día conmigo para una visión más clara.',
      fr: 'Bonjour ! Je suis votre coach en santé visuelle. Passez 3 minutes par jour avec moi pour retrouver une vue nette.',
    };
    this.speak(previewPhrases[targetLang] || previewPhrases.ko, undefined, undefined, targetLang);
  }

  public isRelaxationMusicPlaying(): boolean {
    return Boolean(
      this.relaxIsPlaying && this.relaxAudioEl && !this.relaxAudioEl.paused
    );
  }

  /**
   * Generates a seamlessly looping 16-second stereo soothing lullaby WAV Blob URL once.
   */
  private buildRelaxationWavUrl(): string {
    if (this.relaxWavUrl) return this.relaxWavUrl;

    const sampleRate = 22050;
    const durationSec = 16;
    const totalSamples = sampleRate * durationSec;
    const left = new Float32Array(totalSamples);
    const right = new Float32Array(totalSamples);

    // Fast sine wavetable for instant synthesis (<15ms)
    const tableSize = 4096;
    const sinTable = new Float32Array(tableSize);
    for (let i = 0; i < tableSize; i++) {
      sinTable[i] = Math.sin((i / tableSize) * Math.PI * 2);
    }
    const fastSin = (phaseCycles: number) => {
      const frac = phaseCycles - Math.floor(phaseCycles);
      return sinTable[(frac * tableSize) | 0];
    };

    const addPadNote = (freq: number, startSec: number, durSec: number, amp: number) => {
      const startSample = Math.floor(startSec * sampleRate);
      const lenSamples = Math.floor(durSec * sampleRate);
      const attackSamples = Math.floor(1.1 * sampleRate);
      const releaseSamples = Math.floor(1.35 * sampleRate);
      const detune = 0.28;

      for (let i = 0; i < lenSamples; i++) {
        const idx = (startSample + i) % totalSamples;
        let env = 1;
        if (i < attackSamples) {
          env = 0.5 - 0.5 * Math.cos((Math.PI * i) / attackSamples);
        } else if (i > lenSamples - releaseSamples) {
          const rem = lenSamples - i;
          env = 0.5 - 0.5 * Math.cos((Math.PI * rem) / releaseSamples);
        }
        const t = i / sampleRate;
        const vL = fastSin((freq - detune) * t) + 0.22 * fastSin(freq * 2 * t);
        const vR = fastSin((freq + detune) * t) + 0.22 * fastSin(freq * 2 * t);
        left[idx] += vL * env * amp;
        right[idx] += vR * env * amp;
      }
    };

    const addHarpNote = (freq: number, startSec: number, amp: number, pan: number) => {
      const startSample = Math.floor(startSec * sampleRate);
      const lenSamples = Math.floor(2.9 * sampleRate);
      const attackSamples = Math.floor(0.022 * sampleRate);
      const panL = Math.cos((pan * Math.PI) / 2);
      const panR = Math.sin((pan * Math.PI) / 2);

      for (let i = 0; i < lenSamples; i++) {
        const idx = (startSample + i) % totalSamples;
        const t = i / sampleRate;
        const attack = i < attackSamples ? i / attackSamples : 1;
        const decay = Math.exp(-t * 1.45);
        const body =
          fastSin(freq * t) +
          0.22 * fastSin(freq * 2 * t) * Math.exp(-t * 2.4) +
          0.06 * fastSin(freq * 3 * t) * Math.exp(-t * 4.0);
        const s = body * attack * decay * amp;
        left[idx] += s * panL;
        right[idx] += s * panR;
      }
    };

    // 4-bar dreamy lullaby progression (Fmaj9 -> G6 -> Em7 -> Am9)
    const bars: Array<{ bass: number; pad: number[]; melody: number[] }> = [
      {
        bass: 87.31,
        pad: [174.61, 261.63, 329.63, 440.0],
        melody: [523.25, 659.25, 783.99, 659.25],
      },
      {
        bass: 98.0,
        pad: [196.0, 246.94, 293.66, 329.63],
        melody: [587.33, 493.88, 587.33, 783.99],
      },
      {
        bass: 82.41,
        pad: [164.81, 246.94, 293.66, 392.0],
        melody: [659.25, 493.88, 587.33, 659.25],
      },
      {
        bass: 110.0,
        pad: [220.0, 261.63, 329.63, 493.88],
        melody: [523.25, 493.88, 440.0, 659.25],
      },
    ];

    bars.forEach((bar, bIdx) => {
      const barStart = bIdx * 4.0;
      addPadNote(bar.bass, barStart, 4.35, 0.13);
      bar.pad.forEach((f) => addPadNote(f, barStart, 4.35, 0.065));
      bar.melody.forEach((f, mIdx) => {
        const pan = mIdx % 2 === 0 ? 0.36 : 0.64;
        addHarpNote(f, barStart + mIdx * 1.0, 0.19, pan);
      });
    });

    // Circular stereo reverb/echo so loop wraps seamlessly with zero click
    const delayL = Math.floor(0.375 * sampleRate);
    const delayR = Math.floor(0.5 * sampleRate);
    const wetL = new Float32Array(totalSamples);
    const wetR = new Float32Array(totalSamples);

    for (let i = 0; i < totalSamples; i++) {
      const tapL = (i - delayL + totalSamples) % totalSamples;
      const tapR = (i - delayR + totalSamples) % totalSamples;
      wetL[i] = left[i] + 0.34 * right[tapL] + 0.18 * left[tapR];
      wetR[i] = right[i] + 0.34 * left[tapR] + 0.18 * right[tapL];
    }

    // Encode 16-bit PCM stereo WAV
    const dataBytes = totalSamples * 4;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);
    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 2, true); // Stereo
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 4, true);
    view.setUint16(32, 4, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);

    let offset = 44;
    for (let i = 0; i < totalSamples; i++) {
      const sL = Math.tanh(wetL[i] * 0.92) * 0.85;
      const sR = Math.tanh(wetR[i] * 0.92) * 0.85;
      view.setInt16(offset, Math.round(sL * 32767), true);
      view.setInt16(offset + 2, Math.round(sR * 32767), true);
      offset += 4;
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    this.relaxWavUrl = URL.createObjectURL(blob);
    return this.relaxWavUrl;
  }

  private ensureRelaxAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.relaxAudioEl) {
      const url = this.buildRelaxationWavUrl();
      const audio = new Audio(url);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.01;
      this.relaxAudioEl = audio;
    }
    return this.relaxAudioEl;
  }

  private clearFadeTimer() {
    if (this.relaxFadeTimer !== null) {
      clearInterval(this.relaxFadeTimer);
      this.relaxFadeTimer = null;
    }
  }

  private rampMusicVolume(targetVol: number, durationMs: number = 600, onDone?: () => void) {
    this.clearFadeTimer();
    const audio = this.relaxAudioEl;
    if (!audio) {
      onDone?.();
      return;
    }
    const startVol = audio.volume;
    const steps = Math.max(4, Math.round(durationMs / 40));
    let step = 0;
    this.relaxFadeTimer = setInterval(() => {
      step += 1;
      const progress = Math.min(1, step / steps);
      audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * progress));
      if (progress >= 1) {
        this.clearFadeTimer();
        onDone?.();
      }
    }, 40);
  }

  /**
   * Gently lowers ambient music volume temporarily while voice guidance speaks
   */
  public duckRelaxationMusic(durationMs: number = 5000) {
    if (!this.relaxIsPlaying || !this.relaxAudioEl || this.relaxAudioEl.paused) return;
    if (this.relaxDuckTimer !== null) {
      clearTimeout(this.relaxDuckTimer);
      this.relaxDuckTimer = null;
    }
    this.rampMusicVolume(0.28, 300);
    this.relaxDuckTimer = setTimeout(() => {
      this.relaxDuckTimer = null;
      if (this.relaxIsPlaying) {
        this.rampMusicVolume(this.relaxTargetVolume, 800);
      }
    }, durationMs);
  }

  /**
   * Starts the soothing lullaby HTMLAudioElement synchronously inside the caller gesture when available.
   * Resolves immediately to true if playing, or false if playback was blocked by browser autoplay policy.
   */
  public async startRelaxationMusic(): Promise<boolean> {
    if (this.relaxStartPromise) {
      return this.relaxStartPromise;
    }

    const audio = this.ensureRelaxAudioElement();
    if (!audio) return false;

    this.clearFadeTimer();
    if (this.relaxDuckTimer !== null) {
      clearTimeout(this.relaxDuckTimer);
      this.relaxDuckTimer = null;
    }

    this.relaxIsPlaying = true;

    if (!audio.paused) {
      this.rampMusicVolume(this.relaxTargetVolume, 600);
      return true;
    }

    audio.currentTime = 0;
    audio.volume = 0.12;

    const run = (async () => {
      try {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          await playPromise;
        }
        if (!this.relaxIsPlaying) {
          audio.pause();
          return false;
        }
        this.rampMusicVolume(this.relaxTargetVolume, 900);
        return true;
      } catch {
        this.relaxIsPlaying = false;
        return false;
      } finally {
        this.relaxStartPromise = null;
      }
    })();

    this.relaxStartPromise = run;
    return run;
  }

  private disposeRelaxAudioResources() {
    if (this.relaxAudioEl) {
      try {
        this.relaxAudioEl.pause();
        this.relaxAudioEl.removeAttribute('src');
        this.relaxAudioEl.load();
      } catch {
        // Ignore cleanup errors
      }
      this.relaxAudioEl = null;
    }
    if (this.relaxWavUrl) {
      try {
        URL.revokeObjectURL(this.relaxWavUrl);
      } catch {
        // Ignore URL revoke errors
      }
      this.relaxWavUrl = null;
    }
  }

  /**
   * Smoothly fades out, pauses, and releases the ambient relaxation WAV memory
   */
  public stopRelaxationMusic() {
    this.relaxIsPlaying = false;
    this.relaxStartPromise = null;
    if (this.relaxDuckTimer !== null) {
      clearTimeout(this.relaxDuckTimer);
      this.relaxDuckTimer = null;
    }
    const audio = this.relaxAudioEl;
    if (!audio) {
      this.disposeRelaxAudioResources();
      return;
    }

    this.rampMusicVolume(0.01, 350, () => {
      if (!this.relaxIsPlaying) {
        this.disposeRelaxAudioResources();
      }
    });
  }

  /**
   * Releases transient audio buffers and suspends AudioContext when backgrounded or under memory pressure
   */
  public releaseUnusedMemory(pauseAudio: boolean = false) {
    if (pauseAudio) {
      this.stopSpeaking();
      if (this.relaxIsPlaying) {
        this.stopRelaxationMusic();
      } else {
        this.disposeRelaxAudioResources();
      }
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
      return;
    }

    if (!this.relaxIsPlaying) {
      this.disposeRelaxAudioResources();
    }
  }

  /**
   * Plays a soft warm singing-bowl chime when eye rest finishes
   */
  public playGentleRestEndChime() {
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99]; // C5, E5, G5 warm triad
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.14;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.85);
    });
  }

  public stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioGuide = new AudioGuideManager();
