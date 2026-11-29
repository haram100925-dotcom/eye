import React, { useState, useEffect, useRef } from 'react';
import { Clock, CheckCircle2, Lock, ArrowRight } from 'lucide-react';
import { audioGuide } from '../utils/audioGuide';
import { isNativeApp } from '../utils/admobNative';

interface InterstitialAdModalProps {
  isOpen: boolean;
  onAdCompleted: () => void;
  title?: string;
}

type DisplayAdStatus = 'loading' | 'filled' | 'unfilled';

const ADSENSE_CLIENT_ID = 'ca-pub-2281115817010682';
const ADSENSE_DISPLAY_SLOT = '2118625088';

export const InterstitialAdModal: React.FC<InterstitialAdModalProps> = ({
  isOpen,
  onAdCompleted,
  title = '전면 디스플레이 광고',
}) => {
  const isNative = isNativeApp();
  const COUNTDOWN_SECONDS = 5;
  const [timeLeft, setTimeLeft] = useState<number>(COUNTDOWN_SECONDS);
  const [canProceed, setCanProceed] = useState<boolean>(false);
  const [adStatus, setAdStatus] = useState<DisplayAdStatus>('loading');
  const [openNonce, setOpenNonce] = useState<number>(0);
  const insRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    if (isOpen && !isNative) {
      setOpenNonce((n) => n + 1);
      setTimeLeft(COUNTDOWN_SECONDS);
      setCanProceed(false);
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
      setCanProceed(true);
      setTimeLeft(0);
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

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanProceed(true);
          audioGuide.playSuccessChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearTimeout(unfilledCheckTimer);
      clearInterval(timer);
      observer?.disconnect();
    };
  }, [isOpen, isNative, openNonce]);

  if (isNative || !isOpen) return null;

  const progressPercent = ((COUNTDOWN_SECONDS - timeLeft) / COUNTDOWN_SECONDS) * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-slate-900 text-slate-100 w-full max-w-sm sm:max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-800 space-y-4 animate-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-bold text-slate-100">AD</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">{title}</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums">
            {canProceed ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>진행 가능</span>
              </span>
            ) : (
              <span className="text-amber-300 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{timeLeft}초</span>
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-500 transition-all duration-1000 ease-linear rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Live Google AdSense Display Unit */}
        <div className="w-full min-h-[250px] bg-slate-950/60 border border-slate-800 rounded-2xl p-3 flex flex-col justify-center">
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
            <p className="text-xs text-slate-400 text-center pt-2">
              현재 표시 가능한 광고가 없어 바로 진행할 수 있습니다.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={canProceed ? onAdCompleted : undefined}
          disabled={!canProceed}
          className={`w-full min-h-[48px] rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
            canProceed
              ? 'bg-teal-700 hover:bg-teal-600 text-white'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          {canProceed ? (
            <>
              <span>광고 닫고 시력 측정 시작</span>
              <ArrowRight className="w-4 h-4" />
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>광고 로딩 중 ({timeLeft}초 남음)</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
