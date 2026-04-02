export const Config = {
  appsFlyer: {
    devKey: 'GAgckFyN4yETigBtP4qtRG',
    appleAppId: '6749377146',
  },
  appMetrica: {
    apiKey: 'a77cab8e-58b0-44dc-8791-4fcc75e540c9',
  },
  appHud: {
    apiKey: 'app_Z44sHCCXqhP5FCBDa8SxKBLB7VLpga',
    paywallId: 'main_paywall',
    products: {
      weekly: 'sonicforge_weekly',
      monthly: 'sonicforge_monthly',
    },
  },
  adMob: {
    appId: 'ca-app-pub-3940256099942544~3347511713',
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    rewardedInterstitial: 'ca-app-pub-3940256099942544/5354046379',
    appOpen: 'ca-app-pub-3940256099942544/9257395921',
    native: 'ca-app-pub-3940256099942544/2247696110',
  },
  freepik: {
    apiKey: 'FPSXab123d30b5ec1bf4df56b2c181809f5b',
    baseUrl: 'https://api.freepik.com/v1',
  },
  kieAi: {
    apiKey: '00d76d0a98041a0879a480ae380ad06a',
    baseUrl: 'https://api.kie.ai/api/v1',
    uploadUrl: 'https://kieai.redpandaai.co/api/file-base64-upload',
  },
} as const;
