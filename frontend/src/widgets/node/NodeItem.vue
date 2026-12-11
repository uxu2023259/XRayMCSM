<script setup lang="ts">
import CardPanel from "@/components/CardPanel.vue";
import IconBtn from "@/components/IconBtn.vue";
import NodeSimpleChart from "@/components/NodeSimpleChart.vue";
import { GLOBAL_INSTANCE_UUID } from "@/config/const";
import { useAppRouters } from "@/hooks/useAppRouters";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { useOverviewInfo, type ComputedNodeInfo } from "@/hooks/useOverviewInfo";
import { SocketStatus, useSocketIoClient } from "@/hooks/useSocketIo";
import { connectNode } from "@/services/apis";
import { arrayFilter } from "@/tools/array";
import { reportErrorMsg } from "@/tools/validator";
import { hasVersionUpdate } from "@/tools/version";
import type { LayoutCard } from "@/types";
import { message } from "ant-design-vue";
import { computed, onMounted, ref } from "vue";
import NodeDetailDialog from "./NodeDetailDialog.vue";

const { testFrontendSocket, socketStatus } = useSocketIoClient();

const nodeDetailDialog = ref<InstanceType<typeof NodeDetailDialog>>();

const props = defineProps<{
  item?: ComputedNodeInfo;
  card?: LayoutCard;
}>();

const { state: AllDaemonData } = useOverviewInfo();

const itemDaemonId = ref<string>();
const specifiedDaemonVersion = computed(() => AllDaemonData.value?.specifiedDaemonVersion);

const remoteNode = computed(() => {
  const myDaemon = AllDaemonData.value?.remote.find((node) => {
    return node.uuid === itemDaemonId.value;
  });
  return myDaemon ?? props.item;
});

if (props.card) {
  const { getMetaOrRouteValue } = useLayoutCardTools(props.card);
  const daemonId = getMetaOrRouteValue("daemonId");
  if (daemonId) {
    itemDaemonId.value = daemonId;
  }
}

const tryConnectNode = async (uuid: string, showMsg = true) => {
  const { execute } = connectNode();
  try {
    await execute({
      params: {
        uuid: uuid
      }
    });
    if (showMsg) message.success("操作成功");
  } catch (error: any) {
    reportErrorMsg("操作失败");
  }
};

const { toPage } = useAppRouters();

const detailList = (node: ComputedNodeInfo) => [
  {
    title: "连接地址",
    value: `${node.ip}:${node.port}`
  },
  {
    title: "节点状态",
    value: node.available ? "在线" : "离线",
    warn: node.available === false,
    success: node.available === true,
    warnText: "无法与远程节点建立网络连接，请检查远程节点是否运行正常？网络是否正确配置？"
  },
  {
    title: "网页直连",
    value:
      socketStatus.value === SocketStatus.Connected
        ? "正常"
        : "异常",
    warn: socketStatus.value === SocketStatus.Error,
    success: socketStatus.value === SocketStatus.Connected,
    loading: socketStatus.value === SocketStatus.Connecting,
    warnText: "网页前端无法与节点建立 WebSocket 连接，请检查网络代理配置或防火墙配置！"
  },
  {
    title: "实例状态",
    value: node.instanceStatus
  },

  {
    title: "平台",
    value: node.platformText
  },
  {
    title: "版本",
    value:
      node.version?.toLowerCase() === "unknown" ? "未知" : node.version,
    success: !hasVersionUpdate(specifiedDaemonVersion.value, node.version),
    warn: hasVersionUpdate(specifiedDaemonVersion.value, node.version) && node.available,
    warnText: "远程节点版本与面板端所需版本不一致，这可能会导致工作异常，请立即更新远程节点！"
  },
  {
    title: "节点 ID",
    value: node.uuid,
    onlyCopy: true
  }
];

