import {useCallback} from 'react';
import adService from '../services/ads';
import {useSubscription} from '../context/SubscriptionContext';

export function useAds() {
  const {isPro} = useSubscription();

  const onEditComplete = useCallback(() => {
    if (isPro) return;
    adService.incrementEditCount();
    if (adService.shouldShowInterstitial()) {
      adService.showInterstitial();
    }
  }, [isPro]);

  const showRewarded = useCallback(async (): Promise<boolean> => {
    if (isPro) return true;
    return adService.showRewarded();
  }, [isPro]);

  const isRewardedReady = useCallback((): boolean => {
    return adService.isRewardedReady();
  }, []);

  return {onEditComplete, showRewarded, isRewardedReady, isPro};
}
