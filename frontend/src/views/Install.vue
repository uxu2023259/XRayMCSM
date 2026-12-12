<script setup lang="ts">
import CardPanel from "@/components/CardPanel.vue";
import { useAppRouters } from "@/hooks/useAppRouters";
import { panelInstall } from "@/services/apis";
import { useAppStateStore } from "@/stores/useAppStateStore";
import { reportErrorMsg } from "@/tools/validator";
import type { FormInstance } from "ant-design-vue";
import { reactive, ref } from "vue";

const { updateUserInfo, updatePanelStatus, state: appState } = useAppStateStore();

const step = ref(1);
const { toPage } = useAppRouters();
const formRef = ref<FormInstance>();
const formData = reactive({
  username: "",
  password: ""
});

const { execute: createAdminUser } = panelInstall();
const installLoading = ref(false);
const createUser = async () => {
  try {
    installLoading.value = true;
    await formRef.value?.validate();
    await createAdminUser({
      data: formData
    });
    await updatePanelStatus();
    await updateUserInfo();
    step.value++;
  } catch (err: any) {
    err.errorFields?.forEach((field: any) => {
      field?.errors?.forEach((error: any) => {
        reportErrorMsg(error);
      });
    });
  } finally {
    installLoading.value = false;
  }
};

const toOverview = () => {
  toPage({
    path: "/",
    query: {
      from_install: 1
    }
  }).then(() => window.location.reload());
};
</script>

<template>
  <div v-if="step === 1" class="install-page-container" style="text-align: center">
    <CardPanel :full-height="false" class="install-panel">
      <template #body>
        <a-typography>
          <a-typography-title :level="3">
            {{ "欢迎使用 XRayMCSM 管理面板" }}
          </a-typography-title>
          <a-typography-paragraph>
            <a-typography-text>
              {{ "开源，分布式，开箱即用，支持 Minecraft 游戏服务端和所有控制台程序的管理面板" }}
            </a-typography-text>
          </a-typography-paragraph>
        </a-typography>
        <a-button
          v-if="appState.isInstall"
          disabled
          class="mt-45 mb-45"
          type="primary"
          size="large"
        >
          {{ "面板已安装，不可重复安装" }}
        </a-button>
        <a-button
          v-else
          class="mt-45 mb-45"
          type="primary"
          size="large"
          style="min-width: 160px; height: 48px; font-size: 16px"
          @click="step = 2"
        >
          {{ "开始使用" }}
        </a-button>
      </template>
    </CardPanel>
  </div>
  <div v-if="step === 2" class="install-page-container">
    <CardPanel :full-height="false" class="install-panel">
      <template #body>
        <a-typography>
          <a-typography-title :level="3">
            {{ "创建一个访问面板的管理员账号" }}
          </a-typography-title>
          <a-typography-paragraph>
            <a-typography-text>
              {{ "用户名支持任何语言，请务必保证您的密码安全。" }}
            </a-typography-text>
          </a-typography-paragraph>
        </a-typography>
        <a-form ref="formRef" :model="formData" :label-col="{ span: 4 }" autocomplete="off">
          <a-form-item
            name="username"
            :rules="[{ required: true, message: '请输入用户名' }]"
          >
            <a-input
              v-model:value="formData.username"
              autocomplete="off"
              :placeholder="'用户名'"
            />
          </a-form-item>

          <a-form-item
            name="password"
            :rules="[
              {
                required: true,
                pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,36}$/,
                message: '密码必须是 9 到 36 个字符，并且包含大小写字母和数字'
              }
            ]"
          >
            <a-input-password
              :visibility-toggle="false"
              v-model:value="formData.password"
              autocomplete="off"
              :placeholder="'密码'"
            />
          </a-form-item>

          <a-form-item :wrapper-col="{ span: 16 }">
            <a-button :loading="installLoading" type="primary" @click="createUser">
              {{ "创建账号" }}
            </a-button>
          </a-form-item>
        </a-form>
      </template>
    </CardPanel>
  </div>
  <div v-if="step === 3" class="install-page-container">
    <CardPanel :full-height="false" class="install-panel">
      <template #body>
        <a-typography>
          <a-typography-title :level="3">
            {{ "大功告成！" }}
          </a-typography-title>
          <a-typography-paragraph>
            <a-typography-text>
              {{ "最后，您是第一次使用此软件吗？" }}
            </a-typography-text>
          </a-typography-paragraph>
        </a-typography>
        <div class="final-btn" @click="toOverview">
          <a-typography-title :level="5">
            {{ "老用户" }}
          </a-typography-title>
          <a-typography-text>
            {{ "以更专业化的界面供你使用。" }}
          </a-typography-text>
        </div>
      </template>
    </CardPanel>
  </div>
</template>

<style lang="scss" scoped>
.install-page-container {
  position: fixed;
  left: 0px;
  right: 0px;
  bottom: 0px;
  top: 0px;
  background-color: var(--background-color);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;

  .install-panel {
    transition: border-color var(--duration-base) ease;
    max-width: 480px;
    width: calc(100% - 24px);
    background-color: var(--login-panel-bg);
    backdrop-filter: none;
    padding: 24px;
    max-height: calc(100svh - 32px);
  }

  :deep(.card-panel-content) {
    overflow: auto !important;
  }
}

.final-btn {
  padding: 10px 12px;
  border: 1px solid var(--card-border-color);
  background-color: var(--background-color-soft);

  cursor: pointer;
  user-select: none;
  transition: border-color var(--duration-fast) ease, background-color var(--duration-fast) ease;
  border-radius: var(--control-radius);

  &:hover {
    border-color: var(--card-border-hover-color);
    box-shadow: none;
  }
}

@keyframes scaleAnimation {
  0% {
    transform: scale(1);
  }
  20% {
    transform: scale(0.9);
    opacity: 1;
  }
  100% {
    transform: scale(1.6);
    opacity: 0;
  }
}
</style>
