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
    <nav
      v-if="isExpanded"
      id="mobile-primary-navigation"
      class="fab-menu-panel"
      :aria-label="t('TXT_CODE_UI_NAV_MENU')"
      @keydown.esc="isExpanded = false"
    >
      <button
        v-for="item in menus"
        :key="item.path"
        class="fab-menu-item"
        :class="{ 'fab-menu-item--active': isActive(item.path) }"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        @click="handleMenuItemClick(item.path)"
      >
        <span class="fab-menu-text">{{ item.name }}</span>
      </button>
    </nav>

    <button
      :aria-label="t('TXT_CODE_UI_NAV_TOGGLE')"
      aria-controls="mobile-primary-navigation"
      :aria-expanded="isExpanded"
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
  background: rgba(32, 35, 38, 0.32);
  cursor: pointer;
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
  gap: 0;
  pointer-events: none;

  > * {
    pointer-events: auto;
  }
}

.fab-menu-panel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
  max-height: min(58vh, 460px);
  margin-bottom: 4px;
  padding: 4px;
  border: 1px solid #777d80;
  background: #f1f2ef;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.fab-menu-item {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-bottom-color: #b7bec1;
  color: #0000ee;
  background: transparent;
  font: 13px/1.25 Verdana, Arial, Helvetica, sans-serif;
  text-decoration: underline;
  cursor: pointer;
  outline: none;
  min-width: 0;
  -webkit-tap-highlight-color: transparent;
}

.fab-menu-text {
  color: inherit;
  font-size: 13px;
  line-height: 1.2;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fab-menu-item--active {
  color: #fff;
  background: #003399;
  text-decoration: none;
}

.fab-menu-item:focus-visible,
.fab-ball:focus-visible {
  outline: 1px dotted #003b70;
  outline-offset: 2px;
}

.fab-ball {
  min-width: 72px;
  min-height: 42px;
  padding: 6px 12px;
  border: 1px solid #40484c;
  cursor: pointer;
  outline: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #003b70;
  color: #fff;
  font: bold 13px/1.25 Verdana, Arial, Helvetica, sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.fab-ball:hover {
  background: #164f82;
}

.fab-ball--expanded {
  background: #164f82;
}

@media (min-width: 640px) and (max-width: 992px) {
  .fab-menu-panel {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    max-width: 620px;
  }
}

</style>
