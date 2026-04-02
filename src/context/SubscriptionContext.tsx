import React, {createContext, useContext, useState, useEffect, useCallback, ReactNode} from 'react';
import subscriptionService, {PaywallProduct} from '../services/subscription';

interface SubscriptionState {
  isPro: boolean;
  products: PaywallProduct[];
  loading: boolean;
  purchase: (productId: string) => Promise<boolean>;
  restore: () => Promise<boolean>;
  refresh: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionState>({
  isPro: false,
  products: [],
  loading: true,
  purchase: async () => false,
  restore: async () => false,
  refresh: async () => {},
});

export function SubscriptionProvider({children}: {children: ReactNode}) {
  const [isPro, setIsPro] = useState(false);
  const [products, setProducts] = useState<PaywallProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const active = await subscriptionService.hasActiveSubscription();
      setIsPro(active);
      if (!active) {
        const prods = await subscriptionService.getPaywallProducts();
        setProducts(prods);
      }
    } catch (error) {
      console.log('Subscription refresh error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const purchase = useCallback(async (productId: string) => {
    const success = await subscriptionService.purchase(productId);
    if (success) {
      setIsPro(true);
    }
    return success;
  }, []);

  const restorePurchases = useCallback(async () => {
    const active = await subscriptionService.restore();
    setIsPro(active);
    return active;
  }, []);

  return (
    <SubscriptionContext.Provider
      value={{isPro, products, loading, purchase, restore: restorePurchases, refresh}}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  return useContext(SubscriptionContext);
}

export default SubscriptionContext;
