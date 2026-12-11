<script setup lang="ts">
import { ref } from "vue";
import { dockerPortsArray } from "@/tools/common";
const props = defineProps<{
  dockerInfo?: IGlobalInstanceDockerConfig;
}>();

const open = ref(false);
const openDialog = () => {
  open.value = true;
};

defineExpose({
  openDialog
});
</script>

<template>
  <a-modal v-model:open="open" centered :title="'容器资源限制信息'" @ok="open = false">
    <a-descriptions :column="{ md: 2, sm: 2, xs: 1 }">
      <a-descriptions-item :label="'最大内存'">
        {{ props.dockerInfo?.memory }}MB
      </a-descriptions-item>
      <a-descriptions-item :label="'网络模式'">
        {{ props.dockerInfo?.networkMode }}
      </a-descriptions-item>
      <a-descriptions-item :label="'镜像名'">
        {{ props.dockerInfo?.image }}
      </a-descriptions-item>
      <a-descriptions-item :label="'容器名'">
        {{ props.dockerInfo?.containerName }}
      </a-descriptions-item>
      <a-descriptions-item v-if="props.dockerInfo?.ports" :label="'可用端口'">
        <div>
          <div
            v-for="(item, index) in dockerPortsArray(props?.dockerInfo.ports ?? [])"
            :key="index"
            style="margin-bottom: 2px"
          >
            <span>{{ "主机" }}: {{ item.host }}</span>
            <span style="margin-left: 6px">{{ "容器" }}: {{ item.container }}</span>
            <span style="margin-left: 8px">
              <a-tag color="green">{{ item.protocol.toUpperCase() }}</a-tag>
            </span>
          </div>
        </div>
      </a-descriptions-item>
    </a-descriptions>
  </a-modal>
</template>
