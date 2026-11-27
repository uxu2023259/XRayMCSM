<script setup lang="ts">
import { WarningOutlined } from "@ant-design/icons-vue";
import { computed } from "vue";

interface RecycleBinSource {
  key: string;
  node: string;
  instance: string;
  total: number;
  error?: string;
}

interface RecycleBinItem {
  id: string;
  path: string;
  deletedAt: string;
}

const props = defineProps<{
  sources: RecycleBinSource[];
  items: RecycleBinItem[];
  selected: string;
  page: number;
  pageSize: number;
  total: number;
  loading: boolean;
  clearing: boolean;
  error: string;
  feedback: string;
  canClear: boolean;
}>();

const emit = defineEmits<{
  refresh: [];
  select: [key: string];
  page: [page: number];
  clear: [];
}>();

const selectedSource = computed(() =>
  props.sources.find((source) => source.key === props.selected)
);

const pageCount = computed(() => {
  const pageSize = Math.max(1, props.pageSize);
  return Math.max(1, Math.ceil(props.total / pageSize));
});

const currentPage = computed(() => Math.min(Math.max(props.page, 0), pageCount.value - 1));

const pageSummary = computed(() => {
  if (props.total === 0) return "暂无记录";

  const pageSize = Math.max(1, props.pageSize);
  const start = currentPage.value * pageSize + 1;
  const end = Math.min(start + pageSize - 1, props.total);
  return `${start}–${end} / ${props.total}`;
});

const selectSource = (source: RecycleBinSource) => {
  if (props.loading || props.clearing || source.key === props.selected) return;
  emit("select", source.key);
};

const goToPage = (target: number) => {
  if (
    props.loading ||
    props.clearing ||
    target < 0 ||
    target >= pageCount.value ||
    target === currentPage.value
  ) {
    return;
  }
  emit("page", target);
};

const clearAll = () => {
  if (!props.canClear || props.loading || props.clearing) return;
  emit("clear");
};

const formatDeletedAt = (value: string) => {
  if (!value) return "时间未知";
  const timestamp = new Date(value);
  if (Number.isNaN(timestamp.getTime())) return value;

  const pad = (part: number) => String(part).padStart(2, "0");
  const date = `${timestamp.getFullYear()}-${pad(timestamp.getMonth() + 1)}-${pad(
    timestamp.getDate()
  )}`;
  const time = `${pad(timestamp.getHours())}:${pad(timestamp.getMinutes())}:${pad(
    timestamp.getSeconds()
  )}`;
  return `${date} ${time}`;
};
</script>

