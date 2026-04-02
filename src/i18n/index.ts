import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import * as RNLocalize from 'react-native-localize';
import en from './locales/en.json';
import ru from './locales/ru.json';

const languageDetector = {
  type: 'languageDetector' as const,
  async: false,
  detect: () => {
    const locales = RNLocalize.getLocales();
    return locales[0]?.languageCode ?? 'en';
  },
  init: () => {},
  cacheUserLanguage: () => {},
};

i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {translation: en},
      ru: {translation: ru},
    },
    fallbackLng: 'en',
    interpolation: {escapeValue: false},
  });

export default i18n;
