<script setup lang="ts">
import CopyButton from "@/components/CopyButton.vue";
import { PERMISSION_MAP } from "@/config/const";
import { confirm2FA, setUserApiKey, updatePassword } from "@/services/apis/user";
import { useAppStateStore } from "@/stores/useAppStateStore";
import { useAppToolsStore } from "@/stores/useAppToolsStore";
import { reportErrorMsg } from "@/tools/validator";
import type { FormInstance } from "ant-design-vue";
import { message } from "ant-design-vue";
import { reactive, ref } from "vue";
import { bind2FA } from "../services/apis/user";
const { state, updateUserInfo, generatedApiKey } = useAppStateStore();
const { state: tools } = useAppToolsStore();

const { execute: executeSetUserApiKey, isLoading: setUserApiKeyLoading } = setUserApiKey();
const { execute: executeUpdatePassword, isLoading: updatePasswordLoading } = updatePassword();

const formState = reactive({
  resetPassword: false,
  TOTPCode: "",
  password1: "",
  password2: "",
  qrcode: ""
});

const formRef = ref<FormInstance>();

const handleGenerateApiKey = async (enable: boolean) => {
  try {
    const newKey = await executeSetUserApiKey({
      data: {
        enable
      },
      forceRequest: true,
      errorAlert: true
    });

    updateUserInfo();
    generatedApiKey.value = enable ? newKey.value : undefined;
    return message.success("更新成功");
  } catch (error: any) {
    return reportErrorMsg(error.message);
  }
};

const handleChangePassword = async () => {
  formRef.value?.validateFields().then(async () => {
    if (formState.password1 !== formState.password2) return reportErrorMsg("两次输入的密码不一致");
    if (formState.password1.length < 9 || formState.password1.length > 36)
      return reportErrorMsg("密码长度不能小于9位");
    try {
      await executeUpdatePassword({
        data: {
          passWord: formState.password1
        }
      });
      message.success("更新成功");
      setTimeout(() => {
        window.location.reload();
      }, 600);
    } catch (error: any) {
      return reportErrorMsg(error.message);
    }
  });
};

const handleBind2FA = async () => {
  const qrcode = await bind2FA().execute({
    data: {}
  });
  if (qrcode.value) {
    formState.qrcode = String(qrcode.value);
    await updateUserInfo();
  }
};

const confirm2FACode = async () => {
  const TOTPCode = formState.TOTPCode;
  try {
    await confirm2FA().execute({
      data: {
        enable: true,
        TOTPCode
      }
    });
  } catch {
    return message.error("双重验证代码错误");
  }
  message.success("更新成功");
  await updateUserInfo();
  formState.TOTPCode = "";
  formState.qrcode = "";
};

const disable2FACode = async () => {
  await confirm2FA().execute({
    data: {
      enable: false,
      TOTPCode: "000000"
    }
  });
  message.success("更新成功");
  await updateUserInfo();
  formState.qrcode = "";
};
</script>

<template>
  <a-modal
    v-model:open="tools.showUserInfoDialog"
    centered
    :title="'用户信息'"
    :footer="null"
    @ok="tools.showUserInfoDialog = false"
  >
    <div>
      <a-form ref="formRef" :model="formState" layout="vertical">
        <a-row>
          <a-col :span="12">
            <a-form-item :label="'用户名'">
              <a-tag>{{ state.userInfo?.userName }}</a-tag>
            </a-form-item>
          </a-col>
          <a-col>
            <a-form-item :label="'权限等级'">
              <a-tag>{{ PERMISSION_MAP[String(state.userInfo?.permission)] }}</a-tag>
            </a-form-item>
          </a-col>
        </a-row>

        <a-row>
          <a-col :span="12">
            <a-form-item :label="'注册时间'">
              <a-tag>{{ state.userInfo?.registerTime }}</a-tag>
            </a-form-item>
          </a-col>
          <a-col>
            <a-form-item :label="'最后登录'">
              <a-tag>{{ state.userInfo?.loginTime }}</a-tag>
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item :label="'用户ID'">
          <a-tag>{{ state.userInfo?.uuid }}</a-tag>
        </a-form-item>

        <a-form-item :label="'密码'">
          <a-button v-if="!formState.resetPassword" danger @click="formState.resetPassword = true">
            {{ "重置" }}
          </a-button>
          <div v-if="formState.resetPassword">
            <a-input
              v-model:value="formState.password1"
              class="mb-12"
              :placeholder="'请输入新密码'"
            />
            <a-input
              v-model:value="formState.password2"
              class="mb-12"
              :placeholder="'请重复输入新密码'"
            />
            <div>
              <a-button :loading="updatePasswordLoading" @click="handleChangePassword">
                {{ "确定" }}
              </a-button>
            </div>
          </div>
        </a-form-item>

        <a-form-item :label="'双重登录验证（2FA）'">
          <div v-if="!formState?.qrcode">
            <a-button class="mr-8" @click="handleBind2FA">
              {{ state.userInfo?.open2FA ? "重新绑定" : "开始绑定" }}
            </a-button>
            <a-button v-if="state.userInfo?.open2FA" danger @click="disable2FACode">
              {{ "停用" }}
            </a-button>
          </div>
          <div v-if="formState?.qrcode">
            <p>
              1. {{ "使用 Google Authentication 或其他通用二次验证工具扫描二维码。 " }}<br />
              2. {{ "将双重验证代码输入下框" }}<br />
              3. {{ "点击 “我已扫描完毕” 按钮。" }}<br />
            </p>
            <div class="mb-20">
              <img :src="formState.qrcode" style="height: 180px; border-radius: 6px" />
            </div>
            <a-input
              v-model:value="formState.TOTPCode"
              class="mb-12"
              :placeholder="'请输入双重验证代码'"
            />
            <a-button :loading="setUserApiKeyLoading" @click="confirm2FACode">
              {{ "我已扫描完毕" }}
            </a-button>
          </div>
        </a-form-item>
        <a-form-item label="API 密钥">
          <a-typography-paragraph>
            {{ "如果您需要通过第三方应用程序来访问面板，则需要使用此密钥进行身份校验，任何使用此密钥的请求都拥有此账号相同权限。" }}
          </a-typography-paragraph>
          <a-typography-paragraph v-if="generatedApiKey">
            <pre
              class="flex flex-between align-center">{{ generatedApiKey }} <CopyButton size="small" type="text" :value="generatedApiKey" /> </pre>
          </a-typography-paragraph>
          <a-typography-paragraph v-else-if="state.userInfo?.apiKey">
            <pre>{{ "已启用" }}</pre>
          </a-typography-paragraph>
          <a-typography-paragraph v-else>
            <pre>{{ "未启用" }}</pre>
          </a-typography-paragraph>
          <a-button
            class="mr-10"
            :loading="setUserApiKeyLoading"
            @click="handleGenerateApiKey(true)"
          >
            {{ "生成" }}
          </a-button>
          <a-popconfirm
            v-if="generatedApiKey || state.userInfo?.apiKey"
            :title="'你确定要关闭APIKey吗'"
            @confirm="handleGenerateApiKey(false)"
          >
            <a-button danger> {{ "禁用" }} </a-button>
          </a-popconfirm>
        </a-form-item>
      </a-form>
    </div>
  </a-modal>
</template>
