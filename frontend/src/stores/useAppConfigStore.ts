import { getCurrentLang, setLanguage } from "@/lang/i18n";
import { AppTheme } from "@/types/const";
import { createGlobalState } from "@vueuse/core";
import { theme as antTheme } from "ant-design-vue";
import type { ThemeConfig } from "ant-design-vue/es/config-provider/context";
import { computed, reactive, ref } from "vue";

export const useAppConfigStore = createGlobalState(() => {
  const theme: ThemeConfig = reactive({
    algorithm: antTheme.defaultAlgorithm,
    token: {
      colorBgBase: "#edf1f5",
      colorBgContainer: "#ffffff",
      colorBgElevated: "#f4f6f8",
      colorBorder: "#9eabb8",
      colorPrimary: "#174a78",
      colorSuccess: "#3f7248",
      colorWarning: "#8a6418",
      colorError: "#8b2d2d",
      colorText: "#1e2a35",
      colorTextSecondary: "#4e5b67",
      borderRadius: 0,
      borderRadiusLG: 0,
      borderRadiusSM: 0,
      controlHeight: 28,
      controlHeightLG: 32,
      controlHeightSM: 24,
      fontSize: 13,
      fontSizeLG: 14,
      fontSizeSM: 12,
      fontSizeXL: 18,
      boxShadow: "none",
      boxShadowSecondary: "none",
      motionDurationFast: "0.08s",
      motionDurationMid: "0.1s",
      motionDurationSlow: "0.12s"
    }
  });

  const currentTheme = ref(AppTheme.LIGHT);
  const isDarkTheme = computed(() => false);
  const hasBgImage = ref(false);
  // Navigation and colors are fixed by the product, independent of legacy config.
  const sidebarPosition = ref<"left" | "right">("right");
  const useSidebarLayout = computed(() => false);

  const initAppTheme = async () => {
    currentTheme.value = AppTheme.LIGHT;
    theme.algorithm = antTheme.defaultAlgorithm;
    document.body.classList.add("app-light-theme");
    document.body.classList.remove("app-dark-theme");
    document.body.style.backgroundImage = "";
    document.body.classList.remove("app-light-extend-theme", "app-dark-extend-theme");
    hasBgImage.value = false;
  };

  const setTheme = (_theme: AppTheme) => {
    void initAppTheme();
  };

  const changeLanguage = (_language: string) => setLanguage("zh_cn");
  const getCurrentLanguage = () => getCurrentLang();

  return {
    hasBgImage,
    sidebarPosition,
    useSidebarLayout,
    changeLanguage,
    getCurrentLanguage,
    isDarkTheme,
    initAppTheme,
    setTheme,
    currentTheme,
    themeConfig: theme
  };
});
