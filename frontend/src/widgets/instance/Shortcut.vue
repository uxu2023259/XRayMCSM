<script setup lang="ts">
import CardPanel from "@/components/CardPanel.vue";
import { openInstanceTagsEditor, useDeleteInstanceDialog } from "@/components/fc/index";
import { useAppRouters } from "@/hooks/useAppRouters";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { useInstanceInfo, verifyEULA } from "@/hooks/useInstance";
import {
  killInstance,
  openInstance,
  restartInstance,
  stopInstance,
  updateInstanceConfig
} from "@/services/apis/instance";
import { useAppStateStore } from "@/stores/useAppStateStore";
import { arrayFilter } from "@/tools/array";
import { formatMemoryUsage } from "@/tools/memory";
import { parseTimestamp } from "@/tools/time";
import { reportErrorMsg } from "@/tools/validator";
import type { InstanceDetail, LayoutCard } from "@/types/index";
import { message, Modal } from "ant-design-vue";
import _ from "lodash";
import prettyBytes, { type Options as PrettyOptions } from "pretty-bytes";
import { computed, h, ref } from "vue";

const props = defineProps<{
  card: LayoutCard;
  targetInstanceInfo?: InstanceDetail;
  targetDaemonId?: string;
}>();

const emits = defineEmits(["refreshList"]);

const appState = useAppStateStore();
const { getMetaOrRouteValue } = useLayoutCardTools(props.card);
const { toPage } = useAppRouters();
const instanceId = props.targetInstanceInfo?.instanceUuid || getMetaOrRouteValue("instanceId");
const daemonId = props.targetDaemonId || getMetaOrRouteValue("daemonId");

const { statusText, isRunning, isStopped, instanceTypeText, instanceInfo, isStarting } =
  useInstanceInfo({
    instanceId: props.targetInstanceInfo ? undefined : instanceId,
    daemonId: props.targetInstanceInfo ? undefined : daemonId,
    autoRefresh: props.targetInstanceInfo ? false : true,
    instanceInfo: props.targetInstanceInfo ? ref(props.targetInstanceInfo) : undefined
  });

const operationConfig = {
  params: {
    uuid: instanceId || "",
    daemonId: daemonId || ""
  }
};

const { isLoading: openLoading, execute: executeOpen } = openInstance();
const { isLoading: stopLoading, execute: executeStop } = stopInstance();
const { isLoading: restartLoading, execute: executeRestart } = restartInstance();
const { isLoading: killLoading, execute: executeKill } = killInstance();
const { isLoading: groupSaving, execute: saveGroupConfig } = updateInstanceConfig();

const normalizeInstanceGroup = (value?: string | null) =>
  String(value || "").trim() || "未分组";

const currentGroup = computed(() => normalizeInstanceGroup(instanceInfo.value?.config.group));

const prettyBytesConfig: PrettyOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  binary: true
};

const formatStorageUsage = (usage?: number, limit?: number) => {
  const fUsage = prettyBytes(usage ?? 0, prettyBytesConfig);
  const fLimit = prettyBytes(limit ?? 0, prettyBytesConfig);
  return limit ? `${fUsage} / ${fLimit}` : fUsage;
};

const formatNetworkSpeed = (bytes?: number) =>
  prettyBytes(bytes ?? 0, {
    ...prettyBytesConfig,
    binary: false
  }) + "/s";

const formatTrafficUsage = (bytes?: number) =>
  prettyBytes(bytes ?? 0, {
    ...prettyBytesConfig,
    binary: false
  });

const refreshList = () => {
  setTimeout(() => {
    emits("refreshList");
  }, 500);
};

const editInstanceGroup = (event: MouseEvent) => {
  event.stopPropagation();
  if (!appState.isAdmin.value || !instanceId || !daemonId) return;

  const originalGroup = normalizeInstanceGroup(instanceInfo.value?.config.group);
  const nextGroup = ref(originalGroup);
  const modal = Modal.confirm({
    title: "修改实例分组",
    okText: "保存",
    cancelText: "取消",
    async onOk() {
      const group = String(nextGroup.value || "").trim();
      if (group.length > 32) {
        reportErrorMsg("实例分组名称不能超过 32 个字符");
        return Promise.reject();
      }

      await saveGroupConfig({
        params: {
          uuid: instanceId,
          daemonId
        },
        data: {
          group
        }
      });
      message.success("保存成功");
      modal.destroy();
      refreshList();
    },
    content: () =>
      h("div", { onClick: (e: MouseEvent) => e.stopPropagation() }, [
        h("p", { style: "margin-bottom: 8px; color: var(--color-gray-7);" }, [
          "填写分组名称，留空会归入未分组。"
        ]),
        h("input", {
          value: nextGroup.value,
          placeholder: "未分组",
          disabled: groupSaving.value,
          maxlength: 32,
          style:
            "width: 100%; height: 34px; padding: 4px 10px; border: 1px solid #424242; border-radius: 6px; background: #111; color: #fff;",
          onInput: (e: Event) => {
            nextGroup.value = (e.target as HTMLInputElement).value;
          },
          onKeydown: (e: KeyboardEvent) => {
            if (e.key === "Enter") {
              e.preventDefault();
              modal.update({ okButtonProps: { loading: true } });
            }
          }
        })
      ])
  });
};

