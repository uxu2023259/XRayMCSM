<script setup lang="ts">
import { useHeaderMenus } from "@/hooks/useHeaderMenus";
import { t } from "@/lang/i18n";
import { ref } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const { menus, handleToPage } = useHeaderMenus();
const isExpanded = ref(false);

const isActive = (path: string): boolean => {
  if (route.path === path) return true;
  if (path === "/") return false;
  return route.path.startsWith(path + "/");
};

const toggleMenu = () => {
  isExpanded.value = !isExpanded.value;
};

const handleMenuItemClick = (path: string) => {
  handleToPage(path);
  isExpanded.value = false;
};
</script>

<template>
  <div v-if="isExpanded" class="fab-backdrop" @click="isExpanded = false" />

  <div class="fab-container">
    <div v-if="isExpanded" class="fab-menu-panel">
      <button
        v-for="item in menus"
        :key="item.path"
        class="fab-menu-item"
        :class="{ 'fab-menu-item--active': isActive(item.path) }"
        @click="handleMenuItemClick(item.path)"
      >
        <span class="fab-menu-text">{{ item.name }}</span>
      </button>
    </div>

    <button
      :aria-label="t('TXT_CODE_UI_NAV_TOGGLE')"
      class="fab-ball"
      :class="{ 'fab-ball--expanded': isExpanded }"
      @click="toggleMenu"
    >
      {{ isExpanded ? t("TXT_CODE_UI_NAV_CLOSE") : t("TXT_CODE_UI_NAV_MENU") }}
    </button>
  </div>
</template>

<style lang="scss" scoped>
.fab-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1001;
  background: rgba(15, 23, 42, 0.22);
}

.fab-container {
  position: fixed;
  right: 12px;
  bottom: 16px;
  left: 12px;
  z-index: 1002;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  pointer-events: none;

  > * {
    pointer-events: auto;
  }
}

.fab-menu-panel {
  display: flex;
  flex: 1;
  align-items: stretch;
  gap: 4px;
  padding: 8px;
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius);
  background: var(--bottom-nav-background-color);
  box-shadow: none;
  overflow-x: auto;
}

.fab-menu-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  background: none;
  border: 1px solid transparent;
  border-radius: var(--button-radius);
  padding: 9px 12px;
  cursor: pointer;
  outline: none;
  min-width: 58px;
  -webkit-tap-highlight-color: transparent;
}

.fab-menu-text {
  color: var(--text-color);
  font-size: 13px;
  line-height: 1.2;
  max-width: 64px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fab-menu-item--active {
  color: var(--color-blue-6);
  background: var(--bottom-nav-background-color-hover);
  border-color: var(--color-blue-2);
}

.fab-ball {
  min-width: 58px;
  height: 44px;
  border-radius: var(--card-radius);
  border: 1px solid var(--card-border-color);
  cursor: pointer;
  outline: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bottom-nav-background-color);
  box-shadow: none;
  color: var(--text-color);
  font-size: 13px;
  font-weight: 600;
  -webkit-tap-highlight-color: transparent;
}

.fab-ball:hover {
  background: var(--bottom-nav-background-color-hover);
}

.fab-ball--expanded {
  color: var(--color-blue-6);
}
</style>
