<script setup lang="ts">
import connectErrorImage from "@/assets/daemon_connection_error.png";
import { useCommandHistory } from "@/hooks/useCommandHistory";
import { useXhrPollError } from "@/hooks/useXhrPollError";
import { t } from "@/lang/i18n";
import { getInstanceOutputLog } from "@/services/apis/instance";
import { useLayoutContainerStore } from "@/stores/useLayoutContainerStore";
import { CodeOutlined, DeleteOutlined, LoadingOutlined } from "@ant-design/icons-vue";
import { Terminal } from "@xterm/xterm";
import { message } from "ant-design-vue";
import { onMounted, onUnmounted, ref } from "vue";
import { encodeConsoleColor, type StdoutData, type UseTerminalHook } from "../hooks/useTerminal";
import { getRandomId } from "../tools/randId";

const props = defineProps<{
  instanceId: string;
  daemonId: string;
  height: string;
  useTerminalHook: UseTerminalHook;
}>();

const { containerState } = useLayoutContainerStore();

const {
  focusHistoryList,
  selectLocation,
  history,
  commandInputValue,
  handleHistorySelect,
  clickHistoryItem
} = useCommandHistory();

const {
  state,
  events,
  isConnect,
  socketAddress,
  execute: setUpTerminal,
  initTerminalWindow,
  sendCommand,
  clearTerminal
} = props.useTerminalHook;

const instanceId = props.instanceId;
const daemonId = props.daemonId;

const terminalDomId = `terminal-window-${getRandomId()}`;

const socketError = ref<Error>();
const { isXhrPollError, xhrPollErrorReason } = useXhrPollError(socketError);

let term: Terminal | undefined;

let inputRef = ref<HTMLElement | null>(null);
const hasVisibleOutputLog = ref(false);
let outputLogReloadTimer: ReturnType<typeof setTimeout> | undefined;
let outputLogRetryTimer: ReturnType<typeof setTimeout> | undefined;
let outputLogRetryCount = 0;
let outputLogSyncRemain = 0;
let stdoutCount = 0;
let hasLoadedOutputLog = false;
let lastOutputLogText = "";
let isUnmounted = false;
let outputLogRequestId = 0;
let suppressHistoryReload = false;
const MAX_TRACKED_LOG_LENGTH = 1024 * 1024;
const OUTPUT_LOG_RETRY_INTERVAL_MS = 1500;
const OUTPUT_LOG_RETRY_MAX_COUNT = 12;
const OUTPUT_LOG_SYNC_AFTER_EVENT_COUNT = 8;
const OUTPUT_LOG_SYNC_AFTER_MOUNT_COUNT = 2;

const handleSendCommand = () => {
  if (focusHistoryList.value) return;
  sendCommand(commandInputValue.value || "");
  commandInputValue.value = "";
};

const handleClickHistoryItem = (item: string) => {
  clickHistoryItem(item);
  inputRef.value?.focus();
};

const initTerminal = async () => {
  if (containerState.isDesignMode) return;
  const dom = document.getElementById(terminalDomId);
  if (dom) {
    const term = initTerminalWindow(dom);
    return term;
  }
  throw new Error(t("TXT_CODE_42bcfe0c"));
};

const handleOpened = () => {
  suppressHistoryReload = false;
  message.success(t("TXT_CODE_e13abbb1"));
  scheduleOutputLogReload();
};

const handleStopped = () => {
  message.success(t("TXT_CODE_efb6d377"));
  scheduleOutputLogReload();
};

const handleError = (error: Error) => {
  socketError.value = error;
};

const writeTerminalText = (value: string) => {
  if (!value || isUnmounted || !term) return;
  if (state.value?.config?.terminalOption?.haveColor) {
    term.write(encodeConsoleColor(value));
  } else {
    term.write(value);
  }
  hasVisibleOutputLog.value = true;
};

const setTrackedOutputLog = (value: string) => {
  lastOutputLogText =
    value.length > MAX_TRACKED_LOG_LENGTH ? value.slice(-MAX_TRACKED_LOG_LENGTH) : value;
};

