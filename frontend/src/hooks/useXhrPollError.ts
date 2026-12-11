import { computed, type Ref } from "vue";

export function useXhrPollError(error: Ref<Error | undefined>) {
  const xhrErrorMsg = "看起来您正在尝试使用 HTTPS，但是我们无法使用 WSS 协议连接到守护进程，请尝试使用 WSS:// 协议连接到守护进程。";
  const xhrErrorMsg2 = "此错误通常意味着网页无法直接连接到后端进程，如果您有端口转发，映射，反向代理，请检查配置！";

  const isXhrPollError = computed(() => {
    return error.value?.message.toLowerCase().includes("xhr poll error");
  });
  const xhrPollErrorReason = computed(() => {
    if (window.location.protocol.includes("https")) {
      return xhrErrorMsg;
    }
    return xhrErrorMsg2;
  });

  return {
    isXhrPollError,
    xhrPollErrorReason
  };
}
