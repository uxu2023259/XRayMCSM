<script setup lang="ts">
import LeftMenusPanel from "@/components/LeftMenusPanel.vue";
import Loading from "@/components/Loading.vue";
import { useScreen } from "@/hooks/useScreen";
import RecycleBinSettings from "./settings/RecycleBinSettings.vue";
import { router } from "@/config/router";
import { getCurrentLang, isCN, t } from "@/lang/i18n";
import {
  getPanelUpgradeInfo,
  setSettingInfo,
  settingInfo,
  upgradePanel,
  type IUpgradeInfo
} from "@/services/apis";
import { arrayFilter } from "@/tools/array";
import { pickLocalizedNotes } from "@/tools/localizedNotes";
import { reportErrorMsg } from "@/tools/validator";
import type { LayoutCard, Settings } from "@/types";
import { Modal, message, notification } from "ant-design-vue";
import { computed, onMounted, onUnmounted, ref } from "vue";

defineProps<{
  card: LayoutCard;
}>();

const { execute, isReady } = settingInfo();
const { isPhone } = useScreen();
const { execute: submitExecute, isLoading: submitIsLoading } = setSettingInfo();

interface MySettings extends Settings {
  proLicenseKey?: string;
}

const formData = ref<MySettings>();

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
  { title: "回收站", key: "recycleBin" },
  {
    title: t("TXT_CODE_SINGLE_NODE_SETTINGS"),
    key: "node"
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

const apiKeyAccessOptions = [
  {
    label: t("TXT_CODE_52c8a730"),
    value: true
  },
  {
    label: t("TXT_CODE_675e5397"),
    value: "ONLY_ADMIN"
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

const openNodeSettings = () => {
  router.push({
    path: "/node"
  });
};

const leftMenusPanelRef = ref<InstanceType<typeof LeftMenusPanel>>();


// ---- Panel self-update (web) ----
const panelUpgradeInfo = ref<IUpgradeInfo>();
const panelUpgradeLoading = ref(false);

// Release notes are resolved for the panel's fixed Chinese locale.
const panelUpgradeNotes = computed(() =>
  pickLocalizedNotes(panelUpgradeInfo.value?.onlineNotes, getCurrentLang())
);

const refreshPanelUpgradeInfo = async () => {
  if (panelUpgradeLoading.value) return;
  panelUpgradeLoading.value = true;
  try {
    const { execute } = getPanelUpgradeInfo();
    panelUpgradeInfo.value = (await execute({})).value;
  } catch (error: any) {
    // silent: keep last known state
  } finally {
    panelUpgradeLoading.value = false;
  }
};

const onUpdateWeb = () => {
  Modal.confirm({
    title: t("TXT_CODE_AUTOUPDATE_WEB_BTN"),
    content: t("TXT_CODE_AUTOUPDATE_WEB_CONFIRM"),
    okText: t("TXT_CODE_AUTOUPDATE_BTN_OK"),
    cancelText: t("TXT_CODE_AUTOUPDATE_BTN_CANCEL"),
    onOk: async () => {
      try {
        const { execute } = upgradePanel();
        const res = await execute({});
        if (!res.value?.started) {
          message.info(res.value?.message || t("TXT_CODE_AUTOUPDATE_ALREADY_LATEST"));
          return;
        }
        // Update files are applied on disk; the panel is NOT restarted
        // automatically. Ask the operator to restart it manually.
        Modal.success({
          content: t("TXT_CODE_AUTOUPDATE_WEB_SUCCESS", { v: res.value.onlineVersion })
        });
      } catch (error: any) {
        reportErrorMsg(error?.message ? error.message : t("TXT_CODE_AUTOUPDATE_WEB_FAILED"));
      }
    }
  });
};

onMounted(async () => {
  const res = await execute();
  formData.value = res.value!;
  if (!formData.value.defaultInstanceGroup) {
    formData.value.defaultInstanceGroup = t("TXT_CODE_INSTANCE_GROUP_UNGROUPED");
  }
  setTimeout(() => {
    if (router.currentRoute.value.query.tab === "pro") {
      leftMenusPanelRef.value?.setActiveKey("pro");
    }
  }, 100);

  refreshPanelUpgradeInfo();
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
            <div class="content-box"><RecycleBinSettings /></div>
          </template>
          <template #baseInfo>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ t("TXT_CODE_5206cf41") }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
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
                    <a-typography-title :level="5">面板标识</a-typography-title>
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
                      {{ t("TXT_CODE_95192169") }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ t("TXT_CODE_820260c5") }}
                      </a-typography-text>
                    </a-typography-paragraph>
                    <a-select
                      v-model:value.prop="(formData as any).enableApiKey"
                      style="max-width: 320px"
                    >
                      <a-select-option
                        v-for="item in apiKeyAccessOptions"
                        :key="item.value"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>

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

                    <a-select v-model:value.prop="(formData as any).gzip" style="max-width: 320px">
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


          <template #autoUpdate>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ t("TXT_CODE_AUTOUPDATE_TAB_TITLE") }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_TITLE") }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_TITLE_DESC") }}
                    </a-typography-paragraph>
                    <div class="flex" style="gap: 12px; flex-wrap: wrap">
                      <template v-if="panelUpgradeInfo">
                        <a-typography-text strong>
                          v{{ panelUpgradeInfo.currentVersion }}
                        </a-typography-text>
                        <a-tag v-if="!panelUpgradeInfo.configured" color="default">
                          {{ t("TXT_CODE_AUTOUPDATE_WEB_NOT_CONFIGURED") }}
                        </a-tag>
                        <template v-else>
                          <a-tag v-if="panelUpgradeInfo.updateAvailable" color="processing">
                            {{
                              t("TXT_CODE_AUTOUPDATE_WEB_LATEST", {
                                v: panelUpgradeInfo.onlineVersion
                              })
                            }}
                          </a-tag>
                          <a-tag v-else color="success">
                            {{ t("TXT_CODE_AUTOUPDATE_UP_TO_DATE") }}
                          </a-tag>
                        </template>
                      </template>
                      <a-button
                        size="small"
                        :loading="panelUpgradeLoading"
                        @click="refreshPanelUpgradeInfo"
                      >
                        {{ t("TXT_CODE_AUTOUPDATE_BTN_REFRESH") }}
                      </a-button>
                    </div>
                    <div
                      v-if="panelUpgradeInfo?.updateAvailable && panelUpgradeNotes"
                      class="update-notes-box"
                    >
                      <div class="update-notes-title">
                        {{ t("TXT_CODE_AUTOUPDATE_WEB_NOTES") }}
                      </div>
                      <div class="update-notes-body">{{ panelUpgradeNotes }}</div>
                    </div>
                  </a-form-item>
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_BTN") }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_ACTION_DESC") }}
                    </a-typography-paragraph>
                    <a-button
                      type="primary"
                      danger
                      :disabled="
                        !panelUpgradeInfo?.configured || !panelUpgradeInfo?.updateAvailable
                      "
                      @click="onUpdateWeb"
                    >
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_BTN") }}
                    </a-button>
                  </a-form-item>
                  <a-form-item v-if="formData">
                    <a-typography-title :level="5">
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_SOURCE") }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_SOURCE_DESC") }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.updateSourceUrl"
                      style="max-width: 480px"
                      :placeholder="t('TXT_CODE_AUTOUPDATE_WEB_SOURCE_PH')"
                    />
                  </a-form-item>

                  <div class="button mb-24">
                    <a-button type="primary" :loading="submitIsLoading" @click="submit(false)">
                      {{ t("TXT_CODE_AUTOUPDATE_WEB_SAVE") }}
                    </a-button>
                  </div>
                </a-form>
              </div>
            </div>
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
