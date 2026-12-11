<script setup lang="ts">
import BetweenMenus from "@/components/BetweenMenus.vue";
import { useScreen } from "@/hooks/useScreen";
import { reportErrorMsg } from "@/tools/validator";
import type { LayoutCard } from "@/types/index";
import { ref } from "vue";
import { useRemoteNode } from "../hooks/useRemoteNode";
import NodeDetailDialog from "./node/NodeDetailDialog.vue";
import NodeItem from "./node/NodeItem.vue";

defineProps<{
  card: LayoutCard;
}>();

const { isPhone } = useScreen();
const nodeDetailDialog = ref<InstanceType<typeof NodeDetailDialog>>();

const {
  operationForm,
  remoteNodes: remotes,
  refreshLoading,
  currentStatus,
  refresh: refreshOverviewInfo
} = useRemoteNode();

const refresh = async () => {
  try {
    refreshLoading.value = true;
    await refreshOverviewInfo();
  } catch (error: any) {
    reportErrorMsg(error.message);
  } finally {
    refreshLoading.value = false;
  }
};

const handleOpenDetailDialog = async () => {
  nodeDetailDialog.value?.openDialog();
};
</script>

<template>
  <div style="height: 100%" class="container">
    <a-row :gutter="[10, 10]" style="height: 100%">
      <a-col :span="24">
        <BetweenMenus>
          <template v-if="!isPhone" #left>
            <a-typography-title class="mb-0" :level="4">
              {{ card.title }}
            </a-typography-title>
          </template>
          <template #right>
            <a-button :disabled="refreshLoading" :loading="refreshLoading" @click="refresh">
              {{ "刷新" }}
            </a-button>
            <a-button type="primary" @click="handleOpenDetailDialog">
              {{ "新增节点" }}
            </a-button>
            <a-button href="https://docs.mcsmanager.com/" target="_black">
              {{ "使用手册" }}
            </a-button>
          </template>
          <template #center>
            <div class="search-input">
              <a-input-group compact>
                <a-select v-model:value="currentStatus" style="width: 112px">
                  <a-select-option value="all">
                    {{ "所有" }}
                  </a-select-option>
                  <a-select-option :value="true">
                    {{ "在线" }}
                  </a-select-option>
                  <a-select-option :value="false">
                    {{ "离线" }}
                  </a-select-option>
                </a-select>
                <a-input
                  v-model:value.trim="operationForm.name"
                  :placeholder="'根据节点名字搜索'"
                  style="width: calc(100% - 112px)"
                  @change="operationForm.current = 1"
                />
              </a-input-group>
            </div>
          </template>
        </BetweenMenus>
      </a-col>

      <a-col :span="24">
        <div class="desc">
          <a-typography-text type="secondary">
            {{ "远程节点上的应用实例的控制台，文件上传，文件下载都需要网页能够直接连接远程节点。" }}
            <br />
            {{ "因此必须避免使用除 localhost 外的局域网段任何 IP，必须使用外网 IP 或域名进行连接。" }}
          </a-typography-text>
          <div class="pagination">
            <a-pagination
              :current="operationForm.current"
              :total="operationForm.total"
              :page-size="operationForm.pageSize"
              show-size-changer
              @show-size-change="(current, size) => (operationForm.pageSize = size)"
              @change="operationForm.current = $event"
            ></a-pagination>
          </div>
        </div>
      </a-col>
      <a-col
        v-for="item in refreshLoading ? [] : remotes"
        :key="item.uuid + item.available + item.ip"
        :span="24"
        :lg="12"
      >
        <NodeItem :item="item"></NodeItem>
      </a-col>
    </a-row>
  </div>
  <NodeDetailDialog ref="nodeDetailDialog"></NodeDetailDialog>
</template>

<style lang="scss" scoped>
.search-input {
  text-align: center;
  width: 100%;
  max-width: 460px;
}

.desc {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius);
  background: var(--background-color-white);
}

@media (max-width: 992px) {
  .search-input {
    width: 100% !important;
    max-width: none;
  }

  .desc {
    flex-direction: column;
    .pagination {
      margin-top: 10px;
    }
  }
}
</style>
