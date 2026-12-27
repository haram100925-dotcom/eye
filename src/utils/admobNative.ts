import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  BannerAdOptions,
  BannerAdPosition,
  BannerAdSize,
  BannerAdPluginEvents,
  InterstitialAdPluginEvents,
  AdMobBannerSize,
} from '@capacitor-community/admob';

export const ADMOB_APP_ID = 'ca-app-pub-2281115817010682~4985485283';
export const ADMOB_BANNER_ID = 'ca-app-pub-2281115817010682/9855115692';
// Legacy App Open ad unit ("페이지 이동시 한번정도"). No longer requested by the app;
// kept exported so the existing unit ID stays documented for reference/rollback.
export const ADMOB_APP_OPEN_ID = 'ca-app-pub-2281115817010682/8542034027';
// Interstitial ad unit ("노안방지_전면광고_3분완료", created in the AdMob console on 2026-12-27).
export const ADMOB_INTERSTITIAL_ID = 'ca-app-pub-2281115817010682/2717455107';

export const PLAY_STORE_PACKAGE_ID = 'kr.pe.cronya.twa';
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE_ID}`;

let isInitialized = false;
let initPromise: Promise<boolean> | null = null;
let listenersRegistered = false;
let inFlightLoadPromise: Promise<boolean> | null = null;
let interstitialReady = false;
let loadedInterstitialAdId: string | null = null;
let interstitialLoadedAt = 0;
let isShowingInterstitial = false;
let lastInterstitialShownAt = 0;
let consecutiveLoadFailures = 0;
let bannerLoadFailures = 0;
let bannerRetryTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let showRequestSeq = 0;
const listenerHandles: PluginListenerHandle[] = [];

// The native plugin expires a prepared interstitial after 1 hour; refresh conservatively at 55 minutes.
const INTERSTITIAL_EXPIRATION_MS = 55 * 60 * 1000;
// Safety net so callers awaiting the ad's dismissal can never stay pending forever.
const INTERSTITIAL_DISMISS_TIMEOUT_MS = 120000;

interface InterstitialDismissalWaiter {
  promise: Promise<void>;
  resolve: () => void;
  timer: ReturnType<typeof setTimeout>;
  previousShownAt: number;
  failed: boolean;
}

let dismissalWaiter: InterstitialDismissalWaiter | null = null;

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isAndroidNative(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function isDevEnvironment(): boolean {
  if (typeof window === 'undefined') return Boolean(import.meta.env.DEV);
  if (isNativeApp()) return false;
  const host = window.location.hostname || '';
  return (
    Boolean(import.meta.env.DEV) ||
    host.includes('ais-dev-') ||
    host.includes('ais-pre-') ||
    host.includes('aistudio.google.com')
  );
}

function clearRetryTimer(): void {
  if (retryTimer !== null) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function clearBannerRetryTimer(): void {
  if (bannerRetryTimer !== null) {
    clearTimeout(bannerRetryTimer);
    bannerRetryTimer = null;
  }
}

function markInterstitialReady(adUnitId?: string): void {
  clearRetryTimer();
  interstitialReady = true;
  loadedInterstitialAdId = adUnitId || ADMOB_INTERSTITIAL_ID;
  interstitialLoadedAt = Date.now();
  consecutiveLoadFailures = 0;
}

function isInterstitialUsable(): boolean {
  if (!interstitialReady) return false;
  if (interstitialLoadedAt > 0 && Date.now() - interstitialLoadedAt > INTERSTITIAL_EXPIRATION_MS) {
    interstitialReady = false;
    loadedInterstitialAdId = null;
    interstitialLoadedAt = 0;
    return false;
  }
  return true;
}

function scheduleInterstitialRetry(customDelayMs?: number): void {
  if (!isNativeApp() || retryTimer !== null || isInterstitialUsable()) return;
  const delayMs =
    customDelayMs ??
    (consecutiveLoadFailures <= 1 ? 4000 : consecutiveLoadFailures === 2 ? 8000 : 15000);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (isShowingInterstitial) return;
    void prepareNativeInterstitial();
  }, delayMs);
}

function scheduleBannerRetry(): void {
  if (!isNativeApp() || bannerRetryTimer !== null || bannerLoadFailures > 5) return;
  const delayMs = bannerLoadFailures <= 1 ? 5000 : bannerLoadFailures === 2 ? 10000 : 20000;
  bannerRetryTimer = setTimeout(() => {
    bannerRetryTimer = null;
    void showNativeBottomBanner(0);
  }, delayMs);
}

function createDismissalWaiter(previousShownAt: number): InterstitialDismissalWaiter {
  let resolveFn: () => void = () => {};
  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
  });
  const waiter: InterstitialDismissalWaiter = {
    promise,
    resolve: resolveFn,
    timer: setTimeout(() => {
      console.warn('[AdMob] Interstitial dismissal event timed out');
      resolveDismissalWaiter(false);
    }, INTERSTITIAL_DISMISS_TIMEOUT_MS),
    previousShownAt,
    failed: false,
  };
  dismissalWaiter = waiter;
  return waiter;
}

function resolveDismissalWaiter(failed: boolean): void {
  const waiter = dismissalWaiter;
  if (!waiter) return;
  dismissalWaiter = null;
  clearTimeout(waiter.timer);
  waiter.failed = failed;
  if (failed) {
    lastInterstitialShownAt = waiter.previousShownAt;
  }
  waiter.resolve();
}

function cancelDismissalWaiter(): void {
  const waiter = dismissalWaiter;
  if (!waiter) return;
  dismissalWaiter = null;
  clearTimeout(waiter.timer);
}

async function ensureNativeAdMobInitialized(): Promise<boolean> {
  if (!isNativeApp()) return false;
  if (isInitialized) return true;
  if (initPromise) return initPromise;
  await initNativeAdMob();
  return isInitialized;
}

export async function prepareNativeInterstitial(): Promise<boolean> {
  if (!isNativeApp()) return false;
  if (isInterstitialUsable()) return true;
  if (inFlightLoadPromise) return inFlightLoadPromise;

  clearRetryTimer();

  inFlightLoadPromise = (async () => {
    const initialized = await ensureNativeAdMobInitialized();
    if (!initialized) {
      consecutiveLoadFailures += 1;
      scheduleInterstitialRetry();
      return false;
    }

    try {
      // AdMob.prepareInterstitial resolves with { adUnitId } once the interstitial is loaded.
      const loadInfo = await AdMob.prepareInterstitial({
        adId: ADMOB_INTERSTITIAL_ID,
      });
      markInterstitialReady(loadInfo?.adUnitId);
      console.info('[AdMob] Interstitial loaded:', loadInfo?.adUnitId || ADMOB_INTERSTITIAL_ID);
      return true;
    } catch (err) {
      console.warn('[AdMob] prepareInterstitial error:', err);
      interstitialReady = false;
      loadedInterstitialAdId = null;
      interstitialLoadedAt = 0;
      consecutiveLoadFailures += 1;
      scheduleInterstitialRetry();
      return false;
    } finally {
      inFlightLoadPromise = null;
    }
  })();

  return inFlightLoadPromise;
}

export async function showNativeBottomBanner(marginBottomPx = 0): Promise<void> {
  if (!isNativeApp()) return;
  clearBannerRetryTimer();
  try {
    const initialized = await ensureNativeAdMobInitialized();
    if (!initialized) return;

    const options: BannerAdOptions = {
      adId: ADMOB_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: marginBottomPx,
      isTesting: false,
    };
    await AdMob.showBanner(options);
  } catch (err) {
    console.warn('[AdMob] showBanner error:', err);
    bannerLoadFailures += 1;
    scheduleBannerRetry();
  }
}

export async function hideNativeBanner(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await AdMob.hideBanner();
  } catch {
    // Ignore when banner is not shown
  }
}

export async function resumeNativeBanner(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await AdMob.resumeBanner();
  } catch {
    await showNativeBottomBanner(0);
  }
}

export async function showNativeInterstitial(options?: {
  force?: boolean;
  minCooldownMs?: number;
  waitForReadyMs?: number;
}): Promise<boolean> {
  if (!isNativeApp() || isShowingInterstitial) return false;

  const requestId = ++showRequestSeq;
  const now = Date.now();
  const minCooldownMs = options?.minCooldownMs ?? 30000;
  const elapsed = now - lastInterstitialShownAt;

  if (!options?.force && lastInterstitialShownAt > 0 && elapsed < minCooldownMs) {
    if (!isInterstitialUsable()) {
      void prepareNativeInterstitial();
    }
    return false;
  }

  if (!isInterstitialUsable()) {
    const waitMs = options?.waitForReadyMs ?? (options?.force ? 4500 : 2500);
    const loadTask = prepareNativeInterstitial();
    const readyWithinWindow = await Promise.race<boolean>([
      loadTask,
      new Promise<boolean>((resolve) => {
        setTimeout(() => resolve(false), waitMs);
      }),
    ]);

    if (requestId !== showRequestSeq) {
      return false;
    }

    if (!readyWithinWindow && !isInterstitialUsable()) {
      return false;
    }
  }

  if (requestId !== showRequestSeq || isShowingInterstitial || !isInterstitialUsable()) {
    return false;
  }

  const targetAdId = loadedInterstitialAdId || ADMOB_INTERSTITIAL_ID;
  const previousShownAt = lastInterstitialShownAt;
  const waiter = createDismissalWaiter(previousShownAt);

  isShowingInterstitial = true;
  interstitialReady = false;
  loadedInterstitialAdId = null;
  interstitialLoadedAt = 0;

  try {
    // On Android, AdMob.showInterstitial resolves as soon as the ad is presented.
    // Wait for the Dismissed / FailedToShow event so callers continue only after the user closes the ad.
    await AdMob.showInterstitial({ adId: targetAdId });
    lastInterstitialShownAt = Date.now();
    await waiter.promise;
    if (waiter.failed) {
      scheduleInterstitialRetry(1500);
      return false;
    }
    scheduleInterstitialRetry(800);
    return true;
  } catch (err) {
    console.warn('[AdMob] showInterstitial error:', err);
    lastInterstitialShownAt = previousShownAt;
    scheduleInterstitialRetry(1500);
    return false;
  } finally {
    cancelDismissalWaiter();
    isShowingInterstitial = false;
  }
}

export async function initNativeAdMob(
  onBannerSizeChange?: (heightPx: number) => void
): Promise<void> {
  if (!isNativeApp() || isInitialized) return;
  if (initPromise) {
    await initPromise;
    return;
  }

  initPromise = (async () => {
    try {
      await AdMob.initialize({
        initializeForTesting: false,
      });

      if (!listenersRegistered) {
        listenersRegistered = true;
        const handles = await Promise.all([
          AdMob.addListener(BannerAdPluginEvents.SizeChanged, (info: AdMobBannerSize) => {
            onBannerSizeChange?.(info.height);
          }),
          AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
            bannerLoadFailures = 0;
            clearBannerRetryTimer();
            console.info('[AdMob] Banner loaded:', ADMOB_BANNER_ID);
          }),
          AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) => {
            console.warn('[AdMob] Banner failed to load:', error?.code, error?.message);
            bannerLoadFailures += 1;
            scheduleBannerRetry();
          }),
          AdMob.addListener(InterstitialAdPluginEvents.Loaded, (info) => {
            markInterstitialReady(info?.adUnitId);
          }),
          AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (error) => {
            console.warn('[AdMob] Interstitial failed to load:', error?.code, error?.message);
            interstitialReady = false;
            loadedInterstitialAdId = null;
            interstitialLoadedAt = 0;
          }),
          AdMob.addListener(InterstitialAdPluginEvents.Showed, () => {
            lastInterstitialShownAt = Date.now();
          }),
          AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
            interstitialReady = false;
            loadedInterstitialAdId = null;
            interstitialLoadedAt = 0;
            lastInterstitialShownAt = Date.now();
            resolveDismissalWaiter(false);
            scheduleInterstitialRetry(800);
          }),
          AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (error) => {
            console.warn('[AdMob] Interstitial failed to show:', error?.code, error?.message);
            interstitialReady = false;
            loadedInterstitialAdId = null;
            interstitialLoadedAt = 0;
            resolveDismissalWaiter(true);
            scheduleInterstitialRetry(3000);
          }),
        ]);
        listenerHandles.push(...handles);
      }

      isInitialized = true;

      // Load banner and interstitial ad in parallel immediately
      void showNativeBottomBanner(0);
      void prepareNativeInterstitial();
      return true;
    } catch (err) {
      console.warn('[AdMob] Initialization error:', err);
      isInitialized = false;
      return false;
    } finally {
      initPromise = null;
    }
  })();

  await initPromise;
}
