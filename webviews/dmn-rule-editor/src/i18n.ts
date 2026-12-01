import { getVscodeLanguage } from '@axonivy/vscode-webview-common';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import deTranslation from './translation/dmn-rule-editor/de.json';
import enTranslation from './translation/dmn-rule-editor/en.json';
import jaTranslation from './translation/dmn-rule-editor/ja.json';

export const initTranslation = () => {
  if (i18n.isInitializing || i18n.isInitialized) return;
  i18n.use(initReactI18next).init({
    debug: false,
    lng: getVscodeLanguage(),
    supportedLngs: ['de', 'en', 'ja'],
    fallbackLng: 'en',
    ns: ['dmn-rule-editor'],
    defaultNS: 'dmn-rule-editor',
    resources: {
      de: { 'dmn-rule-editor': deTranslation },
      en: { 'dmn-rule-editor': enTranslation },
      ja: { 'dmn-rule-editor': jaTranslation }
    }
  });
};
