import React, { useEffect, useRef, useState } from 'react';
import { Focus, MoveHorizontal, MoveVertical, Infinity as InfinityIcon, RotateCw, Sparkles } from 'lucide-react';
import { AppLanguage } from '../types';
import { audioGuide } from '../utils/audioGuide';

export type StretchExerciseId = 'horizontal' | 'vertical' | 'infinity' | 'circle' | 'accommodation';

export interface StretchExerciseMeta {
  id: StretchExerciseId;
  durationSec: number;
  title: Record<AppLanguage, string>;
  shortLabel: Record<AppLanguage, string>;
  instruction: Record<AppLanguage, string>;
  voicePrompt: Record<AppLanguage, string>;
  muscleFocus: Record<AppLanguage, string>;
}

export const STRETCH_EXERCISES: StretchExerciseMeta[] = [
  {
    id: 'horizontal',
    durationSec: 12,
    title: {
      ko: '좌·우 수평 시선 이동',
      en: 'Left-Right Horizontal Gaze',
      ja: '左右水平視線移動',
      zh: '左右水平视线移动',
      es: 'Mirada Horizontal Izq-Der',
      fr: 'Regard Horizontal G-D',
    },
    shortLabel: {
      ko: '좌우 이동',
      en: 'Left-Right',
      ja: '左右移動',
      zh: '左右移动',
      es: 'Horizontal',
      fr: 'Horizontal',
    },
    instruction: {
      ko: '고개는 고정하고 눈동자만 좌우로 움직이는 점을 끝까지 따라가세요.',
      en: 'Keep your head still and follow the dot smoothly from left to right.',
      ja: '頭を動かさず、左右に動く点を視線だけで追ってください。',
      zh: '保持头部不动，仅用眼球追随左右移动的光点。',
      es: 'Mantenga la cabeza quieta y siga el punto de izquierda a derecha.',
      fr: 'Gardez la tête immobile et suivez le point de gauche à droite.',
    },
    voicePrompt: {
      ko: '좌우 눈 스트레칭입니다. 고개는 고정하고 움직이는 점을 눈동자로만 따라가세요.',
      en: 'Horizontal eye stretch. Keep your head still and follow the moving dot left and right.',
      ja: '左右の目のストレッチです。頭を固定して動く点を追ってください。',
      zh: '左右眼部拉伸。请保持头部不动，用眼睛追随左右移动的光点。',
      es: 'Estiramiento horizontal. Siga el punto de izquierda a derecha sin mover la cabeza.',
      fr: 'Étirement horizontal. Suivez le point de gauche à droite sans bouger la tête.',
    },
    muscleFocus: {
      ko: '내직근 · 외직근 이완',
      en: 'Medial & Lateral Rectus',
      ja: '内直筋・外直筋',
      zh: '内直肌与外直肌',
      es: 'Músculos rectos horizontales',
      fr: 'Muscles droits horizontaux',
    },
  },
  {
    id: 'vertical',
    durationSec: 12,
    title: {
      ko: '상·하 수직 시선 이동',
      en: 'Up-Down Vertical Gaze',
      ja: '上下垂直視線移動',
      zh: '上下垂直视线移动',
      es: 'Mirada Vertical Arriba-Abajo',
      fr: 'Regard Vertical Haut-Bas',
    },
    shortLabel: {
      ko: '상하 이동',
      en: 'Up-Down',
      ja: '上下移動',
      zh: '上下移动',
      es: 'Vertical',
      fr: 'Vertical',
    },
    instruction: {
      ko: '턱을 당긴 채 시선만 위아래로 크게 뻗어 뭉친 눈 근육을 풀어주세요.',
      en: 'Stretch your gaze smoothly all the way up and down without tilting your head.',
      ja: '頭を動かさず、視線だけを上下に大きく動かして目の筋肉を伸ばします。',
      zh: '轻收下巴，仅用视线大幅度上下移动以舒缓眼肌紧绷。',
      es: 'Mueva suavemente la mirada hacia arriba y abajo sin inclinar la cabeza.',
      fr: 'Déplacez le regard de haut en bas sans incliner la tête.',
    },
    voicePrompt: {
      ko: '상하 눈 스트레칭입니다. 점을 따라 눈동자를 위아래로 천천히 움직여 주세요.',
      en: 'Vertical eye stretch. Move your eyes smoothly up and down with the dot.',
      ja: '上下のストレッチです。点に合わせて視線をゆっくり上下に動かしてください。',
      zh: '上下眼部拉伸。请跟随光点缓缓上下移动视线。',
      es: 'Estiramiento vertical. Siga el punto lentamente hacia arriba y abajo.',
      fr: 'Étirement vertical. Suivez le point doucement vers le haut et le bas.',
    },
    muscleFocus: {
      ko: '상직근 · 하직근 스트레칭',
      en: 'Superior & Inferior Rectus',
      ja: '上直筋・下直筋',
      zh: '上直肌与下直肌',
      es: 'Músculos rectos verticales',
      fr: 'Muscles droits verticaux',
    },
  },
  {
    id: 'infinity',
    durationSec: 12,
    title: {
      ko: '대각선 · 8자(∞) 시선 추적',
      en: 'Diagonal Figure-8 Tracking',
      ja: '対角線・8の字トラッキング',
      zh: '对角线·8字形追踪',
      es: 'Seguimiento en Ocho (∞)',
      fr: 'Suivi en Huit (∞)',
    },
    shortLabel: {
      ko: '8자 추적',
      en: 'Figure-8',
      ja: '8の字',
      zh: '8字追踪',
      es: 'Figura 8',
      fr: 'Figure 8',
    },
    instruction: {
      ko: '누운 8자 곡선과 대각선 궤적을 따라 시선을 부드럽게 이어가세요.',
      en: 'Trace the smooth figure-eight diagonal path gently with both eyes.',
      ja: '横向きの8の字と対角線の軌道に沿って視線を滑らかに動かしてください。',
      zh: '跟随横向8字形对角线轨迹柔和流畅地转动视线。',
      es: 'Siga suavemente la trayectoria diagonal en forma de ocho.',
      fr: 'Suivez doucement la trajectoire diagonale en forme de huit.',
    },
    voicePrompt: {
      ko: '대각선 8자 시선 추적입니다. 무한대 곡선을 그리듯 부드럽게 따라가세요.',
      en: 'Figure-eight stretch. Follow the smooth infinity path gently with your eyes.',
      ja: '対角線8の字ストレッチです。滑らかな曲線を視線で追ってください。',
      zh: '对角线8字形追踪拉伸。请顺着无穷大轨迹柔和追随。',
      es: 'Estiramiento en forma de ocho. Siga la curva continua con suavidad.',
      fr: 'Étirement en forme de huit. Suivez la courbe en douceur.',
    },
    muscleFocus: {
      ko: '사근 · 대각 협응 유연화',
      en: 'Oblique Coordination',
      ja: '斜筋・複合ストレッチ',
      zh: '眼斜肌协调放松',
      es: 'Coordinación oblicua',
      fr: 'Coordination oblique',
    },
  },
  {
    id: 'circle',
    durationSec: 12,
    title: {
      ko: '360° 원형 안구 돌리기',
      en: '360° Circular Eye Roll',
      ja: '360° 円形眼球回し',
      zh: '360° 环形转动眼球',
      es: 'Rotación Circular 360°',
      fr: 'Rotation Circulaire 360°',
    },
    shortLabel: {
      ko: '눈 돌리기',
      en: 'Eye Roll',
      ja: '円形回し',
      zh: '环形转动',
      es: 'Círculo',
      fr: 'Cercle',
    },
    instruction: {
      ko: '큰 원을 그리는 점을 따라 시계 방향·반시계 방향으로 천천히 눈을 굴려주세요.',
      en: 'Follow the circular path slowly clockwise and counterclockwise.',
      ja: '大きな円を描く点に沿って、時計回り・反時計回りにゆっくり回してください。',
      zh: '跟随圆环光点顺时针与逆时针缓慢转动眼球。',
      es: 'Siga la trayectoria circular en sentido horario y antihorario lentamente.',
      fr: 'Suivez la trajectoire circulaire dans un sens puis dans l’autre.',
    },
    voicePrompt: {
      ko: '원형 눈 돌리기입니다. 큰 원을 그리며 시계 방향과 반대 방향으로 천천히 굴려주세요.',
      en: 'Circular eye roll. Trace the wide circle slowly clockwise and back.',
      ja: '円形の眼球回しです。大きな円に沿ってゆっくり回してください。',
      zh: '环形转动眼球。请跟随大圆顺时针与逆时针缓慢转动。',
      es: 'Rotación circular. Siga el círculo amplio despacio en ambas direcciones.',
      fr: 'Rotation circulaire. Suivez le grand cercle doucement dans les deux sens.',
    },
    muscleFocus: {
      ko: '외안근 전방위 가동성 회복',
      en: 'Full Extraocular Mobility',
      ja: '外眼筋全方向ケア',
      zh: '全向眼外肌舒展',
      es: 'Movilidad extraocular total',
      fr: 'Mobilité oculaire globale',
    },
  },
  {
    id: 'accommodation',
    durationSec: 12,
    title: {
      ko: '원근 초점 링 스트레칭',
      en: 'Far-Near Breathing Ring',
      ja: '遠近ピント調節リング',
      zh: '远近呼吸调焦圆环',
      es: 'Anillo de Enfoque Cerca-Lejos',
      fr: 'Anneau de Mise au Point Près-Loin',
    },
    shortLabel: {
      ko: '원근 조절',
      en: 'Far-Near',
      ja: '遠近調節',
      zh: '远近调焦',
      es: 'Cerca-Lejos',
      fr: 'Près-Loin',
    },
    instruction: {
      ko: '중앙 원이 커지고 작아지는 리듬에 맞춰 먼 곳을 보듯 이완했다가 가까이 집중하세요.',
      en: 'Follow the expanding and contracting ring—relax as it grows and focus softly as it shrinks.',
      ja: '中央のリングが大きく・小さくなる動きに合わせて、遠くを見るように緩めてから近くに焦点を合わせます。',
      zh: '跟随中央圆环放大与缩小的节奏，放大时如望远方般放松，缩小时轻柔聚焦。',
      es: 'Siga el anillo que se expande y contrae: relaje al crecer y enfoque suavemente al reducirse.',
      fr: 'Suivez l’anneau qui s’élargit et rétrécit : détendez-vous en grandissant et concentrez-vous en rétrécissant.',
    },
    voicePrompt: {
      ko: '마지막 원근 조절 스트레칭입니다. 화면 중앙의 원이 커지고 작아지는 움직임을 눈동자로 편안하게 따라가세요.',
      en: 'Final far-near focus stretch. Comfortably follow the expanding and contracting ring at the center.',
      ja: '最後は遠近ピント調節ストレッチです。中央のリングが大きく・小さくなる動きを楽に見つめてください。',
      zh: '最后是远近调焦拉伸。请轻松注视屏幕中央圆环放大和缩小的律动。',
      es: 'Último estiramiento de enfoque cercano y lejano. Siga suavemente el anillo que crece y se encoge.',
      fr: 'Dernier étirement près-loin. Suivez confortablement l’anneau qui s’élargit et rétrécit.',
    },
    muscleFocus: {
      ko: '모양체근 원근 이완 · 초점 유연화',
      en: 'Ciliary Muscle & Focus Relief',
      ja: '毛様体筋リラックス・ピント調整',
      zh: '睫状肌远近放松·调焦舒缓',
      es: 'Relajación del músculo ciliar',
      fr: 'Détente du muscle ciliaire',
    },
  },
];

