<script setup lang="ts">
import LeftMenusPanel from "@/components/LeftMenusPanel.vue";
import Loading from "@/components/Loading.vue";
import { useScreen } from "@/hooks/useScreen";
import RecycleBinSettings from "./settings/RecycleBinSettings.vue";
import { router } from "@/config/router";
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
      message.success("保存成功");
      if (needReload) setTimeout(() => window.location.reload(), 600);
    } catch (error: any) {
      reportErrorMsg(error);
    }
  }
};

const menus = arrayFilter([
  {
    title: "基本设置",
    key: "baseInfo"
  },
  { title: "回收站", key: "recycleBin" },
  {
    title: "节点设置",
    key: "node"
  },
  {
    title: "安全设置",
    key: "security"
  },
  {
    title: "关于",
    key: "about"
  }
]);

const allYesNo = [
  {
    label: "启用",
    value: true
  },
  {
    label: "禁用",
    value: false
  }
];

const apiKeyAccessOptions = [
  {
    label: "启用",
    value: true
  },
  {
    label: "仅管理员",
    value: "ONLY_ADMIN"
  },
  {
    label: "禁用",
    value: false
  }
];

const totpDriftOptions = ref([
  {
    label: "禁用",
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
  pickLocalizedNotes(panelUpgradeInfo.value?.onlineNotes, "zh_cn")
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
    title: "更新面板",
    content: "立即更新主控面板?将下载最新安装包并整包覆盖面板文件(app.js 与前端),更新后需手动重启面板方可生效。",
    okText: "确定",
    cancelText: "取消",
    onOk: async () => {
      try {
        const { execute } = upgradePanel();
        const res = await execute({});
        if (!res.value?.started) {
          message.info(res.value?.message || "已是最新版本,无需更新");
          return;
        }
        // Update files are applied on disk; the panel is NOT restarted
        // automatically. Ask the operator to restart it manually.
        Modal.success({
          content: `面板已更新至 v${res.value.onlineVersion},请手动重启面板后生效。`
        });
      } catch (error: any) {
        reportErrorMsg(error?.message ? error.message : "启动面板更新失败。");
      }
    }
  });
};

