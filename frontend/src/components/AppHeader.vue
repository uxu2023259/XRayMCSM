<script setup lang="ts">
import { useHeaderMenus } from "@/hooks/useHeaderMenus";
import { useScreen } from "@/hooks/useScreen";
import { t } from "@/lang/i18n";
import { useAppConfigStore } from "@/stores/useAppConfigStore";
import { useLayoutContainerStore } from "@/stores/useLayoutContainerStore";
import { useRoute } from "vue-router";

const route = useRoute();
const { containerState } = useLayoutContainerStore();
const { menus, appMenus, handleToPage } = useHeaderMenus();
const { useSidebarLayout } = useAppConfigStore();
const { isPhone } = useScreen();

const isRouteActive = (path: string): boolean => {
  if (route.path === path) return true;
  if (path === "/") return false;
  return route.path.startsWith(path + "/");
};

const runAction = (item: any, key?: string) => {
  if (key === undefined) item.click();
  else item.click(key);
};

const closePhoneMenu = () => {
  containerState.showPhoneMenu = false;
};
</script>

<template>
  <div class="app-header-shell">
    <header class="app-header-wrapper">
      <a href="." class="brand-text" :aria-label="t('TXT_CODE_f5b9d58f')">
        <strong>XRayMC</strong>
        <span>{{ t('TXT_CODE_f5b9d58f') }}</span>
      </a>

      <nav
        v-if="!isPhone && !useSidebarLayout"
        class="top-navigation"
        :aria-label="t('TXT_CODE_UI_NAV_MENU')"
      >
        <button
          v-for="item in menus"
          :key="item.path"
          type="button"
          class="top-navigation-item"
          :class="{ active: isRouteActive(item.path) }"
          :aria-current="isRouteActive(item.path) ? 'page' : undefined"
          @click="handleToPage(item.path)"
        >
          {{ item.name }}
        </button>
      </nav>

      <button
        v-if="isPhone"
        type="button"
        class="header-action phone-menu-toggle"
        :aria-expanded="containerState.showPhoneMenu"
        @click="containerState.showPhoneMenu = true"
      >
        {{ t("TXT_CODE_UI_NAV_MENU") }}
      </button>

      <div class="header-actions">
        <template v-for="(item, index) in appMenus as any" :key="index">
          <a-dropdown
            v-if="item.conditions && item.menus && item.menus.length && (!isPhone || !item.onlyPC)"
            placement="bottomRight"
            trigger="click"
          >
            <button type="button" class="header-action" @click.prevent>{{ item.title }}</button>
            <template #overlay>
              <a-menu @click="(event: any) => runAction(item, String(event.key))">
                <a-menu-item v-for="choice in item.menus" :key="choice.value">
                  {{ choice.title }}
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
          <button
            v-else-if="item.conditions && (!isPhone || !item.onlyPC)"
            type="button"
            class="header-action"
            :class="item.customClass"
            @click="runAction(item)"
          >
            {{ item.title }}
          </button>
        </template>
      </div>
    </header>

    <a-drawer
      v-if="menus.length > 0"
      :width="250"
      :title="t('TXT_CODE_UI_NAV_MENU')"
      placement="left"
      :open="isPhone && containerState.showPhoneMenu"
      @close="closePhoneMenu"
    >
      <nav class="phone-menu" :aria-label="t('TXT_CODE_UI_NAV_MENU')">
        <button
          v-for="item in menus"
          :key="item.path"
          type="button"
          class="phone-menu-item"
          :class="{ active: isRouteActive(item.path) }"
          :aria-current="isRouteActive(item.path) ? 'page' : undefined"
          @click="handleToPage(item.path)"
        >
          {{ item.name }}
        </button>
      </nav>
    </a-drawer>
  </div>
</template>

<style lang="scss" scoped>
.app-header-shell {
  position: sticky;
  top: 0;
  z-index: 30;
}

.app-header-wrapper {
  min-height: 42px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  color: #fff;
  background: #28577f;
  border-bottom: 1px solid #153c5d;
  font-family: Tahoma, Arial, sans-serif;
}

.brand-text {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: baseline;
  gap: 8px;
  color: #fff;
  text-decoration: none;
  white-space: nowrap;
}

.brand-text strong {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0;
}

.brand-text span {
  color: #dce8f1;
  font-size: 11px;
}

.top-navigation,
.header-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.top-navigation {
  align-self: stretch;
}

.header-actions {
  margin-left: auto;
  justify-content: flex-end;
}

.top-navigation-item,
.header-action {
  min-height: 30px;
  padding: 4px 9px;
  border: 1px solid transparent;
  border-radius: 0;
  color: #fff;
  background: transparent;
  font: inherit;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}

.top-navigation-item:hover,
.header-action:hover,
.top-navigation-item.active {
  border-color: #8caac1;
  background: #3d6b91;
}

.top-navigation-item:focus-visible,
.header-action:focus-visible,
.phone-menu-item:focus-visible {
  outline: 2px solid #f7e7a2;
  outline-offset: 1px;
}

.phone-menu-toggle {
  display: none;
}

.phone-menu-item {
  display: block;
  width: 100%;
  padding: 8px 10px;
  text-align: left;
  border: 1px solid transparent;
  border-bottom-color: #c2ccd5;
  border-radius: 0;
  color: #1e2a35;
  background: #fff;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.phone-menu-item.active,
.phone-menu-item:hover {
  color: #fff;
  background: #28577f;
}

@media (max-width: 767px) {
  .app-header-wrapper {
    min-height: 44px;
    flex-wrap: wrap;
    gap: 4px 8px;
    padding: 5px 8px;
  }

  .brand-text {
    flex: 1 1 auto;
  }

  .phone-menu-toggle {
    display: inline-block;
  }

  .header-actions {
    width: 100%;
    justify-content: flex-start;
    overflow-x: auto;
  }
}
</style>
