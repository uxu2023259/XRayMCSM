<script setup lang="ts">
import { getProPanelUrl } from "@/components/IframeBox/config";
import IframeBox from "@/components/IframeBox/index.vue";
import LeftMenusPanel from "@/components/LeftMenusPanel.vue";
import RecycleBinSettings from "./settings/RecycleBinSettings.vue";
import Loading from "@/components/Loading.vue";
import { useScreen } from "@/hooks/useScreen";
import { useUploadFileDialog } from "@/components/fc";
import { router } from "@/config/router";
import { SUPPORTED_LANGS, isCN, t } from "@/lang/i18n";
import { setSettingInfo, settingInfo } from "@/services/apis";
import { useAppConfigStore } from "@/stores/useAppConfigStore";
import { useLayoutConfigStore } from "@/stores/useLayoutConfig";
import { useLayoutContainerStore } from "@/stores/useLayoutContainerStore";
import { arrayFilter } from "@/tools/array";
import { reportErrorMsg } from "@/tools/validator";
import type { LayoutCard, Settings } from "@/types";
import { Modal, message, notification } from "ant-design-vue";
import { onMounted, onUnmounted, ref } from "vue";

defineProps<{
  card: LayoutCard;
}>();

const { execute, isReady } = settingInfo();
const { isPhone } = useScreen();
const { execute: submitExecute, isLoading: submitIsLoading } = setSettingInfo();
const { getSettingsConfig, setSettingsConfig } = useLayoutConfigStore();
const { setLogoImage, setBackgroundImage } = useAppConfigStore();
const { changeDesignMode, containerState } = useLayoutContainerStore();

interface MySettings extends Settings {
  pageTitle?: string;
  logoUrl?: string;
  bgUrl?: string;
  proLicenseKey?: string;
}

/** Main app navigation layout: "left" = sidebar, "right" = top header only. Synced from theme config. */
const sidebarPositionOptions = [
  { label: t("TXT_CODE_SETTINGS_LAYOUT_SIDEBAR_POSITION_LEFT"), value: "left" as const },
  { label: t("TXT_CODE_SETTINGS_LAYOUT_SIDEBAR_POSITION_RIGHT"), value: "right" as const }
];

const formData = ref<MySettings>();


/** Current sidebar position choice; persisted in layout config theme. */
const sidebarPosition = ref<"left" | "right">("left");

const submit = async (needReload: boolean = true) => {
  if (formData.value) {
    try {
      await submitExecute({
        data: {
          ...formData.value
        }
      });
      message.success(t("TXT_CODE_a7907771"));
      if (needReload) setTimeout(() => window.location.reload(), 600);
    } catch (error: any) {
      reportErrorMsg(error);
    }
  }
};

const menus = arrayFilter([
  {
    title: t("TXT_CODE_cdd555be"),
    key: "baseInfo"
  },
  {
    title: "回收站",
    key: "recycleBin"
  },
  {
    title: t("TXT_CODE_SINGLE_NODE_SETTINGS"),
    key: "node"
  },
  {
    title: t("TXT_CODE_1c18acc0"),
    key: "ui"
  },
  {
    title: t("TXT_CODE_9c3ca8f"),
    key: "security"
  },  {
    title: t("TXT_CODE_46cb40d5"),
    key: "sponsor",
    condition: () => !isCN(),
    click: () => {
      let url = "https://www.patreon.com/mcsmanager";
      if (isCN()) url = "https://afdian.com/a/mcsmanager";
      window.open(url, "_blank");
    }
  },
  {
    title: t("TXT_CODE_3b4b656d"),
    key: "about"
  }
]);

const allLanguages = SUPPORTED_LANGS;

const allYesNo = [
  {
    label: t("TXT_CODE_52c8a730"),
    value: true
  },
  {
    label: t("TXT_CODE_718c9310"),
    value: false
  }
];

const totpDriftOptions = ref([
  {
    label: t("TXT_CODE_718c9310"),
    value: 0
  },
  {
    label: "30 s",
    value: 1
  },
  {
    label: "60 s",
    value: 2
  }
]);

const handleSavePageTitle = async () => {
  Modal.confirm({
    title: t("TXT_CODE_3d811e3e"),
    content: t("TXT_CODE_cf95364f"),
    async onOk() {
      const cfg = await getSettingsConfig();
      if (!cfg?.theme) {
        return reportErrorMsg(t("TXT_CODE_c7cb38fd"));
      }
      const newTitle = formData.value?.pageTitle?.trim() || t("TXT_CODE_47ae8ee6");
      cfg.theme.pageTitle = newTitle;
      await setSettingsConfig(cfg);

      message.success(t("TXT_CODE_a7907771"));
    }
  });
};

