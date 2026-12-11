<script lang="ts" setup>
import NodeRemoteMappingEdit from "@/components/NodeRemoteMappingEdit.vue";
import type { ComputedNodeInfo } from "@/hooks/useOverviewInfo";
import { useRemoteNode } from "@/hooks/useRemoteNode";
import { getValidatorErrorMsg, isLocalNetworkIP, reportErrorMsg } from "@/tools/validator";
import { message, type FormInstance } from "ant-design-vue";
import _ from "lodash";
import { computed, reactive, ref } from "vue";

const { addNode, deleteNode, updateNode } = useRemoteNode();

const editMode = ref(false);
const formRef = ref<FormInstance>();
const activeTabKey = ref("basic");
const daemonInfo = ref<ComputedNodeInfo | null>(null);

const DEFAULT_CONFIG = {
  ip: "",
  port: 24444,
  prefix: "",
  remarks: "Unnamed Node",
  apiKey: "",
  language: "",
  uploadSpeedRate: 0,
  downloadSpeedRate: 0,
  maxDownloadFromUrlFileCount: 1,
  portRangeStart: 0,
  portRangeEnd: 0,
  portAssignInterval: 0,
  daemonPort: 24444,
  remoteMappings: [] as IPanelOverviewRemoteMappingResponse[],
  outputBufferSize: 256,
  enableSoftShutdown: true,
  softShutdownSkipDocker: true,
  softShutdownWaitSeconds: 10
};

const SPEED_RATE_OPTIONS = [
  {
    label: "无限制",
    value: 0
  },
  {
    label: "320KB/s",
    value: 5
  },
  {
    label: "640KB/s",
    value: 10
  },
  {
    label: "1MB/s",
    value: 16
  },
  {
    label: "2MB/s",
    value: 32
  },
  {
    label: "4MB/s",
    value: 64
  },
  {
    label: "6MB/s",
    value: 96
  },
  {
    label: "8MB/s",
    value: 128
  },
  {
    label: "10MB/s",
    value: 160
  },
  {
    label: "15MB/s",
    value: 240
  },
  {
    label: "20MB/s",
    value: 320
  },
  {
    label: "30MB/s",
    value: 480
  }
];

function ipNeedsMapping(ip: string) {
  return ip && ip.trim() !== "localhost" && isLocalNetworkIP(ip);
}

const openDialog = (data?: ComputedNodeInfo, uuid?: string) => {
  if (data && uuid) {
    daemonInfo.value = data;
    editMode.value = true;
    dialog.uuid = uuid;
    dialog.data = {
      ...data,
      ...data.config,
      port: data.port, // connection port
      daemonPort: data.config?.port ?? 24444, // listen port
      apiKey: "",
      remoteMappings: data.remoteMappings ?? []
    };
  } else {
    editMode.value = false;
    dialog.data = _.cloneDeep(DEFAULT_CONFIG);
  }
  dialog.status = true;
};

const dialog = reactive({
  status: false,
  loading: false,
  title: computed(() => (editMode.value ? "编辑节点信息" : "新增节点")),
  uuid: "",
  data: _.cloneDeep(DEFAULT_CONFIG),

  check: async () => {
    await formRef.value?.validate();
  },
  close: () => {
    dialog.clear();
    dialog.uuid = "";
    dialog.loading = false;
    dialog.status = false;
  },
  clear: () => {
    dialog.data = _.cloneDeep(DEFAULT_CONFIG);
  },
  delete: async () => {
    try {
      await deleteNode(dialog.uuid);
      dialog.close();
      message.success("已删除");
    } catch (error: any) {
      message.error(error.message ?? error);
    }
  },
  submit: async () => {
    try {
      await dialog.check();
      dialog.loading = true;
      if (editMode.value) {
        await updateNode(dialog.uuid, {
          ...dialog.data,
          setting: {
            ...dialog.data
          }
        });
      } else {
        await addNode(dialog.data);
      }
      message.success("已保存");
      dialog.close();
      if (editMode.value) {
        setTimeout(() => {
          window.location.reload();
        }, 150);
      }
    } catch (error: any) {
      if (error?.errorFields instanceof Array) {
        message.warning(getValidatorErrorMsg(error, "请完善表单内容"));
        return;
      }
      reportErrorMsg(error.message ?? "请完善表单内容");
    }
  },
  hidden: () => {
    dialog.status = false;
    dialog.clear();
  }
});