export const ROUTINE_STRETCH_EXERCISES: StretchExerciseMeta[] = STRETCH_EXERCISES.slice(0, 4).map((ex) => ({
  ...ex,
  durationSec: 15,
}));

interface GuidedEyeStretchStageProps {
  exerciseIndex: number;
  exerciseSecondsLeft: number;
  isActive: boolean;
  language: AppLanguage;
  voiceEnabled?: boolean;
  announceOnExerciseChange?: boolean;
  compact?: boolean;
  exercises?: StretchExerciseMeta[];
}

export const GuidedEyeStretchStage: React.FC<GuidedEyeStretchStageProps> = ({
  exerciseIndex,
  exerciseSecondsLeft,
  isActive,
  language,
  announceOnExerciseChange = true,
  compact = false,
  exercises = STRETCH_EXERCISES,
}) => {
  const activeExercises = exercises.length > 0 ? exercises : STRETCH_EXERCISES;
  const safeIndex = ((exerciseIndex % activeExercises.length) + activeExercises.length) % activeExercises.length;
  const currentExercise = activeExercises[safeIndex];
  const halfDuration = Math.floor(currentExercise.durationSec / 2);
  const [isFarRelax, setIsFarRelax] = useState<boolean>(false);
  const lastAnnouncedRef = useRef<string | null>(null);
  const animRef = useRef<number | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const arenaScaleRef = useRef<number>(1);
  const gazeDotRef = useRef<HTMLDivElement | null>(null);
  const accOuterRef = useRef<HTMLDivElement | null>(null);
  const accInnerRef = useRef<HTMLDivElement | null>(null);
  const exerciseSecondsLeftRef = useRef<number>(exerciseSecondsLeft);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    exerciseSecondsLeftRef.current = exerciseSecondsLeft;
  }, [exerciseSecondsLeft]);

  // Dynamically measure arena box so Galaxy Fold cover & unfolded screens match the SVG track bounds
  useEffect(() => {
    const updateScale = () => {
      const el = arenaRef.current;
      if (!el) return;
      const w = el.clientWidth || 320;
      const h = el.clientHeight || (compact ? 224 : 256);
      // SVG viewBox is 320x220 with xMidYMid meet
      arenaScaleRef.current = Math.min(w / 320, h / 220);
    };

    updateScale();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && arenaRef.current) {
      observer = new ResizeObserver(updateScale);
      observer.observe(arenaRef.current);
    }
    window.addEventListener('resize', updateScale);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [compact]);

  // Announce movement transition via audioGuide when active
  useEffect(() => {
    if (!isActive || !announceOnExerciseChange) return;
    const key = `${currentExercise.id}-${language}`;
    if (lastAnnouncedRef.current !== key) {
      lastAnnouncedRef.current = key;
      audioGuide.speak(
        currentExercise.voicePrompt[language] || currentExercise.voicePrompt.ko,
        undefined,
        undefined,
        language
      );
    }
  }, [currentExercise, isActive, language, announceOnExerciseChange]);

  useEffect(() => {
    if (!isActive) {
      lastAnnouncedRef.current = null;
    }
  }, [isActive]);

  // Smooth GPU-only compositor loop (intentionally runs even if OS "Reduce animations" is enabled,
  // since visual tracking motion IS the therapeutic exercise; zero React re-renders per frame)
  useEffect(() => {
    if (!isActive) {
      if (gazeDotRef.current) {
        gazeDotRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
      return;
    }

    phaseRef.current = 0;
    let lastTime = performance.now();
    let lastFarRelax = false;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      phaseRef.current += dt * 1.45;
      const phase = phaseRef.current;
      const scale = arenaScaleRef.current || 1;

      if (currentExercise.id === 'accommodation') {
        const focusProgress = (Math.sin(phase * 1.45) + 1) * 50;
        const outerScale = 0.34 + (focusProgress / 100) * 0.66;
        const innerScale = 0.3 + (focusProgress / 100) * 0.7;
        if (accOuterRef.current) {
          accOuterRef.current.style.transform = `scale3d(${outerScale.toFixed(4)}, ${outerScale.toFixed(4)}, 1)`;
        }
        if (accInnerRef.current) {
          accInnerRef.current.style.transform = `scale3d(${innerScale.toFixed(4)}, ${innerScale.toFixed(4)}, 1)`;
        }
        const farNow = focusProgress > 50;
        if (farNow !== lastFarRelax) {
          lastFarRelax = farNow;
          setIsFarRelax(farNow);
        }
      } else if (gazeDotRef.current) {
        let nx = 0;
        let ny = 0;
        let maxOffsetX = 122 * scale;
        let maxOffsetY = 82 * scale;

        switch (currentExercise.id) {
          case 'horizontal':
            nx = Math.sin(phase * 1.55);
            ny = 0;
            maxOffsetX = 124 * scale;
            break;
          case 'vertical':
            nx = 0;
            ny = Math.sin(phase * 1.55);
            maxOffsetY = 82 * scale;
            break;
          case 'infinity': {
            const t = phase * 1.35;
            nx = Math.sin(t);
            ny = Math.sin(2 * t) * 0.68;
            maxOffsetX = 120 * scale;
            maxOffsetY = 76 * scale;
            break;
          }
          case 'circle': {
            const dir = exerciseSecondsLeftRef.current > halfDuration ? 1 : -1;
            const t = phase * 1.45 * dir;
            nx = Math.cos(t);
            ny = Math.sin(t);
            maxOffsetX = 114 * scale;
            maxOffsetY = 80 * scale;
            break;
          }
        }

        const tx = nx * maxOffsetX;
        const ty = ny * maxOffsetY;
        gazeDotRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }

      animRef.current = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (animRef.current !== null || (typeof document !== 'undefined' && document.hidden)) return;
      lastTime = performance.now();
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
  }, [isActive, currentExercise.id, halfDuration]);

  const ExerciseIcon =
    currentExercise.id === 'horizontal'
      ? MoveHorizontal
      : currentExercise.id === 'vertical'
      ? MoveVertical
      : currentExercise.id === 'infinity'
      ? InfinityIcon
      : currentExercise.id === 'circle'
      ? RotateCw
      : Focus;

  const farRelaxLabel =
    language === 'en'
      ? '● Relax as if looking far away'
      : language === 'ja'
      ? '● 遠くを見るようにリラックス'
      : language === 'zh'
      ? '● 如眺望远方般放松'
      : language === 'es'
      ? '● Relájese como si mirara a lo lejos'
      : language === 'fr'
      ? '● Détendez-vous comme au loin'
      : '● 먼 곳을 바라보듯 이완';

  const nearFocusLabel =
    language === 'en'
      ? '○ Focus gently on the center'
      : language === 'ja'
      ? '○ 近くに意識を集中'
      : language === 'zh'
      ? '○ 聚焦近处目标'
      : language === 'es'
      ? '○ Enfoque suavemente cerca'
      : language === 'fr'
      ? '○ Concentrez-vous doucement'
      : '○ 가까운 곳에 집중';

  return (
    <div className="space-y-3">
      {/* Top guidance strip: unboxed metadata + live countdown */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 border border-teal-200/80 flex items-center justify-center shrink-0">
            <ExerciseIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {currentExercise.title[language] || currentExercise.title.ko}
            </h3>
            <p className="text-sm text-slate-500 truncate">
              {currentExercise.muscleFocus[language] || currentExercise.muscleFocus.ko}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono tabular-nums text-base font-extrabold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-xl border border-teal-200/60">
            {exerciseSecondsLeft}s
          </span>
        </div>
      </div>

      {/* Main Gaze Tracking Arena (Dark Obsidian Anti-Glare Canvas) */}
      <div
        ref={arenaRef}
        className={`relative rounded-3xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center ${
          compact ? 'h-56 sm:h-64' : 'h-64 sm:h-76'
        }`}
        style={{ transform: 'translateZ(0)', isolation: 'isolate' }}
      >
        {/* Subtle Reference Track Geometry */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
          viewBox="0 0 320 220"
          preserveAspectRatio="xMidYMid meet"
        >
          {currentExercise.id === 'horizontal' && (
            <line
              x1="34"
              y1="110"
              x2="286"
              y2="110"
              stroke="#2dd4bf"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
          )}
          {currentExercise.id === 'vertical' && (
            <line
              x1="160"
              y1="26"
              x2="160"
              y2="194"
              stroke="#2dd4bf"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
          )}
          {currentExercise.id === 'circle' && (
            <ellipse
              cx="160"
              cy="110"
              rx="116"
              ry="82"
              fill="none"
              stroke="#2dd4bf"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
          )}
          {currentExercise.id === 'infinity' && (
            <path
              d="M 160 110 C 215 36, 282 36, 282 110 C 282 184, 215 184, 160 110 C 105 36, 38 36, 38 110 C 38 184, 105 184, 160 110 Z"
              fill="none"
              stroke="#2dd4bf"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
          )}
          {currentExercise.id === 'accommodation' && (
            <>
              <circle
                cx="160"
                cy="110"
                r="76"
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
              <circle
                cx="160"
                cy="110"
                r="26"
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
            </>
          )}
        </svg>

        {/* Center anchor crosshair (very subtle) */}
        <div className="w-2 h-2 rounded-full bg-slate-700/80 pointer-events-none" />

        {/* Gaze Target or Expanding/Contracting Accommodation Ring (GPU transform refs only) */}
        {currentExercise.id === 'accommodation' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center pb-8 pointer-events-none">
            <div className="relative flex items-center justify-center w-[184px] h-[184px]">
              <div
                ref={accOuterRef}
                className="w-[180px] h-[180px] rounded-full border-[5px] border-teal-400 will-change-transform"
                style={{ transform: 'scale3d(0.67, 0.67, 1)' }}
              />
              <div
                ref={accInnerRef}
                className="absolute w-[52px] h-[52px] rounded-full bg-teal-300 will-change-transform"
                style={{ transform: 'scale3d(0.65, 0.65, 1)' }}
              />
            </div>

            <span className="mt-1 text-base font-mono font-bold text-teal-300 tracking-tight">
              {isFarRelax ? farRelaxLabel : nearFocusLabel}
            </span>
          </div>
        ) : (
          <div
            ref={gazeDotRef}
            className="absolute z-10 flex items-center justify-center will-change-transform"
            style={{
              transform: 'translate3d(0px, 0px, 0)',
            }}
          >
            {/* Outer soft halo */}
            <div className="w-14 h-14 rounded-full bg-teal-400/20 border border-teal-400/50 flex items-center justify-center">
              {/* Inner crisp focal target */}
              <div className="w-7 h-7 rounded-full bg-amber-400 border-2 border-white shadow-[0_0_24px_rgba(251,191,36,0.75)] flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-slate-950" />
              </div>
            </div>
          </div>
        )}

        {/* Corner direction hint */}
        {currentExercise.id === 'circle' && (
          <div className="absolute top-3 right-3 text-xs sm:text-sm font-semibold text-teal-300/95 bg-slate-900/85 px-3 py-1 rounded-lg border border-slate-800">
            {exerciseSecondsLeft > halfDuration
              ? language === 'en'
                ? '↻ Clockwise'
                : language === 'ja'
                ? '↻ 時計回り'
                : language === 'zh'
                ? '↻ 顺时针'
                : language === 'es'
                ? '↻ Sentido horario'
                : language === 'fr'
                ? '↻ Sens horaire'
                : '↻ 시계 방향'
              : language === 'en'
              ? '↺ Counterclockwise'
              : language === 'ja'
              ? '↺ 反時計回り'
              : language === 'zh'
              ? '↺ 逆时针'
              : language === 'es'
              ? '↺ Antihorario'
              : language === 'fr'
              ? '↺ Sens antihoraire'
              : '↺ 반시계 방향'}
          </div>
        )}

        {/* Bottom instruction caption */}
        <div className="absolute bottom-3 left-3 right-3 text-center">
          <p className="inline-flex items-center gap-1.5 text-base font-medium text-slate-100 bg-slate-900/85 px-4 py-2 rounded-xl border border-slate-800/90 leading-snug">
            <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{currentExercise.instruction[language] || currentExercise.instruction.ko}</span>
          </p>
        </div>
      </div>

      {/* Exercise Step Indicators */}
      <div className={`grid gap-1.5 ${activeExercises.length === 4 ? 'grid-cols-4' : 'grid-cols-5'}`}>
        {activeExercises.map((ex, idx) => {
          const isCurrent = idx === safeIndex;
          const isDone = idx < safeIndex;
          return (
            <div key={ex.id} className="space-y-1 text-center">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  isCurrent ? 'bg-teal-500' : isDone ? 'bg-teal-700/70' : 'bg-slate-200'
                }`}
              />
              <span
                className={`block text-xs sm:text-sm truncate ${
                  isCurrent ? 'font-bold text-teal-700' : 'font-medium text-slate-600'
                }`}
              >
                {ex.shortLabel[language] || ex.shortLabel.ko}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
