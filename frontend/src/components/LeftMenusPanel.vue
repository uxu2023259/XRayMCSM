<script setup lang="ts">
import { useScreen } from "@/hooks/useScreen";
import { onMounted, ref, type FunctionalComponent } from "vue";
import LeftMenuBtn from "./LeftMenuBtn.vue";

const { isPhone } = useScreen();

interface LeftMenuItem {
  title: string;
  key: string;
  icon?: FunctionalComponent;
  click?: () => void;
}

const props = defineProps<{
  menus: LeftMenuItem[];
}>();

const activeKey = ref<string>();

const handleChangeMenu = (item: LeftMenuItem) => {
  if (item.click) {
    return item.click();
  }
  activeKey.value = item.key;
};

const setActiveKey = (key: string) => {
  activeKey.value = key;
};

onMounted(() => {
  activeKey.value = props.menus[0].key;
});

defineExpose({
  setActiveKey
});
</script>

<template>
  <div v-if="!isPhone" class="menu-body">
    <div class="left-menu">
      <div v-for="item in props.menus" :key="item.key" class="mb-6" @click="handleChangeMenu(item)">
        <LeftMenuBtn
          :title="item.title"
          :is-active="activeKey === item.key"
        ></LeftMenuBtn>
      </div>
    </div>
    <div class="right-content" style="text-align: left">
      <slot :name="activeKey"></slot>
    </div>
  </div>

  <div v-else class="mobile-menu-body">
    <a-tabs v-model:activeKey="activeKey">
      <a-tab-pane
        v-for="item in props.menus"
        :key="item.key"
        class="mb-6"
        @click="handleChangeMenu(item)"
      >
        <template #tab>
          {{ item.title }}
        </template>
        <div style="text-align: left">
          <slot :name="activeKey"></slot>
        </div>
      </a-tab-pane>
    </a-tabs>
  </div>
</template>

<style lang="scss" scoped>
.menu-body {
  height: 100%;
  display: grid;
  grid-template-columns: 184px 1fr;

  .left-menu {
    height: 100%;
    padding: 10px;
    background-color: var(--color-gray-2);
    border-right: 1px solid var(--card-border-color);
  }

  .right-content {
    min-width: 0;
    overflow: hidden;
    flex-grow: 1;
    text-align: left;
  }
}

.mobile-menu-body {
  min-width: 0;
  margin: 8px 0;

  :deep(.ant-tabs-content-holder),
  :deep(.ant-tabs-content),
  :deep(.ant-tabs-tabpane) {
    min-width: 0;
    max-width: 100%;
  }
}
</style>
