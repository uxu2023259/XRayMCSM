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
  background: rgba(3, 5, 8, 0.54);
  backdrop-filter: blur(7px);
}

.fab-container {
  position: fixed;
  right: max(14px, env(safe-area-inset-right, 0px));
  bottom: max(14px, env(safe-area-inset-bottom, 0px));
  left: max(14px, env(safe-area-inset-left, 0px));
  z-index: 1002;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-end;
  gap: 10px;
  pointer-events: none;

  > * {
    pointer-events: auto;
  }
}

.fab-menu-panel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
  max-height: min(58svh, 460px);
  gap: 7px;
  padding: 10px;
  border: 1px solid var(--card-border-color);
  border-radius: 22px;
  background: var(--bottom-nav-background-color);
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(24px) saturate(125%);
  animation: mobile-nav-in var(--duration-base) var(--ease-standard);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.fab-menu-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  background: none;
  border: 1px solid transparent;
  border-radius: var(--button-radius);
  min-height: 48px;
  padding: 10px 13px;
  cursor: pointer;
  outline: none;
  min-width: 0;
  -webkit-tap-highlight-color: transparent;
  transition:
    color var(--duration-fast) ease,
    background-color var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-standard);

  &:active {
    transform: scale(0.97);
  }
}

.fab-menu-text {
  color: var(--text-color);
  font-size: 13px;
  line-height: 1.2;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fab-menu-item--active {
  color: var(--color-blue-8);
  background: var(--bottom-nav-background-color-hover);
  border-color: var(--color-blue-2);
}

.fab-ball {
  min-width: 72px;
  height: 52px;
  border-radius: var(--button-radius);
  border: 1px solid var(--card-border-color);
  cursor: pointer;
  outline: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bottom-nav-background-color);
  box-shadow:
    0 16px 38px rgba(0, 0, 0, 0.36),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  color: var(--text-color);
  font-size: 13px;
  font-weight: 600;
  -webkit-tap-highlight-color: transparent;
  transition:
    color var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    background-color var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-standard);
}

.fab-ball:hover {
  background: var(--bottom-nav-background-color-hover);
  transform: translateY(-1px);
}

.fab-ball--expanded {
  color: var(--color-blue-6);
  border-color: rgba(122, 162, 255, 0.3);
}

@media (min-width: 640px) and (max-width: 992px) {
  .fab-menu-panel {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    max-width: 620px;
  }
}

@keyframes mobile-nav-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
