<script setup lang="ts">
import { router } from "@/config/router";
import { useOperationLog } from "@/hooks/useOperationLog";
import { t } from "@/lang/i18n";
import type { LayoutCard } from "@/types";
import type { OperationLoggerItem } from "@/types/operationLog";
import { computed, onMounted, ref } from "vue";

const props = defineProps<{
  card: LayoutCard;
}>();

const { fetchData, formattedLogs } = useOperationLog();
const loading = ref(false);
const errorText = ref("");

const limit = computed(() => {
  const raw = Number(props.card.meta?.limit ?? 30);
  if (!Number.isFinite(raw)) return 30;
  return Math.min(100, Math.max(1, Math.floor(raw)));
});

const formatTime = (value: string) => {
  const timestamp = Number(value);
  const date = Number.isFinite(timestamp) ? new Date(timestamp) : new Date(value);
  if (Number.isNaN(date.getTime())) return t("TXT_CODE_OPERATION_LOG_CARD_EMPTY_VALUE");
  return date.toLocaleString();
};

const safeText = (value: unknown) => {
  if (value === undefined || value === null || value === "") {
    return t("TXT_CODE_OPERATION_LOG_CARD_EMPTY_VALUE");
  }
  return String(value);
};

const getLevelName = (level: OperationLoggerItem["operation_level"]) => {
  const map = {
    info: t("TXT_CODE_OPERATION_LOG_CARD_LEVEL_INFO"),
    warning: t("TXT_CODE_OPERATION_LOG_CARD_LEVEL_WARNING"),
    error: t("TXT_CODE_OPERATION_LOG_CARD_LEVEL_ERROR")
  };
  return map[level] ?? t("TXT_CODE_OPERATION_LOG_CARD_LEVEL_INFO");
};

const getResult = (item: OperationLoggerItem) => {
  if (item.operation_result) return item.operation_result;
  if (item.operation_level === "error") return t("TXT_CODE_operation_logger.resultFailed");
  if (item.operation_level === "warning") return t("TXT_CODE_OPERATION_LOG_CARD_LEVEL_WARNING");
  return t("TXT_CODE_operation_logger.resultSuccess");
};

const loadLogs = async () => {
  loading.value = true;
  errorText.value = "";
  try {
    await fetchData(limit.value);
  } catch (error) {
    console.error("加载操作日志失败", error);
    errorText.value = t("TXT_CODE_OPERATION_LOG_CARD_LOAD_FAILED");
  } finally {
    loading.value = false;
  }
};

onMounted(loadLogs);
</script>

<template>
  <CardPanel class="operation-log-card" style="height: 100%">
    <template #title>{{ card.title }}</template>
    <template #operator>
      <a-space size="small">
        <a-typography-text type="secondary" class="operation-log-limit">
          {{ t("TXT_CODE_OPERATION_LOG_CARD_RECENT", { count: limit }) }}
        </a-typography-text>
        <a-button size="small" :disabled="loading" @click="loadLogs">
          {{ loading ? t("TXT_CODE_OPERATION_LOG_CARD_LOADING") : t("TXT_CODE_OPERATION_LOG_CARD_REFRESH") }}
        </a-button>
        <a-button type="link" size="small" @click="router.push({ path: '/audit' })">
          {{ t("TXT_CODE_ac4ad8b0") }}
        </a-button>
      </a-space>
    </template>
    <template #body>
      <div class="operation-log-body">
        <a-alert
          v-if="errorText"
          type="warning"
          :message="errorText"
          class="operation-log-alert"
        />

        <a-empty
          v-else-if="!loading && formattedLogs.length === 0"
          :description="t('TXT_CODE_54469e02')"
        />

        <div v-else class="operation-log-list">
          <div
            v-for="item in formattedLogs"
            :key="item.operation_id"
            class="operation-log-item"
            :class="`operation-log-item--${item.operation_level}`"
          >
            <div class="operation-log-item__head">
              <span class="operation-log-time">{{ formatTime(item.operation_time) }}</span>
              <a-tag :color="item.color" class="operation-log-level">
                {{ getLevelName(item.operation_level) }}
              </a-tag>
            </div>

            <div class="operation-log-text">
              {{ item.text }}
            </div>

            <div class="operation-log-meta">
              <span>
                {{ t("TXT_CODE_OPERATION_LOG_CARD_USER") }}：{{ safeText(item.operator_name) }}
              </span>
              <span> {{ t("TXT_CODE_OPERATION_LOG_CARD_IP") }}：{{ safeText(item.operator_ip) }} </span>
              <span>
                {{ t("TXT_CODE_OPERATION_LOG_CARD_RESULT") }}：{{ getResult(item) }}
              </span>
              <span v-if="item.operation_reason">
                {{ t("TXT_CODE_OPERATION_LOG_CARD_REASON") }}：{{ item.operation_reason }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </CardPanel>
</template>

<style lang="scss" scoped>
.operation-log-card {
  height: 100%;
}

.operation-log-limit {
  font-size: 12px;
}

.operation-log-body {
  height: 100%;
  min-height: 0;
}

.operation-log-alert {
  margin-bottom: 8px;
}

.operation-log-list {
  height: 100%;
  overflow-y: auto;
  padding-right: 4px;
}

.operation-log-item {
  border: 1px solid var(--card-border-color);
  background: rgba(255, 255, 255, 0.02);
  padding: 10px 12px;
  margin-bottom: 8px;
  border-radius: var(--card-radius-small);
}

.operation-log-item--warning {
  border-left: 3px solid var(--color-gold-6);
}

.operation-log-item--error {
  border-left: 3px solid var(--color-red-6);
}

.operation-log-item--info {
  border-left: 3px solid var(--color-primary);
}

.operation-log-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.operation-log-time {
  color: var(--color-gray-7);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.operation-log-level {
  margin-right: 0;
}

.operation-log-text {
  color: var(--text-color);
  line-height: 1.6;
  font-size: 13px;
}

.operation-log-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin-top: 8px;
  color: var(--color-gray-7);
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 768px) {
  .operation-log-limit {
    display: none;
  }

  .operation-log-item__head {
    align-items: flex-start;
    flex-direction: column;
  }

  .operation-log-item {
    padding: 12px;
  }

  .operation-log-meta {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 5px;
  }
}
</style>
