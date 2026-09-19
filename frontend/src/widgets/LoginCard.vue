<script setup lang="ts">
import CardPanel from "@/components/CardPanel.vue";
import { router } from "@/config/router";
import { t } from "@/lang/i18n";
import { loginPageInfo, loginUser } from "@/services/apis";
import { useAppStateStore } from "@/stores/useAppStateStore";
import { sleep } from "@/tools/common";
import { markdownToHTML } from "@/tools/safe";
import { reportErrorMsg } from "@/tools/validator";
import type { LayoutCard } from "@/types";
import { message, Modal } from "ant-design-vue";
import { onMounted, reactive, ref } from "vue";

const { state: pageInfoResult, execute } = loginPageInfo();

const props = defineProps<{
  card?: LayoutCard;
}>();

const formData = reactive({
  username: "",
  password: "",
  code: ""
});

const { execute: login } = loginUser();
const { updateUserInfo, isAdmin, state: appConfig } = useAppStateStore();

const loginStep = ref(0);
const is2Fa = ref(false);

const handleLogin = async () => {
  if (!formData.username.trim() || !formData.password.trim()) {
    return message.error(t("TXT_CODE_c846074d"));
  }
  try {
    loginStep.value++;
    await sleep(600);
    const result = await login({
      data: formData
    });
    if (result.value === "NEED_2FA") {
      loginStep.value = 0;
      is2Fa.value = true;
      return;
    }
    is2Fa.value = false;
    await sleep(600);
    await handleNext();
  } catch (error: any) {
    loginStep.value = 0;
    reportErrorMsg(error);
  }
};

const handleNext = async () => {
  try {
    await updateUserInfo();
    loginStep.value++;
    await sleep(1000);
    loginSuccess();
  } catch (error: any) {
    console.error(error);
    loginStep.value = 0;
    Modal.error({
      title: t("TXT_CODE_da2fb99a"),
      content: t("TXT_CODE_6e718abe")
    });
  }
};

const loginSuccess = () => {
  loginStep.value++;
  if (isAdmin.value) {
    router.push({
      path: "/"
    });
  } else {
    router.push({ path: "/instances" });
  }
};


onMounted(async () => {
  await execute();
  if (!appConfig.isInstall) router.push({ path: "/install" });
});
</script>

<template>
  <!-- eslint-disable vue/no-v-html -->
  <div
    :class="{
      logging: loginStep === 1,
      loginDone: loginStep === 3,
      'w-100': true,
      'h-100': true
    }"
  >
    <CardPanel class="login-panel">
      <template #body>
        <div v-show="loginStep === 0" class="login-panel-body">
          <a-typography-title :level="3" class="mb-12 login-title">
            {{ props.card?.title ? props.card?.title : t("TXT_CODE_3ba5ad") }}
          </a-typography-title>
          <a-typography-paragraph class="mb-18">
            {{ t("TXT_CODE_5b60ad00") }}
          </a-typography-paragraph>
          <div class="account-input-container">
            <form @submit.prevent>
              <div v-if="!is2Fa">
                <a-input
                  v-model:value="formData.username"
                  class="account"
                  size="large"
                  name="mcsm-name-input"
                  :placeholder="t('TXT_CODE_80a560a1')"
                />
                <a-input
                  v-model:value="formData.password"
                  class="mt-20 account"
                  type="password"
                  :placeholder="t('TXT_CODE_551b0348')"
                  size="large"
                  name="mcsm-pw-input"
                  @press-enter="handleLogin"
                />
              </div>
              <div v-else>
                <a-input
                  v-model:value="formData.code"
                  class="mt-20 mb-20 account"
                  type="text"
                  :placeholder="t('TXT_CODE_7ac8b1d3')"
                  size="large"
                  autocomplete="off"
                  name="mcsm-pw-2fa"
                  @press-enter="handleLogin"
                />
              </div>
            </form>

            <div class="mt-24 flex-between align-center">
              <div class="mcsmanager-link">
                <div
                  v-if="pageInfoResult?.loginInfo"
                  class="global-markdown-html"
                  v-html="markdownToHTML(pageInfoResult?.loginInfo || '')"
                ></div>
                Powered by
                <a href="https://mcsmanager.com" target="_blank" rel="noopener noreferrer">
                  XRayMC
                </a>
              </div>
              <div class="justify-end" style="gap: 10px">
                <a-button size="large" type="primary" style="min-width: 95px" @click="handleLogin">
                  {{ t("TXT_CODE_d2c1a316") }}
                </a-button>
              </div>
            </div>
          </div>
        </div>
        <div v-show="loginStep === 1" class="login-panel-body flex-center">
          <div class="login-status-text">
            {{ t("TXT_CODE_UI_LOGIN_LOADING") }}
          </div>
        </div>
        <div v-show="loginStep >= 2" class="login-panel-body flex-center">
          <div class="login-status-text login-status-text--success">
            {{ t("TXT_CODE_UI_LOGIN_SUCCESS") }}
          </div>
        </div>
      </template>
    </CardPanel>
  </div>
</template>

<style lang="scss">
.account-input-container {
  input:-webkit-autofill {
    -webkit-text-fill-color: var(--color-gray-8) !important;
    -webkit-box-shadow: 0 0 0px 1000px transparent inset !important;
    background-color: transparent !important;
    background-image: none;
    transition: background-color 99999s ease-in-out 0s;
  }
  input {
    background-color: transparent;
    caret-color: var(--text-color);
  }
}
</style>

<style lang="scss" scoped>
.logging {
  .login-panel {
    border-color: rgba(122, 162, 255, 0.45);
    box-shadow:
      0 30px 90px rgba(0, 0, 0, 0.42),
      0 0 0 6px rgba(122, 162, 255, 0.065) !important;
  }
}
.login-panel {
  margin: 0 auto;
  width: 100%;
  max-width: 560px;
  background-color: var(--login-panel-bg);
  border-radius: 30px;
  box-shadow:
    0 30px 90px rgba(0, 0, 0, 0.38),
    inset 0 1px 0 rgba(255, 255, 255, 0.065);
  backdrop-filter: blur(28px) saturate(125%);

  .login-panel-body {
    padding: 34px 32px;
    min-height: 330px;
  }
}

.login-title {
  font-size: 28px !important;
  font-weight: 680 !important;
  letter-spacing: -0.04em;
}

.mcsmanager-link {
  font-size: 12px;
  text-align: left;
  color: var(--text-color-tertiary);
  a {
    color: var(--text-color-secondary) !important;
    text-decoration: none;
  }
}

.login-status-text {
  color: var(--color-blue-6);
  font-size: var(--font-h4);
  font-weight: 600;
  text-align: center;
}

.login-status-text--success {
  color: var(--color-green-6);
}

@media (max-width: 992px) {
  .login-panel {
    min-height: 0;
    margin: 14px auto 84px;
  }

  .login-panel .login-panel-body {
    min-height: 420px;
    padding: 28px 22px;
  }
}

@media (max-width: 440px) {
  .login-panel .login-panel-body {
    min-height: 390px;
    padding: 26px 20px;
  }

  .login-title {
    font-size: 26px !important;
  }
}
</style>