const uploadLogo = async () => {
  const body = document.querySelector("body");
  if (formData.value && body) {
    const url = await useUploadFileDialog();
    if (url) {
      formData.value.logoUrl = url;
      setLogoImage(url);
    }
  }
};

const handleSaveLogoUrl = async (url?: string) => {
  Modal.confirm({
    title: t("TXT_CODE_dc053043"),
    content: t("TXT_CODE_cf95364f"),
    async onOk() {
      const cfg = await getSettingsConfig();
      if (!cfg?.theme) {
        return reportErrorMsg(t("TXT_CODE_b89780e2"));
      }
      cfg.theme.logoImage = url ?? formData.value?.logoUrl ?? "";
      await setSettingsConfig(cfg);
    }
  });
};

const uploadBackground = async () => {
  const body = document.querySelector("body");
  if (formData.value && body) {
    const url = await useUploadFileDialog();
    if (url) {
      formData.value.bgUrl = url;
      setBackgroundImage(url);
    }
  }
};

const handleSaveBgUrl = async (url?: string) => {
  Modal.confirm({
    title: t("TXT_CODE_c0606ef4"),
    content: t("TXT_CODE_cf95364f"),
    async onOk() {
      const cfg = await getSettingsConfig();
      if (!cfg?.theme) {
        return reportErrorMsg(t("TXT_CODE_b89780e2"));
      }
      cfg.theme.backgroundImage = url ?? formData.value?.bgUrl ?? "";
      await setSettingsConfig(cfg);
    }
  });
};

const openNodeSettings = () => {
  router.push({
    path: "/node"
  });
};

/** Persist sidebar position to layout config; reloads the app so initAppTheme picks it up. */
const handleSaveSidebarPosition = async () => {
  const cfg = await getSettingsConfig();
  if (!cfg) {
    return reportErrorMsg(t("TXT_CODE_b89780e2"));
  }
  if (!cfg.theme) {
    cfg.theme = { pageTitle: "", logoImage: "", backgroundImage: "" };
  }
  cfg.theme.sidebarPosition = sidebarPosition.value;
  await setSettingsConfig(cfg);
  message.success(t("TXT_CODE_a7907771"));
};

const startDesignUI = async () => {
  changeDesignMode(true);
  notification.warning({
    placement: "bottom",
    type: "warning",
    message: t("TXT_CODE_7b1adf35"),
    description: t("TXT_CODE_6b6f1d3")
  });
};


const leftMenusPanelRef = ref<InstanceType<typeof LeftMenusPanel>>();


onMounted(async () => {
  const res = await execute();
  const cfg = await getSettingsConfig();
  formData.value = res.value!;
  if (!formData.value.defaultInstanceGroup) {
    formData.value.defaultInstanceGroup = t("TXT_CODE_INSTANCE_GROUP_UNGROUPED");
  }
  if (cfg?.theme?.logoImage) {
    formData.value.logoUrl = cfg.theme.logoImage;
  }
  if (cfg?.theme?.backgroundImage) {
    formData.value.bgUrl = cfg.theme.backgroundImage;
  }
  if (cfg?.theme?.pageTitle) {
    formData.value.pageTitle = cfg.theme.pageTitle;
  } else {
    formData.value.pageTitle = t("TXT_CODE_47ae8ee6");
  }
  if (cfg?.theme?.sidebarPosition === "left" || cfg?.theme?.sidebarPosition === "right") {
    sidebarPosition.value = cfg.theme.sidebarPosition;
  }
  setTimeout(() => {
    if (router.currentRoute.value.query.tab === "pro") {
      leftMenusPanelRef.value?.setActiveKey("pro");
    }
  }, 100);
});

onUnmounted(() => {
  const route = router.currentRoute.value;
  router.replace({
    query: {
      ...route.query,
      tab: undefined
    }
  });
});
</script>

