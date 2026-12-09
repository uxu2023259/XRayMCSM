<script setup lang="ts">
import UploadBubble from "@/components/UploadBubble.vue";
import { useAppConfigStore } from "@/stores/useAppConfigStore";

import { Button, Input, Select, Table } from "ant-design-vue";
import { onMounted } from "vue";
import { RouterView } from "vue-router";
import AppConfigProvider from "./components/AppConfigProvider.vue";
import AppHeader from "./components/AppHeader.vue";
import AppSidebarMenu from "./components/AppSidebarMenu.vue";
import Breadcrumbs from "./components/Breadcrumbs.vue";
import InputDialogProvider from "./components/InputDialogProvider.vue";
import MyselfInfoDialog from "./components/MyselfInfoDialog.vue";
import { closeAppLoading, setLoadingTitle } from "./tools/dom";

const { initAppTheme, useSidebarLayout } = useAppConfigStore();

const GLOBAL_COMPONENTS = [InputDialogProvider, MyselfInfoDialog, UploadBubble];

[Button, Select, Input, Table].forEach((element) => {
  element.props.size.default = "middle";
});

onMounted(async () => {
  setLoadingTitle("正在加载应用设置...");
  await initAppTheme();
  closeAppLoading();
});
</script>

<template>
  <AppConfigProvider>
    <!-- App Container -->
    <div class="global-app-container classic-admin-app">
      <AppHeader />
      <div class="classic-admin-shell">
        <AppSidebarMenu v-if="useSidebarLayout" />
        <main class="main-content" :class="{ 'app-layout-sidebar-only': useSidebarLayout }">
          <Breadcrumbs />
          <RouterView v-slot="{ Component }">
            <Transition name="retro-page" mode="out-in">
              <component :is="Component" :key="$route.fullPath" />
            </Transition>
          </RouterView>
        </main>
      </div>
    </div>

    <!-- Global Components -->
    <component :is="component" v-for="(component, index) in GLOBAL_COMPONENTS" :key="index" />
  </AppConfigProvider>
</template>
