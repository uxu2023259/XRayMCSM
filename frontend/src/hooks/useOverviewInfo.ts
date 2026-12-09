import { overviewInfo } from "@/services/apis";
import { onMounted, onUnmounted, ref, type Ref } from "vue";

export interface ComputedOverviewResponse extends IPanelOverviewResponse {
  totalInstance: number;
  runningInstance: number;
  cpu: number;
  mem: number;
  remote: ComputedNodeInfo[];
}

export interface ComputedNodeInfo extends IPanelOverviewRemoteResponse {
  platformText?: string;
  cpuInfo?: string;
  instanceStatus?: string;
  memText?: string;
  cpuChartData?: number[];
  memChartData?: number[];
}

const result = overviewInfo();
const newState = ref<ComputedOverviewResponse>();
let refreshTask: Promise<ComputedOverviewResponse | undefined> | undefined;
let pollTask: ReturnType<typeof setTimeout> | undefined;
let consumers = 0;

function computeResponseData(v: Ref<IPanelOverviewResponse | undefined>) {
  if (!v.value?.system) return undefined;
  const currentState = v.value as ComputedOverviewResponse;

  let totalInstance = 0;
  let runningInstance = 0;
  for (const iterator of currentState.remote || []) {
    if (iterator.instance) {
      totalInstance += iterator.instance.total;
      runningInstance += iterator.instance.running;
    }
  }

  currentState.totalInstance = totalInstance;
  currentState.runningInstance = runningInstance;

  let cpu = Number(currentState.system.cpu * 100).toFixed(0);
  let mem = Number((currentState.system.freemem / currentState.system.totalmem) * 100).toFixed(0);

  currentState.cpu = Number(cpu);
  currentState.mem = Number(mem);

  const newNodes = v.value?.remote as ComputedNodeInfo[] | undefined;
  if (newNodes) {
    for (let node of newNodes) {
      if (!node.system || !node.instance || !node.cpuMemChart) continue;
      const free = Number(node.system.freemem / 1024 / 1024 / 1024).toFixed(1);
      const total = Number(node.system.totalmem / 1024 / 1024 / 1024).toFixed(1);
      const used = Number(Number(total) - Number(free)).toFixed(1);
      node.platformText =
        node?.system?.platform == "win32" ? "windows" : node?.system?.platform || "--";
      node.instanceStatus = `${node.instance.running} / ${node.instance.total}`;
      node.cpuInfo = `${Number(node.system.cpuUsage * 100).toFixed(1)}%`;
      node.memText = `${used}G / ${total}G`;
      node.cpuChartData = node?.cpuMemChart.map((v) => v.cpu);
      node.memChartData = node?.cpuMemChart.map((v) => v.mem);
    }
  }
  return currentState;
}

export function useOverviewInfo() {
  const refresh = (forceRequest = false): Promise<ComputedOverviewResponse | undefined> => {
    if (refreshTask) {
      // A forced refresh requested during an ordinary poll runs immediately
      // after it, while regular callers share the request already in flight.
      return forceRequest ? refreshTask.then(() => refresh(true)) : refreshTask;
    }

    const task = (async () => {
      const response = await result.execute({
        forceRequest
      });
      const computed = computeResponseData(response);
      if (computed) newState.value = computed;
      return newState.value;
    })();

    const currentTask = task.finally(() => {
      if (refreshTask === currentTask) refreshTask = undefined;
    });
    refreshTask = currentTask;
    return currentTask;
  };

  const poll = async () => {
    try {
      await refresh();
    } catch {
      // Keep the last good overview and try again on the next cycle.
    } finally {
      if (consumers > 0) pollTask = setTimeout(poll, 3000);
    }
  };

  onMounted(() => {
    consumers += 1;
    if (consumers === 1) void poll();
  });

  onUnmounted(() => {
    consumers = Math.max(0, consumers - 1);
    if (consumers === 0 && pollTask) {
      clearTimeout(pollTask);
      pollTask = undefined;
    }
  });

  return {
    ...result,
    state: newState,
    refresh,
    execute: null
  };
}
