import { getAllLayoutConfig } from "@/config/originLayoutConfig";
import type { LayoutWithRouter } from "@/types";
import { createGlobalState } from "@vueuse/core";
import { ref } from "vue";

export const useLayoutConfigStore = createGlobalState(() => {
  const globalLayoutConfig = ref<LayoutWithRouter[]>(getAllLayoutConfig());

  const getPageLayoutConfig = (pageName: string) =>
    globalLayoutConfig.value.find((item) => item.page === pageName)?.items ?? [];

  return { getPageLayoutConfig };
});
