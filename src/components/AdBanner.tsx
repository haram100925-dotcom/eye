import React, { useState, useEffect, useRef } from 'react';
import { isNativeApp } from '../utils/admobNative';

interface AdBannerProps {
  slotId?: string;
  adSenseClientId?: string;
  className?: string;
}

type AdFillStatus = 'loading' | 'filled' | 'unfilled';

export const AdBanner: React.FC<AdBannerProps> = ({
  slotId = '6580614272',
  adSenseClientId = 'ca-pub-2281115817010682',
  className = '',
}) => {
  const isNative = isNativeApp();
  const [adStatus, setAdStatus] = useState<AdFillStatus>('loading');
  const insRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    if (isNative) return;
    const insEl = insRef.current;
    if (!insEl) return;

    let cancelled = false;
    let rafId: number | null = null;

    const syncStatusFromDom = () => {
      if (cancelled || !insEl) return;
      const status = insEl.getAttribute('data-ad-status');
      if (status === 'unfilled') {
        setAdStatus('unfilled');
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

    const observer = new MutationObserver(() => {
      syncStatusFromDom();
    });
    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ['data-ad-status', 'data-adsbygoogle-status', 'style'],
      childList: true,
      subtree: true,
    });

    rafId = requestAnimationFrame(() => {
      if (cancelled || !insEl) return;
      try {
        if (!insEl.getAttribute('data-adsbygoogle-status') && insEl.offsetWidth > 0) {
          const adsbygoogle = ((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle =
            (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle || []);
          adsbygoogle.push({});
        }
      } catch {
        setAdStatus('unfilled');
      }
    });

    const fallbackTimer = setTimeout(() => {
      if (cancelled || !insEl) return;
      const status = insEl.getAttribute('data-ad-status');
      const iframe = insEl.querySelector('iframe');
      if (status === 'filled' || (iframe && iframe.offsetHeight > 0)) {
        setAdStatus('filled');
      } else {
        setAdStatus('unfilled');
      }
    }, 6500);

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [isNative, slotId, adSenseClientId]);

  if (isNative || adStatus === 'unfilled') return null;

  return (
    <aside
      className={`w-full select-none transition-opacity duration-200 ${
        adStatus === 'filled' ? 'bg-slate-950/95 border-t border-slate-800/80 shadow-lg' : 'bg-transparent'
      } ${className}`}
      aria-label="Google AdSense 하단 배너 광고"
    >
      <div className="max-w-4xl mx-auto px-2 py-1">
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={{
            display: 'block',
            width: '100%',
            minHeight: adStatus === 'loading' ? '50px' : undefined,
          }}
          data-ad-format="fluid"
          data-ad-layout-key="-fb+5w+4e-db+86"
          data-ad-client={adSenseClientId}
          data-ad-slot={slotId}
        />
      </div>
    </aside>
  );
};
