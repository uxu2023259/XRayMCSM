<script setup lang="ts">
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
      <span>读取失败：{{ error }}</span>
    </div>
    <div v-if="feedback" class="notice notice--feedback" role="status">
      <span>{{ feedback }}</span>
    </div>
    <div v-else-if="loading" class="notice notice--loading" role="status">
      <span>正在读取回收站…</span>
    </div>
    <div v-else-if="clearing" class="notice notice--loading" role="status">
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
                {{ source.error }}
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
        <div v-else class="record-table-wrap">
          <table
            class="record-list"
            :class="{ 'record-list--loading': loading }"
            aria-label="当前回收站的已删除文件"
          >
            <colgroup>
              <col class="record-col-path" />
              <col class="record-col-time" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">文件路径</th>
                <th scope="col">删除时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id" class="record">
                <td class="record__path-cell" data-label="文件路径">
                  <span class="record__path" :title="item.path">{{ item.path }}</span>
                </td>
                <td class="record__time-cell" data-label="删除时间">
                  <time class="record__time" :datetime="item.deletedAt">
                    {{ formatDeletedAt(item.deletedAt) }}
                  </time>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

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
            <span class="page-indicator">{{ currentPage + 1 }} / {{ pageCount }}</span>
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
  border: 1px solid var(--retro-line, #686868);
  border-radius: 0;
  background: var(--retro-paper, #fff);
  color: var(--retro-text, #111);
  font-family: var(--retro-ui-font, Tahoma, Verdana, Arial, sans-serif);
}

.recycle-bin__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 46px;
  padding: 6px 8px 7px 10px;
  border-bottom: 2px solid #404040;
  color: #fff;
  background: var(--retro-blue, #000080);
}

.recycle-bin__heading {
  min-width: 0;

  h2 {
    margin: 0;
    color: inherit;
    font: 700 15px/1.25 var(--retro-ui-font, Tahoma, Verdana, Arial, sans-serif);
    letter-spacing: 0;
  }

  p {
    margin: 2px 0 0;
    color: #e4e8f3;
    font-size: 12px;
    line-height: 1.35;
  }
}

.recycle-bin__actions {
  display: flex;
  flex: none;
  gap: 4px;

  :deep(.ant-btn) {
    min-width: 58px;
    border-radius: 0 !important;
    font-family: inherit;
  }
}

.notice {
  padding: 5px 9px;
  border-bottom: 1px solid var(--retro-line-soft, #a4a4a4);
  font-size: 12px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.notice--error {
  border-color: #aa7770;
  color: #6e1e19;
  background: var(--retro-danger, #f1dfdc);
}

.notice--feedback {
  color: #24313a;
  background: var(--retro-success, #e5eee0);
  white-space: pre-line;
}

.notice--loading {
  color: var(--retro-muted, #454545);
  background: #f3f3ef;
}

.recycle-bin__body {
  display: grid;
  grid-template-columns: minmax(230px, 28%) minmax(0, 1fr);
  min-height: 350px;
}

.sources {
  min-width: 0;
  border-right: 1px solid var(--retro-line, #686868);
  background: #f7f7f3;
}

.pane-heading,
.records__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 31px;
  padding: 4px 8px;
  border-bottom: 1px solid var(--retro-line, #686868);
  color: var(--retro-blue, #000080);
  background: #e4e4df;

  h3 {
    margin: 0;
    color: inherit;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.3;
  }

  span {
    color: var(--retro-muted, #454545);
    font-size: 12px;
    line-height: 1.3;
    white-space: nowrap;
  }
}

.source-list {
  max-height: 390px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.source-list li + li {
  border-top: 1px solid #d0d0cb;
}

.source-row {
  display: block;
  width: 100%;
  padding: 6px 8px 7px;
  border: 0;
  border-radius: 0;
  color: var(--retro-text, #111);
  background: #fff;
  font: inherit;
  text-align: left;
  cursor: pointer;

  &:hover:not(:disabled) {
    color: #000080;
    background: #e7edf4;
  }

  &:focus-visible {
    outline: 1px dotted var(--retro-blue, #000080);
    outline-offset: -3px;
  }

  &:disabled {
    cursor: wait;
    opacity: 0.68;
  }
}

#app-mount-point button.source-row.source-row--active[aria-pressed="true"] {
  color: #fff !important;
  background: var(--retro-select, #000080) !important;
  border-color: #000060 !important;
  box-shadow:
    inset 1px 1px #5c6fb8,
    inset -1px -1px #000040 !important;
}

#app-mount-point button.source-row.source-row--active[aria-pressed="true"]:hover {
  color: #fff !important;
  background: #164f82 !important;
}

#app-mount-point button.source-row.source-row--active[aria-pressed="true"]:focus {
  color: #fff !important;
  background: var(--retro-select, #000080) !important;
}

#app-mount-point button.source-row.source-row--active[aria-pressed="true"]:active {
  color: #fff !important;
  background: #000040 !important;
  box-shadow:
    inset 1px 1px #000020,
    inset -1px -1px #6979b8 !important;
}

#app-mount-point button.source-row.source-row--active[aria-pressed="true"]:focus-visible {
  outline: 1px dotted #fff !important;
  outline-offset: -4px;
}

.source-row__main {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.source-row__node {
  min-width: 0;
  color: inherit;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.source-row__total {
  flex: none;
  color: var(--retro-muted, #454545);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
}

.source-row__instance {
  display: block;
  margin-top: 2px;
  overflow-wrap: anywhere;
  color: var(--retro-muted, #454545);
  font-family: var(--retro-code-font, "Courier New", Courier, monospace);
  font-size: 12px;
  line-height: 1.4;
  word-break: break-word;
}

.source-row__error {
  display: block;
  margin-top: 4px;
  color: #7f332e;
  font-size: 12px;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

#app-mount-point button.source-row.source-row--active[aria-pressed="true"] {
  .source-row__total,
  .source-row__instance {
    color: #f1f4fb !important;
  }

  .source-row__error {
    color: #ffd5d1 !important;
  }
}

.pane-empty,
.records__empty {
  display: grid;
  place-items: center;
  min-height: 180px;
  padding: 20px;
  color: var(--retro-muted, #454545);
  font-size: 12px;
  line-height: 1.45;
  text-align: center;

  p {
    margin: 0;
  }

  button {
    min-height: 26px;
    margin-top: 8px;
    padding: 2px 9px;
    border: 1px solid #666;
    border-radius: 0;
    color: #111;
    background: #d4d0c8;
    box-shadow:
      inset 1px 1px #fff,
      inset -1px -1px #808080;
    font: 12px/1.3 var(--retro-ui-font, Tahoma, Verdana, Arial, sans-serif);
    cursor: pointer;

    &:hover:not(:disabled) {
      color: #000080;
      background: #ece9d8;
    }

    &:active:not(:disabled) {
      box-shadow:
        inset 1px 1px #858b8e,
        inset -1px -1px #fff;
      transform: translate(1px, 1px);
    }

    &:focus-visible {
      outline: 1px dotted var(--retro-blue, #000080);
      outline-offset: 2px;
    }

    &:disabled {
      color: #777;
      cursor: wait;
      opacity: 0.7;
    }
  }
}

.records {
  display: flex;
  min-width: 0;
  flex-direction: column;
  background: #fff;
}

.selection-summary {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 6px;

  strong {
    min-width: 0;
    color: #111;
    font-family: var(--retro-code-font, "Courier New", Courier, monospace);
    font-size: 12px;
    font-weight: 700;
    line-height: 1.4;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
}

.selection-summary__label,
.records__total {
  flex: none;
  color: var(--retro-muted, #454545);
  font-size: 12px;
  line-height: 1.4;
}

.record-table-wrap {
  min-height: 252px;
  max-height: 360px;
  overflow: auto;
}

.record-list {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  color: #111;
  background: #fff;
}

.record-col-path {
  width: auto;
}

.record-col-time {
  width: 172px;
}

.record-list th {
  position: sticky;
  top: 0;
  z-index: 1;
  height: 27px;
  padding: 4px 7px;
  border-right: 1px solid #aaa;
  border-bottom: 1px solid #686868;
  color: #111;
  background: #d4d0c8;
  box-shadow: inset 1px 1px #fff;
  font-size: 12px;
  font-weight: 700;
  text-align: left;
}

.record-list th:last-child {
  border-right: 0;
}

.record-list td {
  padding: 5px 7px;
  border-bottom: 1px solid #d0d0cb;
  vertical-align: top;
}

.record-list tbody tr:nth-child(even) {
  background: #f4f4f0;
}

.record-list tbody tr:hover {
  background: #e4edf6;
}

.record-list--loading {
  opacity: 0.55;
}

.record__path {
  display: block;
  color: #111;
  font-family: var(--retro-code-font, "Courier New", Courier, monospace);
  font-size: 12px;
  line-height: 1.45;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.record__time {
  display: block;
  color: var(--retro-muted, #454545);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  white-space: nowrap;
}

.records__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 34px;
  margin-top: auto;
  padding: 3px 7px;
  border-top: 1px solid var(--retro-line, #686868);
  background: #e4e4df;
}

.page-summary,
.page-indicator {
  color: var(--retro-muted, #454545);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
  white-space: nowrap;
}

.page-controls {
  display: flex;
  align-items: center;
  gap: 5px;

  :deep(.ant-btn) {
    border-radius: 0 !important;
    font-family: inherit;
  }
}

.page-indicator {
  min-width: 47px;
  text-align: center;
}

@media (max-width: 760px) {
  .recycle-bin__header {
    align-items: flex-start;
    flex-direction: column;
  }

  .recycle-bin__actions {
    width: 100%;

    :deep(.ant-btn) {
      flex: 1;
    }
  }

  .recycle-bin__body {
    display: block;
  }

  .sources {
    border-right: 0;
    border-bottom: 1px solid var(--retro-line, #686868);
  }

  .source-list {
    max-height: none;
    overflow: visible;
  }

  .record-table-wrap {
    min-height: 180px;
    max-height: none;
    overflow: visible;
  }

  .record-list,
  .record-list tbody,
  .record-list tr,
  .record-list td {
    display: block;
    width: 100%;
  }

  .record-list colgroup,
  .record-list thead {
    display: none;
  }

  .record-list tr {
    padding: 6px 8px;
    border-bottom: 1px solid #aaa;
    background: #fff;
  }

  .record-list tbody tr:nth-child(even),
  .record-list tbody tr:hover {
    background: #fff;
  }

  .record-list td {
    padding: 0;
    border: 0;
  }

  .record-list td + td {
    margin-top: 4px;
  }

  .record-list td::before {
    display: block;
    margin-bottom: 1px;
    color: var(--retro-blue, #000080);
    font: 700 12px/1.35 var(--retro-ui-font, Tahoma, Verdana, Arial, sans-serif);
    content: attr(data-label);
  }
}

@media (max-width: 480px) {
  .recycle-bin__header {
    padding: 6px 7px 7px 8px;
  }

  .notice {
    padding-inline: 8px;
  }

  .records__heading,
  .records__footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .selection-summary {
    align-items: flex-start;
    flex-direction: column;
    gap: 1px;
  }

  .page-controls {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
