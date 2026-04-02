import {ApphudSdk, ApphudAttributionProvider} from '@apphud/react-native-apphud-sdk';
import {Config} from '../config/keys';
import {getConversionData, getAppsFlyerUID} from './attribution';

export interface PaywallProduct {
  productId: string;
  price: string;
  currencyCode: string;
  title: string;
}

class SubscriptionService {
  private static instance: SubscriptionService;

  private constructor() {}

  static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  async initialize(): Promise<void> {
    try {
      console.log('[AppHud] Starting with key:', Config.appHud.apiKey.substring(0, 10) + '...');

      // Timeout to prevent hanging if AppHud doesn't resolve
      const startPromise = ApphudSdk.start({apiKey: Config.appHud.apiKey});
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('AppHud start timed out after 10s')), 10000),
      );

      const user = await Promise.race([startPromise, timeoutPromise]);
      console.log('[AppHud] Initialized, user:', JSON.stringify(user).substring(0, 100));

      // Pass AppsFlyer attribution
      this.passAttribution();
    } catch (error) {
      console.error('[AppHud] Init ERROR:', error);
    }
  }

  private async passAttribution(): Promise<void> {
    try {
      const data = getConversionData();
      const uid = getAppsFlyerUID();
      if (data && uid) {
        await ApphudSdk.setAttribution({
          data: {rawData: data},
          identifier: uid,
          attributionProviderId: ApphudAttributionProvider.appsFlyer,
        });
        console.log('Attribution passed to AppHud');
      }
    } catch (error) {
      console.log('Attribution pass error:', error);
    }
  }

  async hasActiveSubscription(): Promise<boolean> {
    try {
      return await ApphudSdk.hasActiveSubscription();
    } catch (error) {
      console.log('hasActiveSubscription error:', error);
      return false;
    }
  }

  async getPaywallProducts(): Promise<PaywallProduct[]> {
    try {
      const placements = await ApphudSdk.placements({});
      // Find placement with our paywall
      let paywall: any = null;
      for (const placement of placements) {
        if (placement.paywall?.identifier === Config.appHud.paywallId) {
          paywall = placement.paywall;
          break;
        }
      }

      if (!paywall) {
        console.log('Paywall not found:', Config.appHud.paywallId);
        return [];
      }

      const products = paywall.products || [];
      return products.map((p: any) => ({
        productId: p.productId,
        price: p.skProduct?.price || p.price || '—',
        currencyCode: p.skProduct?.priceLocale?.currencyCode || '',
        title: p.name || p.productId,
      }));
    } catch (error) {
      console.log('getPaywallProducts error:', error);
      return [];
    }
  }

  async purchase(productId: string): Promise<boolean> {
    try {
      const result = await ApphudSdk.purchase({productId});
      console.log('Purchase result:', result);
      return true;
    } catch (error) {
      console.error('Purchase error:', error);
      return false;
    }
  }

  async restore(): Promise<boolean> {
    try {
      const result = await ApphudSdk.restorePurchases();
      console.log('Restore result:', result);
      return await this.hasActiveSubscription();
    } catch (error) {
      console.error('Restore error:', error);
      return false;
    }
  }
}

export const subscriptionService = SubscriptionService.getInstance();
export default subscriptionService;
