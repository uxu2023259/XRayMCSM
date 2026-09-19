/* eslint-disable no-unused-vars */
import logo from "@/assets/logo-xraymc.svg";
import { getCurrentLang, setLanguage } from "@/lang/i18n";
import { AppTheme, THEME_KEY } from "@/types/const";
import { createGlobalState, useBreakpoints, useLocalStorage } from "@vueuse/core";
import { theme as antTheme } from "ant-design-vue";
import type { ThemeConfig } from "ant-design-vue/es/config-provider/context";
import { computed, onMounted, reactive, ref } from "vue";
import { useLayoutConfigStore } from "./useLayoutConfig";

export const useAppConfigStore = createGlobalState(() => {
  const { getSettingsConfig } = useLayoutConfigStore();

  const theme: ThemeConfig = reactive({
    algorithm: antTheme.darkAlgorithm,
    token: {
      colorBgBase: "#07090d",
      colorBgContainer: "#11141c",
      colorBgElevated: "#171b24",
      colorBorder: "rgba(255, 255, 255, 0.1)",
      colorPrimary: "#7aa2ff",
      colorSuccess: "#5dd6a1",
      colorWarning: "#e7b86a",
      colorError: "#f27f88",
      colorText: "#eef1f7",
      colorTextSecondary: "#a3adbd",
      borderRadius: 14,
      borderRadiusLG: 20,
      borderRadiusSM: 10,
      controlHeight: 40,
      controlHeightLG: 46,
      controlHeightSM: 32,
      fontSize: 14,
      fontSizeLG: 15,
      fontSizeSM: 12,
      fontSizeXL: 19,
      boxShadow: "0 18px 55px rgba(0, 0, 0, 0.28)",
      boxShadowSecondary: "0 12px 32px rgba(0, 0, 0, 0.22)",
      motionDurationFast: "0.16s",
      motionDurationMid: "0.24s",
      motionDurationSlow: "0.36s"
    }
  });
  const appConfig = reactive({
    logoImage: logo as string
  });

  const logoImage = computed(() => appConfig.logoImage);

  const currentTheme = useLocalStorage<AppTheme>(THEME_KEY, AppTheme.DARK);

  const isDarkTheme = computed(() => true);

  const hasBgImage = ref(false);

  /** Main app nav layout: "left" = sidebar, "right" = top header only. Filled by initAppTheme(). */
  const sidebarPosition = ref<"left" | "right">("left");

  /** Whether to show the left sidebar; when false, only top header (AppHeader) is used. */
  const breakpoints = useBreakpoints({ sidebar: 1400 });
  const isWideEnoughForSidebar = breakpoints.greaterOrEqual("sidebar");
  const useSidebarLayout = computed(
    () => sidebarPosition.value === "left" && isWideEnoughForSidebar.value
  );

  const setBackgroundImage = (url: string) => {
    const body = document.querySelector("body");
    if (body) {
      body.style.backgroundSize = "cover";
      body.style.backgroundPosition = "center";
      body.style.backgroundRepeat = "no-repeat";
      if (isDarkTheme.value) {
        body.style.backgroundImage = `linear-gradient(135deg, rgba(0,0,0,0.65), rgba(0,0,0,0.65) 100%), url(${url})`;
        body.classList.remove("app-light-extend-theme");
        body.classList.add("app-dark-extend-theme");
      } else {
        body.style.backgroundImage = `linear-gradient(135deg, rgba(220,220,220,0.3), rgba(53,53,53,0.3) 100%), url(${url})`;
        body.classList.remove("app-dark-extend-theme");
        body.classList.add("app-light-extend-theme");
      }

      hasBgImage.value = true;
    }
  };

  const setBlackTheme = () => {
    theme.algorithm = antTheme.darkAlgorithm;
    document.body.classList.add("app-dark-theme");
    document.body.classList.remove("app-light-theme");
  };

  const setLight = setBlackTheme;
  const setDark = setBlackTheme;

  const resetTheme = () => (currentTheme.value = AppTheme.DARK);

  const initAppTheme = async () => {
    currentTheme.value = AppTheme.DARK;
    if (
      isNaN(currentTheme.value) ||
      currentTheme.value < AppTheme.AUTO ||
      currentTheme.value > AppTheme.DARK
    ) {
      resetTheme();
    }
    const fn = {
      [AppTheme.AUTO]: () => setBlackTheme(),
      [AppTheme.LIGHT]: () => setLight(),
      [AppTheme.DARK]: () => setDark()
    };
    fn[currentTheme.value]?.();

    const frontendSettings = await getSettingsConfig();
    if (frontendSettings?.theme?.backgroundImage)
      setBackgroundImage(frontendSettings.theme.backgroundImage);
    const pos = frontendSettings?.theme?.sidebarPosition;
    sidebarPosition.value = pos === "left" || pos === "right" ? pos : "left";
  };

  const setTheme = (_t: AppTheme) => {
    currentTheme.value = AppTheme.DARK;
    initAppTheme();
  };

  const changeLanguage = (lang: string) => {
    setLanguage(lang);
  };

  const getCurrentLanguage = () => {
    return getCurrentLang() ?? "en_us";
  };

  const setLogoImage = (url: string) => {
    if (url) {
      appConfig.logoImage = url;
    }
  };

  onMounted(async () => {
    try {
      const settingsConfig = await getSettingsConfig();
      if (settingsConfig?.theme?.logoImage) {
        setLogoImage(settingsConfig.theme.logoImage);
      }
    } catch (error) {
      console.error("Failed to load settings config:", error);
    }
  });

  return {
    appConfig,
    logoImage,
    hasBgImage,
    sidebarPosition,
    useSidebarLayout,
    setLogoImage,
    changeLanguage,
    getCurrentLanguage,
    isDarkTheme,
    initAppTheme,
    setTheme,
    setBackgroundImage,
    currentTheme,
    themeConfig: theme
  };
});
