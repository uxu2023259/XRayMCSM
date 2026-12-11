import type { PanelStatus } from "@/types";
import type { LoginUserInfo } from "@/types/user";
import { createGlobalState } from "@vueuse/core";
import _ from "lodash";
import { computed, reactive, ref } from "vue";

interface AppStateInfo extends PanelStatus {
  userInfo: LoginUserInfo | null;
}

export const useAppStateStore = createGlobalState(() => {
  const state: AppStateInfo = reactive<AppStateInfo>({
    userInfo: null,
    isInstall: true,
    language: "zh_cn",
    settings: {
      panelId: "",
      canFileManager: false,
      allowUsePreset: false,
      businessMode: false,
      businessId: "",
      allowChangeCmd: false,
      defaultInstanceGroup: "未分组"
    }
  });

  const generatedApiKey = ref<string | undefined>();

  const cloneState = (): AppStateInfo => {
    const tmp = _.cloneDeep(state);
    return reactive(tmp);
  };

  const isAdmin = computed(() => state.userInfo?.permission === 10);
  const isLogged = computed(() => Number(state.userInfo?.permission) > 0);

  const updateUserInfo = async (userInfo?: LoginUserInfo) => {
    const wasLogged = isLogged.value;
    try {
      if (userInfo) {
        state.userInfo = userInfo;
      } else {
        // Resolve endpoints after the store has initialized. The API transport reads this store.
        const { userInfoApi } = await import("@/services/apis");
        const info = await userInfoApi().execute();
        if (info.value) {
          state.userInfo = info.value;
        } else {
          throw new Error("Failed to get user information from server!");
        }
      }
    } catch (err: any) {
      console.error(err);
      throw new Error(err.message);
    }

    if (isLogged.value != wasLogged) {
      try {
        await updatePanelStatus();
      } catch (err) {
        console.error("Failed to refresh panel status after login:", err);
      }
    }
  };

  const updatePanelStatus = async () => {
    const { panelStatus } = await import("@/services/apis");
    const panelStatusRes = await panelStatus().execute();
    state.isInstall = panelStatusRes.value?.isInstall ?? true;
    if (panelStatusRes.value?.settings) {
      state.settings = { ...state.settings, ...panelStatusRes.value.settings };
    }
    state.language = "zh_cn";
  };

  return {
    cloneState,
    updateUserInfo,
    updatePanelStatus,
    isAdmin,
    isLogged,
    generatedApiKey,
    state
  };
});
