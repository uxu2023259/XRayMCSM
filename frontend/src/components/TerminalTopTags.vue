<script setup lang="ts">
import { t } from "@/lang/i18n";
import {
  ApartmentOutlined,
  BlockOutlined,
  DashboardOutlined,
  HddOutlined
} from "@ant-design/icons-vue";
import { useLocalStorage } from "@vueuse/core";
import prettyBytes, { type Options as PrettyOptions } from "pretty-bytes";
import { computed, type Component } from "vue";

interface TerminalRuntimeInfo {
  cpuUsage?: number;
  memoryUsage?: number;
  memoryLimit?: number;
  memoryUsagePercent?: number;
  rxBytes?: number;
  txBytes?: number;
  rxRate?: number;
  txRate?: number;
  networkInterfaces?: string[];
  networkStatsSource?: "docker";
  storageUsage?: number;
  storageLimit?: number;
  processGuard?: {
    state:
      | "normal"
      | "checking"
      | "suspected_hang"
      | "recovering"
      | "crashed"
      | "restarting"
      | "recovery_failed"
      | "restart_limited";
    updatedAt: number;
    lastIncident?: "hang" | "crash";
    lastIncidentAt?: number;
    lastRecovery?: "resumed" | "restarted" | "failed";
    lastRecoveryAt?: number;
    restartCount: number;
  };
}

interface PerfCardItem {
  key: string;
  label: string;
  value: string;
  icon: Component;
  theme: string;
  barPercent: number;
  onClick?: () => void;
}

const props = defineProps<{
  info?: TerminalRuntimeInfo | null;
  isStopped: boolean;
}>();

const useByteUnit = useLocalStorage("useByteUnit", true);
const prettyBytesConfig: PrettyOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  binary: true
};

const formatMemoryUsage = (usage?: number, limit?: number) => {
  const fUsage = prettyBytes(usage ?? 0, prettyBytesConfig);
  const fLimit = prettyBytes(limit ?? 0, prettyBytesConfig);
  return limit ? `${fUsage} / ${fLimit}` : fUsage;
};

const formatNetworkSpeed = (bytes?: number) =>
  useByteUnit.value
    ? prettyBytes(bytes ?? 0, { ...prettyBytesConfig, binary: false }) + "/s"
    : prettyBytes((bytes ?? 0) * 8, { ...prettyBytesConfig, bits: true, binary: false }).replace(
        /bit$/,
        "b"
      ) + "ps";

const formatTrafficUsage = (bytes?: number) =>
  prettyBytes(bytes ?? 0, { ...prettyBytesConfig, binary: false });

const formatGuardTime = (timestamp: number) =>
  new Date(timestamp).toLocaleString("zh-CN", {
    hour12: false,
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

const guardStateText = {
  normal: "正常",
  checking: "探测中",
  suspected_hang: "疑似假死",
  recovering: "正在解除挂起",
  crashed: "已崩溃",
  restarting: "正在重启",
  recovery_failed: "恢复失败",
  restart_limited: "已达重启上限"
} as const;

const guardRecoveryText = {
  resumed: "已解除挂起",
  restarted: "已自动重启",
  failed: "恢复失败"
} as const;

const guardSummary = computed(() => {
  const guard = props.info?.processGuard;
  if (!guard) return null;
  const incident =
    guard.lastIncident && guard.lastIncidentAt
      ? `最近异常：${guard.lastIncident === "hang" ? "疑似假死" : "进程崩溃"}（${formatGuardTime(guard.lastIncidentAt)}）`
      : "最近异常：无";
  const recovery =
    guard.lastRecovery && guard.lastRecoveryAt
      ? `恢复结果：${guardRecoveryText[guard.lastRecovery]}（${formatGuardTime(guard.lastRecoveryAt)}）`
      : "恢复结果：无";
  const color =
    guard.state === "normal"
      ? "green"
      : guard.state === "checking"
      ? "blue"
      : guard.state === "recovering" || guard.state === "restarting"
      ? "orange"
      : "red";

  return {
    color,
    state: guardStateText[guard.state],
    detail: `${incident}；${recovery}；15 分钟内重启 ${guard.restartCount} 次`
  };
});

const cards = computed<PerfCardItem[]>(() => {
  const info = props.info;
  if (!info || props.isStopped) return [];

  const {
    cpuUsage,
    memoryUsage,
    memoryLimit,
    memoryUsagePercent,
    rxBytes,
    txBytes,
    rxRate,
    txRate,
    storageUsage,
    storageLimit
  } = info;

  const cpuStatus =
    cpuUsage != null && cpuUsage > 600
      ? "error"
      : cpuUsage != null && cpuUsage > 200
      ? "warning"
      : "normal";
  const cpuPercent = Math.min(parseInt(String(cpuUsage ?? 0)), 100);
  const memPercent = Math.min(memoryUsagePercent ?? 0, 100);
  const storagePercent =
    storageUsage && storageLimit ? Math.min((storageUsage / storageLimit) * 100, 100) : 0;

  const items: (PerfCardItem | null)[] = [
    cpuUsage != null
      ? {
          key: "cpu",
          label: t("TXT_CODE_b862a158"),
          value: `${parseInt(String(cpuUsage))}%`,
          icon: BlockOutlined,
          theme: `perf-card--cpu-${cpuStatus}`,
          barPercent: cpuPercent
        }
      : null,

    memoryUsage != null
      ? {
          key: "memory",
          label: t("TXT_CODE_593ee330"),
          value: formatMemoryUsage(memoryUsage, memoryLimit),
          icon: DashboardOutlined,
          theme: "perf-card--memory",
          barPercent: memPercent
        }
      : null,

    storageUsage
      ? {
          key: "disk",
          label: t("TXT_CODE_DISK_USAGE"),
          value: formatMemoryUsage(storageUsage || 0, storageLimit || 0),
          icon: HddOutlined,
          theme: "perf-card--disk",
          barPercent: storagePercent
        }
      : null,

    rxRate != null || txRate != null
      ? {
          key: "network-bandwidth",
          label: `${t("TXT_CODE_NETWORK_CURRENT")}`,
          value: `↓${formatNetworkSpeed(rxRate)} ↑${formatNetworkSpeed(txRate)}`,
          icon: ApartmentOutlined,
          theme: "perf-card--network",
          barPercent: 0,
          onClick: () => {
            useByteUnit.value = !useByteUnit.value;
          }
        }
      : null,

    rxBytes != null || txBytes != null
      ? {
          key: "network-traffic",
          label: `${t("TXT_CODE_NETWORK_TOTAL")}`,
          value: `↓${formatTrafficUsage(rxBytes)} ↑${formatTrafficUsage(txBytes)}`,
          icon: ApartmentOutlined,
          theme: "perf-card--network",
          barPercent: 0
        }
      : null
  ];

  return items.filter(Boolean) as PerfCardItem[];
});
</script>

<template>
  <div v-if="cards.length > 0 || guardSummary" class="terminal-top-tags">
    <div v-if="guardSummary" class="process-guard">
      <a-tag :color="guardSummary.color">进程保护：{{ guardSummary.state }}</a-tag>
      <span class="process-guard__detail">{{ guardSummary.detail }}</span>
    </div>
    <div v-if="cards.length > 0" class="perf-cards">
      <div
        v-for="card in cards"
        :key="card.key"
        class="perf-card"
        :class="card.theme"
        @click="card.onClick?.()"
      >
        <div class="perf-card__body">
          <div class="perf-card__icon">
            <component :is="card.icon" />
          </div>
          <div class="perf-card__info">
            <span class="perf-card__label">{{ card.label }}</span>
            <span class="perf-card__value">{{ card.value }}</span>
          </div>
        </div>
        <div class="perf-card__bar-track">
          <div class="perf-card__bar" :style="{ width: card.barPercent + '%' }"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.terminal-top-tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
}

.process-guard {
  min-height: 28px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-gray-7);
  font-size: 12px;
}