defineExpose({ openDialog });
</script>

<template>
  <a-modal v-model:open="dialog.status" :title="dialog.title" width="800px">
    <a-tabs v-model:activeKey="activeTabKey">
      <!-- 基本信息标签页 -->
      <a-tab-pane key="basic" :tab="'基础设置'">
        <a-form ref="formRef" :model="dialog.data" layout="vertical">
          <a-form-item :label="'备注信息'" name="remarks" required>
            <a-input v-model:value="dialog.data.remarks" :placeholder="'支持任何语言，用于填写相关备注信息'" />
          </a-form-item>

          <a-form-item :label="'远程节点 IP 地址'" name="ip" required>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "必须使用能从面板服务器访问的地址。如果使用的既不是外网地址也不是 localhost 地址且使用了反向代理暴露给外部访问，则需要配置节点直连映射以使相关功能正常运作。" }}
                <br />
                {{ "可以是域名或者 IP 地址，例如 XRayMC，43.123.211.12" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input v-model:value="dialog.data.ip" />
            <a-typography-text v-if="ipNeedsMapping(dialog.data.ip)" type="secondary">
              {{ "为使此地址正常工作，可能需要配置节点直连映射。" }}
            </a-typography-text>
          </a-form-item>

          <a-form-item :label="'远程节点端口'" name="port" required>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "默认情况下的端口号是 24444。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input v-model:value="dialog.data.port" />
          </a-form-item>

          <a-form-item :label="'远程节点密钥'" name="apiKey" :required="!editMode">
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "通过远程节点生成的密钥来认证身份，以确保多台机器集成工作的安全性。" }}

                <a href="https://docs.mcsmanager.com/advanced/distributed.html" target="_blank">
                  {{ "如何获取密钥？" }}
                </a>
              </a-typography-text>
            </a-typography-paragraph>
            <a-input
              v-model:value="dialog.data.apiKey"
              :placeholder="editMode ? '留空表示不进行修改' : '请输入密钥'"
            />
          </a-form-item>

          <a-form-item :label="'路径前缀'" name="prefix">
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "共用端口时使用，通常情况下此处无需配置" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input v-model:value="dialog.data.prefix" />
          </a-form-item>
        </a-form>
      </a-tab-pane>

      <!-- 高级配置标签页 -->
      <a-tab-pane v-if="daemonInfo?.available" key="advanced" :tab="'高级设置'">
        <a-form :model="dialog.data" layout="vertical">
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item :label="'用户上传文件速率'" name="uploadSpeedRate">
                <a-typography-paragraph>
                  <a-typography-text type="secondary">
                    {{ "限制每个 HTTP 请求，上传文件最大速度" }}
                  </a-typography-text>
                </a-typography-paragraph>
                <a-select v-model:value="dialog.data.uploadSpeedRate" style="width: 100%">
                  <a-select-option
                    v-for="item in SPEED_RATE_OPTIONS"
                    :key="item.value"
                    :value="item.value"
                  >
                    {{ item.label }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item :label="'用户下载文件速率'" name="downloadSpeedRate">
                <a-typography-paragraph>
                  <a-typography-text type="secondary">
                    {{ "限制每个 HTTP 请求，下载文件最大速度" }}
                  </a-typography-text>
                </a-typography-paragraph>
                <a-select v-model:value="dialog.data.downloadSpeedRate" style="width: 100%">
                  <a-select-option
                    v-for="item in SPEED_RATE_OPTIONS"
                    :key="item.value"
                    :value="item.value"
                  >
                    {{ item.label }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item :label="'从URL下载文件最大任务数'" name="maxDownloadFromUrlFileCount">
                <a-typography-paragraph>
                  <a-typography-text type="secondary">
                    {{ "设置为 0 为无限制" }}
                  </a-typography-text>
                </a-typography-paragraph>
                <a-input v-model:value="dialog.data.maxDownloadFromUrlFileCount" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item :label="'日志缓冲区大小'" name="outputBufferSize">
                <a-typography-paragraph>
                  <a-tooltip :title="'增大缓冲区可更好的保证终端输出的内容完整性，但内存和性能的压力将会更大，甚至内存泄漏。'" trigger="click">
                    <a-typography-text
                      type="secondary"
                      style="display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer"
                    >
                      {{ "增大缓冲区可更好的保证终端输出的内容完整性，但内存和性能的压力将会更大，甚至内存泄漏。" }}
                    </a-typography-text>
                  </a-tooltip>
                </a-typography-paragraph>
                <a-input v-model:value="dialog.data.outputBufferSize" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item :label="'启用软关闭'" name="enableSoftShutdown">
                <a-typography-paragraph>
                  <a-typography-text type="secondary">
                    {{ "关闭后，守护进程退出时将始终强制关闭所有实例。" }}
                  </a-typography-text>
                </a-typography-paragraph>
                <a-switch
                  v-model:checked="dialog.data.enableSoftShutdown"
                  :checked-children="'是'"
                  :un-checked-children="'否'"
                />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item
                :label="'软关闭时跳过 Docker'"
                name="softShutdownSkipDocker"
              >
                <a-typography-paragraph>
                  <a-typography-text type="secondary">
                    {{ "开启后，软关闭阶段会忽略 Docker 实例。" }}
                  </a-typography-text>
                </a-typography-paragraph>
                <a-switch
                  v-model:checked="dialog.data.softShutdownSkipDocker"
                  :checked-children="'是'"
                  :un-checked-children="'否'"
                />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item
                :label="'软关闭等待秒数'"
                name="softShutdownWaitSeconds"
              >
                <a-typography-paragraph>
                  <a-typography-text type="secondary">
                    {{ "超过该时间后将强制关闭剩余目标实例（1-600 秒）。" }}
                  </a-typography-text>
                </a-typography-paragraph>
                <a-input v-model:value="dialog.data.softShutdownWaitSeconds" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-form-item :label="'节点监听端口'" name="daemonPort">
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "重启节点生效，需要同时修改连接配置" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input v-model:value="dialog.data.daemonPort" />
          </a-form-item>
          <a-form-item :label="'节点直连地址映射'" name="remoteMappings">
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "设置用户从不同地址访问面板时直连节点使用的地址，在节点使用反向代理暴露时很有用。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-card>
              <NodeRemoteMappingEdit
                v-if="dialog.data.remoteMappings"
                v-model:value="dialog.data.remoteMappings"
              />
              <a-typography-text v-else type="secondary">
                {{ "地址映射不可用。这可能是面板后端未更新导致的。" }}
              </a-typography-text>
            </a-card>
          </a-form-item>
        </a-form>
      </a-tab-pane>
    </a-tabs>

    <template #footer>
      <div class="justify-space-between">
        <a-popconfirm
          :title="'确定要永久删除该节点吗？'"
          ok-text="Yes"
          cancel-text="No"
          @confirm="dialog.delete()"
        >
          <a-button v-if="editMode" key="delete" danger>{{ "删除节点" }}</a-button>
        </a-popconfirm>
        <div class="right">
          <a-button key="back" @click="dialog.hidden()">{{ "取消" }}</a-button>
          <a-button key="submit" type="primary" :loading="dialog.loading" @click="dialog.submit()">
            {{ "确定" }}
          </a-button>
        </div>
      </div>
    </template>
  </a-modal>
</template>
