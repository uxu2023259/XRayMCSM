<script setup lang="ts">
import { useAppConfigStore } from "@/stores/useAppConfigStore";
import axios from "axios";
import { v4 } from "uuid";
import { onMounted, onUnmounted } from "vue";
import { useLayoutCardTools } from "../../hooks/useCardTools";
import { ProxySandBox } from "../../tools/sandbox";
import type { LayoutCard } from "../../types/index";

const props = defineProps<{
  card: LayoutCard;
}>();

const DOM_ID = v4().replace(/[-]/g, "");
const { getMetaValue } = useLayoutCardTools(props.card);
const { currentTheme } = useAppConfigStore();

const originUrl = getMetaValue<string>("url", "");
let sandbox: ProxySandBox;

const loadRemoteHtml = async () => {
  if (!originUrl || !originUrl.includes(".html")) return;

  const { data } = await axios.get<string>(originUrl);
  const dom = document.getElementById(DOM_ID);
  if (data && dom) {
    dom.innerHTML = data;
    const scriptDoms = dom.querySelectorAll("script");
    sandbox = new ProxySandBox({ theme: String(currentTheme.value) });
    for (const remoteScript of scriptDoms) {
      if (remoteScript.src) {
        const script = document.createElement("script");
        script.src = remoteScript.src;
        script.lang = remoteScript.lang;
        document.head.appendChild(script);
      }
      if (remoteScript.textContent) {
        sandbox.executeJavascript(remoteScript.textContent);
        sandbox.mount();
      }
    }
  }
};

onMounted(() => {
  loadRemoteHtml().catch((err) => {
    console.error(err);
  });
});

onUnmounted(() => {
  if (sandbox) {
    sandbox.destroy();
  }
});
</script>

<template>
  <card-panel>
    <template #title>
      <div class="flex">
        {{ card.title }}
      </div>
    </template>
    <template #body>
      <div :id="DOM_ID" class="html-plugin-container">
        <!-- Remote HTML -->
      </div>
    </template>
  </card-panel>
</template>

<style lang="less" scoped>
.plugin-card-container,
.html-plugin-container {
  width: 100%;
  height: 100%;
  overflow-x: auto;
  overflow-y: auto;
}
</style>