<template>
  <section class="recycle-bin" :aria-busy="loading || clearing">
    <header class="recycle-bin__header">
      <div class="recycle-bin__heading">
        <h2>回收站</h2>
        <p>选择一个节点实例，查看其已删除文件。</p>
      </div>

      <div class="recycle-bin__actions">
        <a-button :disabled="loading || clearing" :loading="loading" @click="emit('refresh')">
          刷新
        </a-button>
        <a-button
          danger
          :loading="clearing"
          :disabled="!canClear || loading || clearing"
          :title="canClear ? '清空当前实例的回收站' : '当前没有可清空的内容'"
          @click="clearAll"
        >
          清空全部
        </a-button>
      </div>
    </header>

    <div v-if="error" class="notice notice--error" role="alert">
      <WarningOutlined aria-hidden="true" />
      <span>读取失败：{{ error }}</span>
    </div>
    <div v-if="feedback" class="notice" role="status" style="white-space: pre-line">
      <span>{{ feedback }}</span>
    </div>
    <div v-else-if="loading" class="notice notice--loading" role="status">
      <span class="notice__pulse" aria-hidden="true"></span>
      <span>正在读取回收站…</span>
    </div>
    <div v-else-if="clearing" class="notice notice--loading" role="status">
      <span class="notice__pulse" aria-hidden="true"></span>
      <span>正在清空回收站…</span>
    </div>

    <div class="recycle-bin__body">
      <aside class="sources" aria-labelledby="recycle-sources-title">
        <div class="pane-heading">
          <h3 id="recycle-sources-title">节点与实例</h3>
          <span>{{ sources.length }} 个回收站</span>
        </div>

        <div v-if="sources.length === 0" class="pane-empty">
          <p>没有可查看的回收站。</p>
          <button type="button" :disabled="loading || clearing" @click="emit('refresh')">
            刷新节点
          </button>
        </div>

        <ul v-else class="source-list">
          <li v-for="source in sources" :key="source.key">
            <button
              type="button"
              class="source-row"
              :class="{ 'source-row--active': source.key === selected }"
              :aria-pressed="source.key === selected"
              :disabled="loading || clearing"
              @click="selectSource(source)"
            >
              <span class="source-row__main">
                <span class="source-row__node" :title="source.node">
                  {{ source.node || "未命名节点" }}
                </span>
                <span class="source-row__total">{{ source.total }} 项</span>
              </span>
              <span class="source-row__instance" :title="source.instance">
                {{ source.instance || "未命名实例" }}
              </span>
              <span v-if="source.error" class="source-row__error">
                <WarningOutlined aria-hidden="true" />
                <span>{{ source.error }}</span>
              </span>
            </button>
          </li>
        </ul>
      </aside>

      <div class="records">
        <div class="records__heading">
          <div class="selection-summary">
            <span class="selection-summary__label">当前回收站</span>
            <strong v-if="selectedSource" :title="selectedSource.instance">
              {{ selectedSource.node }} / {{ selectedSource.instance }}
            </strong>
            <strong v-else>尚未选择</strong>
          </div>
          <span class="records__total">共 {{ total }} 项</span>
        </div>

        <div v-if="!selected" class="records__empty">
          <p>从左侧选择节点实例后查看记录。</p>
        </div>
        <div v-else-if="items.length === 0 && !loading" class="records__empty">
          <p>{{ error ? "记录暂时无法读取。" : "这个回收站里没有文件。" }}</p>
        </div>
        <ul v-else class="record-list" :class="{ 'record-list--loading': loading }">
          <li v-for="item in items" :key="item.id" class="record">
            <div class="record__path" :title="item.path">
              {{ item.path }}
            </div>
            <time class="record__time" :datetime="item.deletedAt">
              删除于 {{ formatDeletedAt(item.deletedAt) }}
            </time>
          </li>
        </ul>

        <footer class="records__footer">
          <span class="page-summary">{{ pageSummary }}</span>
          <nav class="page-controls" aria-label="回收站分页">
            <a-button
              size="small"
              :disabled="loading || clearing || currentPage === 0"
              @click="goToPage(currentPage - 1)"
            >
              上一页
            </a-button>
            <span class="page-indicator"> {{ currentPage + 1 }} / {{ pageCount }} </span>
            <a-button
              size="small"
              :disabled="loading || clearing || currentPage >= pageCount - 1"
              @click="goToPage(currentPage + 1)"
            >
              下一页
            </a-button>
          </nav>
        </footer>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.recycle-bin {
  overflow: hidden;
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius-small);
  background: var(--background-color-white);
  color: var(--text-color);
}

.recycle-bin__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--card-border-color);
}

.recycle-bin__heading {
  min-width: 0;

  h2 {
    margin: 0;
    color: var(--text-color);
    font-size: 17px;
    font-weight: 650;
    line-height: 1.4;
  }

  p {
    margin: 3px 0 0;
    color: var(--text-color-secondary);
    font-size: 13px;
    line-height: 1.45;
  }
}

.recycle-bin__actions {
  display: flex;
  flex: none;
  gap: 8px;
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 18px;
  border-bottom: 1px solid var(--card-border-color);
  font-size: 13px;
  line-height: 1.45;
  overflow-wrap: anywhere;

  .anticon {
    flex: none;
    margin-top: 2px;
  }
}

.notice--error {
  background: var(--color-red-1);
  color: var(--color-red-7);
}

.notice--loading {
  color: var(--text-color-secondary);
}

.notice__pulse {
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: 4px;
  border-radius: 50%;
  background: var(--color-blue-6);
  animation: recycle-pulse 1.2s ease-in-out infinite;
}

.recycle-bin__body {
  display: grid;
  grid-template-columns: minmax(210px, 0.72fr) minmax(0, 1.8fr);
  min-height: 340px;
}

.sources {
  min-width: 0;
  border-right: 1px solid var(--card-border-color);
  background: var(--color-gray-2);
}

.pane-heading,
.records__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 48px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--card-border-color);

  h3 {
    margin: 0;
    color: var(--text-color);
    font-size: 13px;
    font-weight: 600;
  }

  span {
    color: var(--text-color-secondary);
    font-size: 12px;
    white-space: nowrap;
  }
}

.source-list {
  max-height: 380px;
  margin: 0;
  padding: 6px;
  overflow-y: auto;
  list-style: none;
}

.source-list li + li {
  margin-top: 2px;
}

