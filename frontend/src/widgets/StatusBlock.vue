<script setup lang="ts">
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { useOverviewInfo } from "@/hooks/useOverviewInfo";
import { getProgressStrokeColor } from "@/tools/progressColor";
import type { LayoutCard } from "@/types";
import { computed } from "vue";

const props = defineProps<{
  card: LayoutCard;
}>();

const { state } = useOverviewInfo();
const { getMetaValue } = useLayoutCardTools(props.card);

const type = getMetaValue<string>("type");

interface BaseStatusItem {
  type: string;
  title: string;
}

interface NodeStatusItem extends BaseStatusItem {
  type: "node";
  available: number;
  total: number;
}

interface InstanceStatusItem extends BaseStatusItem {
  type: "instance";
  running: number;
  total: number;
}

interface UsersStatusItem extends BaseStatusItem {
  type: "users";
  loginFailed: number;
  logined: number;
}

interface SystemStatusItem extends BaseStatusItem {
  type: "system";
  cpuPercent: number;
  memUsedPercent: number;
  memUsedGB: number;
  memTotalGB: number;
}

type StatusItem = NodeStatusItem | InstanceStatusItem | UsersStatusItem | SystemStatusItem;

const computedStatusList = computed<StatusItem[]>(() => {
  if (!state.value) return [];

  const s = state.value;
  const memUsedPercent = Math.round(100 - Number(s.mem));
  const memTotalGB = Number((s.system.totalmem / 1024 / 1024 / 1024).toFixed(1));
  const memUsedGB = Number((memTotalGB - s.system.freemem / 1024 / 1024 / 1024).toFixed(1));

  return [
    {
      type: "node",
      title: "在线节点 / 总节点",
      available: s?.remoteCount?.available ?? 0,
      total: s?.remoteCount?.total ?? 0
    },
    {
      type: "instance",
      title: "正在运行数 / 全部实例总数",
      running: s.runningInstance,
      total: s.totalInstance
    },
    {
      type: "users",
      title: "登录失败次数 : 登录成功次数",
      loginFailed: s.record.loginFailed,
      logined: s.record.logined
    },
    {
      type: "system",
      title: "面板主机 CPU，RAM 使用率",
      cpuPercent: s.cpu,
      memUsedPercent,
      memUsedGB,
      memTotalGB
    }
  ];
});

const realStatus = computed(() => computedStatusList.value.find((v) => v.type === type));

const systemBars = computed(() => {
  const s = realStatus.value;
  if (!s || s.type !== "system") return [];
  return [
    { label: "CPU", percent: s.cpuPercent },
    {
      label: "内存",
      percent: s.memUsedPercent,
      detail: `${s.memUsedGB} GB / ${s.memTotalGB} GB`
    }
  ];
});

const breakInNeed = (a: number, b: number = 0) => {
  const bigger = a > b ? a : b;
  if (bigger >= 10000)
    return {
      display: "block"
    };
  else return "";
};
</script>

<template>
  <CardPanel class="StatusBlock" style="height: 100%">
    <template #title>{{ card.title }}</template>
    <template #body>
      <div class="status-header">
        <a-typography-text class="status-header__title color-info">
          {{ realStatus?.title }}
        </a-typography-text>
      </div>

      <!-- Nodes: progress bar + two tags -->
      <template v-if="realStatus?.type === 'node'">
        <div class="status-text">
          <span class="status-text__highlight" :style="breakInNeed(realStatus.total)">
            {{ realStatus.available }}
          </span>
          / {{ realStatus.total }}
        </div>
      </template>

      <!-- Instances: progress bar + two tags -->
      <template v-else-if="realStatus?.type === 'instance'">
        <div class="status-text mb-10">
          <span class="status-text__highlight" :style="breakInNeed(realStatus.total)">{{
            realStatus.running
          }}</span>
          / {{ realStatus.total }}
        </div>

        <a-progress
          :percent="
            realStatus.total ? Math.round((realStatus.running / realStatus.total) * 100) : 0
          "
          :stroke-color="
            getProgressStrokeColor(
              realStatus.total ? Math.round((realStatus.running / realStatus.total) * 100) : 0
            )
          "
          :show-info="false"
          :stroke-width="12"
          style="max-width: 60%"
        />
      </template>

      <!-- User login: two tags -->
      <template v-else-if="realStatus?.type === 'users'">
        <div class="status-text">
          <span
            class="status-text__highlight"
            :style="breakInNeed(realStatus.loginFailed, realStatus.logined)"
          >
            {{ realStatus.loginFailed }}
          </span>
          / {{ realStatus.logined }}
        </div>
      </template>

      <!-- System CPU / RAM -->
      <template v-else-if="realStatus?.type === 'system'">
        <div class="status-bars">
          <div v-for="bar in systemBars" :key="bar.label" class="status-bar-item">
            <div class="status-bar-label">
              <span>{{ bar.label }}</span>
              <div class="status-bar-value">
                <span class="status-bar-value__percent">{{ bar.percent }}%</span>
                <span v-if="bar.detail" class="status-bar-value__detail">{{ bar.detail }}</span>
              </div>
            </div>
            <a-progress
              :percent="bar.percent"
              :stroke-color="getProgressStrokeColor(bar.percent)"
              :stroke-width="12"
              :show-info="false"
            />
          </div>
        </div>
      </template>
    </template>
  </CardPanel>
</template>

<style lang="scss" scoped>
.status-text {
  font-size: 14px;
  font-weight: 400;
  letter-spacing: 0;
  color: var(--text-color-tertiary);

  &__highlight {
    font-size: 26px;
    font-weight: 700;
    color: var(--color-primary);
    font-variant-numeric: tabular-nums;
  }
}

.status-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;

  &__title {
    font-size: var(--font-body);
  }
}

.status-bars {
  display: flex;
  gap: 14px;
  margin-top: 4px;
  flex-direction: column;

  .status-bar-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .status-bar-value {
    display: flex;
    gap: 8px;
    align-items: center;

    &__percent {
      font-weight: 620;
    }

    &__detail {
      font-size: 12px;
      color: var(--text-color-tertiary);
    }
  }
}

.StatusBlock {
  position: relative;
}
</style>
