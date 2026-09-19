<script setup lang="ts">
import {
  useHeaderMenus,
  type SidebarAppDropdownEntry,
  type SidebarEntry
} from "@/hooks/useHeaderMenus";
import { useAppConfigStore } from "@/stores/useAppConfigStore";
import type { Key } from "ant-design-vue/es/table/interface";
import { useRoute } from "vue-router";

const route = useRoute();
const { sidebarItems, handleToPage } = useHeaderMenus();
const { logoImage } = useAppConfigStore();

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
    <a href="." class="logo">
      <img :src="logoImage" />
    </a>
    <nav class="sidebar-menu">
      <template v-for="(entry, index) in sidebarItems" :key="getItemKey(entry, index)">
        <!-- Divider -->
        <div v-if="entry.type === 'divider'" class="sidebar-divider" />

        <!-- Route link -->
        <a
          v-else-if="entry.type === 'route'"
          class="sidebar-item"
          :class="[entry.customClass, { 'sidebar-item-active': isRouteActive(entry.path) }]"
          @click.prevent="handleToPage(entry.path)"
        >
          <span class="sidebar-item-text">{{ entry.name }}</span>
        </a>

        <!-- App menu (dropdown) -->
        <a-dropdown v-else-if="entry.type === 'app-dropdown'" trigger="click" placement="topRight">
          <a class="sidebar-item" @click.prevent>
            <span class="sidebar-item-text">{{ entry.title }}</span>
          </a>
          <template #overlay>
            <a-menu @click="(info) => onAppDropdownClick(entry, info)">
              <a-menu-item v-for="m in entry.menus" :key="String(m.value)">
                {{ m.title }}
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>

        <!-- App menu (single click) -->
        <a
          v-else-if="entry.type === 'app'"
          class="sidebar-item"
          :class="entry.customClass"
          @click.prevent="entry.click()"
        >
          <span class="sidebar-item-text">{{ entry.title }}</span>
        </a>
      </template>
    </nav>
  </aside>
</template>

<style lang="scss" scoped>
.logo {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 58px;
  padding: 0 12px;
  margin-bottom: 14px;
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius-small);
  background: rgba(255, 255, 255, 0.025);
  transition:
    border-color var(--duration-base) ease,
    background-color var(--duration-base) ease;

  &:hover {
    border-color: var(--card-border-hover-color);
    background: rgba(255, 255, 255, 0.045);
  }

  img {
    max-width: 172px;
    height: 32px;
    object-fit: contain;
  }
}

.left-sidebar {
  display: flex;
  flex-direction: column;
  flex: 0 0 var(--sidebar-width);
  width: var(--sidebar-width);
  height: calc(100svh - 24px);
  text-align: left;
  border: 1px solid var(--card-border-color);
  border-radius: 28px;
  background:
    linear-gradient(160deg, rgba(255, 255, 255, 0.045), transparent 38%),
    rgba(14, 17, 24, 0.88);
  padding: 12px;
  position: sticky;
  top: 0;
  overflow: hidden;
  box-shadow:
    0 24px 70px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(24px) saturate(120%);
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0;
  color: var(--text-color);
  flex: 1;
  gap: 5px;
  width: 100%;
  overflow-y: auto;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 42px;
  padding: 8px 13px;
  color: var(--text-color-secondary);
  text-decoration: none;
  cursor: pointer;
  border-radius: var(--button-radius);
  width: 100%;
  border: 1px solid transparent;
  transition:
    color var(--duration-fast) ease,
    background-color var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-standard);

  &::before {
    content: "";
    flex: 0 0 6px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.28;
    box-shadow: 0 0 0 0 transparent;
    transition:
      opacity var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-standard);
  }

  &:hover {
    color: var(--text-color);
    background-color: rgba(255, 255, 255, 0.045);
    transform: translateX(2px);
  }

  &.sidebar-item-active {
    color: #dce6ff;
    background: linear-gradient(90deg, rgba(122, 162, 255, 0.17), rgba(122, 162, 255, 0.075));
    border-color: rgba(122, 162, 255, 0.16);

    &::before {
      opacity: 1;
      transform: scale(1.12);
      background: var(--color-primary);
      box-shadow: 0 0 12px rgba(122, 162, 255, 0.5);
    }
  }

  .sidebar-item-text {
    font-size: 13px;
    font-weight: 560;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.sidebar-divider {
  height: 1px;
  background-color: var(--card-border-color);
  margin: 8px 10px;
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
