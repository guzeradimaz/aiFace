import {Platform} from 'react-native';
import appsFlyer from 'react-native-appsflyer';
import {Config} from '../config/keys';

let conversionData: Record<string, any> | null = null;
let appsFlyerUID: string | null = null;

export function getConversionData() {
  return conversionData;
}

export function getAppsFlyerUID() {
  return appsFlyerUID;
}

export async function initAppsFlyer(): Promise<void> {
  return new Promise((resolve, reject) => {
    const onInstallConversionDataCanceller = appsFlyer.onInstallConversionData(
      res => {
        console.log('AppsFlyer conversion data:', JSON.stringify(res));
        if (res?.data) {
          conversionData = res.data;
        }
      },
    );

    appsFlyer.initSdk(
      {
        devKey: Config.appsFlyer.devKey,
        isDebug: __DEV__,
        appId: Config.appsFlyer.appleAppId,
        onInstallConversionDataListener: true,
        onDeepLinkListener: false,
        timeToWaitForATTUserAuthorization: Platform.OS === 'ios' ? 10 : 0,
      },
      result => {
        console.log('AppsFlyer init success:', result);
        appsFlyer.getAppsFlyerUID((err, uid) => {
          if (!err && uid) {
            appsFlyerUID = uid;
            console.log('AppsFlyer UID:', uid);
          }
          resolve();
        });
      },
      error => {
        console.error('AppsFlyer init error:', error);
        resolve(); // Don't block app startup
      },
    );
  });
}

export async function requestATTIfNeeded(): Promise<void> {
  if (Platform.OS !== 'ios') return;

  try {
    const {
      requestTrackingPermission,
    } = require('react-native-tracking-transparency');
    const status = await requestTrackingPermission();
    console.log('ATT status:', status);
  } catch (error) {
    console.log('ATT not available:', error);
  }
}
