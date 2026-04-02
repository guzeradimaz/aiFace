import {AppState, AppStateStatus} from 'react-native';
import mobileAds, {
  InterstitialAd,
  RewardedAd,
  RewardedInterstitialAd,
  AppOpenAd,
  AdEventType,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import {Config} from '../config/keys';

class AdService {
  private static instance: AdService;
  private interstitial: InterstitialAd | null = null;
  private rewarded: RewardedAd | null = null;
  private rewardedInterstitial: RewardedInterstitialAd | null = null;
  private appOpen: AppOpenAd | null = null;
  private interstitialReady = false;
  private rewardedReady = false;
  private rewardedInterstitialReady = false;
  private appOpenReady = false;
  private editCount = 0;
  private lastBackgroundTime = 0;
  private appStateSubscription: any = null;

  private constructor() {}

  static getInstance(): AdService {
    if (!AdService.instance) {
      AdService.instance = new AdService();
    }
    return AdService.instance;
  }

  async initialize(): Promise<void> {
    try {
      console.log('[AdMob] Initializing...');
      const status = await mobileAds().initialize();
      console.log('[AdMob] Initialized, adapters:', JSON.stringify(status));
      this.preloadInterstitial();
      this.preloadRewarded();
      this.preloadRewardedInterstitial();
      this.preloadAppOpen();
      this.setupAppStateListener();
      console.log('[AdMob] All ads preloading started');
    } catch (error) {
      console.error('[AdMob] Init ERROR:', error);
    }
  }

  private setupAppStateListener() {
    this.appStateSubscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'background') {
          this.lastBackgroundTime = Date.now();
        } else if (nextState === 'active') {
          const elapsed = Date.now() - this.lastBackgroundTime;
          if (this.lastBackgroundTime > 0 && elapsed > 30000) {
            this.showAppOpen();
          }
        }
      },
    );
  }

  // Interstitial
  private preloadInterstitial() {
    this.interstitial = InterstitialAd.createForAdRequest(
      Config.adMob.interstitial,
    );

    this.interstitial.addAdEventListener(AdEventType.LOADED, () => {
      this.interstitialReady = true;
      console.log('Interstitial loaded');
    });

    this.interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      this.interstitialReady = false;
      this.preloadInterstitial();
    });

    this.interstitial.addAdEventListener(AdEventType.ERROR, error => {
      console.log('Interstitial error:', error);
      this.interstitialReady = false;
    });

    this.interstitial.load();
  }

  incrementEditCount() {
    this.editCount++;
  }

  shouldShowInterstitial(): boolean {
    return this.editCount > 0 && this.editCount % 3 === 0 && this.interstitialReady;
  }

  async showInterstitial(): Promise<void> {
    if (this.interstitialReady && this.interstitial) {
      this.interstitial.show();
    }
  }

  // Rewarded
  private preloadRewarded() {
    this.rewarded = RewardedAd.createForAdRequest(Config.adMob.rewarded);

    this.rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      this.rewardedReady = true;
      console.log('Rewarded loaded');
    });

    this.rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, reward => {
      console.log('Rewarded earned:', reward);
    });

    this.rewarded.addAdEventListener(AdEventType.CLOSED, () => {
      this.rewardedReady = false;
      this.preloadRewarded();
    });

    this.rewarded.addAdEventListener(AdEventType.ERROR, error => {
      console.log('Rewarded error:', error);
      this.rewardedReady = false;
    });

    this.rewarded.load();
  }

  isRewardedReady(): boolean {
    return this.rewardedReady;
  }

  async showRewarded(): Promise<boolean> {
    return new Promise(resolve => {
      if (!this.rewardedReady || !this.rewarded) {
        resolve(false);
        return;
      }

      const earnedListener = this.rewarded.addAdEventListener(
        RewardedAdEventType.EARNED_REWARD,
        () => {
          earnedListener();
          resolve(true);
        },
      );

      const closedListener = this.rewarded.addAdEventListener(
        AdEventType.CLOSED,
        () => {
          closedListener();
          // resolve(false) only if reward not already earned
        },
      );

      this.rewarded.show();
    });
  }

  // Rewarded Interstitial
  private preloadRewardedInterstitial() {
    this.rewardedInterstitial = RewardedInterstitialAd.createForAdRequest(
      Config.adMob.rewardedInterstitial,
    );

    this.rewardedInterstitial.addAdEventListener(RewardedAdEventType.LOADED, () => {
      this.rewardedInterstitialReady = true;
      console.log('Rewarded Interstitial loaded');
    });

    this.rewardedInterstitial.addAdEventListener(RewardedAdEventType.EARNED_REWARD, reward => {
      console.log('Rewarded Interstitial earned:', reward);
    });

    this.rewardedInterstitial.addAdEventListener(AdEventType.CLOSED, () => {
      this.rewardedInterstitialReady = false;
      this.preloadRewardedInterstitial();
    });

    this.rewardedInterstitial.addAdEventListener(AdEventType.ERROR, error => {
      console.log('Rewarded Interstitial error:', error);
      this.rewardedInterstitialReady = false;
    });

    this.rewardedInterstitial.load();
  }

  isRewardedInterstitialReady(): boolean {
    return this.rewardedInterstitialReady;
  }

  async showRewardedInterstitial(): Promise<boolean> {
    return new Promise(resolve => {
      if (!this.rewardedInterstitialReady || !this.rewardedInterstitial) {
        resolve(false);
        return;
      }

      const earnedListener = this.rewardedInterstitial.addAdEventListener(
        RewardedAdEventType.EARNED_REWARD,
        () => {
          earnedListener();
          resolve(true);
        },
      );

      const closedListener = this.rewardedInterstitial.addAdEventListener(
        AdEventType.CLOSED,
        () => {
          closedListener();
        },
      );

      this.rewardedInterstitial.show();
    });
  }

  // App Open
  private preloadAppOpen() {
    this.appOpen = AppOpenAd.createForAdRequest(Config.adMob.appOpen);

    this.appOpen.addAdEventListener(AdEventType.LOADED, () => {
      this.appOpenReady = true;
      console.log('App Open loaded');
    });

    this.appOpen.addAdEventListener(AdEventType.CLOSED, () => {
      this.appOpenReady = false;
      this.preloadAppOpen();
    });

    this.appOpen.addAdEventListener(AdEventType.ERROR, error => {
      console.log('App Open error:', error);
      this.appOpenReady = false;
    });

    this.appOpen.load();
  }

  async showAppOpen(): Promise<void> {
    if (this.appOpenReady && this.appOpen) {
      this.appOpen.show();
    }
  }

  destroy() {
    this.appStateSubscription?.remove();
  }
}

export const adService = AdService.getInstance();
export default adService;