const nodeOperations = computed(() =>
  arrayFilter([
    {
      title: "文件管理",
      click: (item: ComputedNodeInfo) => {
        const daemonId = item.uuid;
        const instanceId = GLOBAL_INSTANCE_UUID;
        toPage({
          path: "/instances/terminal/files",
          query: {
            daemonId,
            instanceId
          }
        });
      },
      condition: () => remoteNode.value!.available
    },
    {
      title: "终端",
      click: (item: ComputedNodeInfo) => {
        const daemonId = item.uuid;
        const instanceId = GLOBAL_INSTANCE_UUID;
        toPage({
          path: "/instances/terminal",
          query: {
            daemonId,
            instanceId
          }
        });
      },
      condition: () => remoteNode.value!.available
    },
    {
      title: "镜像管理",
      click: (item: ComputedNodeInfo) => {
        const daemonId = item.uuid;
        toPage({
          path: "/node/image",
          query: {
            daemonId
          }
        });
      },
      condition: () => remoteNode.value!.available
    },
    {
      title: "重新连接",
      click: async (node: ComputedNodeInfo) => {
        await tryConnectNode(node.uuid);
      },
      condition: () => !remoteNode.value!.available
    },
    {
      title: "设置",
      click: (node: ComputedNodeInfo) => {
        nodeDetailDialog.value?.openDialog(node, node.uuid);
      }
    }
  ])
);

onMounted(() => {
  testFrontendSocket(remoteNode.value);
});
</script>

<template>
  <div style="height: 100%" class="container">
    <CardPanel style="height: 100%">
      <template #title>
        <div class="flex-center">
          <span :class="{ 'color-danger': !remoteNode?.available }">
            {{ remoteNode?.remarks || remoteNode?.ip }}
          </span>
        </div>
      </template>
      <template v-if="remoteNode" #operator>
        <span
          v-for="operation in nodeOperations"
          :key="operation.title"
          size="default"
          class="mr-2"
        >
          <IconBtn
            :title="operation.title"
            @click="remoteNode && operation.click(remoteNode)"
          ></IconBtn>
        </span>
      </template>
      <template v-if="remoteNode" #body>
        <a-row :gutter="[8, 0]" class="mt-2 node-detail-grid">
          <a-col
            v-for="detail in detailList(remoteNode)"
            :key="detail.title + detail.value"
            :span="6"
          >
            <a-typography-paragraph>
              <div :title="detail.onlyCopy ? detail.value : ''">
                {{ detail.title }}
              </div>

              <div v-if="detail.onlyCopy">
                <a-typography-text :copyable="{ text: detail.value ?? '' }">
                  <template #copyableIcon="{ copied }">
                    {{ copied ? "复制成功" : "复制" }}
                  </template>
                </a-typography-text>
              </div>
              <div v-else style="font-size: 13px">
                <a-tooltip v-if="detail.warn && detail.value">
                  <template #title>
                    {{ detail.warnText }}
                  </template>
                  <span class="color-danger">{{ detail.value }}</span>
                </a-tooltip>
                <span v-else-if="detail.loading">
                  <span role="status" aria-live="polite">{{ "数据加载中..." }}</span>
                </span>
                <span v-else-if="detail.success">
                  <span class="color-success">{{ detail.value }}</span>
                </span>
                <span v-else style="white-space: pre-wrap">{{
                  String(detail.value ?? "").trim() ? detail.value : "--"
                }}</span>
              </div>
            </a-typography-paragraph>
          </a-col>
        </a-row>
        <NodeSimpleChart
          class="mt-8"
          :cpu-usage="remoteNode.cpuInfo ?? ''"
          :mem-usage="remoteNode.memText ?? ''"
          :cpu-data="remoteNode.cpuChartData ?? []"
          :mem-data="remoteNode.memChartData ?? []"
        />
      </template>
    </CardPanel>
  </div>
  <NodeDetailDialog ref="nodeDetailDialog"></NodeDetailDialog>
</template>

<style lang="scss" scoped>
.search-input {
  text-align: center;
  width: 100%;
  max-width: 460px;
}

.node-detail-grid {
  :deep(.ant-typography) {
    margin-bottom: 4px;
    font-size: 12px;
    line-height: 1.35;
  }
}

@media (max-width: 992px) {
  .search-input {
    text-align: center;
    width: 100% !important;
    max-width: none;
  }

  .node-detail-grid {
    :deep(.ant-col) {
      flex: 0 0 50%;
      max-width: 50%;
      min-width: 0;
    }
  }
}

@media (max-width: 420px) {
  .node-detail-grid {
    :deep(.ant-col) {
      flex-basis: 100%;
      max-width: 100%;
    }
  }
}
</style>
