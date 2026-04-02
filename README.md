# AI Face & Body Editor

React Native приложение (Android + iOS) для AI-обработки фотографий лица и тела. Kie.ai API для AI-генерации, Freepik API для удаления фона.

## Возможности

- **AI-редактирование фото** — загрузка фото + обработка по текстовому промпту через Kie.ai
- **10 готовых пресетов** — Smooth Skin, Enhance Eyes, Makeup, Slim Face, White Teeth, Anti-Age, Blonde/Red Hair, Glamour, Sun Tan
- **Кастомные промпты** — свободный текстовый ввод для AI
- **Удаление фона** — Freepik API (Remove Background), Pro-фича
- **3 способа загрузки** — галерея, камера, файловый менеджер
- **Галерея результатов** — локальное хранение с before/after сравнением
- **Подписки** — AppHud (weekly/monthly), Paywall экран, Free vs Pro
- **Реклама** — AdMob (Banner, Interstitial, Rewarded, Rewarded Interstitial, App Open)
- **Аналитика** — AppsFlyer + AppMetrica, трекинг событий
- **Локализация** — EN + RU (i18next + react-native-localize)
- **Адаптивная вёрстка** — поддержка разных экранов, планшетов, ориентаций
- **ATT** — iOS App Tracking Transparency подготовлен

## Free vs Pro

| Фича | Free | Pro |
|------|------|-----|
| Базовые пресеты (Smooth Skin, White Teeth, Enhance Eyes) | ✅ | ✅ |
| Премиум пресеты (Glamour, Anti-Age, Slim Face и др.) | 🔒 | ✅ |
| AI-правок в день | 3 | ∞ |
| Удаление фона (Freepik) | 🔒 | ✅ |
| Реклама | Да | Нет |

## Стек

- **React Native 0.84** — Android + iOS
- **Kie.ai API** — AI image-to-image (модель `google/nano-banana-edit`)
- **Freepik API** — удаление фона
- **AppHud** — подписки, paywall, attribution
- **AdMob** — рекламные форматы (test IDs)
- **AppsFlyer** — трекинг установок, события, ATT
- **AppMetrica** — аналитика
- **AsyncStorage** — локальное хранение
- **React Navigation** — Stack + Bottom Tabs
- **i18next** — локализация

## Архитектура

```
src/
├── api/
│   ├── KieAIService.ts          # Kie.ai: upload, createTask, polling
│   └── FreepikService.ts        # Freepik: remove background
├── config/
│   └── keys.ts                  # Все API ключи и SDK конфигурация
├── services/
│   ├── bootstrap.ts             # Инициализация всех SDK
│   ├── analytics.ts             # Фасад: AppsFlyer + AppMetrica
│   ├── attribution.ts           # AppsFlyer init, ATT, conversion data
│   ├── ads.ts                   # AdMob: banner, interstitial, rewarded, app open
│   └── subscription.ts          # AppHud: paywall, purchase, restore
├── screens/
│   ├── EditorScreen.tsx          # Главный экран: фото + AI-редактирование
│   ├── GalleryScreen.tsx         # Галерея сохранённых результатов
│   └── PaywallScreen.tsx         # Экран подписки
├── components/
│   ├── BannerAdView.tsx          # Баннер (скрывается для Pro)
│   ├── NativeAdView.tsx          # Native Ad
│   └── ProBadge.tsx              # Кнопка PRO
├── context/
│   └── SubscriptionContext.tsx   # isPro, purchase, restore
├── hooks/
│   ├── useAds.ts                 # Хук для рекламы
│   └── useLayout.ts              # Адаптивность: columns, isTablet
├── navigation/
│   └── RootNavigator.tsx         # Stack + Tabs + Paywall modal
├── storage/
│   ├── PhotoStorage.ts           # AsyncStorage: сохранённые фото
│   └── UsageTracker.ts           # Счётчик бесплатных правок/день
└── i18n/
    ├── index.ts                  # i18next init
    └── locales/
        ├── en.json               # English
        └── ru.json               # Русский
```

## Запуск

```bash
npm install

# Android
npx react-native run-android

# iOS
cd ios && pod install && cd ..
npx react-native run-ios
```

## SDK Ключи

| SDK | Ключ |
|-----|------|
| AppsFlyer | Dev Key в `src/config/keys.ts` |
| AppMetrica | API Key в `src/config/keys.ts` |
| AdMob | Test IDs (ca-app-pub-3940256099942544) |
| AppHud | API Key в `src/config/keys.ts` |
| Freepik | API Key в `src/config/keys.ts` |
| Kie.ai | API Key в `src/api/KieAIService.ts` |