.source-row {
  display: block;
  width: 100%;
  padding: 10px;
  border: 1px solid transparent;
  border-radius: calc(var(--card-radius-small) * 0.55);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) ease,
    background-color var(--duration-fast) ease;

  &:hover:not(:disabled) {
    background: var(--color-gray-3);
  }

  &:focus-visible {
    outline: 2px solid var(--color-blue-5);
    outline-offset: 1px;
  }

  &:disabled {
    cursor: wait;
    opacity: 0.68;
  }
}

.source-row--active {
  border-color: var(--color-blue-3);
  background: var(--color-blue-1);

  &:hover:not(:disabled) {
    background: var(--color-blue-1);
  }
}

.source-row__main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.source-row__node {
  min-width: 0;
  overflow: hidden;
  color: var(--text-color);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.source-row__total {
  flex: none;
  color: var(--text-color-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.source-row__instance {
  display: block;
  margin-top: 2px;
  overflow: hidden;
  color: var(--text-color-secondary);
  font-family: var(--font-family-mono, "Cascadia Code", monospace);
  font-size: 12px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.source-row__error {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin-top: 7px;
  color: var(--color-red-7);
  font-size: 11px;
  line-height: 1.35;
  overflow-wrap: anywhere;

  .anticon {
    flex: none;
    margin-top: 1px;
  }
}

.pane-empty,
.records__empty {
  display: grid;
  place-items: center;
  min-height: 190px;
  padding: 24px;
  color: var(--text-color-secondary);
  font-size: 13px;
  line-height: 1.5;
  text-align: center;

  p {
    margin: 0;
  }

  button {
    min-height: 30px;
    margin-top: 10px;
    padding: 3px 12px;
    border: 1px solid var(--card-border-color);
    border-radius: var(--button-radius);
    background: var(--background-color-white);
    color: var(--text-color);
    font: inherit;
    cursor: pointer;

    &:hover:not(:disabled) {
      border-color: var(--color-blue-4);
      color: var(--color-blue-7);
    }

    &:focus-visible {
      outline: 2px solid var(--color-blue-5);
      outline-offset: 2px;
    }

    &:disabled {
      cursor: wait;
      opacity: 0.6;
    }
  }
}

.records {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.selection-summary {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 8px;

  strong {
    min-width: 0;
    overflow: hidden;
    color: var(--text-color);
    font-family: var(--font-family-mono, "Cascadia Code", monospace);
    font-size: 12px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.selection-summary__label,
.records__total {
  flex: none;
  color: var(--text-color-secondary);
  font-size: 12px;
}

.record-list {
  min-height: 244px;
  max-height: 340px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  transition: opacity var(--duration-fast) ease;
}

.record-list--loading {
  opacity: 0.5;
}

.record {
  padding: 11px 14px;
  transition: background-color var(--duration-fast) ease;

  &:hover {
    background: var(--color-gray-2);
  }
}

.record + .record {
  border-top: 1px solid var(--card-border-color);
}

.record__path {
  color: var(--text-color);
  font-family: var(--font-family-mono, "Cascadia Code", monospace);
  font-size: 12px;
  line-height: 1.55;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.record__time {
  display: block;
  margin-top: 3px;
  color: var(--text-color-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
}

.records__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 50px;
  margin-top: auto;
  padding: 8px 12px 8px 14px;
  border-top: 1px solid var(--card-border-color);
}

.page-summary,
.page-indicator {
  color: var(--text-color-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.page-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-indicator {
  min-width: 48px;
  text-align: center;
}

@keyframes recycle-pulse {
  0%,
  100% {
    opacity: 0.35;
    transform: scale(0.8);
  }

  50% {
    opacity: 1;
    transform: scale(1);
  }
}

@media (max-width: 992px) {
  .source-list,
  .record-list {
    max-height: none;
    overflow-y: visible;
  }
}

@media (max-width: 760px) {
  .recycle-bin__header {
    align-items: flex-start;
    flex-direction: column;
  }

  .recycle-bin__body {
    grid-template-columns: 1fr;
  }

  .sources {
    border-right: 0;
    border-bottom: 1px solid var(--card-border-color);
  }

  .record-list {
    min-height: 210px;
  }
}

@media (max-width: 480px) {
  .recycle-bin__header {
    padding: 14px;
  }

  .recycle-bin__actions {
    width: 100%;

    :deep(.ant-btn) {
      flex: 1;
    }
  }

  .notice {
    padding-inline: 14px;
  }

  .records__heading,
  .records__footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .page-controls {
    width: 100%;
    justify-content: space-between;
  }
}

@media (prefers-reduced-motion: reduce) {
  .notice__pulse {
    animation: none;
  }

  .source-row,
  .record,
  .record-list {
    transition: none;
  }
}
</style>