onMounted(async () => {
  const res = await execute();
  formData.value = res.value!;
  if (!formData.value.defaultInstanceGroup) {
    formData.value.defaultInstanceGroup = "未分组";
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
                {{ "基本配置" }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "默认实例分组" }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ "进入实例列表时默认展示该分组；可在实例列表上方通过按钮切换到其他分组或全部实例。" }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.defaultInstanceGroup"
                      style="max-width: 320px"
                      :placeholder="'未分组'"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">{{ "面板端口" }}</a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ "网页访问端口，请填写一个纯数字，默认端口是 23333 端口。" }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.httpPort"
                      style="max-width: 320px"
                      :placeholder="'请输入内容'"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">{{ "面板绑定IP" }}</a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ "适用于主机上拥有多张网卡多个IP地址的情况，如果您只有一个公网IP，那么请不要配置此项。" }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.httpIp"
                      style="max-width: 320px"
                      :placeholder="'请输入内容'"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">面板标识</a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ "此 ID 是 XRayMCSM 的唯一标识，用于区分不同的面板，所有由 XRayMCSM 提供的在线服务都将以此 ID 区分用户。" }}
                      <br />
                      <span v-if="formData.panelId">
                        {{ "请勿随意修改，如果与其他面板冲突，可能会导致服务无法正常使用。" }}
                      </span>
                      <span v-else>
                        {{ "请勿填写，有需求时面板会自动生成。" }}
                      </span>
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.panelId"
                      :placeholder="'请输入内容'"
                    />
                  </a-form-item>

                  <div class="button">
                    <a-button type="primary" :loading="submitIsLoading" @click="submit()">
                      {{ "保存" }}
                    </a-button>
                  </div>
                </a-form>
              </div>
            </div>
          </template>

          <template #node>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ "节点设置" }}
              </a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  {{ "当前面板按单节点使用，节点连接、状态与相关设置集中在这里管理。" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-button type="primary" @click="openNodeSettings">
                {{ "打开节点设置" }}
              </a-button>
            </div>
          </template>

          <template #security>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ "安全设置" }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
                  <a-typography-title :level="5">
                    {{ "注意事项" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-typography-text type="secondary">
                      {{ "这些配置设置需要一部分专业知识，您可以根据您的硬件设备来大概猜测哪些值适合您。" }}
                      <br />
                      {{ "一般情况下，默认值可以满足个人日常的使用场景，如果规模一旦更大，对硬件的要求更高，为了不过分损失用户体验，一个合适的阈值是十分重要的." }}
                    </a-typography-text>
                  </a-typography-paragraph>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "准许所有用户创建API密钥" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "该功能允许所有用户创建账户的 API密钥" }}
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
                      {{ "准许普通用户编辑实例高级配置" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "该功能允许普通用户编辑 Docker 实例的“启动”和“更新”命令等配置" }}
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
                      {{ "准许普通用户使用文件管理功能" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "文件管理是一个较为消耗资源且不易控制的功能。" }}
                        <br />
                        {{ "如果您的普通用户没有文件管理的任何需求，可以禁止用户使用文件管理。" }}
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
                      {{ "普通用户准许使用重装功能" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "开启后，所有用户都可以使用终端右上角的 “重装” 功能，无需管理员权限。" }}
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
                      {{ "跨域请求 API 接口" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "HTTP 响应将会加入 access-control-allow-origin: *，可能会降低安全性，但是会提高开发扩展性。" }}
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
                      {{ "HTTP 压缩" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "启用 HTTP 响应压缩（zstd、gzip 等，自动协商）。小于 1 KB 的响应不压缩。" }}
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
                      {{ "反向代理模式" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "如果您正在使用反向代理访问面板，请开启此选项。面板将会从特定的请求头来获取真实IP。" }}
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
                      {{ "反向代理请求头" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "当反向代理模式开启时，面板将会从这个请求头中获取用户真实IP。" }}
                      </a-typography-text>
                    </a-typography-paragraph>

                    <a-input
                      v-model:value="(formData as any).reverseProxyHeader"
                      style="max-width: 320px"
                      :placeholder="'请输入内容'"
                    />
                  </a-form-item>

                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "同 IP 登录次数限制" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "此功能将保护您的面板不被单个主机暴力破解密码，每个 IP 只有 10 次密码错误次数。" }}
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
                      {{ "双重登录验证 (TOTP) 时间漂移容忍度" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-typography-text type="secondary">
                        {{ "允许客户端设备和服务器之间在生成和验证 TOTP 代码时存在的最大时间差异。" }}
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
                      {{ "保存" }}
                    </a-button>
                  </div>
                </a-form>
              </div>
            </div>
          </template>


          <template #autoUpdate>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ "自动更新" }}
              </a-typography-title>
              <div style="text-align: left">
                <a-form :model="formData" layout="vertical">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "面板更新" }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ "查看面板当前版本,并在线检测是否有新版本可用。" }}
                    </a-typography-paragraph>
                    <div class="flex" style="gap: 12px; flex-wrap: wrap">
                      <template v-if="panelUpgradeInfo">
                        <a-typography-text strong>
                          v{{ panelUpgradeInfo.currentVersion }}
                        </a-typography-text>
                        <a-tag v-if="!panelUpgradeInfo.configured" color="default">
                          {{ "未配置自动更新(需设置 updateSourceUrl)" }}
                        </a-tag>
                        <template v-else>
                          <a-tag v-if="panelUpgradeInfo.updateAvailable" color="processing">
                            {{
                              `发现新版本:${panelUpgradeInfo.onlineVersion}`
                            }}
                          </a-tag>
                          <a-tag v-else color="success">
                            {{ "已是最新版本" }}
                          </a-tag>
                        </template>
                      </template>
                      <a-button
                        size="small"
                        :loading="panelUpgradeLoading"
                        @click="refreshPanelUpgradeInfo"
                      >
                        {{ "刷新" }}
                      </a-button>
                    </div>
                    <div
                      v-if="panelUpgradeInfo?.updateAvailable && panelUpgradeNotes"
                      class="update-notes-box"
                    >
                      <div class="update-notes-title">
                        {{ "版本更新说明" }}
                      </div>
                      <div class="update-notes-body">{{ panelUpgradeNotes }}</div>
                    </div>
                  </a-form-item>
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "更新面板" }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ "下载最新安装包并整包覆盖面板文件(app.js 与前端),更新后需手动重启面板方可生效。" }}
                    </a-typography-paragraph>
                    <a-button
                      type="primary"
                      danger
                      :disabled="
                        !panelUpgradeInfo?.configured || !panelUpgradeInfo?.updateAvailable
                      "
                      @click="onUpdateWeb"
                    >
                      {{ "更新面板" }}
                    </a-button>
                  </a-form-item>
                  <a-form-item v-if="formData">
                    <a-typography-title :level="5">
                      {{ "更新源(manifest 地址)" }}
                    </a-typography-title>
                    <a-typography-paragraph type="secondary">
                      {{ "面板将从此地址获取版本清单(manifest)与更新包。" }}
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.updateSourceUrl"
                      style="max-width: 480px"
                      :placeholder="'https://mcsmanager.com/upgrade/manifest.json'"
                    />
                  </a-form-item>

                  <div class="button mb-24">
                    <a-button type="primary" :loading="submitIsLoading" @click="submit(false)">
                      {{ "保存" }}
                    </a-button>
                  </div>
                </a-form>
              </div>
            </div>
          </template>

          <template #about>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-paragraph class="about-text">
                {{ "XRayMCSM 服务器管理面板\n基于 MCSManager，由 uxu 维护" }}
              </a-typography-paragraph>
            </div>
          </template>

          <template #sponsor>
            <div class="content-box" :style="{ maxHeight: isPhone ? undefined : card.height }">
              <a-typography-title :level="4" class="mb-24">
                {{ "成为赞助者" }}
              </a-typography-title>
              <a-typography-paragraph>
                <p>
                  {{ "XRayMCSM 管理面板的进步离不开贡献者们与赞助者们的无私奉献。" }}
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
