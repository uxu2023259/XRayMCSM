<script setup lang="ts">
import { useDefineApi } from "@/stores/useDefineApi";
import type { RecycleBinPage } from "@/types/fileManager";
import { Modal } from "ant-design-vue";
import { computed, onMounted, ref } from "vue";
import RecycleBinView from "./RecycleBinView.vue";

interface Source {
  uuid: string;
  name: string;
  total: number;
  error?: string;
}
interface NodeResult<T> {
  id: string;
  name: string;
  data?: T;
  error?: string;
}
interface ClearResult {
  name: string;
  error?: string;
  result?: { removed: number; failed: number };
}
const apiRoot = "/api/files/recycle-bin/all";
const inventoryApi = useDefineApi<object, NodeResult<Source[]>[]>({
  url: apiRoot, forceRequest: true, timeout: 120000
})();
const itemsApi = useDefineApi<
  { params: { daemonId: string; uuid: string; page: number } },
  RecycleBinPage
>({ url: apiRoot + "/items", forceRequest: true, timeout: 30000 })();
const clearApi = useDefineApi<object, NodeResult<ClearResult[]>[]>({
  url: apiRoot + "/empty", method: "POST", forceRequest: true, timeout: 300000
})();

const nodes = ref<NodeResult<Source[]>[]>([]);
const selected = ref("");
const listing = ref<RecycleBinPage>();
const updating = ref(false);
const clearing = ref(false);
const confirming = ref(false);
const error = ref("");
const feedback = ref("");
const sources = computed(() => nodes.value.flatMap((node) => {
  if (!node.data) return [{ key: node.id, node: node.name, instance: "", total: 0, error: node.error }];
  return node.data.map((source) => ({
    key: node.id + "/" + source.uuid,
    node: node.name,
    instance: source.name || source.uuid,
    total: source.total,
    error: source.error
  }));
}));
const canClear = computed(() => !confirming.value && sources.value.some((row) => !row.error && row.total > 0));
const describeError = (failure: unknown) => failure instanceof Error ? failure.message : String(failure);

async function loadPage(page: number) {
  const [daemonId, uuid] = selected.value.split("/");
  listing.value = undefined;
  if (!uuid) return;
  const state = await itemsApi.execute({ params: { daemonId, uuid, page } });
  if (!state.value) throw new Error("未收到回收站列表");
  listing.value = state.value;
}

async function refresh() {
  if (updating.value) return;
  updating.value = true;
  error.value = "";
  try {
    const state = await inventoryApi.execute();
    if (!Array.isArray(state.value)) throw new Error("未收到回收站列表");
    nodes.value = state.value;
    if (!sources.value.some((row) => row.key === selected.value && !row.error)) {
      selected.value = sources.value.find((row) => !row.error && row.total > 0)?.key || "";
    }
    await loadPage(0);
  } catch (failure) {
    error.value = describeError(failure);
  } finally {
    updating.value = false;
  }
}

async function changePage(page: number) {
  if (updating.value || clearing.value) return;
  updating.value = true;
  error.value = "";
  try {
    await loadPage(page);
  } catch (failure) {
    error.value = describeError(failure);
  } finally {
    updating.value = false;
  }
}

function select(key: string) {
  if (updating.value || clearing.value || !sources.value.some((row) => row.key === key && !row.error)) return;
  selected.value = key;
  void changePage(0);
}

function clearAll() {
  if (!canClear.value || updating.value || clearing.value) return;
  confirming.value = true;
  Modal.confirm({
    title: "永久清空全部回收站？",
    content: "将尝试清空所有节点上各实例的回收站。删除后无法恢复。离线节点需恢复连接后重试。",
    okText: "永久清空",
    okType: "danger",
    cancelText: "取消",
    onCancel: () => { confirming.value = false; },
    async onOk() {
      confirming.value = false;
      clearing.value = true;
      feedback.value = "";
      try {
        const state = await clearApi.execute({ data: {} });
        if (!Array.isArray(state.value)) throw new Error("未收到清空结果");
        let removed = 0;
        const problems: string[] = [];
        for (const node of state.value) {
          if (node.error) problems.push(node.name + "：" + node.error);
          for (const bin of node.data || []) {
            removed += bin.result?.removed ?? 0;
            if (bin.error || bin.result?.failed) {
              problems.push(node.name + " / " + bin.name + "：" + (bin.error || bin.result?.failed + " 项未删除"));
            }
          }
        }
        feedback.value = [`已永久删除 ${removed} 项。`, ...problems].join("\n");
      } catch (failure) {
        feedback.value = "清空结果未确认：" + describeError(failure);
      } finally {
        await refresh();
        clearing.value = false;
      }
    }
  });
}

onMounted(refresh);
</script>

<template>
  <RecycleBinView
    :sources="sources"
    :items="listing?.items ?? []"
    :selected="selected"
    :page="listing?.page ?? 0"
    :page-size="listing?.pageSize ?? 40"
    :total="listing?.total ?? 0"
    :loading="updating"
    :clearing="clearing"
    :error="error"
    :feedback="feedback"
    :can-clear="canClear"
    @refresh="refresh"
    @select="select"
    @page="changePage"
    @clear="clearAll"
  />
</template>
