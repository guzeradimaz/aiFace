import React, {useEffect, useState} from 'react';
import {View, Text, Image, StyleSheet, TouchableOpacity} from 'react-native';
import {NativeAd, NativeAdView as GADNativeAdView} from 'react-native-google-mobile-ads';
import {Config} from '../config/keys';
import {useSubscription} from '../context/SubscriptionContext';

interface NativeAdCardProps {
  width: number;
}

export default function NativeAdCard({width}: NativeAdCardProps) {
  const {isPro} = useSubscription();
  const [nativeAd, setNativeAd] = useState<NativeAd | null>(null);

  useEffect(() => {
    if (isPro) return;

    let ad: NativeAd | null = null;

    NativeAd.createForAdRequest(Config.adMob.native, {
      requestNonPersonalizedAdsOnly: true,
    })
      .then(loadedAd => {
        ad = loadedAd;
        setNativeAd(loadedAd);
      })
      .catch(error => {
        console.log('Native ad load error:', error);
      });

    return () => {
      ad?.destroy();
    };
  }, [isPro]);

  if (isPro || !nativeAd) return null;

  return (
    <View style={[styles.container, {width}]}>
      <GADNativeAdView nativeAd={nativeAd} style={{width: width - 2}}>
        <View style={styles.adContent}>
          {nativeAd.icon?.url && (
            <Image source={{uri: nativeAd.icon.url}} style={styles.icon} />
          )}
          <View style={styles.textContent}>
            <Text style={styles.headline} numberOfLines={1}>
              {nativeAd.headline}
            </Text>
            {nativeAd.body ? (
              <Text style={styles.body} numberOfLines={2}>
                {nativeAd.body}
              </Text>
            ) : null}
          </View>
        </View>
        {nativeAd.callToAction ? (
          <View style={styles.cta}>
            <Text style={styles.ctaText}>{nativeAd.callToAction}</Text>
          </View>
        ) : null}
      </GADNativeAdView>
      <Text style={styles.adLabel}>Ad</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#15151F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    position: 'relative',
  },
  adContent: {
    flexDirection: 'row',
    padding: 10,
    gap: 10,
    alignItems: 'center',
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  textContent: {
    flex: 1,
  },
  headline: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  body: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  cta: {
    backgroundColor: '#8B5CF6',
    borderRadius: 10,
    paddingVertical: 8,
    marginHorizontal: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  ctaText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  adLabel: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    color: '#ccc',
    fontSize: 9,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
});
