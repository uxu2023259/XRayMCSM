import { createGlobalState } from "@vueuse/core";
import { reactive } from "vue";

export const useLayoutContainerStore = createGlobalState(() => {
  const containerState = reactive({
    showPhoneMenu: false
  });

  return { containerState };
});
