<script setup lang="ts">
import { useDialog } from "@/hooks/useDialog";
import type { ComputedNodeInfo } from "@/hooks/useOverviewInfo";
import { useRemoteNode } from "@/hooks/useRemoteNode";
import { reportErrorMsg } from "@/tools/validator";
import type { MountComponent } from "@/types";
import { computed, onMounted, ref } from "vue";

interface Props extends MountComponent<ComputedNodeInfo> {
  targetPlatforms?: string[];
}

const props = defineProps<Props>();

const { isVisible, openDialog, cancel, submit } = useDialog<ComputedNodeInfo>(props);

// 获取可用节点
const { response, refresh: refreshOverviewInfo } = useRemoteNode();

const availableNodes = ref<ComputedNodeInfo[]>([]);

// check node is supported target platforms
const isNodeSupported = (node: ComputedNodeInfo): boolean => {
  if (!props.targetPlatforms || props.targetPlatforms.length === 0) {
    return true;
  }
  
  if (!node.dockerPlatforms || node.dockerPlatforms.length === 0) {
    return false;
  }
  return node.dockerPlatforms?.some((platform) => props.targetPlatforms?.includes(platform));
};

// sorted nodes list: supported nodes first, unsupported nodes last
const sortedNodes = computed(() => {
  const nodes = [...availableNodes.value];
  return nodes.sort((a, b) => {
    const aSupported = isNodeSupported(a);
    const bSupported = isNodeSupported(b);
    if (aSupported === bSupported) return 0;
    return aSupported ? -1 : 1;
  });
});

const selectNode = (node: ComputedNodeInfo) => {
  if (!node.available) {
    reportErrorMsg("请选择一个可用的节点！");
    return;
  }
  submit(node);
};

onMounted(async () => {
  await refreshOverviewInfo();
  availableNodes.value = response.value?.remote?.filter((node) => node.available) || [];
});

defineExpose({
  openDialog
});
</script>

<template>
  <a-modal
    v-model:open="isVisible"
    :title="'选择节点'"
    :width="840"
    :footer="null"
    :destroy-on-close="true"
    @cancel="cancel"
  >
    <div class="node-select-container">
      <a-typography-paragraph>
        {{ "请选择一个可用的节点。" }}
      </a-typography-paragraph>
      <div class="node-grid">
        <div v-if="availableNodes.length === 0">
          <div class="justify-center" flex-center>
            <div>
              <div class="mb-2">
                <p style="opacity: 0.8">
                  {{ "无法找到可用的远程节点，请前往节点页面连接你的节点，如果您不知道如何做，请尝试重新安装面板。" }}
                </p>
              </div>
              <div>
                <a-button type="primary" @click="selectNode(availableNodes[0])">
                  {{ "前往节点页" }}
                </a-button>
              </div>
            </div>
          </div>
        </div>
        <div
          v-for="item in sortedNodes"
          v-else
          :key="item.uuid + item.remarks + item.ip"
          :data-ip="item.ip"
          :data-uuid="item.uuid"
          class="node-item"
          :class="{ 'node-unsupported': props.targetPlatforms && props.targetPlatforms.length > 0 && !isNodeSupported(item) }"
          @click="selectNode(item)"
        >
          <div class="node-content">
            <div class="node-header">
              <span class="node-name">{{ item.remarks || `${item.ip}:${item.port}` }}</span>
              <div class="node-tags">
                <a-tag v-if="item.available" color="green">{{ "可用" }}</a-tag>
                <a-tag v-else color="red">{{ "不可用" }}</a-tag>
                <a-tag
                  v-if="props.targetPlatforms && props.targetPlatforms.length > 0 && !isNodeSupported(item)"
                  color="orange"
                >
                  {{ "平台不支持" }}
                </a-tag>
              </div>
            </div>
            <div class="node-details">
              <span>ID: {{ item.uuid }}</span>
              <span>{{ "平台" }}: {{ item?.platformText }}</span>
              <span
                :class="{
                  'node-warning-text': props.targetPlatforms && props.targetPlatforms.length > 0 && !isNodeSupported(item)
                }"
              >
                <template v-if="props.targetPlatforms && props.targetPlatforms.length > 0 && !isNodeSupported(item)">
                </template>
                Docker platforms: {{ item?.dockerPlatforms?.join(",") || "--" }}
              </span>
              <span>{{ "IP 地址" }}: {{ item.ip }}:{{ item.port }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<style lang="scss" scoped>
.node-select-container {
  max-height: 600px;
  overflow-y: auto;
  padding-right: 4px;
  .node-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .node-item {
    cursor: pointer;
    padding: 12px;
    border-radius: 8px;
    transition: all 0.3s ease;
    background-color: var(--color-gray-2);
    border: 1px solid var(--card-border-color);

    &:hover {
      background-color: var(--color-gray-4);
      border-color: var(--card-border-hover-color);
    }

    &.node-unsupported {
      border-color: var(--color-warning);
      background-color: var(--color-warning-bg, rgba(255, 193, 7, 0.1));
    }

    .node-content {
      .node-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;

        .node-name {
          font-weight: 600;
          color: var(--color-gray-10);
          flex: 1;
          margin-right: 8px;
        }

        .node-tags {
          display: flex;
          gap: 4px;
          align-items: center;
        }
      }

      .node-details {
        display: flex;
        flex-direction: column;
        gap: 4px;
        color: var(--color-gray-8);
        font-size: 12px;

        .node-warning-text {
          color: var(--color-warning, #faad14);
          font-weight: 500;
        }
      }
    }
  }
}
</style>
