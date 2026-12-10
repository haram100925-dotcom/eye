/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  TopNavbar,
  ActiveTab,
} from './components/Navigation';
import { MascotGuide } from './components/MascotGuide';
import { DailyRoutine3Min } from './components/DailyRoutine3Min';
import { GaborStageGame } from './components/GaborStageGame';
import { DailyPatternGenerator } from './components/DailyPatternGenerator';
import { EyeStretchingStudio } from './components/EyeStretchingStudio';
import { VisionAcuityTest } from './components/VisionAcuityTest';
import { EyeTrackerStats } from './components/EyeTrackerStats';
import { ReminderModal } from './components/ReminderModal';
import { SettingsModal } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { StoreSEOGuideModal } from './components/StoreSEOGuideModal';
import { AdBanner } from './components/AdBanner';
import { AppOpenAdOverlay } from './components/AppOpenAdOverlay';
import { EyeRestRelaxationModal } from './components/EyeRestRelaxationModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { OfflineBanner } from './components/OfflineBanner';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  isNativeApp,
  isDevEnvironment,
  initNativeAdMob,
  showNativeInterstitial,
  PLAY_STORE_URL,
} from './utils/admobNative';
import {
  loadPreferences,
  savePreferences,
  loadSessions,
  calculateStreak,
} from './utils/storage';
import { UserPreferences, AppLanguage } from './types';
import { audioGuide } from './utils/audioGuide';
import { getTranslation } from './utils/i18n';
import {
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('routine');
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences());
  const [streakCount, setStreakCount] = useState<number>(0);
  const [isReminderOpen, setIsReminderOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isStoreSEOOpen, setIsStoreSEOOpen] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const [isAppOpenAdVisible, setIsAppOpenAdVisible] = useState<boolean>(false);
  const [adTriggerReason, setAdTriggerReason] = useState<'navigation' | 'completion'>('navigation');
  const [isEyeRestOpen, setIsEyeRestOpen] = useState<boolean>(false);
  const [routineResetSignal, setRoutineResetSignal] = useState<number>(0);
  const [nativeBannerHeight, setNativeBannerHeight] = useState<number>(0);
  const lastWebAdShownAtRef = useRef<number>(0);
  const pendingEyeRestAfterAdRef = useRef<boolean>(false);
  const completionAdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isNative = isNativeApp();
  const showDevGuide = isDevEnvironment();

  // Initialize native AdMob (banner + preloaded interstitial) in Capacitor Android app only
  useEffect(() => {
    if (isNative) {
      void initNativeAdMob((heightPx) => {
        setNativeBannerHeight(heightPx);
      });
    }
  }, [isNative]);

  // Lifecycle-aware memory release on backgrounding or Android onTrimMemory
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        audioGuide.releaseUnusedMemory(true);
      }
    };
    const handleTrimMemory = () => {
      audioGuide.releaseUnusedMemory(typeof document !== 'undefined' ? document.hidden : false);
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('cronyaTrimMemory', handleTrimMemory);
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('cronyaTrimMemory', handleTrimMemory);
      }
    };
  }, []);

  // Official live production deployment URL
  const productionUrl = 'https://cronya.pe.kr/eye/';
  const sharedUrl = productionUrl;

  // PWA / Play Store install state & modal management
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroidWeb,
    showModal: showInstallModal,
    install: installPWA,
    openModal: openInstallModal,
    dismissModal: dismissInstallModal,
  } = usePWAInstall();

  // Sync preferences and streak on mount
  useEffect(() => {
    const prefs = loadPreferences();
    setPreferences(prefs);
    audioGuide.setPreferences(
      prefs.soundEffects,
      prefs.voiceGuide,
      prefs.voicePersona,
      prefs.voiceSpeed,
      prefs.language || 'ko'
    );

    const sessions = loadSessions();
    setStreakCount(calculateStreak(sessions));
  }, [refreshKey]);

  // Keep <html lang>, page title, and root background aligned with language & nightMode
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const activeLang = preferences.language || 'ko';
      document.documentElement.lang = activeLang;
      const localized = getTranslation(activeLang);
      document.title = `${localized.appName} - ${localized.appSubtitle}`;
    }
  }, [preferences.language]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const bg = preferences.nightMode ? '#000000' : '#f8fafc';
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = bg;
    }
  }, [preferences.nightMode]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const rootPx =
        preferences.fontSize === 'extra-large'
          ? '18.5px'
          : preferences.fontSize === 'large'
          ? '17px'
          : '16px';
      document.documentElement.style.fontSize = rootPx;
    }
  }, [preferences.fontSize]);

  const handleSelectTab = (newTab: ActiveTab) => {
    if (newTab === activeTab) return;
    setActiveTab(newTab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSessionFinished = (options?: {
    openEyeRestAfterAd?: boolean;
    showAd?: boolean;
  }) => {
    const openEyeRestAfterAd = options?.openEyeRestAfterAd ?? false;
    const shouldShowAd = options?.showAd ?? true;

    const sessions = loadSessions();
    setStreakCount(calculateStreak(sessions));
    setRefreshKey((k) => k + 1);

    if (!shouldShowAd) {
      return;
    }

    if (completionAdTimerRef.current !== null) {
      clearTimeout(completionAdTimerRef.current);
      completionAdTimerRef.current = null;
    }

    completionAdTimerRef.current = setTimeout(() => {
      completionAdTimerRef.current = null;
      if (isNative) {
        void showNativeInterstitial({ force: true, minCooldownMs: 10000 }).finally(() => {
          if (openEyeRestAfterAd) {
            audioGuide.unlockAudio();
            setIsEyeRestOpen(true);
          }
        });
      } else {
        pendingEyeRestAfterAdRef.current = openEyeRestAfterAd;
        lastWebAdShownAtRef.current = Date.now();
        setAdTriggerReason('completion');
        setIsAppOpenAdVisible(true);
      }
    }, 1600);
  };

  const handleDismissWebAd = () => {
    setIsAppOpenAdVisible(false);
    if (pendingEyeRestAfterAdRef.current) {
      pendingEyeRestAfterAdRef.current = false;
      audioGuide.unlockAudio();
      void audioGuide.startRelaxationMusic();
      setIsEyeRestOpen(true);
    }
  };

  const handleOpenEyeRestManually = () => {
    if (completionAdTimerRef.current !== null) {
      clearTimeout(completionAdTimerRef.current);
      completionAdTimerRef.current = null;
    }
    pendingEyeRestAfterAdRef.current = false;
    audioGuide.unlockAudio();
    void audioGuide.startRelaxationMusic();
    setIsEyeRestOpen(true);
  };

  const handleCloseEyeRest = () => {
    setIsEyeRestOpen(false);
    setActiveTab('routine');
    setRoutineResetSignal((n) => n + 1);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLanguageChange = (newLang: AppLanguage) => {
    const updated: UserPreferences = {
      ...preferences,
      language: newLang,
    };
    setPreferences(updated);
    savePreferences(updated);
    audioGuide.setPreferences(
      updated.soundEffects,
      updated.voiceGuide,
      updated.voicePersona,
      updated.voiceSpeed,
      updated.language || 'ko'
    );
    audioGuide.playSuccessChime();
  };

  const t = getTranslation(preferences.language || 'ko');

  // Font size class mapping for seniors
  const fontSizeClass =
    preferences.fontSize === 'extra-large'
      ? 'text-lg'
      : preferences.fontSize === 'large'
      ? 'text-base'
      : 'text-sm';

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-200 ${
        preferences.nightMode ? 'night-mode bg-black text-zinc-100' : 'bg-slate-50 text-slate-800'
      } ${preferences.warmFilter ? 'warm-tint' : ''} ${preferences.highContrast ? 'high-contrast' : ''} ${fontSizeClass}`}
    >
      {/* 1. Header Bar */}
      <TopNavbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenShare={() => setIsShareOpen(true)}
        language={preferences.language || 'ko'}
        onSelectLanguage={handleLanguageChange}
      />

      {/* 2. Main Content Area */}
      <main
        className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-4 pb-24 md:pb-16 space-y-4"
        style={
          isNative
            ? { paddingBottom: `${(nativeBannerHeight > 0 ? nativeBannerHeight : 60) + 24}px` }
            : undefined
        }
      >
        {(activeTab === 'pattern' || activeTab === 'vision_test' || activeTab === 'stats') && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleSelectTab('routine')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200/80 text-base font-bold text-slate-800 hover:text-teal-700 hover:border-teal-300 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.settings.backToRoutine}</span>
            </button>
          </div>
        )}
        {/* Mascot Coaching Guide Card */}
        <MascotGuide
          targetGroup={preferences.targetGroup}
          voiceEnabled={preferences.voiceGuide}
          language={preferences.language || 'ko'}
          mood={
            activeTab === 'routine'
              ? 'greeting'
              : activeTab === 'stages'
              ? 'coaching'
              : activeTab === 'eye_stretch'
              ? 'resting'
              : activeTab === 'stats'
              ? 'cheering'
              : 'coaching'
          }
        />

        {/* Tab 1: 3-Minute Guided Routine */}
        {activeTab === 'routine' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <DailyRoutine3Min
              targetGroup={preferences.targetGroup}
              voiceEnabled={preferences.voiceGuide}
              onFinish={() => handleSessionFinished({ openEyeRestAfterAd: true, showAd: true })}
              onOpenEyeRest={handleOpenEyeRestManually}
              resetSignal={routineResetSignal}
              language={preferences.language || 'ko'}
            />

            {/* Scientific Evidence & Quick Highlights */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-2.5">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" />
                <span>
                  {preferences.language === 'en'
                    ? 'Why is the 3-minute Gabor routine effective?'
                    : preferences.language === 'ja'
                    ? 'なぜ1日3分のガボールルーティンが効果的なのか？'
                    : preferences.language === 'zh'
                    ? '为什么每日3分钟伽博训练如此有效？'
                    : preferences.language === 'es'
                    ? '¿Por qué es tan eficaz la rutina Gabor de 3 minutos?'
                    : preferences.language === 'fr'
                    ? 'Pourquoi la routine Gabor de 3 min est-elle si efficace ?'
                    : '왜 하루 3분 루틴이 효과적인가요?'}
                </span>
              </h3>
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
                {preferences.language === 'en'
                  ? 'According to clinical trials and UC Berkeley vision research, practicing Gabor patches for 3 minutes daily promotes neuroplasticity in the visual cortex to restore blurred edges, meaningfully improving perceived acuity in presbyopia and myopia.'
                  : preferences.language === 'ja'
                  ? '眼科専門医・平松類医師の臨床およびUCバークレー校の視覚研究によると、ガボールパッチを1日3分継続することで、脳の視覚野の神経可塑性が刺激され、老眼や近視の見えにくさが有意に改善されます。'
                  : preferences.language === 'zh'
                  ? '根据眼科临床与加州大学伯克利分校视觉科学研究，每天坚持3分钟伽博斑块训练，可促进大脑视觉皮层边缘模糊重构的神经可塑性，显著改善老花眼和青少年近视的清晰度。'
                  : preferences.language === 'es'
                  ? 'Según investigaciones clínicas y de la Universidad de Berkeley, practicar con parches de Gabor 3 minutos al día activa la neuroplasticidad del córtex visual, mejorando significativamente la nitidez cerebral en presbicia y fatiga ocular.'
                  : preferences.language === 'fr'
                  ? 'Selon les études cliniques et les recherches de l’Université de Berkeley, pratiquer les patchs de Gabor 3 min par jour stimule la neuroplasticité du cortex visuel, améliorant nettement la netteté perçue pour la presbytie et la fatigue oculaire.'
                  : '안과 전문의 히라마쓰 루이 박사의 임상 및 UC 버클리 시각과학 연구에 따르면, 가보르 패치를 하루 3분씩 지속할 경우 뇌의 시각 피질에서 흐릿한 윤곽을 복원하는 신경 가소성(Neuroplasticity)이 촉진되어 노안과 청소년 근시의 체감 시력이 유의미하게 개선됩니다.'}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-2 sm:gap-3 text-sm sm:text-base text-teal-700 font-semibold">
                <span>
                  {preferences.language === 'en'
                    ? 'Glasses & Contacts OK'
                    : preferences.language === 'ja'
                    ? 'メガネ・コンタクト着用OK'
                    : preferences.language === 'zh'
                    ? '可佩戴眼镜与隐形眼镜'
                    : preferences.language === 'es'
                    ? 'Uso con gafas/lentillas OK'
                    : preferences.language === 'fr'
                    ? 'Compatible lunettes & lentilles'
                    : '안경·렌즈 착용 가능'}
                </span>
                <span>·</span>
                <span>
                  {preferences.language === 'en'
                    ? 'Non-invasive Natural Care'
                    : preferences.language === 'ja'
                    ? '非侵襲の自然療法'
                    : preferences.language === 'zh'
                    ? '无创自然训练'
                    : preferences.language === 'es'
                    ? 'Entrenamiento natural no invasivo'
                    : preferences.language === 'fr'
                    ? 'Soin naturel non invasif'
                    : '비침습적 자연 훈련'}
                </span>
                <span>·</span>
                <span>
                  {preferences.language === 'en'
                    ? 'Relieves Ciliary Muscle Fatigue'
                    : preferences.language === 'ja'
                    ? '毛様体筋の疲労緩和'
                    : preferences.language === 'zh'
                    ? '缓解睫状肌疲劳'
                    : preferences.language === 'es'
                    ? 'Alivia la fatiga ciliar'
                    : preferences.language === 'fr'
                    ? 'Soulage le muscle ciliaire'
                    : '모양체근 피로 완화'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: 10-Stage Course */}
        {activeTab === 'stages' && (
          <div className="animate-in fade-in duration-200">
            <GaborStageGame
              targetGroup={preferences.targetGroup}
              voiceEnabled={preferences.voiceGuide}
              onSessionComplete={(shouldShowAd) =>
                handleSessionFinished({ openEyeRestAfterAd: false, showAd: shouldShowAd })
              }
              language={preferences.language || 'ko'}
            />
          </div>
        )}

        {/* Tab 3: Daily Pattern Generator & Custom Image */}
        {activeTab === 'pattern' && (
          <div className="animate-in fade-in duration-200">
            <DailyPatternGenerator
              targetGroup={preferences.targetGroup}
              nightMode={preferences.nightMode}
              language={preferences.language || 'ko'}
            />
          </div>
        )}

        {/* Tab 4: Guided Eye Stretching */}
        {activeTab === 'eye_stretch' && (
          <div className="animate-in fade-in duration-200">
            <EyeStretchingStudio
              voiceEnabled={preferences.voiceGuide}
              onSessionComplete={(_session, shouldShowAd) =>
                handleSessionFinished({ openEyeRestAfterAd: false, showAd: shouldShowAd })
              }
              language={preferences.language || 'ko'}
            />
          </div>
        )}

        {/* Tab 4: Visual Acuity Self-Test */}
        {activeTab === 'vision_test' && (
          <div className="animate-in fade-in duration-200">
            <VisionAcuityTest
              onTestComplete={() => handleSessionFinished({ openEyeRestAfterAd: false, showAd: true })}
              language={preferences.language || 'ko'}
            />
          </div>
        )}

        {/* Tab 5: Health & Improvement Tracker */}
        {activeTab === 'stats' && (
          <div className="animate-in fade-in duration-200">
            <EyeTrackerStats
              targetGroup={preferences.targetGroup}
              refreshKey={refreshKey}
              language={preferences.language || 'ko'}
            />
          </div>
        )}
      </main>

      {/* 2.5 Persistent AdBanner anchored at bottom-0 on mobile web */}
      <AdBanner className="fixed bottom-0 left-0 right-0 z-30 pb-safe md:static md:bottom-auto md:pb-0 shadow-md" />

      {/* 3. Modals */}
      <ReminderModal
        isOpen={isReminderOpen}
        onClose={() => setIsReminderOpen(false)}
        language={preferences.language || 'ko'}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={(newPrefs) => setPreferences(newPrefs)}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenReminder={() => setIsReminderOpen(true)}
        onOpenShare={() => setIsShareOpen(true)}
        streakCount={streakCount}
        onOpenInstall={openInstallModal}
        onOpenStoreSEO={showDevGuide ? () => setIsStoreSEOOpen(true) : undefined}
        isInstalled={isInstalled}
        isAndroidWeb={isAndroidWeb}
      />

      {/* Share / QR Code Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        sharedUrl={sharedUrl}
      />

      {/* Store & SEO Guide Modal (AI Studio / Dev Environment Only) */}
      {showDevGuide && (
        <StoreSEOGuideModal
          isOpen={isStoreSEOOpen}
          onClose={() => setIsStoreSEOOpen(false)}
          siteUrl={sharedUrl}
        />
      )}

      {/* Platform-Aware Install Modal: Play Store for Android Web, PWA for iOS */}
      <PWAInstallModal
        isOpen={showInstallModal}
        onClose={dismissInstallModal}
        onInstall={installPWA}
        isInstallable={isInstallable}
        isIOS={isIOS}
        isAndroidWeb={isAndroidWeb}
        playStoreUrl={PLAY_STORE_URL}
        language={preferences.language || 'ko'}
      />

      {/* Offline Status Toast */}
      <OfflineBanner />

      {/* Web Ad Overlay (Tab navigation 30s cooldown & session completion; skipped inside native app) */}
      <AppOpenAdOverlay
        isOpen={isAppOpenAdVisible}
        onDismiss={handleDismissWebAd}
        triggerReason={adTriggerReason}
        language={preferences.language || 'ko'}
      />

      {/* Post-Ad Closed-Eye Soothing Music Relaxation Sanctuary */}
      <EyeRestRelaxationModal
        isOpen={isEyeRestOpen}
        onClose={handleCloseEyeRest}
        language={preferences.language || 'ko'}
      />
    </div>
  );
}
