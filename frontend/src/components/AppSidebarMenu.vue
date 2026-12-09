<script setup lang="ts">
import {
  useHeaderMenus,
  type SidebarAppDropdownEntry,
  type SidebarEntry
} from "@/hooks/useHeaderMenus";
import { t } from "@/lang/i18n";
import brandLogo from "@/assets/logo-xraymc.svg";
import type { Key } from "ant-design-vue/es/table/interface";
import { useRoute } from "vue-router";

const route = useRoute();
const { sidebarItems, handleToPage } = useHeaderMenus();

/** Whether route menu item is active (current path equals or is child of this path) */
const isRouteActive = (path: string): boolean => {
  if (route.path === path) return true;
  if (path === "/") return false;
  return route.path.startsWith(path + "/");
};

const getItemKey = (entry: SidebarEntry, index: number): string => {
  if (entry.type === "divider") return "sidebar-divider";
  if (entry.type === "route") return entry.path;
  return `app-${index}-${entry.title}`;
};

const onAppDropdownClick = (item: SidebarAppDropdownEntry, info: { key: Key }) => {
  item.click(String(info.key));
};
</script>

<template>
  <aside class="left-sidebar">
    <a href="." class="logo" :aria-label="t('TXT_CODE_f5b9d58f')">
      <img class="brand-logo" :src="brandLogo" alt="" width="204" height="48" />
    </a>
    <nav class="sidebar-menu" :aria-label="t('TXT_CODE_UI_NAV_MENU')">
      <template v-for="(entry, index) in sidebarItems" :key="getItemKey(entry, index)">
        <!-- Divider -->
        <div v-if="entry.type === 'divider'" class="sidebar-divider" />

        <!-- Route link -->
        <button
          v-else-if="entry.type === 'route'"
          type="button"
          class="sidebar-item"
          :class="[entry.customClass, { 'sidebar-item-active': isRouteActive(entry.path) }]"
          :aria-current="isRouteActive(entry.path) ? 'page' : undefined"
          @click.prevent="handleToPage(entry.path)"
        >
          <span class="sidebar-item-text">{{ entry.name }}</span>
        </button>

        <!-- App menu (dropdown) -->
        <a-dropdown v-else-if="entry.type === 'app-dropdown'" trigger="click" placement="topRight">
            <button type="button" class="sidebar-item" @click.prevent>
            <span class="sidebar-item-text">{{ entry.title }}</span>
            </button>
          <template #overlay>
            <a-menu @click="(info) => onAppDropdownClick(entry, info)">
              <a-menu-item v-for="m in entry.menus" :key="String(m.value)">
                {{ m.title }}
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>

        <!-- App menu (single click) -->
        <button
          v-else-if="entry.type === 'app'"
          type="button"
          class="sidebar-item"
          :class="entry.customClass"
          @click.prevent="entry.click()"
        >
          <span class="sidebar-item-text">{{ entry.title }}</span>
        </button>
      </template>
    </nav>
  </aside>
</template>

<style lang="scss" scoped>
.logo {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  height: 52px;
  padding: 0 8px 12px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--card-border-color);

  &:hover {
    opacity: 0.9;
  }

  img {
    display: block;
    width: 174px;
    max-width: 100%;
    height: 36px;
    object-fit: contain;
    object-position: left center;
  }
}

.left-sidebar {
  display: flex;
  flex-direction: column;
  flex: 0 0 var(--sidebar-width);
  width: var(--sidebar-width);
  height: 100svh;
  text-align: left;
  border-right: 1px solid var(--card-border-color);
  border-radius: 0;
  background: var(--background-color-white);
  padding: 14px 10px;
  position: sticky;
  top: 0;
  overflow: hidden;
  box-shadow: none;
  backdrop-filter: none;
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0;
  color: var(--text-color);
  flex: 1;
  gap: 1px;
  width: 100%;
  overflow-y: auto;
}

.sidebar-item {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 7px 9px;
  color: var(--text-color-secondary);
  cursor: pointer;
  border-radius: 0;
  width: 100%;
  text-align: left;
  border: 0;
  border-left: 2px solid transparent;
  background: transparent;
  font: inherit;
  transition: color var(--duration-fast) ease, background-color var(--duration-fast) ease;

  &:hover {
    color: var(--text-color);
    background-color: var(--background-color-soft);
  }

  &:focus-visible {
    outline: 2px solid var(--card-border-hover-color);
    outline-offset: -2px;
  }

  &.sidebar-item-active {
    color: var(--text-color);
    background: var(--bottom-nav-background-color-hover);
    border-left-color: var(--color-primary);
  }

  .sidebar-item-text {
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.sidebar-divider {
  height: 1px;
  background-color: var(--card-border-color);
  margin: 8px 6px;
  flex-shrink: 0;
  width: calc(100% - 20px);
}

/* Same semantic highlight as AppHeader */
:deep(.nav-button-warning:hover) {
  background-color: var(--color-gold-1) !important;
}

:deep(.nav-button-success:hover) {
  background-color: var(--color-green-1) !important;
}

:deep(.nav-button-danger:hover) {
  background-color: var(--color-red-1) !important;
}
</style>