const appendTrackedStdout = (value: string) => {
  setTrackedOutputLog(lastOutputLogText + value);
};

const resetLoadedOutputLog = () => {
  hasLoadedOutputLog = false;
  lastOutputLogText = "";
  hasVisibleOutputLog.value = false;
};

const reloadOutputLog = async (): Promise<boolean> => {
  const requestId = ++outputLogRequestId;
  try {
    const { value } = await getInstanceOutputLog().execute({
      forceRequest: true,
      params: { uuid: instanceId || "", daemonId: daemonId || "" }
    });

    if (isUnmounted || requestId !== outputLogRequestId || !term) return false;
    if (typeof value !== "string") return false;
    if (!value) return Boolean(lastOutputLogText);

    if (!hasLoadedOutputLog) {
      if (lastOutputLogText) term.clear();
      writeTerminalText(value);
      setTrackedOutputLog(value);
      hasLoadedOutputLog = true;
      return true;
    }

    if (value === lastOutputLogText) return true;

    if (value.startsWith(lastOutputLogText)) {
      const appendText = value.slice(lastOutputLogText.length);
      writeTerminalText(appendText);
      setTrackedOutputLog(value);
      return true;
    }

    if (lastOutputLogText && value.endsWith(lastOutputLogText)) {
      term.clear();
      writeTerminalText(value);
      setTrackedOutputLog(value);
      return true;
    }

    term.clear();
    writeTerminalText(value);
    setTrackedOutputLog(value);
    return true;
  } catch (error: any) {
    return false;
  }
};

const clearOutputLogReloadTimer = () => {
  if (outputLogReloadTimer) clearTimeout(outputLogReloadTimer);
  outputLogReloadTimer = undefined;
};

const clearOutputLogRetryTimer = () => {
  if (outputLogRetryTimer) clearTimeout(outputLogRetryTimer);
  outputLogRetryTimer = undefined;
};

const scheduleOutputLogRetry = (delay = OUTPUT_LOG_RETRY_INTERVAL_MS) => {
  if (
    outputLogRetryTimer ||
    suppressHistoryReload ||
    isUnmounted ||
    outputLogRetryCount >= OUTPUT_LOG_RETRY_MAX_COUNT
  ) {
    return;
  }

  outputLogRetryTimer = setTimeout(async () => {
    outputLogRetryTimer = undefined;
    if (suppressHistoryReload || isUnmounted) return;

    outputLogRetryCount++;
    const loaded = await reloadOutputLog();
    if (loaded && outputLogSyncRemain > 0) {
      outputLogSyncRemain--;
      scheduleOutputLogRetry();
      return;
    }
    if (!loaded && outputLogRetryCount < OUTPUT_LOG_RETRY_MAX_COUNT) {
      scheduleOutputLogRetry();
    }
  }, delay);
};

const beginOutputLogRetry = (initialDelay = 0, syncAfterLoadedCount = 0) => {
  clearOutputLogRetryTimer();
  outputLogRetryCount = 0;
  outputLogSyncRemain = syncAfterLoadedCount;
  scheduleOutputLogRetry(initialDelay);
};

const handleInitialDetail = () => {
  if (hasLoadedOutputLog || suppressHistoryReload) return;
  beginOutputLogRetry(0, OUTPUT_LOG_SYNC_AFTER_MOUNT_COUNT);
};

const handleStdout = (value?: StdoutData) => {
  if (!value?.text) return;
  stdoutCount++;
  writeTerminalText(value.text);
  appendTrackedStdout(value.text);
};

const handleClear = (options?: { suppressHistoryReload?: boolean }) => {
  suppressHistoryReload = options?.suppressHistoryReload !== false;
  resetLoadedOutputLog();
  clearOutputLogReloadTimer();
  clearOutputLogRetryTimer();
  outputLogRetryCount = 0;
  outputLogSyncRemain = 0;
  if (!suppressHistoryReload) beginOutputLogRetry(1200, OUTPUT_LOG_SYNC_AFTER_EVENT_COUNT);
};