.process-guard__detail {
  white-space: nowrap;
}

.perf-cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;
}

.perf-card {
  user-select: none;
  min-width: 146px;
  height: 40px;
  border-radius: var(--button-radius);
  opacity: 1;
  background: var(--color-gray-1);
  border: 1px solid var(--color-gray-4);
  overflow: hidden;
  display: flex;
  flex-direction: column;

  &:hover {
    border-color: var(--color-blue-3);
  }
}

.perf-card__body {
  flex: 1;
  display: flex;
  align-items: center;
  padding: 4px 8px 0 6px;
  gap: 6px;
  min-width: 0;
}

.perf-card__icon {
  width: 22px;
  height: 22px;
  border-radius: var(--button-radius);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  flex-shrink: 0;
}

.perf-card__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
  overflow: hidden;
}

.perf-card__label {
  font-size: 10px;
  line-height: 1;
  color: var(--color-gray-7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.perf-card__value {
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.perf-card__bar-track {
  height: 3px;
  background: var(--color-gray-4);
  overflow: hidden;
}

.perf-card__bar {
  height: 100%;
  border-radius: 2px;
}

/* ---- CPU normal (blue) ---- */
.perf-card--cpu-normal {
  border-color: var(--color-gray-5);
  .perf-card__icon {
    background: var(--color-blue-1);
    color: var(--color-blue-5);
  }
  .perf-card__value {
    color: var(--color-blue-7);
  }
  .perf-card__bar {
    background: var(--color-blue-5);
  }
}

/* ---- CPU warning (gold) ---- */
.perf-card--cpu-warning {
  border-color: var(--color-gray-5);
  .perf-card__icon {
    background: var(--color-gold-1);
    color: var(--color-gold-6);
  }
  .perf-card__value {
    color: var(--color-gold-7);
  }
  .perf-card__bar {
    background: var(--color-gold-5);
  }
}

/* ---- CPU error (red) ---- */
.perf-card--cpu-error {
  border-color: var(--color-gray-5);
  .perf-card__icon {
    background: var(--color-red-1);
    color: var(--color-red-5);
  }
  .perf-card__value {
    color: var(--color-red-6);
  }
  .perf-card__bar {
    background: var(--color-red-5);
  }
}

/* ---- Memory (purple) ---- */
.perf-card--memory {
  border-color: var(--color-gray-5);
  .perf-card__icon {
    background: var(--color-purple-1);
    color: var(--color-purple-5);
  }
  .perf-card__value {
    color: var(--color-purple-6);
  }
  .perf-card__bar {
    background: var(--color-purple-5);
  }
}

/* ---- Disk (cyan) ---- */
.perf-card--disk {
  border-color: var(--color-gray-5);
  .perf-card__icon {
    background: var(--color-cyan-1);
    color: var(--color-cyan-6);
  }
  .perf-card__value {
    color: var(--color-cyan-7);
  }
  .perf-card__bar {
    background: var(--color-cyan-5);
  }
}

/* ---- Network (green) ---- */
.perf-card--network {
  cursor: pointer;
  border-color: var(--color-gray-5);
  .perf-card__icon {
    background: var(--color-green-1);
    color: var(--color-green-6);
  }
  .perf-card__value {
    color: var(--color-green-7);
  }
}

.perf-card__bar--flow {
  width: 35%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--color-green-4) 40%,
    var(--color-green-5) 60%,
    transparent 100%
  );
}
</style>
