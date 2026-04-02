import {Config} from '../config/keys';
import {requestATTIfNeeded, initAppsFlyer} from './attribution';
import subscriptionService from './subscription';
import adService from './ads';

export async function initializeSDKs(): Promise<void> {
  console.log('=== Initializing SDKs ===');

  // 1. AppMetrica
  try {
    console.log('[Bootstrap] 1/5 AppMetrica — loading module...');
    const appMetricaModule = require('@appmetrica/react-native-analytics');
    const AppMetrica = appMetricaModule?.default || appMetricaModule?.AppMetrica;
    if (AppMetrica?.activate) {
      AppMetrica.activate({
        apiKey: Config.appMetrica.apiKey,
        logs: __DEV__,
      });
      console.log('[Bootstrap] AppMetrica activated OK');
    } else {
      console.warn('[Bootstrap] AppMetrica — no activate() found, keys:', Object.keys(appMetricaModule));
    }
  } catch (error) {
    console.error('[Bootstrap] AppMetrica ERROR:', error);
  }

  // 2. ATT (iOS only)
  try {
    console.log('[Bootstrap] 2/5 ATT...');
    await requestATTIfNeeded();
    console.log('[Bootstrap] ATT done');
  } catch (error) {
    console.error('[Bootstrap] ATT ERROR:', error);
  }

  // 3. AppsFlyer
  try {
    console.log('[Bootstrap] 3/5 AppsFlyer...');
    await initAppsFlyer();
    console.log('[Bootstrap] AppsFlyer done');
  } catch (error) {
    console.error('[Bootstrap] AppsFlyer ERROR:', error);
  }

  // 4. AppHud
  try {
    console.log('[Bootstrap] 4/5 AppHud...');
    await subscriptionService.initialize();
    console.log('[Bootstrap] AppHud done');
  } catch (error) {
    console.error('[Bootstrap] AppHud ERROR:', error);
  }

  // 5. AdMob
  try {
    console.log('[Bootstrap] 5/5 AdMob...');
    await adService.initialize();
    console.log('[Bootstrap] AdMob done');
  } catch (error) {
    console.error('[Bootstrap] AdMob ERROR:', error);
  }

  console.log('=== All SDKs initialized ===');
}