const actions = {
  start: async () => {
    const flag = await verifyEULA(instanceId ?? "", daemonId ?? "");
    if (!flag) return;
    await executeOpen(operationConfig);
    message.success("实例已运行");
  },
  stop: async () => {
    await executeStop(operationConfig);
    message.success("实例已停止运行");
  },
  restart: async () => {
    await executeRestart(operationConfig);
    message.success("实例已停止运行");
  },
  kill: async () => {
    await executeKill(operationConfig);
    message.success("实例已停止运行");
  }
};

const execInstanceAction = async (
  event: MouseEvent,
  actName: "start" | "stop" | "restart" | "kill"
) => {
  const action = actions[actName];
  try {
    if (action) {
      await action();
      refreshList();
    }
  } catch (error) {
    reportErrorMsg(error);
  }
};

const instanceOperations = computed(() =>
  arrayFilter([
    {
      title: "开启",
      click: async (event: MouseEvent) => {
        event.stopPropagation();
        await execInstanceAction(event, "start");
      },
      loading: openLoading.value,
      condition: () => isStopped.value
    },
    {
      title: "关闭",
      click: (event: MouseEvent) => {
        event.stopPropagation();
        Modal.confirm({
          title: "二次确认",
          content: "确定向实例发出关闭指令吗？",
          onOk: async () => {
            execInstanceAction(event, "stop");
          }
        });
        return false;
      },
      loading: stopLoading.value,
      condition: () => isRunning.value
    },
    {
      title: "重启",
      click: async (event: MouseEvent) => {
        event.stopPropagation();
        Modal.confirm({
          title: "二次确认",
          content: "确定重启实例吗？",
          onOk: async () => {
            execInstanceAction(event, "restart");
          }
        });
      },
      loading: restartLoading.value,
      condition: () => isRunning.value
    },
    {
      title: "终止",
      click: async (event: MouseEvent) => {
        event.stopPropagation();
        Modal.confirm({
          title: "二次确认",
          content: "确认强制终止运行实例吗？这可能会造成实例数据损坏。",
          onOk: async () => {
            execInstanceAction(event, "kill");
          }
        });
      },
      loading: killLoading.value,
      danger: true,
      condition: () => !isStopped.value
    },
    {
      area: true
    },
    {
      title: "标签分组",
      click: async (event: MouseEvent) => {
        event.stopPropagation();
        if (instanceId && daemonId) {
          const tags = instanceInfo.value?.config.tag || [];
          const newTags = await openInstanceTagsEditor(instanceId, daemonId, tags);
          if (!_.isEqual(newTags, tags)) refreshList();
        }
      },
    },
    {
      title: "终端",
      click: (event: MouseEvent) => {
        event.stopPropagation();
        toPage({
          path: "/instances/terminal",
          query: {
            daemonId,
            instanceId
          }
        });
      },
    },
    {
      title: "删除实例",
      click: async (event: MouseEvent) => {
        event.stopPropagation();
        const deleteInstanceResult = await useDeleteInstanceDialog(
          instanceId || "",
          daemonId || ""
        );
        if (!deleteInstanceResult) return;
        message.success("实例删除成功");
        refreshList();
      },
      danger: true,
    }
  ])
);
</script>