const scheduleOutputLogReload = () => {
  clearOutputLogReloadTimer();
  outputLogReloadTimer = setTimeout(() => {
    outputLogReloadTimer = undefined;
    if (!suppressHistoryReload) beginOutputLogRetry(0, OUTPUT_LOG_SYNC_AFTER_EVENT_COUNT);
  }, 1500);
};

events.on("opened", handleOpened);
events.on("stopped", handleStopped);
events.on("error", handleError);
events.on("stdout", handleStdout);
events.on("clear", handleClear);
events.on("detail", handleInitialDetail);

const refreshPage = () => {
  window.location.reload();
};

// Initialize the terminal when the component is mounted.
// Do not reinitialize it in the parent component.
onMounted(async () => {
  try {
    term = await initTerminal();
    beginOutputLogRetry(0, OUTPUT_LOG_SYNC_AFTER_MOUNT_COUNT);
    if (instanceId && daemonId) {
      await setUpTerminal({
        instanceId,
        daemonId
      });
    }
  } catch (error: any) {
    console.error(error);
    throw error;
  }
});

onUnmounted(() => {
  isUnmounted = true;
  outputLogRequestId++;
  clearOutputLogReloadTimer();
  clearOutputLogRetryTimer();
  events.off("opened", handleOpened);
  events.off("stopped", handleStopped);
  events.off("error", handleError);
  events.off("stdout", handleStdout);
  events.off("clear", handleClear);
  events.off("detail", handleInitialDetail);
});
</script>