<template>
  <div>
    <CardPanel v-if="isReady && formData" class="CardWrapper" style="height: 100%" :padding="false">
      <template #body>
        <LeftMenusPanel ref="leftMenusPanelRef" :menus="menus">
          <template #recycleBin>
            <div class="content-box">
              <RecycleBinSettings />
            </div>
          </template>
          <template #baseInfo>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ t("TXT_CODE_5206cf41") }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_a1a59b08") }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_2abeb185") }}
                        <br />
                        {{ t("TXT_CODE_d648ff91") }}
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-select v-model:value="formData.language" style="max-width: 320px">
                      <a-select-option
                        v-for="item in allLanguages"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_INSTANCE_GROUP_DEFAULT") }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_INSTANCE_GROUP_DEFAULT_DESC") }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.defaultInstanceGroup"
                      style="max-width: 320px"
                      :placeholder="t('TXT_CODE_INSTANCE_GROUP_UNGROUPED')"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_7f0017d2") }}</a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_233624ad") }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.httpPort"
                      style="max-width: 320px"
                      :placeholder="t('TXT_CODE_4ea93630')"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_514e064a") }}</a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_328191e") }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.httpIp"
                      style="max-width: 320px"
                      :placeholder="t('TXT_CODE_4ea93630')"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">Panel ID</a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_e2976753") }}
                      <br />
                      <span v-if="formData.panelId">
                        {{ t("TXT_CODE_e56cced3") }}
                      </span>
                      <span v-else>
                        {{ t("TXT_CODE_699b4b66") }}
                      </span>
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.panelId"
                      :placeholder="t('TXT_CODE_4ea93630')"
                    />
                  </a-form-item>

                  <div class="button">
                    <a-button type="primary" :loading="submitIsLoading" @click="submit()">
                      {{ t("TXT_CODE_abfe9512") }}
                    </a-button>
                  </div>
                </a-form>
              </div>
            </div>
          </template>

          <template #node>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ t("TXT_CODE_SINGLE_NODE_SETTINGS") }}
              </a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  {{ t("TXT_CODE_SINGLE_NODE_SETTINGS_DESC") }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-button type="primary" @click="openNodeSettings">
                {{ t("TXT_CODE_SINGLE_NODE_OPEN") }}
              </a-button>
            </div>
          </template>

          <template #ui>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ t("TXT_CODE_1c18acc0") }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_SETTINGS_LAYOUT_SIDEBAR_POSITION_TITLE") }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_SETTINGS_LAYOUT_SIDEBAR_POSITION_DESCRIPTION") }}
                    </a-typography-paragraph>
                    <a-select v-model:value="sidebarPosition" style="max-width: 320px">
                      <a-select-option
                        v-for="opt in sidebarPositionOptions"
                        :key="opt.value"
                        :value="opt.value"
                      >
                        {{ opt.label }}
                      </a-select-option>
                    </a-select>
                    <a-button
                      type="primary"
                      class="ml-6 mt-2"
                      :loading="submitIsLoading"
                      @click="handleSaveSidebarPosition"
                    >
                      {{ t("TXT_CODE_abfe9512") }}
                    </a-button>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_395f147d") }}</a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_b305236a") }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.pageTitle"
                      :placeholder="t('TXT_CODE_4ea93630')"
                    />
                  </a-form-item>

                  <div class="button mb-24">
                    <a-button
                      type="primary"
                      :loading="submitIsLoading"
                      @click="handleSavePageTitle()"
                    >
                      {{ t("TXT_CODE_abfe9512") }}
                    </a-button>
                  </div>

                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_ebd2a6a1") }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        <div>
                          {{ t("TXT_CODE_ba717ff3") }}
                        </div>
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-button
                      v-if="!containerState.isDesignMode"
                      type="default"
                      :loading="submitIsLoading"
                      @click="startDesignUI()"
                    >
                      {{ t("TXT_CODE_bc46c15b") }}
                    </a-button>
                    <p v-if="containerState.isDesignMode">
                      {{ t("TXT_CODE_3b24a247") }}
                    </p>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_b5b33dd4") }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_c26e5fb7") }}
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-textarea
                      v-model:value="formData.loginInfo"
                      :rows="4"
                      :placeholder="t('TXT_CODE_4ea93630')"
                    />
                  </a-form-item>

                  <div class="button mb-24">
                    <a-button type="primary" :loading="submitIsLoading" @click="submit()">
                      {{ t("TXT_CODE_abfe9512") }}
                    </a-button>
                  </div>

                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_47b5a2f7") }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        <div>
                          {{ t("TXT_CODE_cf95364f") }}
                        </div>
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-typography-paragraph>
                      <div class="flex">
                        <a-input
                          v-model:value="formData.logoUrl"
                          style="max-width: 320px"
                          :placeholder="t('TXT_CODE_4ea93630')"
                        />
                        <a-button class="ml-6" @click="() => uploadLogo()">
                          {{ t("TXT_CODE_ae09d79d") }}
                        </a-button>
                      </div>
                    </a-typography-paragraph>
                    <a-button type="primary" class="mr-6" @click="handleSaveLogoUrl()">
                      {{ t("TXT_CODE_abfe9512") }}
                    </a-button>
                    <a-button danger @click="handleSaveLogoUrl('')">
                      {{ t("TXT_CODE_50d471b2") }}
                    </a-button>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">{{ t("TXT_CODE_8ae0dc90") }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        <div>
                          {{ t("TXT_CODE_434786c9") }}
                        </div>
                        <div>
                          {{ t("TXT_CODE_cf95364f") }}
                        </div>
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-typography-paragraph>
                      <div class="flex">
                        <a-input
                          v-model:value="formData.bgUrl"
                          style="max-width: 320px"
                          :placeholder="t('TXT_CODE_4ea93630')"
                        />
                        <a-button class="ml-6" @click="() => uploadBackground()">
                          {{ t("TXT_CODE_ae09d79d") }}
                        </a-button>
                      </div>
                    </a-typography-paragraph>
                    <a-button type="primary" class="mr-6" @click="handleSaveBgUrl()">
                      {{ t("TXT_CODE_abfe9512") }}
                    </a-button>
                    <a-button danger @click="handleSaveBgUrl('')">
                      {{ t("TXT_CODE_50d471b2") }}
                    </a-button>
                  </a-form-item>
                </a-form>
              </div>
            </div>
          </template>

          <template #security>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ t("TXT_CODE_9c3ca8f") }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
                  <a-typography-title :level="5">
                    {{ t("TXT_CODE_ef0ce2e") }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-typography-text type="secondary">
                      {{ t("TXT_CODE_fcde7b2e") }}
                      <br />
                      {{ t("TXT_CODE_af19b7b5") }}
                    </a-typography-text>
                  </a-typography-paragraph>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_a583cae4") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_bfbdf579") }}
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-select
                      v-model:value.prop="(formData as any).allowChangeCmd"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in allYesNo"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_adab942e") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_ceb783a9") }}
                        <br />
                        {{ t("TXT_CODE_e5b7522d") }}
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-select
                      v-model:value.prop="(formData as any).canFileManager"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in allYesNo"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_3c93920b") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_bc2e52a0") }}
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-select
                      v-model:value.prop="(formData as any).allowUsePreset"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in allYesNo"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_405cd346") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_6655c905") }}
                      </a-typography-text>
                    </a-typography-paragraph>

                    <a-select
                      v-model:value.prop="(formData as any).crossDomain"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in allYesNo"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_gzip_compress") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_gzip_compress_desc") }}
                      </a-typography-text>
                    </a-typography-paragraph>

                    <a-select
                      v-model:value.prop="(formData as any).gzip"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in allYesNo"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_f0789d81") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_2b85af6d") }}
                      </a-typography-text>
                    </a-typography-paragraph>

                    <a-select
                      v-model:value.prop="(formData as any).reverseProxyMode"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in allYesNo"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item v-show="(formData as any).reverseProxyMode">
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_66aeac82") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_fd8bc51f") }}
                      </a-typography-text>
                    </a-typography-paragraph>

                    <a-input
                      v-model:value="(formData as any).reverseProxyHeader"
                      style="max-width: 320px"
                      :placeholder="t('TXT_CODE_4ea93630')"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_1d67c9c6") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_745fc959") }}
                      </a-typography-text>
                    </a-typography-paragraph>

                    <a-select
                      v-model:value.prop="(formData as any).loginCheckIp"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in allYesNo"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_b026be33") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_a77b1a21") }}
                      </a-typography-text>
                    </a-typography-paragraph>

                    <a-select
                      v-model:value="formData.totpDriftToleranceSteps"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in totpDriftOptions"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

                  <div class="button">
                    <a-button type="primary" :loading="submitIsLoading" @click="submit(false)">
                      {{ t("TXT_CODE_abfe9512") }}
                    </a-button>
                  </div>
                </a-form>
              </div>
            </div>
          </template>


          <template #pro>
            <IframeBox :src="getProPanelUrl('/status')" :height="card.height" />
          </template>

          <template #redeem>
            <IframeBox :src="getProPanelUrl('/')" :height="card.height" />
          </template>

          <template #about>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-paragraph class="about-text">
                {{ t("TXT_CODE_XRAYMC_ABOUT_TEXT") }}
              </a-typography-paragraph>
            </div>
          </template>

          <template #sponsor>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ t("TXT_CODE_46cb40d5") }}
              </a-typography-title>
              <a-typography-paragraph>
                <p>
                  {{ $t("TXT_CODE_d0c670df") }}
                </p>
              </a-typography-paragraph>
            </div>
          </template>
        </LeftMenusPanel>
      </template>
    </CardPanel>
    <div v-if="!isReady" class="loading flex-center w-100 h-100">
      <Loading></Loading>
    </div>
  </div>
</template>

<style lang="scss" scoped>
div {
  position: relative;
  .loading {
    position: absolute;
    top: 0;
    left: 0;
  }
}

.content-box {
  padding: 10px 12px;
  overflow-y: auto;

  :deep(.ant-form-item) {
    padding-bottom: 10px;
    margin-bottom: 10px;
    border-bottom: 1px solid var(--card-border-color);
  }

  :deep(.ant-form-item:last-child) {
    border-bottom: 0;
  }
}

@media (max-width: 992px) {
  .content-box {
    overflow: visible;
  }
}

.about-text {
  white-space: pre-line;
  color: var(--color-gray-8);
  font-size: 15px;
  line-height: 1.8;
}
</style>
