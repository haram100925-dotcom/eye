import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Moon,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Plus,
  X,
  CheckCircle2,
  Music,
} from 'lucide-react';
import { AppLanguage } from '../types';
import { audioGuide } from '../utils/audioGuide';
import { isNativeApp, hideNativeBanner, resumeNativeBanner } from '../utils/admobNative';

interface EyeRestRelaxationModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: AppLanguage;
}

const DEFAULT_REST_SECONDS = 60;

export const EyeRestRelaxationModal: React.FC<EyeRestRelaxationModalProps> = ({
  isOpen,
  onClose,
  language = 'ko',
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(DEFAULT_REST_SECONDS);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMusicOn, setIsMusicOn] = useState<boolean>(true);
  const [needsAudioTap, setNeedsAudioTap] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [breathInhale, setBreathInhale] = useState<boolean>(true);

  const auraRef = useRef<HTMLDivElement | null>(null);
  const innerRingRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<number | null>(null);
  const startedVoiceRef = useRef<boolean>(false);

  const speakStartGuidance = useCallback(
    (lang: AppLanguage) => {
      const phrases: Record<AppLanguage, string> = {
        ko: '수고하셨습니다. 이제 두 눈을 편안하게 감고, 감미로운 음악을 들으며 1분간 눈을 쉬어주세요.',
        en: 'Well done. Now gently close your eyes and rest for one minute while listening to soothing music.',
        ja: 'お疲れさまでした。目を閉じて、穏やかな音楽を聴きながら1分間ゆっくり目を休めてください。',
        zh: '辛苦了！现在请轻闭双眼，伴随柔和的音乐让眼睛休息一分钟。',
        es: 'Buen trabajo. Cierre suavemente los ojos y descanse un minuto con esta música relajante.',
        fr: 'Bravo. Fermez doucement les yeux et reposez-vous une minute au son de cette musique apaisante.',
      };
      audioGuide.duckRelaxationMusic(5200);
      audioGuide.speak(phrases[lang] || phrases.ko, undefined, 0.88, lang);
    },
    []
  );

  const speakEndGuidance = useCallback((lang: AppLanguage) => {
    const phrases: Record<AppLanguage, string> = {
      ko: '눈 휴식이 끝났습니다. 천천히 눈을 뜨고 잠시 먼 곳을 바라보세요. 오늘도 수고하셨습니다!',
      en: 'Your eye rest is complete. Slowly open your eyes and gaze softly into the distance. Great job today!',
      ja: '目の休憩が終わりました。ゆっくり目を開けて遠くを見てみましょう。今日もお疲れさまでした。',
      zh: '眼部休息结束了。请慢慢睁开眼睛，轻轻眺望一下远方。今天辛苦了！',
      es: 'El descanso visual ha terminado. Abra los ojos despacio y mire a lo lejos. ¡Buen trabajo hoy!',
      fr: 'La pause oculaire est terminée. Ouvrez doucement les yeux et regardez au loin. Bravo pour aujourd’hui !',
    };
    audioGuide.speak(phrases[lang] || phrases.ko, undefined, 0.9, lang);
  }, []);

  const autoReturnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const secondsLeftRef = useRef<number>(DEFAULT_REST_SECONDS);
  const endAtRef = useRef<number>(0);
  const onCloseRef = useRef(onClose);
  const languageRef = useRef(language);
  const speakEndGuidanceRef = useRef(speakEndGuidance);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    speakEndGuidanceRef.current = speakEndGuidance;
  }, [speakEndGuidance]);

  const clearAutoReturnTimer = useCallback(() => {
    if (autoReturnTimerRef.current !== null) {
      clearTimeout(autoReturnTimerRef.current);
      autoReturnTimerRef.current = null;
    }
  }, []);

  // Initialize session on open and clean up completely on close
  useEffect(() => {
    if (!isOpen) {
      clearAutoReturnTimer();
      secondsLeftRef.current = DEFAULT_REST_SECONDS;
      endAtRef.current = 0;
      setSecondsLeft(DEFAULT_REST_SECONDS);
      setIsPaused(false);
      setIsCompleted(false);
      return;
    }

    clearAutoReturnTimer();
    secondsLeftRef.current = DEFAULT_REST_SECONDS;
    endAtRef.current = Date.now() + DEFAULT_REST_SECONDS * 1000;
    setSecondsLeft(DEFAULT_REST_SECONDS);
    setIsPaused(false);
    setIsMusicOn(true);
    setIsCompleted(false);
    setBreathInhale(true);
    startedVoiceRef.current = false;

    if (isNativeApp()) {
      void hideNativeBanner();
    }

    let cancelled = false;
    void audioGuide.startRelaxationMusic().then((running) => {
      if (cancelled) return;
      setNeedsAudioTap(!running);
      if (!startedVoiceRef.current) {
        startedVoiceRef.current = true;
        setTimeout(() => {
          if (!cancelled) {
            speakStartGuidance(languageRef.current);
          }
        }, 220);
      }
    });

    return () => {
      cancelled = true;
      clearAutoReturnTimer();
      audioGuide.stopRelaxationMusic();
      audioGuide.stopSpeaking();
      if (isNativeApp()) {
        void resumeNativeBanner();
      }
    };
  }, [isOpen, speakStartGuidance, clearAutoReturnTimer]);

  // Wall-clock accurate countdown timer (resilient against browser/WebView timer throttling)
  useEffect(() => {
    if (!isOpen || isPaused || isCompleted) return;

    const initialRemaining = Math.max(1, secondsLeftRef.current);
    endAtRef.current = Date.now() + initialRemaining * 1000;

    const syncClock = () => {
      const remaining = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      if (remaining !== secondsLeftRef.current) {
        secondsLeftRef.current = remaining;
        setSecondsLeft(remaining);
      }
      if (remaining <= 0) {
        setIsCompleted(true);
      }
    };

    const timer = setInterval(syncClock, 250);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', syncClock);
    }

    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', syncClock);
      }
    };
  }, [isOpen, isPaused, isCompleted]);

  // Handle completion -> chime, voice, then automatically return to Home (not cancelled by setIsCompleted)
  useEffect(() => {
    if (!isOpen || !isCompleted) return;

    audioGuide.stopRelaxationMusic();
    audioGuide.playGentleRestEndChime();

    const voiceTimer = setTimeout(() => {
      speakEndGuidanceRef.current(languageRef.current);
    }, 350);

    clearAutoReturnTimer();
    autoReturnTimerRef.current = setTimeout(() => {
      autoReturnTimerRef.current = null;
      audioGuide.stopRelaxationMusic();
      audioGuide.stopSpeaking();
      onCloseRef.current();
    }, 4500);

    return () => {
      clearTimeout(voiceTimer);
      clearAutoReturnTimer();
    };
  }, [isOpen, isCompleted, clearAutoReturnTimer]);

  // GPU-only breathing aura animation (no layout thrash)
  useEffect(() => {
    if (!isOpen || isPaused || isCompleted) {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
      return;
    }

    let startTs = performance.now();
    let lastInhale = true;
    const cycleMs = 8000; // 4s inhale, 4s exhale

    const tick = (now: number) => {
      const elapsed = (now - startTs) % cycleMs;
      const rad = (elapsed / cycleMs) * Math.PI * 2 - Math.PI / 2;
      const wave = (Math.sin(rad) + 1) / 2; // 0 -> 1 -> 0 smoothly
      const outerScale = 0.72 + wave * 0.32;
      const innerScale = 0.85 + wave * 0.18;

      if (auraRef.current) {
        auraRef.current.style.transform = `scale3d(${outerScale.toFixed(4)}, ${outerScale.toFixed(4)}, 1)`;
        auraRef.current.style.opacity = (0.35 + wave * 0.35).toFixed(3);
      }
      if (innerRingRef.current) {
        innerRingRef.current.style.transform = `scale3d(${innerScale.toFixed(4)}, ${innerScale.toFixed(4)}, 1)`;
      }

      const inhaling = elapsed < cycleMs / 2;
      if (inhaling !== lastInhale) {
        lastInhale = inhaling;
        setBreathInhale(inhaling);
      }

      animRef.current = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (animRef.current !== null || (typeof document !== 'undefined' && document.hidden)) return;
      animRef.current = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
    };

    const handleVisibility = () => {
      if (typeof document === 'undefined') return;
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
    startLoop();
    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      stopLoop();
    };
  }, [isOpen, isPaused, isCompleted]);

  const handleToggleMusic = () => {
    if (isMusicOn) {
      audioGuide.stopRelaxationMusic();
      setIsMusicOn(false);
      setNeedsAudioTap(false);
    } else {
      setIsMusicOn(true);
      void audioGuide.startRelaxationMusic().then((running) => {
        setNeedsAudioTap(!running);
      });
    }
  };

  const handleResumeAudioTap = () => {
    audioGuide.unlockAudio();
    setIsMusicOn(true);
    void audioGuide.startRelaxationMusic().then((running) => {
      setNeedsAudioTap(!running);
    });
  };

  const handleTogglePause = () => {
    if (isPaused) {
      setIsPaused(false);
      if (isMusicOn) {
        void audioGuide.startRelaxationMusic().then((running) => {
          setNeedsAudioTap(!running);
        });
      }
    } else {
      setIsPaused(true);
      audioGuide.stopRelaxationMusic();
    }
  };

  const handleAdd30Sec = () => {
    clearAutoReturnTimer();
    const nextSecs = secondsLeftRef.current + 30;
    secondsLeftRef.current = nextSecs;
    if (endAtRef.current > Date.now()) {
      endAtRef.current += 30000;
    } else {
      endAtRef.current = Date.now() + nextSecs * 1000;
    }
    setSecondsLeft(nextSecs);
    if (isCompleted) {
      setIsCompleted(false);
      setIsPaused(false);
      if (isMusicOn) {
        void audioGuide.startRelaxationMusic().then((running) => {
          setNeedsAudioTap(!running);
        });
      }
    }
  };

  const handleClose = () => {
    clearAutoReturnTimer();
    audioGuide.stopRelaxationMusic();
    audioGuide.stopSpeaking();
    onClose();
  };

  if (!isOpen) return null;

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const copy = {
    badge:
      language === 'en'
        ? 'Eye Rest · Well Done'
        : language === 'ja'
        ? '目の休憩 · お疲れさま'
        : language === 'zh'
        ? '闭目养神 · 辛苦了'
        : language === 'es'
        ? 'Descanso Ocular'
        : language === 'fr'
        ? 'Pause Oculaire'
        : '수고하셨습니다 · 눈 휴식 시간',
    restingTitle:
      language === 'en'
        ? 'Close your eyes gently and rest'
        : language === 'ja'
        ? '目を閉じてゆっくり休みましょう'
        : language === 'zh'
        ? '请轻闭双眼，放松休息'
        : language === 'es'
        ? 'Cierre los ojos y descanse'
        : language === 'fr'
        ? 'Fermez les yeux et reposez-vous'
        : '이제 눈을 감고 편안히 쉬어주세요',
    restingSub:
      language === 'en'
        ? 'Listen to soothing music and let your eye muscles relax completely.'
        : language === 'ja'
        ? '穏やかな音楽を聴きながら目の緊張をほどきましょう。'
        : language === 'zh'
        ? '聆听舒缓音乐，让眼周与睫状肌彻底放松。'
        : language === 'es'
        ? 'Escuche esta música suave y relaje sus músculos oculares.'
        : language === 'fr'
        ? 'Écoutez cette musique douce et détendez vos yeux.'
        : '감미로운 음악을 들으며 눈과 마음의 긴장을 부드럽게 풀어주세요.',
    inhaleCue:
      language === 'en'
        ? 'Breathe in deeply...'
        : language === 'ja'
        ? '深く息を吸い込んで...'
        : language === 'zh'
        ? '深长吸气...'
        : language === 'es'
        ? 'Inhale profundamente...'
        : language === 'fr'
        ? 'Inspirez profondément...'
        : '숨을 깊게 들이마시고...',
    exhaleCue:
      language === 'en'
        ? 'Exhale slowly with eyes closed...'
        : language === 'ja'
        ? 'ゆっくり吐きながら目をリラックス...'
        : language === 'zh'
        ? '缓缓呼气，放松眼睑...'
        : language === 'es'
        ? 'Exhale lento con ojos cerrados...'
        : language === 'fr'
        ? 'Expirez lentement, paupières closes...'
        : '천천히 내쉬며 눈 힘을 빼세요...',
    doneTitle:
      language === 'en'
        ? 'Eye rest complete!'
        : language === 'ja'
        ? '目の休憩が完了しました！'
        : language === 'zh'
        ? '眼部休息已完成！'
        : language === 'es'
        ? '¡Descanso visual completado!'
        : language === 'fr'
        ? 'Pause oculaire terminée !'
        : '눈 휴식 시간이 완료되었습니다!',
    doneSub:
      language === 'en'
        ? 'Slowly open your eyes and look gently into the distance. Great work today!'
        : language === 'ja'
        ? 'ゆっくり目を開けて遠くを見てください。今日もお疲れさまでした！'
        : language === 'zh'
        ? '请慢慢睁开双眼，望向远方片刻。今天辛苦了！'
        : language === 'es'
        ? 'Abra despacio los ojos y mire a lo lejos. ¡Buen trabajo!'
        : language === 'fr'
        ? 'Ouvrez doucement les yeux et regardez au loin. Bravo !'
        : '천천히 눈을 뜨고 잠시 먼 곳을 바라보세요. 오늘도 수고 많으셨습니다!',
    tapAudio:
      language === 'en'
        ? 'Tap to start soothing music'
        : language === 'ja'
        ? 'タップして音楽を再生'
        : language === 'zh'
        ? '点击播放舒缓音乐'
        : language === 'es'
        ? 'Tocar para iniciar música'
        : language === 'fr'
        ? 'Toucher pour lancer la musique'
        : '터치하여 감미로운 음악 켜기',
    pause:
      language === 'en'
        ? 'Pause'
        : language === 'ja'
        ? '一時停止'
        : language === 'zh'
        ? '暂停'
        : language === 'es'
        ? 'Pausar'
        : language === 'fr'
        ? 'Pause'
        : '일시정지',
    resume:
      language === 'en'
        ? 'Resume'
        : language === 'ja'
        ? '再開'
        : language === 'zh'
        ? '继续'
        : language === 'es'
        ? 'Reanudar'
        : language === 'fr'
        ? 'Reprendre'
        : '계속 쉬기',
    add30:
      language === 'en'
        ? '+30s'
        : language === 'ja'
        ? '+30秒'
        : language === 'zh'
        ? '+30秒'
        : '+30초',
    finish:
      language === 'en'
        ? 'Finish Rest'
        : language === 'ja'
        ? '休憩を終える'
        : language === 'zh'
        ? '结束休息'
        : language === 'es'
        ? 'Terminar descanso'
        : language === 'fr'
        ? 'Terminer'
        : '휴식 마치기',
    doneBtn:
      language === 'en'
        ? 'Done · Go Home'
        : language === 'ja'
        ? '完了 · ホームへ戻る'
        : language === 'zh'
        ? '完成 · 返回首页'
        : language === 'es'
        ? 'Listo · Ir al inicio'
        : language === 'fr'
        ? 'Terminé · Accueil'
        : '완료 · 홈으로 가기',
    returningHomeNote:
      language === 'en'
        ? 'Returning to Home shortly...'
        : language === 'ja'
        ? 'まもなくホーム画面へ戻ります...'
        : language === 'zh'
        ? '即将自动返回首页...'
        : language === 'es'
        ? 'Volviendo al inicio en breve...'
        : language === 'fr'
        ? 'Retour à l’accueil dans un instant...'
        : '잠시 후 홈 화면으로 이동합니다...',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black text-zinc-100 flex flex-col justify-between p-4 sm:p-6 select-none"
      style={{ transform: 'translateZ(0)', isolation: 'isolate' }}
      role="dialog"
      aria-modal="true"
      aria-label={copy.badge}
      onClick={() => {
        if (needsAudioTap && !isCompleted && !isPaused) {
          handleResumeAudioTap();
        }
      }}
    >
      {/* Top Bar */}
      <div className="w-full max-w-lg mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-teal-950/90 border border-teal-800/60 text-teal-300 flex items-center justify-center">
            <Moon className="w-4 h-4" />
          </div>
          <span className="text-sm sm:text-base font-bold text-teal-200 tracking-tight">
            {copy.badge}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleMusic();
            }}
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isMusicOn ? 'Mute music' : 'Play music'}
          >
            {isMusicOn ? (
              <Volume2 className="w-4 h-4 text-teal-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-zinc-500" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
            aria-label={copy.finish}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Calm Sanctuary */}
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto w-full px-2 space-y-6">
        {/* Breathing Moon Aura (GPU scale3d only) */}
        <div className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center">
          <div
            ref={auraRef}
            className="absolute inset-0 rounded-full bg-teal-900/35 border border-teal-500/25 will-change-transform pointer-events-none"
            style={{ transform: 'scale3d(0.85, 0.85, 1)', opacity: 0.45 }}
          />
          <div
            ref={innerRingRef}
            className="w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-zinc-950 border border-teal-500/40 flex flex-col items-center justify-center gap-1.5 will-change-transform"
            style={{ transform: 'scale3d(0.92, 0.92, 1)' }}
          >
            {isCompleted ? (
              <CheckCircle2 className="w-8 h-8 text-teal-400" />
            ) : (
              <svg
                viewBox="0 0 64 64"
                className="w-10 h-10 text-teal-300"
                fill="none"
                aria-hidden="true"
              >
                {/* Gentle closed eyelashes + warm moon aesthetic */}
                <path
                  d="M12 28C17 36 24 39 32 39C40 39 47 36 52 28"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M18 35L15 41M26 38L24.5 44.5M38 38L39.5 44.5M46 35L49 41"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              </svg>
            )}
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold text-zinc-100 tracking-tight">
              {formatClock(secondsLeft)}
            </span>
          </div>
        </div>

        {/* Headlines */}
        <div className="space-y-2.5">
          <h2 className="text-2xl sm:text-3xl font-bold text-zinc-100 leading-snug">
            {isCompleted ? copy.doneTitle : copy.restingTitle}
          </h2>
          <p className="text-base sm:text-lg text-zinc-300 leading-relaxed">
            {isCompleted ? copy.doneSub : copy.restingSub}
          </p>
        </div>

        {/* Soft Breathing Cue, Audio Tap Fallback, or Returning Home Notice */}
        {isCompleted ? (
          <div className="min-h-[44px] flex items-center justify-center">
            <span className="text-base font-medium text-teal-300/90 bg-zinc-900/90 border border-zinc-800 px-4 py-2 rounded-2xl">
              {copy.returningHomeNote}
            </span>
          </div>
        ) : (
          <div className="min-h-[44px] flex items-center justify-center">
            {needsAudioTap ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleResumeAudioTap();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-600 text-white text-base font-bold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Music className="w-4 h-4" />
                <span>{copy.tapAudio}</span>
              </button>
            ) : (
              <span className="text-base font-medium text-teal-300/90 bg-zinc-900/90 border border-zinc-800 px-4 py-2 rounded-2xl">
                {breathInhale ? copy.inhaleCue : copy.exhaleCue}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="w-full max-w-md mx-auto pb-safe space-y-2.5">
        {isCompleted ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleAdd30Sec}
              className="min-h-[48px] px-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-sm sm:text-base font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.add30}</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 min-h-[48px] rounded-2xl bg-teal-700 hover:bg-teal-600 text-white text-base font-bold flex items-center justify-center cursor-pointer transition-colors"
            >
              {copy.doneBtn}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePause}
              className="min-h-[48px] px-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-sm sm:text-base font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4" />
                  <span>{copy.resume}</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4" />
                  <span>{copy.pause}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleAdd30Sec}
              className="min-h-[48px] px-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-sm sm:text-base font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.add30}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="flex-1 min-h-[48px] rounded-2xl bg-teal-700 hover:bg-teal-600 text-white text-sm sm:text-base font-bold flex items-center justify-center cursor-pointer transition-colors"
            >
              {copy.finish}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