<template>
  <!-- Terminal Page View -->
  <div class="console-wrapper">
    <div v-if="!isConnect && !hasVisibleOutputLog" class="terminal-loading">
      <LoadingOutlined style="font-size: 72px; color: white" />
    </div>
    <div class="terminal-button-group position-absolute-right position-absolute-top">
      <ul>
        <li @click="clearTerminal()">
          <a-tooltip placement="top">
            <template #title>
              <span>{{ t("TXT_CODE_b1e2e1b4") }}</span>
            </template>
            <delete-outlined />
          </a-tooltip>
        </li>
      </ul>
    </div>
    <div class="terminal-wrapper global-card-container-shadow position-relative">
      <div class="terminal-container">
        <div
          v-if="!containerState.isDesignMode"
          :id="terminalDomId"
          :style="{ height: props.height }"
        ></div>
        <div v-else :style="{ height: props.height }">
          <p class="terminal-design-tip">{{ $t("TXT_CODE_7ac6f85c") }}</p>
        </div>
      </div>
    </div>
    <div class="command-input">
      <div v-show="focusHistoryList" class="history">
        <li v-for="(item, key) in history" :key="item">
          <a-tag
            :color="key !== selectLocation ? 'blue' : '#108ee9'"
            @click="handleClickHistoryItem(item)"
          >
            {{ item.length > 14 ? item.slice(0, 14) + "..." : item }}
          </a-tag>
        </li>
      </div>
      <a-input
        ref="inputRef"
        v-model:value="commandInputValue"
        :placeholder="t('TXT_CODE_555e2c1b')"
        autofocus
        :disabled="containerState.isDesignMode || !isConnect"
        @press-enter="handleSendCommand"
        @keydown="handleHistorySelect"
      >
        <template #prefix>
          <CodeOutlined style="font-size: 18px" />
        </template>
      </a-input>
    </div>

    <!-- Error Dialog -->
    <div v-if="socketError" class="error-card">
      <div class="error-card-container">
        <a-typography-title :level="5">{{ $t("TXT_CODE_6929b0b2") }}</a-typography-title>
        <a-typography-paragraph>
          {{ $t("TXT_CODE_812a629e") + socketAddress }}
        </a-typography-paragraph>
        <div>
          <img :src="connectErrorImage" style="width: 100%; height: 110px" />
        </div>
        <a-typography-title :level="5">{{ $t("TXT_CODE_9c95b60f") }}</a-typography-title>
        <a-typography-paragraph>
          <pre style="font-size: 12px"><code>{{ socketError?.message||"" }}</code></pre>

          <div v-if="isXhrPollError" style="font-size: 12px">
            <span> {{ xhrPollErrorReason }}</span>
          </div>
        </a-typography-paragraph>
        <a-typography-paragraph v-if="isXhrPollError">
          <div class="flex" style="gap: 8px; font-size: 12px">
            <span>
              <strong>{{ $t("TXT_CODE_d4c8fb3b") }}</strong>
            </span>
            <a
              href="https://docs.mcsmanager.com/ops/proxy_https.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ $t("TXT_CODE_9b3ce825") }}
            </a>
            <span>|</span>
            <a
              href="https://docs.mcsmanager.com/ops/mcsm_network.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ $t("TXT_CODE_10cc2794") }}
            </a>
          </div>
        </a-typography-paragraph>
        <a-typography-title :level="5">{{ $t("TXT_CODE_f1c96d8a") }}</a-typography-title>
        <a-typography-paragraph>
          <ul>
            <li>
              {{ $t("TXT_CODE_ceba9262") }}
            </li>
            <li>
              {{ $t("TXT_CODE_84099e5") }}
            </li>
            <li>
              {{ $t("TXT_CODE_86ff658a") }}
            </li>
          </ul>
          <div class="flex flex-center">
            <a-typography-link @click="refreshPage">
              {{ $t("TXT_CODE_f8b28901") }}
            </a-typography-link>
          </div>
        </a-typography-paragraph>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.error-card {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  top: 0;
  z-index: 10;
  border-radius: 20px;

  display: flex;
  align-items: center;
  justify-content: center;

  .error-card-container {
    overflow: hidden;
    max-width: 440px;
    border: 1px solid var(--color-gray-6) !important;
    background-color: var(--color-gray-1);
    border-radius: 10px;
    padding: 12px;
    box-shadow: 0px 0px 2px var(--color-gray-7);
  }

  @media (max-width: 992px) {
    .error-card-container {
      max-width: 90vw !important;
    }
  }
}
.console-wrapper {
  position: relative;

  .terminal-loading {
    z-index: 12;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }

  .terminal-button-group {
    z-index: 11;
    margin-right: 10px;
    padding-bottom: 34px;
    padding-left: 34px;
    border-radius: var(--button-radius);
    color: #fff;

    &:hover {
      ul {
        opacity: 1;
      }
    }

    ul {
      display: flex;
      opacity: 0;

      li {
        cursor: pointer;
        list-style: none;
        padding: 4px;
        margin-left: 4px;
        border-radius: var(--button-radius);
        font-size: 16px;

        &:hover {
          background-color: #3e3e3e;
        }
      }
    }
  }

  .terminal-wrapper {
    border: 1px solid var(--card-border-color);
    position: relative;
    overflow: hidden;
    height: 100%;
    background-color: #050505;
    padding: 4px;
    border-radius: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    .terminal-container {
      // min-width: 1200px;
      height: 100%;
    }

    margin-bottom: 8px;
  }

  .command-input {
    position: relative;

    .history {
      display: flex;
      max-width: 100%;
      overflow: scroll;
      z-index: 10;
      position: absolute;
      top: -30px;
      left: 0;

      li {
        list-style: none;
        span {
          padding: 3px 12px;
          max-width: 300px;
          overflow: hidden;
          text-overflow: ellipsis;
          cursor: pointer;
        }
      }

      &::-webkit-scrollbar {
        width: 0 !important;
        height: 0 !important;
      }
    }
  }

  .terminal-design-tip {
    color: rgba(255, 255, 255, 0.584);
  }
}

@media (max-width: 992px) {
  .console-wrapper {
    .terminal-wrapper {
      min-height: 52svh;
      padding: 6px;
      border-radius: 0;
    }

    .command-input {
      position: sticky;
      bottom: calc(70px + env(safe-area-inset-bottom, 0px));
      z-index: 9;
      padding-top: 6px;
      background: linear-gradient(180deg, transparent, var(--background-color) 24%);
    }

    .terminal-button-group {
      padding: 0;
    }
  }
}
</style>
