import appsFlyer from 'react-native-appsflyer';

let AppMetrica: any = null;

try {
  const mod = require('@appmetrica/react-native-analytics');
  AppMetrica = mod?.default || mod?.AppMetrica;
} catch {
  console.log('AppMetrica module not available');
}

export async function logEvent(
  name: string,
  params?: Record<string, any>,
): Promise<void> {
  try {
    appsFlyer.logEvent(name, params || {});
  } catch (error) {
    console.log('AppsFlyer logEvent error:', error);
  }

  try {
    if (AppMetrica?.reportEvent) {
      AppMetrica.reportEvent(name, params ? JSON.stringify(params) : undefined);
    }
  } catch (error) {
    console.log('AppMetrica reportEvent error:', error);
  }
}

// Predefined events
export const AnalyticsEvents = {
  PHOTO_EDIT_START: 'af_photo_edit_start',
  PHOTO_EDIT_COMPLETE: 'af_photo_edit_complete',
  PHOTO_SAVED: 'af_photo_saved',
  PAYWALL_VIEWED: 'af_paywall_viewed',
  SUBSCRIPTION_STARTED: 'af_subscription_started',
  BG_REMOVAL_USED: 'af_bg_removal_used',
  AD_WATCHED: 'af_ad_watched',
} as const;
