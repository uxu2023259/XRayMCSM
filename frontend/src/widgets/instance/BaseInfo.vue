<script setup lang="ts">
import { useInstanceInfo } from "@/hooks/useInstance";
import type { LayoutCard } from "@/types";
import { computed, onMounted, ref } from "vue";
import { GLOBAL_INSTANCE_NAME } from "../../config/const";
import { useLayoutCardTools } from "../../hooks/useCardTools";
import { parseTimestamp } from "../../tools/time";
import DockerInfo from "./dialogs/DockerInfo.vue";

const props = defineProps<{
  card: LayoutCard;
}>();

const DockerInfoDialog = ref<InstanceType<typeof DockerInfo>>();
const { getMetaOrRouteValue } = useLayoutCardTools(props.card);

const instanceId = getMetaOrRouteValue("instanceId");
const daemonId = getMetaOrRouteValue("daemonId");

const { statusText, isRunning, isStopped, instanceTypeText, instanceInfo, execute } =
  useInstanceInfo({
    instanceId,
    daemonId,
    autoRefresh: true
  });

const getInstanceName = computed(() => {
  if (instanceInfo.value?.config.nickname === GLOBAL_INSTANCE_NAME) {
    return "节点终端";
  } else {
    return instanceInfo.value?.config.nickname;
  }
});

const instanceGameServerInfo = computed(() => {
  if (instanceInfo.value?.info?.mcPingOnline) {
    return {
      players: `${instanceInfo.value?.info.currentPlayers} / ${instanceInfo.value?.info.maxPlayers}`,
      version: instanceInfo.value?.info.version
    };
  } else {
    return null;
  }
});

onMounted(async () => {
  if (instanceId && daemonId) {
    await execute({
      params: {
        uuid: instanceId,
        daemonId: daemonId
      }
    });
  }
});
</script>

<template>
  <!-- eslint-disable vue/html-indent -->
  <CardPanel class="containerWrapper" style="height: 100%">
    <template #title>
      {{ card.title }}
    </template>
    <template #body>
      <a-typography-paragraph>
        {{ "名称：" }}
        <span class="mr-10">{{ getInstanceName }}</span>
        <a-tag v-if="isRunning" color="green" class="tag">
          {{ statusText }}
        </a-tag>
        <a-tag v-else-if="isStopped" class="tag">
          {{ statusText }}
        </a-tag>
        <a-tag v-else class="tag" color="pink">
          {{ statusText }}
        </a-tag>
      </a-typography-paragraph>
      <a-typography-paragraph>
        <span>{{ "类型：" }}</span>
        <span>{{ instanceTypeText }}</span>
      </a-typography-paragraph>
      <a-typography-paragraph>
        <span>
          {{ "启动次数：" }}
          <a-tag v-if="Number(instanceInfo?.started) > 0">
            {{ instanceInfo?.started }}
          </a-tag>
          <span v-else>{{ instanceInfo?.started }}</span>
        </span>
      </a-typography-paragraph>
      <a-typography-paragraph>
        <span>
          {{ "自动重启次数: " }}
          <a-tag v-if="Number(instanceInfo?.autoRestarted) > 0" class="ml-6">
            {{ instanceInfo?.autoRestarted }}
          </a-tag>
          <span v-else class="ml-6">{{ instanceInfo?.autoRestarted }}</span>
        </span>
      </a-typography-paragraph>

      <a-typography-paragraph v-if="instanceGameServerInfo">
        <span>{{ "玩家数：" }}</span>
        <span>{{ instanceGameServerInfo.players }}</span>
      </a-typography-paragraph>
      <a-typography-paragraph v-if="instanceGameServerInfo">
        <span>
          {{ "游戏版本：" }}
        </span>
        <span>
          {{ instanceGameServerInfo.version }}
        </span>
      </a-typography-paragraph>

      <template v-if="instanceInfo?.config.processType === 'docker'">
        <a-typography-paragraph>
          {{ "资源限制：" }}
          <a href="javascript:;" @click="DockerInfoDialog?.openDialog()">
            {{ "查看" }}
          </a>
        </a-typography-paragraph>
      </template>
      <a-typography-paragraph v-if="Number(instanceInfo?.info?.allocatedPorts?.length) > 0">
        {{ "可用端口：" }}
        <div style="padding: 10px 0px 0px 16px">
          <div
            v-for="(item, index) in instanceInfo?.info?.allocatedPorts"
            :key="index"
            class="mb-4"
          >
            <span>
              <a-tag color="green">{{ item.protocol.toUpperCase() }}</a-tag>
            </span>
            <a-tag>
              <span>{{ "主机" }}: {{ item.host }}</span>
              <span class="ml-4"> {{ "容器" }}: {{ item.container }} </span>
            </a-tag>
          </div>
        </div>
      </a-typography-paragraph>

      <a-typography-paragraph>
        <span>{{ "到期时间：" }}</span>
        <span>{{ parseTimestamp(instanceInfo?.config.endTime) || "无限制" }}</span>
      </a-typography-paragraph>
      <a-typography-paragraph v-if="!instanceGameServerInfo">
        {{ "创建时间：" }}{{ parseTimestamp(instanceInfo?.config.createDatetime) }}
      </a-typography-paragraph>
      <a-typography-paragraph>
        {{ "最后启动：" }}{{ parseTimestamp(instanceInfo?.config.lastDatetime) }}
      </a-typography-paragraph>
      <a-typography-paragraph v-if="!instanceGameServerInfo">
        <span>{{ "输出编码：" }}{{ instanceInfo?.config.oe.toUpperCase() }} </span>
        <span class="ml-6">
          {{ "输入编码：" }}{{ instanceInfo?.config.ie.toUpperCase() }}
        </span>
      </a-typography-paragraph>
      <a-typography-paragraph>
        <a-typography-text :title="instanceInfo?.instanceUuid">
          {{ "实例ID：" }}
        </a-typography-text>
        <a-typography-text :copyable="{ text: instanceInfo?.instanceUuid }">
          <template #copyableIcon="{ copied }">
            {{ copied ? "复制成功" : "复制" }}
          </template>
        </a-typography-text>
        <a-typography-text class="ml-20" :title="daemonId">
          {{ "节点ID：" }}
        </a-typography-text>
        <a-typography-text :copyable="{ text: daemonId }">
          <template #copyableIcon="{ copied }">
            {{ copied ? "复制成功" : "复制" }}
          </template>
        </a-typography-text>
      </a-typography-paragraph>
      <a-typography-paragraph v-if="instanceInfo?.config.tag.length">
        <details open>
          <summary>{{ "标签" }}:</summary>
          <a-tag
            v-for="tag in instanceInfo.config.tag"
            :key="tag"
            class="m-4"
            style="display: inline-block"
          >
            {{ tag }}
          </a-tag>
        </details>
      </a-typography-paragraph>
    </template>
  </CardPanel>

  <DockerInfo ref="DockerInfoDialog" :docker-info="instanceInfo?.config.docker" />
</template>
