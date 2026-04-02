import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {useSubscription} from '../context/SubscriptionContext';
import {logEvent, AnalyticsEvents} from '../services/analytics';

interface PaywallScreenProps {
  navigation: any;
}

const FEATURES = [
  {key: 'unlimitedEdits', icon: '∞'},
  {key: 'allPresets', icon: '✦'},
  {key: 'bgRemoval', icon: '✂'},
  {key: 'noAds', icon: '⊘'},
  {key: 'highRes', icon: '▲'},
];

export default function PaywallScreen({navigation}: PaywallScreenProps) {
  const insets = useSafeAreaInsets();
  const {t} = useTranslation();
  const {products, purchase, restore, loading} = useSubscription();

  React.useEffect(() => {
    logEvent(AnalyticsEvents.PAYWALL_VIEWED);
  }, []);

  const handlePurchase = async (productId: string) => {
    const success = await purchase(productId);
    if (success) {
      logEvent(AnalyticsEvents.SUBSCRIPTION_STARTED, {productId});
      navigation.goBack();
    } else {
      Alert.alert(t('common.error'), 'Purchase failed');
    }
  };

  const handleRestore = async () => {
    const active = await restore();
    if (active) {
      Alert.alert('Restored!', 'Your subscription is active');
      navigation.goBack();
    } else {
      Alert.alert(t('common.error'), 'No active subscription found');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24},
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Close */}
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>

        {/* Hero */}
        <Text style={styles.heroIcon}>✦</Text>
        <Text style={styles.title}>{t('paywall.title')}</Text>
        <Text style={styles.subtitle}>{t('paywall.subtitle')}</Text>

        {/* Features */}
        <View style={styles.featuresCard}>
          {FEATURES.map(f => (
            <View key={f.key} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={styles.featureText}>
                {t(`paywall.features.${f.key}`)}
              </Text>
            </View>
          ))}
        </View>

        {/* Products */}
        {loading ? (
          <ActivityIndicator size="large" color="#8B5CF6" style={{marginTop: 24}} />
        ) : (
          <View style={styles.productsRow}>
            {products.map((product, index) => {
              const isMonthly = product.productId.includes('monthly');
              return (
                <TouchableOpacity
                  key={product.productId}
                  style={[
                    styles.productCard,
                    isMonthly && styles.productCardHighlight,
                  ]}
                  onPress={() => handlePurchase(product.productId)}
                  activeOpacity={0.8}>
                  {isMonthly && (
                    <View style={styles.bestValueBadge}>
                      <Text style={styles.bestValueText}>
                        {t('paywall.bestValue')}
                      </Text>
                    </View>
                  )}
                  <Text style={styles.productPeriod}>
                    {isMonthly ? t('paywall.monthly') : t('paywall.weekly')}
                  </Text>
                  <Text style={styles.productPrice}>
                    {product.price}
                    {product.currencyCode ? ` ${product.currencyCode}` : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* If no products loaded, show fallback buttons */}
        {!loading && products.length === 0 && (
          <View style={styles.productsRow}>
            <TouchableOpacity
              style={styles.productCard}
              onPress={() => handlePurchase('sonicforge_weekly')}
              activeOpacity={0.8}>
              <Text style={styles.productPeriod}>{t('paywall.weekly')}</Text>
              <Text style={styles.productPrice}>—</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.productCard, styles.productCardHighlight]}
              onPress={() => handlePurchase('sonicforge_monthly')}
              activeOpacity={0.8}>
              <View style={styles.bestValueBadge}>
                <Text style={styles.bestValueText}>{t('paywall.bestValue')}</Text>
              </View>
              <Text style={styles.productPeriod}>{t('paywall.monthly')}</Text>
              <Text style={styles.productPrice}>—</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Subscribe Button */}
        <TouchableOpacity style={styles.subscribeBtn} onPress={() => {
          const monthly = products.find(p => p.productId.includes('monthly'));
          handlePurchase(monthly?.productId || 'sonicforge_monthly');
        }} activeOpacity={0.8}>
          <Text style={styles.subscribeBtnText}>{t('paywall.subscribe')}</Text>
        </TouchableOpacity>

        {/* Fine print */}
        <Text style={styles.cancelText}>{t('paywall.cancel')}</Text>

        {/* Restore */}
        <TouchableOpacity style={styles.restoreBtn} onPress={handleRestore} activeOpacity={0.7}>
          <Text style={styles.restoreBtnText}>{t('paywall.restore')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },
  content: {
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E1E2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#94A3B8',
    fontSize: 16,
  },
  heroIcon: {
    fontSize: 48,
    color: '#8B5CF6',
    marginTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#94A3B8',
    marginTop: 8,
    textAlign: 'center',
  },
  featuresCard: {
    backgroundColor: '#15151F',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    marginTop: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 14,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    fontSize: 18,
    color: '#8B5CF6',
    width: 28,
    textAlign: 'center',
  },
  featureText: {
    fontSize: 15,
    color: '#E2E8F0',
    fontWeight: '500',
  },
  productsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    width: '100%',
  },
  productCard: {
    flex: 1,
    backgroundColor: '#15151F',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  productCardHighlight: {
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
  },
  bestValueBadge: {
    backgroundColor: '#8B5CF6',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 8,
  },
  bestValueText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  productPeriod: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
  productPrice: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  subscribeBtn: {
    backgroundColor: '#8B5CF6',
    borderRadius: 16,
    paddingVertical: 18,
    width: '100%',
    alignItems: 'center',
    marginTop: 24,
  },
  subscribeBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  cancelText: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 12,
  },
  restoreBtn: {
    marginTop: 16,
    paddingVertical: 8,
  },
  restoreBtnText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
});
