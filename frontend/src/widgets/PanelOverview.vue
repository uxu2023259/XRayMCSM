<script setup lang="ts">
import DataStatistic from "@/components/DataStatistic.vue";
import { useOverviewInfo } from "@/hooks/useOverviewInfo";
import { arrayFilter } from "@/tools/array";
import type { LayoutCard } from "@/types";
import { computed } from "vue";

interface OverviewTextItem {
  type: "text";
  title: string;
  value: string;
  condition?: () => boolean;
}

interface OverviewMemoryItem {
  type: "memory";
  title: string;
  used: number;
  total: number;
  condition?: () => boolean;
}

interface OverviewCpuItem {
  type: "cpu";
  title: string;
  percent: number;
  condition?: () => boolean;
}

interface OverviewLoadAvgItem {
  type: "loadavg";
  title: string;
  values: [number, number, number];
  condition?: () => boolean;
}

type OverviewItem = OverviewTextItem | OverviewMemoryItem | OverviewCpuItem | OverviewLoadAvgItem;

defineProps<{
  card: LayoutCard;
}>();

const { state } = useOverviewInfo();

const displayVersion = (value?: string) => {
  if (!value) return "--";
  return value.toLowerCase() === "unknown" ? "未知" : value;
};

const overviewList = computed(() => {
  if (!state.value) {
    return [
      {
        type: "text" as const,
        title: "数据加载中...",
        value: ""
      }
    ];
  }

  const { system, version, record, specifiedDaemonVersion, process } = state.value;
  const free = Number((system.freemem / 1024 / 1024 / 1024).toFixed(1));
  const totalMem = Number((system.totalmem / 1024 / 1024 / 1024).toFixed(1));
  const usedMem = Number(Number(totalMem) - Number(free));
  const cpuPercent = Math.min(100, Math.round((state.value as { cpu?: number }).cpu ?? 0));

  const items: (OverviewItem & { condition?: () => boolean })[] = [
    {
      type: "text",
      title: "Node 环境版本",
      value: system.node
    },
    {
      type: "text",
      title: "面板版本",
      value: displayVersion(version)
    },
    {
      type: "text",
      title: "对应的节点版本",
      value: displayVersion(specifiedDaemonVersion)
    },
    {
      type: "text",
      title: "进程用户名",
      value: system.user.username
    },
    {
      type: "text",
      title: "面板时间",
      value: new Date(system.time).toLocaleString()
    },
    {
      type: "text",
      title: "浏览器时间",
      value: new Date().toLocaleString()
    },
    {
      type: "text",
      title: "临时封禁IP数",
      value: String(record.banips)
    },
    {
      type: "text",
      title: "已阻止的访问",
      value: String(record.illegalAccess)
    },
    {
      type: "memory",
      title: "内存",
      used: usedMem,
      total: totalMem
    },
    {
      type: "cpu",
      title: "CPU",
      percent: cpuPercent
    },
    {
      type: "loadavg",
      title: "负载平均值",
      values: system.loadavg.map((v) => Number(Number(v).toFixed(2))) as [number, number, number],
      condition: () => !system.type.toLowerCase().includes("windows")
    },
    {
      type: "text",
      title: "面板端使用内存量",
      value: `${(process.memory / 1024 / 1024).toFixed(1)}MB`
    },
    {
      type: "text",
      title: "主机名",
      value: system.hostname
    },
    {
      type: "text",
      title: "系统版本",
      value: `${
        system.version.length > 16 ? system.version.slice(0, 16) + "..." : system.version
      } ${system.release}`
    },
    {
      type: "text",
      title: "系统类型",
      value: `${system.type} ${system.platform}`
    }
  ];

  return arrayFilter(items);
});
</script>

<template>
  <div class="panel-overview">
    <CardPanel style="height: 100%">
      <template #title>{{ card.title }}</template>
      <template #body>
        <a-row :gutter="[10, 10]">
          <a-col
            v-for="(item, index) in overviewList"
            :key="`${item.title}-${index}`"
            :span="12"
            :md="12"
            :lg="6"
          >
            <!-- Memory: progress bar + percent and value -->
            <div v-if="item.type === 'memory'" class="overview-item overview-item--progress">
              <div class="overview-item__title">
                <span style="opacity: 0.7">{{ item.title }}</span>
              </div>
              <div class="overview-item__value">
                <span class="overview-item__percent">
                  {{ item.total > 0 ? Math.round((item.used / item.total) * 100) : 0 }}%
                </span>
                <span class="overview-item__unit">
                  {{ item.used.toFixed(1) }} GB / {{ item.total.toFixed(1) }} GB
                </span>
              </div>
            </div>

            <!-- CPU: progress bar + percent and value -->
            <div v-else-if="item.type === 'cpu'" class="overview-item overview-item--progress">
              <div class="overview-item__title">
                <span style="opacity: 0.7">{{ item.title }}</span>
              </div>

              <div class="overview-item__value">
                <span class="overview-item__percent">{{ item.percent }}%</span>
              </div>
            </div>

            <!-- Load Average: three tags with separator -->
            <div v-else-if="item.type === 'loadavg'" class="overview-item overview-item--loadavg">
              <div class="overview-item__title">
                <span style="opacity: 0.7">{{ item.title }}</span>
              </div>
              <div class="loadavg-tags">
                <template v-for="(v, i) in item.values" :key="i">
                  <a-tag
                    :color="i === 0 ? 'green' : i === 1 ? 'gold' : 'volcano'"
                    class="loadavg-tag"
                  >
                    {{ v.toFixed(2) }}
                  </a-tag>
                  <span v-if="i < item.values.length - 1" class="loadavg-sep">·</span>
                </template>
              </div>
            </div>

            <!-- Other numeric metrics -->
            <DataStatistic v-else :title="item.title" :value="item.value" />
          </a-col>
        </a-row>
      </template>
    </CardPanel>
  </div>
</template>

<style lang="scss" scoped>
.panel-overview {
  height: 100%;
}

.overview-item {
  min-height: 64px;
  padding: 8px 10px;
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius-small);
  background: #fff;
  transition: border-color 0.12s linear, background-color 0.12s linear;

  &:hover {
    border-color: var(--card-border-hover-color);
    background: #f3f6f8;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-color-secondary);
    font-size: 12px;
    margin-bottom: 4px;
  }

  &__value {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px;
    margin-top: 8px;
    color: var(--text-color);
    font-size: 16px;

    .overview-item__percent {
    font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .overview-item__unit {
      opacity: 0.9;
    }
  }

  &--progress {
    .ant-progress {
      margin-bottom: 0;
    }

    :deep(.ant-progress-outer),
    :deep(.ant-progress-inner) {
      border-radius: 0;
    }
  }

  &--loadavg {
    .loadavg-tags {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 4px;

      .loadavg-tag {
        margin: 0;
        font-variant-numeric: tabular-nums;
      }

      .loadavg-sep {
        color: var(--color-gary-4);
        font-size: 12px;
        margin: 0 2px;
      }
    }
  }
}
</style>