<template>
  <CardPanel style="width: 100%; height: 100%; position: relative">
    <template #title>
      {{ instanceInfo?.config.nickname }}
    </template>
    <template #operator> </template>
    <template #body>
      <div class="instance-card-body">
        <a-typography-paragraph>
          <div class="mb-8 flex" style="flex-wrap: wrap; gap: 8px">
            <a-tag
              class="m-0"
              :color="isRunning ? 'green' : isStarting ? 'pink' : ''"
              :style="{
                opacity: isRunning || isStarting ? '1' : '0.5'
              }"
            >
              <span v-if="isRunning">
                {{ statusText }}
              </span>
              <span v-else-if="isStopped">
                {{ statusText }}
              </span>
              <span v-else>
                {{ statusText }}
              </span>
            </a-tag>

            <div v-if="instanceInfo?.config.tag && instanceInfo?.config.tag.length > 0">|</div>
            <a-tag v-for="item in instanceInfo?.config.tag" :key="item" class="m-0">
              {{ item }}
            </a-tag>
          </div>
          <div class="instance-info-line">
            <span class="title">{{ "实例类型" }}:</span>
            <span class="value"> {{ instanceTypeText }}</span>
          </div>
          <div class="instance-info-line instance-group-line" @click.stop>
            <span class="title">{{ "实例分组" }}:</span>
            <a-tag class="m-0" color="blue">{{ currentGroup }}</a-tag>
            <a-button
              v-if="appState.isAdmin"
              size="small"
              type="link"
              class="instance-group-edit"
              :loading="groupSaving"
              :disabled="groupSaving"
              @click="editInstanceGroup"
            >
              {{ "编辑" }}
            </a-button>
          </div>
          <div class="instance-info-line">
            <span class="title">{{ "启动时间" }}:</span>
            <span class="value"> {{ parseTimestamp(instanceInfo?.config.lastDatetime) }}</span>
          </div>
          <div v-if="instanceInfo?.config.endTime" class="instance-info-line">
            <span class="title">{{ "到期时间" }}:</span>
            <span> {{ parseTimestamp(instanceInfo?.config.endTime) }}</span>
          </div>
          <div
            v-if="instanceInfo?.info.memoryUsage && instanceInfo?.config?.processType !== 'docker'"
            class="instance-info-line"
          >
            <span class="title">{{ "内存" }}:</span>
            <span class="value">
              {{
                formatMemoryUsage(instanceInfo?.info.memoryUsage, instanceInfo?.info.memoryLimit)
              }}
            </span>
          </div>
          <template v-if="instanceInfo?.config?.processType === 'docker'">
            <div v-if="instanceInfo?.info.cpuUsage != null" class="instance-info-line">
              <span class="title">{{ "CPU 负载" }}:</span>
              <span class="value">{{ parseInt(String(instanceInfo?.info.cpuUsage)) }}%</span>
            </div>
            <div v-if="instanceInfo?.info.memoryUsage != null" class="instance-info-line">
              <span class="title">{{ "内存" }}:</span>
              <span class="value">
                {{
                  formatMemoryUsage(instanceInfo?.info.memoryUsage, instanceInfo?.info.memoryLimit)
                }}
              </span>
            </div>
            <div v-if="instanceInfo?.info.storageUsage != null" class="instance-info-line">
              <span class="title">{{ "磁盘" }}:</span>
              <span class="value">
                {{
                  formatStorageUsage(
                    instanceInfo?.info.storageUsage,
                    instanceInfo?.info.storageLimit
                  )
                }}
              </span>
            </div>
            <div
              v-if="instanceInfo?.info.rxRate != null || instanceInfo?.info.txRate != null"
              class="instance-info-line"
            >
              <span class="title"> {{ "带宽" }}: </span>
              <span class="value">
                ↓{{ formatNetworkSpeed(instanceInfo?.info.rxRate) }} ↑{{
                  formatNetworkSpeed(instanceInfo?.info.txRate)
                }}
              </span>
            </div>
          </template>
          <div v-if="instanceInfo?.info.mcPingOnline" class="instance-info-line">
            <span class="title">{{ "在线数" }}:</span>
            <span class="value" style="vertical-align: middle">
              {{ instanceInfo?.info.currentPlayers }} / {{ instanceInfo?.info.maxPlayers }}
            </span>
          </div>
        </a-typography-paragraph>

        <a-space wrap :size="6" class="mb-4">
          <div v-for="item in instanceOperations" :key="item.title">
            <a-divider v-if="item.area" type="vertical" />
            <a-button
              v-else
              size="small"
              :loading="item.loading"
              :danger="item.danger"
              @click="item.click"
            >
              {{ item.title }}
            </a-button>
          </div>
        </a-space>
      </div>
    </template>
  </CardPanel>
</template>

<style lang="scss" scoped>
.instance-card {
  cursor: pointer;
  min-height: 142px;
}
.instance-card:hover {
  border-color: var(--color-blue-3);
}
.instance-tag-container {
  margin-left: -4px;
  margin-right: -4px;
}
.group-name-tag {
  margin: 4px;
}

.instance-card-body {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  height: 100%;

  :deep(.ant-typography) {
    margin-bottom: 0;
  }
}

.instance-info-line {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 1.45;

  .title {
    margin-right: 6px;
  }

  .value {
    opacity: 0.8;
  }
}

.instance-group-line {
  min-height: 24px;
}

.instance-group-edit {
  height: 22px;
  padding: 0 4px;
  font-size: 12px;
}
</style>

