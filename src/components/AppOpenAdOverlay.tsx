import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles } from 'lucide-react';
import { isNativeApp } from '../utils/admobNative';
import { AppLanguage } from '../types';

interface AppOpenAdOverlayProps {
  isOpen: boolean;
  onDismiss: () => void;
  triggerReason?: 'navigation' | 'completion';
  language?: AppLanguage;
}

type DisplayAdStatus = 'loading' | 'filled' | 'unfilled';

const ADSENSE_CLIENT_ID = 'ca-pub-2281115817010682';
const ADSENSE_DISPLAY_SLOT = '2118625088';

export const AppOpenAdOverlay: React.FC<AppOpenAdOverlayProps> = ({
  isOpen,
  onDismiss,
  triggerReason = 'navigation',
  language = 'ko',
}) => {
  const isNative = isNativeApp();
  const [secondsRemaining, setSecondsRemaining] = useState<number>(5);
  const [canSkip, setCanSkip] = useState<boolean>(false);
  const [adStatus, setAdStatus] = useState<DisplayAdStatus>('loading');
  const [openNonce, setOpenNonce] = useState<number>(0);
  const insRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    if (isOpen && !isNative) {
      setOpenNonce((n) => n + 1);
      setSecondsRemaining(5);
      setCanSkip(false);
      setAdStatus('loading');
    }
  }, [isOpen, isNative]);

  useEffect(() => {
    if (!isOpen || isNative || openNonce === 0) return;

    const insEl = insRef.current;
    let cancelled = false;
    let rafId: number | null = null;

    const markUnfilledAndUnlock = () => {
      if (cancelled) return;
      setAdStatus('unfilled');
      setCanSkip(true);
      setSecondsRemaining(0);
    };

    const syncStatusFromDom = () => {
      if (cancelled || !insEl) return;
      const status = insEl.getAttribute('data-ad-status');
      if (status === 'unfilled') {
        markUnfilledAndUnlock();
        return;
      }
      if (status === 'filled') {
        setAdStatus('filled');
        return;
      }
      const iframe = insEl.querySelector('iframe');
      if (iframe && iframe.offsetHeight > 0) {
        setAdStatus('filled');
      }
    };

    const observer = insEl
      ? new MutationObserver(() => {
          syncStatusFromDom();
        })
      : null;

    if (insEl && observer) {
      observer.observe(insEl, {
        attributes: true,
        attributeFilter: ['data-ad-status', 'data-adsbygoogle-status', 'style'],
        childList: true,
        subtree: true,
      });
    }

    rafId = requestAnimationFrame(() => {
      if (cancelled || !insEl) return;
      try {
        if (!insEl.getAttribute('data-adsbygoogle-status') && insEl.offsetWidth > 0) {
          const adsbygoogle = ((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle =
            (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle || []);
          adsbygoogle.push({});
        }
      } catch {
        markUnfilledAndUnlock();
      }
    });

    const unfilledCheckTimer = setTimeout(() => {
      if (cancelled || !insEl) return;
      const status = insEl.getAttribute('data-ad-status');
      const iframe = insEl.querySelector('iframe');
      if (status === 'filled' || (iframe && iframe.offsetHeight > 0)) {
        setAdStatus('filled');
      } else {
        markUnfilledAndUnlock();
      }
    }, 3500);

    const countdownTimer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(countdownTimer);
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearTimeout(unfilledCheckTimer);
      clearInterval(countdownTimer);
      observer?.disconnect();
    };
  }, [isOpen, isNative, openNonce]);

  if (isNative || !isOpen) return null;

  const reasonLabel =
    triggerReason === 'completion'
      ? language === 'en'
        ? 'Session Complete'
        : language === 'ja'
        ? 'トレーニング完了'
        : language === 'zh'
        ? '训练完成'
        : language === 'es'
        ? 'Sesión completada'
        : language === 'fr'
        ? 'Séance terminée'
        : '훈련 완료'
      : language === 'en'
      ? 'Sponsored'
      : language === 'ja'
      ? 'スポンサー'
      : language === 'zh'
      ? '赞助广告'
      : language === 'es'
      ? 'Patrocinado'
      : language === 'fr'
      ? 'Sponsorisé'
      : '스폰서 광고';

  const closeLabel =
    language === 'en'
      ? 'Continue to App'
      : language === 'ja'
      ? 'アプリへ戻る'
      : language === 'zh'
      ? '返回应用'
      : language === 'es'
      ? 'Volver a la app'
      : language === 'fr'
      ? "Retour à l'app"
      : '앱으로 돌아가기';

  const countdownLabel =
    language === 'en'
      ? `Close in ${secondsRemaining}s`
      : language === 'ja'
      ? `閉じるまで ${secondsRemaining}秒`
      : language === 'zh'
      ? `${secondsRemaining}秒后可关闭`
      : language === 'es'
      ? `Cerrar en ${secondsRemaining}s`
      : language === 'fr'
      ? `Fermer dans ${secondsRemaining}s`
      : `${secondsRemaining}초 후 닫기 가능`;

  const unfilledNotice =
    language === 'en'
      ? 'No ad is currently available. You can close this window right away.'
      : language === 'ja'
      ? '現在表示できる広告がありません。すぐ閉じて続けられます。'
      : language === 'zh'
      ? '暂无可展示的广告，您可以立即关闭继续使用。'
      : language === 'es'
      ? 'No hay anuncios disponibles ahora. Puede cerrar esta ventana.'
      : language === 'fr'
      ? 'Aucune annonce disponible pour le moment. Vous pouvez fermer.'
      : '현재 표시할 광고가 없습니다. 바로 닫고 계속 이용하실 수 있습니다.';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950/95 text-slate-100 backdrop-blur-md animate-in fade-in duration-200 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Google AdSense 전체 디스플레이 광고"
    >
      {/* Top Header Bar */}
      <div className="w-full max-w-lg mx-auto px-4 py-3 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <div className="w-7 h-7 rounded-lg bg-teal-700 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-slate-100">AD</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">{reasonLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          {!canSkip ? (
            <span className="text-xs font-medium text-slate-400 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-800 tabular-nums">
              {countdownLabel}
            </span>
          ) : (
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] px-4 py-2 bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <span>{closeLabel}</span>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main AdSense Display Unit */}
      <div className="flex-1 w-full max-w-md mx-auto px-4 py-6 flex flex-col justify-center items-center">
        <div className="w-full min-h-[280px] bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col justify-center">
          <ins
            key={openNonce}
            ref={insRef}
            className="adsbygoogle"
            style={{ display: 'block', width: '100%', minHeight: '250px' }}
            data-ad-client={ADSENSE_CLIENT_ID}
            data-ad-slot={ADSENSE_DISPLAY_SLOT}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />

          {adStatus === 'unfilled' && (
            <div className="pt-4 text-center space-y-3">
              <p className="text-xs text-slate-400 leading-relaxed">{unfilledNotice}</p>
              <button
                type="button"
                onClick={onDismiss}
                className="w-full min-h-[48px] px-4 py-2.5 bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold rounded-2xl transition-colors cursor-pointer"
              >
                {closeLabel}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Progress & Skip Control */}
      <div className="w-full max-w-lg mx-auto px-4 pb-6 pt-2 space-y-3">
        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-teal-500 h-full transition-all duration-1000 ease-linear rounded-full"
            style={{ width: `${((5 - secondsRemaining) / 5) * 100}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400 text-[11px] tabular-nums">
            {canSkip ? closeLabel : countdownLabel}
          </span>

          {canSkip && (
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] px-2 text-xs text-slate-200 hover:text-white underline font-semibold cursor-pointer"
            >
              {closeLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
