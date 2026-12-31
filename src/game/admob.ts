import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

// Google's official public Android test ad unit IDs (safe for testing).
// Replace via VITE_ADMOB_REWARDED_ID / VITE_ADMOB_INTERSTITIAL_ID in production.
const TEST_REWARDED_ANDROID = 'ca-app-pub-3940256099942544/5224354917';
const TEST_INTERSTITIAL_ANDROID = 'ca-app-pub-3940256099942544/1033173712';

const REWARDED_AD_ID =
  import.meta.env.VITE_ADMOB_REWARDED_ID?.trim() || TEST_REWARDED_ANDROID;
const INTERSTITIAL_AD_ID =
  import.meta.env.VITE_ADMOB_INTERSTITIAL_ID?.trim() || TEST_INTERSTITIAL_ANDROID;
const IS_TESTING =
  import.meta.env.VITE_ADMOB_TEST_MODE !== 'false';

let initialized = false;
let rewardedLoaded = false;
let interstitialLoaded = false;
let rewardedLoading = false;
let interstitialLoading = false;

export function isNativeAdMob(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function initAdMob(muted: boolean): Promise<void> {
  if (!isNativeAdMob() || initialized) return;
  try {
    await AdMob.initialize({
      initializeForTesting: IS_TESTING,
    });
    initialized = true;
    await AdMob.setApplicationMuted({ muted }).catch(() => {});
    void preloadRewardedAd();
    void preloadInterstitialAd();
  } catch (err) {
    console.warn('AdMob init failed:', err);
  }
}

export async function syncAdMobMute(muted: boolean): Promise<void> {
  if (!isNativeAdMob() || !initialized) return;
  try {
    await AdMob.setApplicationMuted({ muted });
  } catch {
    // Ignore non-critical mute sync failure
  }
}

export async function preloadRewardedAd(): Promise<boolean> {
  if (!isNativeAdMob() || !initialized || rewardedLoaded || rewardedLoading) {
    return rewardedLoaded;
  }
  rewardedLoading = true;
  try {
    await AdMob.prepareRewardVideoAd({
      adId: REWARDED_AD_ID,
      isTesting: IS_TESTING,
    });
    rewardedLoaded = true;
    return true;
  } catch (err) {
    console.warn('AdMob rewarded preload failed:', err);
    rewardedLoaded = false;
    return false;
  } finally {
    rewardedLoading = false;
  }
}

export async function preloadInterstitialAd(): Promise<boolean> {
  if (!isNativeAdMob() || !initialized || interstitialLoaded || interstitialLoading) {
    return interstitialLoaded;
  }
  interstitialLoading = true;
  try {
    await AdMob.prepareInterstitial({
      adId: INTERSTITIAL_AD_ID,
      isTesting: IS_TESTING,
    });
    interstitialLoaded = true;
    return true;
  } catch (err) {
    console.warn('AdMob interstitial preload failed:', err);
    interstitialLoaded = false;
    return false;
  } finally {
    interstitialLoading = false;
  }
}

export type RewardedResult = 'rewarded' | 'dismissed' | 'unavailable';

export async function showNativeRewardedAd(): Promise<RewardedResult> {
  if (!isNativeAdMob()) return 'unavailable';
  if (!initialized) {
    await initAdMob(false);
  }
  if (!rewardedLoaded) {
    const ok = await preloadRewardedAd();
    if (!ok) return 'unavailable';
  }

  return new Promise<RewardedResult>((resolve) => {
    let earned = false;
    let settled = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const finish = (result: RewardedResult) => {
      if (settled) return;
      settled = true;
      rewardedLoaded = false;
      handles.forEach((h) => void h.remove().catch(() => {}));
      void preloadRewardedAd();
      resolve(result);
    };

    const setupAndShow = async () => {
      try {
        const rewardHandle = await AdMob.addListener(
          RewardAdPluginEvents.Rewarded,
          () => {
            earned = true;
          }
        );
        const dismissHandle = await AdMob.addListener(
          RewardAdPluginEvents.Dismissed,
          () => {
            finish(earned ? 'rewarded' : 'dismissed');
          }
        );
        const failHandle = await AdMob.addListener(
          RewardAdPluginEvents.FailedToShow,
          () => {
            finish('unavailable');
          }
        );
        handles.push(rewardHandle, dismissHandle, failHandle);

        const item = await AdMob.showRewardVideoAd();
        if (item && item.amount > 0) {
          earned = true;
        }
        // Fallback if Dismissed event does not fire promptly
        window.setTimeout(() => finish(earned ? 'rewarded' : 'dismissed'), 400);
      } catch (err) {
        console.warn('AdMob showRewardVideoAd failed:', err);
        finish('unavailable');
      }
    };

    void setupAndShow();
  });
}

export async function maybeShowInterstitial(totalRuns: number): Promise<void> {
  // Show gently only every 3rd completed run so new players stay engaged
  if (!isNativeAdMob() || totalRuns < 3 || totalRuns % 3 !== 0) return;
  if (!interstitialLoaded) {
    void preloadInterstitialAd();
    return;
  }

  try {
    const dismissHandle = await AdMob.addListener(
      InterstitialAdPluginEvents.Dismissed,
      () => {
        interstitialLoaded = false;
        void dismissHandle.remove().catch(() => {});
        void preloadInterstitialAd();
      }
    );
    await AdMob.showInterstitial();
    interstitialLoaded = false;
    void preloadInterstitialAd();
  } catch (err) {
    console.warn('AdMob showInterstitial failed:', err);
    interstitialLoaded = false;
    void preloadInterstitialAd();
  }
}
