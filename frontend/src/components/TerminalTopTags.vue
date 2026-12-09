<script setup lang="ts">
import { t } from "@/lang/i18n";
import { useLocalStorage } from "@vueuse/core";
import prettyBytes, { type Options as PrettyOptions } from "pretty-bytes";
import { computed } from "vue";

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
  const theme =
    guard.state === "normal"
      ? "normal"
      : guard.state === "checking" || guard.state === "recovering" || guard.state === "restarting"
        ? "working"
        : guard.state === "suspected_hang"
          ? "warning"
          : "danger";

  return {
    theme,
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
          theme: `perf-card--cpu-${cpuStatus}`,
          barPercent: cpuPercent
        }
      : null,

    memoryUsage != null
      ? {
          key: "memory",
          label: t("TXT_CODE_593ee330"),
          value: formatMemoryUsage(memoryUsage, memoryLimit),
          theme: "perf-card--memory",
          barPercent: memPercent
        }
      : null,

    storageUsage
      ? {
          key: "disk",
          label: t("TXT_CODE_DISK_USAGE"),
          value: formatMemoryUsage(storageUsage || 0, storageLimit || 0),
          theme: "perf-card--disk",
          barPercent: storagePercent
        }
      : null,

    rxRate != null || txRate != null
      ? {
          key: "network-bandwidth",
          label: `${t("TXT_CODE_NETWORK_CURRENT")}`,
          value: `↓${formatNetworkSpeed(rxRate)} ↑${formatNetworkSpeed(txRate)}`,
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
    <div v-if="guardSummary" class="process-guard" role="group" aria-label="进程保护状态">
      <span class="process-guard__label">进程保护</span>
      <strong class="process-guard__state" :class="`process-guard__state--${guardSummary.theme}`">
        {{ guardSummary.state }}
      </strong>
      <span class="process-guard__detail">{{ guardSummary.detail }}</span>
    </div>
    <div v-if="cards.length > 0" class="perf-cards">
      <div
        v-for="card in cards"
        :key="card.key"
        class="perf-card"
        :class="[card.theme, { 'perf-card--interactive': card.onClick }]"
        :role="card.onClick ? 'button' : undefined"
        :tabindex="card.onClick ? 0 : undefined"
        :aria-label="card.onClick ? card.label + ': ' + card.value : undefined"
        @click="card.onClick?.()"
        @keydown.enter.prevent="card.onClick?.()"
        @keydown.space.prevent="card.onClick?.()"
      >
        <div class="perf-card__body">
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
  gap: 5px;
}

.process-guard {
  min-height: 26px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 7px;
  max-width: 100%;
  padding: 3px 6px;
  border: 1px solid #9eabb8;
  color: #263746;
  background: #f2f1ec;
  font-size: 12px;
}

.process-guard__label {
  color: #203b53;
  font-weight: bold;
}

.process-guard__state {
  padding: 1px 5px;
  border: 1px solid #8493a0;
  color: #203b53;
  background: #e7ebef;
  font-size: 12px;
  font-weight: bold;
  line-height: 1.3;
}

.process-guard__state--normal {
  border-color: #82947a;
  color: #263f20;
  background: #e5eee0;
}

.process-guard__state--working {
  border-color: #8194a4;
  color: #203b53;
  background: #d8e4f0;
}

.process-guard__state--warning {
  border-color: #ae9c5e;
  color: #5d490d;
  background: #f4edcf;
}

.process-guard__state--danger {
  border-color: #a77d76;
  color: #672b24;
  background: #f1dfdc;
}

.process-guard__detail {
  min-width: 0;
  overflow-wrap: anywhere;
  line-height: 1.4;
}

.perf-cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 3px;
}

.perf-card {
  user-select: none;
  min-width: 148px;
  height: 44px;
  opacity: 1;
  background: #f2f1ec;
  border: 1px solid #a0a8ad;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  &:hover {
    border-color: var(--card-border-hover-color);
  }
}

.perf-card__body {
  flex: 1;
  display: flex;
  align-items: center;
  padding: 4px 8px 0;
  gap: 0;
  min-width: 0;
}

.perf-card__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
  overflow: hidden;
}

.perf-card__label {
  font-size: 11px;
  line-height: 1.2;
  color: #454f57;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.perf-card__value {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.2;
  color: #1d3d59;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.perf-card__bar-track {
  height: 4px;
  border-top: 1px solid #b5b9bb;
  background: #d9dcdd;
  overflow: hidden;
}

.perf-card__bar {
  height: 100%;
  background: #315f86;
}

.perf-card--interactive {
  cursor: pointer;
}

.perf-card--interactive:focus-visible {
  outline: 1px dotted #000080;
  outline-offset: 1px;
}

.perf-card--interactive:active {
  background: #e2e9ef;
}

.perf-card--cpu-warning .perf-card__bar {
  background: #917515;
}

.perf-card--cpu-warning .perf-card__value {
  color: #654d09;
}

.perf-card--cpu-error .perf-card__bar {
  background: #8c3028;
}

.perf-card--cpu-error .perf-card__value {
  color: #672b24;
}

@media (max-width: 768px) {
  .terminal-top-tags {
    justify-content: flex-start;
  }

  .process-guard,
  .perf-cards {
    width: 100%;
    justify-content: flex-start;
  }

  .perf-card {
    flex: 1 1 148px;
  }
}
</style>
