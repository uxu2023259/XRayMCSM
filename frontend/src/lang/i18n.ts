// The product UI is intentionally fixed to Simplified Chinese.

import zhCN from "../../../languages/zh_CN.json";
import { useAppStateStore } from "@/stores/useAppStateStore";
import { createI18n, type I18n } from "vue-i18n";

export const SUPPORTED_LANGS = [{ label: "简体中文", value: "zh_cn" }];
export const LANGUAGE_KEY = "LANGUAGE";

let i18n: I18n;

export function toStandardLang(_lang?: string) {
  return "zh_cn";
}

export async function initI18n(_lang?: string) {
  const { state } = useAppStateStore();
  state.language = "zh_cn";
  i18n = createI18n({
    allowComposition: true,
    locale: "zh_cn",
    fallbackLocale: "zh_cn",
    messages: { zh_cn: zhCN }
  });
}

export function getI18nInstance() {
  return i18n;
}

const getSupportLanguages = (): string[] => ["zh_cn"];
const searchSupportLanguage = (_lang: string) => "zh_cn";

const setLanguage = (_lang: string, reload = true) => {
  localStorage.setItem(LANGUAGE_KEY, "zh_cn");
  if (i18n?.global) i18n.global.locale = "zh_cn";
  if (reload) window.location.reload();
};

const getCurrentLang = (): string => "zh_cn";
const getInitLanguage = (): string => "zh_cn";
const isCN = () => true;
const isEN = () => false;

// Kept as a compatibility helper for callers which resolve missing message keys.
// Any fallback uses the sole supported Chinese locale.
// eslint-disable-next-line no-unused-vars
export type TranslateFn = (...args: any[]) => string;

const isEmptyTranslation = (value: unknown): boolean =>
  value === "" || value === null || value === undefined;

export function resolveWithEnglishFallback(translate: TranslateFn, args: any[]): string {
  const primary = translate(...args);
  if (!isEmptyTranslation(primary)) return primary;

  const [key, ...rest] = args;
  const chineseArgs: any[] = [key, "zh_cn"];
  for (const arg of rest) {
    if (arg !== null && typeof arg === "object") chineseArgs.push(arg);
  }

  const chinese = translate(...chineseArgs);
  return isEmptyTranslation(chinese) ? primary : chinese;
}

const $t = (...args: any[]): string => {
  if (!i18n?.global?.t) return "";
  return resolveWithEnglishFallback(
    (...innerArgs: any[]) => (i18n.global.t as Function)(...innerArgs),
    args
  );
};
const t = $t;

(window as any).setLang = setLanguage;

export {
  $t,
  getCurrentLang,
  getInitLanguage,
  getSupportLanguages,
  isCN,
  isEN,
  searchSupportLanguage,
  setLanguage,
  t
};
