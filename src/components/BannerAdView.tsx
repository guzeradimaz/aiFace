import React from 'react';
import {View, StyleSheet} from 'react-native';
import {BannerAd, BannerAdSize} from 'react-native-google-mobile-ads';
import {Config} from '../config/keys';
import {useSubscription} from '../context/SubscriptionContext';

export default function BannerAdView() {
  const {isPro} = useSubscription();

  if (isPro) return null;

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={Config.adMob.banner}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{requestNonPersonalizedAdsOnly: true}}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 4,
  },
});
