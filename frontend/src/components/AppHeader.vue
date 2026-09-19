<script setup lang="ts">
import { useHeaderMenus } from "@/hooks/useHeaderMenus";
import { useScreen } from "@/hooks/useScreen";
import { t } from "@/lang/i18n";
import { useAppConfigStore } from "@/stores/useAppConfigStore";
import { useLayoutContainerStore } from "@/stores/useLayoutContainerStore";
import { MenuUnfoldOutlined } from "@ant-design/icons-vue";
import { useScroll } from "@vueuse/core";
import { computed, h } from "vue";
import { useRoute } from "vue-router";
import CardPanel from "./CardPanel.vue";

const route = useRoute();
const { containerState } = useLayoutContainerStore();
const { logoImage } = useAppConfigStore();

const { menus, appMenus, handleToPage } = useHeaderMenus();

/** Whether route menu item is active (current path equals or is child of this path) */
const isRouteActive = (path: string): boolean => {
  if (route.path === path) return true;
  if (path === "/") return false;
  return route.path.startsWith(path + "/");
};

const { y } = useScroll(document.body);

const isScroll = computed(() => {
  return y.value > 10;
});

const headerStyle = computed(() => {
  return {
    "--header-height": isScroll.value ? "46px" : "50px"
  };
});

const { isPhone } = useScreen();

const openPhoneMenu = (b = false) => {
  containerState.showPhoneMenu = b;
};
</script>

<template>
  <header class="app-header-wrapper" :style="headerStyle">
    <div v-if="!isPhone" class="app-header-content">
      <nav class="btns">
        <a href="." style="margin-right: 12px">
          <div class="logo">
            <img :src="logoImage" class="desktop-logo-image" />
          </div>
        </a>

        <div
          v-for="item in menus"
          :key="item.path"
          class="nav-button"
          :class="[item.customClass, { 'nav-button-active': isRouteActive(item.path) }]"
          @click="handleToPage(item.path)"
        >
          <span>{{ item.name }}</span>
        </div>
      </nav>
      <div class="btns">
        <div v-for="(item, index) in appMenus as any" :key="index">
          <a-dropdown v-if="item.menus && item.conditions" placement="bottom">
            <div
              :class="item.customClass"
              class="nav-button right-nav-button flex-center"
              @click.prevent
            >
              <component :is="item.icon" v-if="item.icon"></component>
            </div>
            <template #overlay>
              <a-menu @click="(e: any) => item.click(String(e.key))">
                <a-menu-item v-for="m in item.menus" :key="m.value">
                  {{ m.title }}
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
          <a-tooltip v-else-if="item.conditions" placement="bottom">
            <template #title>
              <span>{{ item.title }}</span>
            </template>
            <div
              :class="item.customClass"
              class="nav-button right-nav-button flex-center"
              type="text"
              @click="(e: any) => item.click(e.key)"
            >
              <component :is="item.icon" v-if="item.icon"></component>
              <span v-if="item?.iconText" class="ml-6" style="font-size: 12px">
                {{ item?.iconText }}
              </span>
            </div>
          </a-tooltip>
        </div>
      </div>
    </div>
  </header>
  <div v-if="!isPhone" style="height: 70px"></div>

  <!-- Menus for phone -->
  <header v-if="isPhone" class="app-header-content-for-phone">
    <CardPanel class="card-panel">
      <template #body>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <div class="mobile-header-side mobile-header-side--start">
            <a-button
              v-if="menus.length > 0"
              type="text"
              :icon="h(MenuUnfoldOutlined)"
              size="small"
              @click="openPhoneMenu(true)"
            ></a-button>
            <div v-for="(item, index) in appMenus" :key="index">
              <a-dropdown
                v-if="item.menus && item.conditions && !item.onlyPC"
                class="phone-nav-button"
                placement="bottom"
              >
                <a-button type="text" :icon="h(item.icon)" size="small" @click.prevent></a-button>
                <template #overlay>
                  <a-menu @click="(e: any) => item.click(String(e.key))">
                    <a-menu-item v-for="m in item.menus" :key="m.value">
                      {{ m.title }}
                    </a-menu-item>
                  </a-menu>
                </template>
              </a-dropdown>
            </div>
          </div>
          <div class="mobile-brand">
            <img :src="logoImage" class="mobile-logo-image" />
          </div>
          <div class="mobile-header-side mobile-header-side--end">
            <div v-for="(item, index) in appMenus" :key="index">
              <a-button
                v-if="item.conditions && !item.onlyPC && !item.menus"
                class="phone-nav-button"
                type="text"
                :icon="h(item.icon)"
                size="small"
                @click="item.click"
              ></a-button>
            </div>
          </div>
        </div>
      </template>
    </CardPanel>
  </header>

  <a-drawer
    v-if="menus.length > 0"
    :width="500"
    :title="t('TXT_CODE_UI_NAV_MENU')"
    placement="top"
    :open="containerState.showPhoneMenu"
    @close="() => (containerState.showPhoneMenu = false)"
  >
    <div class="phone-menu">
      <div
        v-for="item in menus"
        :key="item.path"
        class="phone-menu-btn"
        :class="{ 'phone-menu-btn-active': isRouteActive(item.path) }"
        @click="handleToPage(item.path)"
      >
        {{ item.name }}
      </div>
    </div>
  </a-drawer>
</template>

<style lang="scss" scoped>
.nav-button-warning:hover {
  background-color: var(--color-gold-1) !important;
}

.nav-button-success:hover {
  background-color: var(--color-green-1) !important;
}

.nav-button-danger:hover {
  background-color: var(--color-red-1) !important;
}

.nav-button-primary:hover {
  background-color: var(--color-blue-1) !important;
}

.phone-menu {
  .phone-menu-btn {
    padding: 10px 4px;
    border-bottom: 1px solid var(--card-border-color);
    color: var(--text-color);
    font-size: 15px;
  }

  .phone-menu-btn-active {
    color: var(--color-blue-6);
    background-color: var(--color-blue-1);
  }
}

.app-header-content-for-phone {
  min-height: 64px;
  width: 100%;
  padding-top: env(safe-area-inset-top, 0px);

  .card-panel {
    background-color: var(--app-header-bg);
    margin-top: 8px;
    border: 1px solid var(--card-border-color);

    button {
      color: var(--app-header-text-color) !important;
    }

    :deep(.card-panel-content) {
      overflow: visible;
    }
  }

  .phone-nav-button,
  .phone-nav-button * {
    margin: 0 2px;
  }
}

.mobile-header-side {
  display: flex;
  align-items: center;
  flex: 1 1 0;
  min-width: 0;
}

.mobile-header-side--start {
  justify-content: flex-start;
}

.mobile-header-side--end {
  justify-content: flex-end;
}

.mobile-brand {
  display: flex;
  flex: 0 1 152px;
  align-items: center;
  justify-content: center;
  min-width: 0;
}

.desktop-logo-image {
  display: block;
  width: auto;
  height: 28px;
}

.mobile-logo-image {
  display: block;
  width: 100%;
  max-width: 148px;
  height: 36px;
  object-fit: contain;
}

.app-header-wrapper {
  box-shadow: none;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: transparent;
  color: var(--app-header-text-color);
  position: fixed;
  top: 10px;
  left: 0;
  right: 0;
  z-index: 20;
  border-bottom: 0;
  pointer-events: none;

  .app-header-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    max-width: var(--app-max-width);
    margin: 0 auto;
    height: var(--header-height);
    min-height: 50px;
    padding: 6px 8px;
    border: 1px solid var(--card-border-color);
    border-radius: var(--card-radius-small);
    background: var(--app-header-bg);
    box-shadow:
      0 18px 44px rgba(0, 0, 0, 0.24),
      inset 0 1px 0 rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(22px) saturate(125%);
    pointer-events: auto;

    .btns {
      display: flex;
      align-items: center;
      gap: 4px;
    }
  }

  .nav-button {
    font-size: 13px;
    color: var(--app-header-text-color) !important;
    text-align: center;
    padding: 7px 13px;
    min-width: 38px;
    cursor: pointer;
    border-radius: var(--button-radius);
    user-select: none;
    border: 1px solid transparent;
    transition:
      color var(--duration-fast) ease,
      border-color var(--duration-fast) ease,
      background-color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-standard);
  }

  .right-nav-button {
    font-size: 13px;
    padding: 7px 10px;
  }

  .icon-button {
    font-size: 15px !important;
  }
  .nav-button:hover {
    background-color: rgba(255, 255, 255, 0.055);
    transform: translateY(-1px);
  }

  .nav-button-active {
    color: #dfe8ff !important;
    background-color: rgba(122, 162, 255, 0.14);
    border-color: rgba(122, 162, 255, 0.16);
  }

  .logo {
    cursor: pointer;
    display: flex;
    align-items: center;
    padding: 0 5px;
  }

  .pro-mode-order-container {
    @extend .nav-button;
    @extend .nav-button-success;
  }

  @media (max-width: 1470px) {
    .app-header-content,
    .app-header-content-for-phone {
      margin: 0 var(--page-padding);
    }
  }

  @media (max-width: 992px) {
    .app-header-content {
      margin: 0px 8px;
    }
  }
}

@media (max-width: 480px) {
  .app-header-content-for-phone {
    .card-panel {
      border-radius: 22px;
    }
  }

  .mobile-brand {
    flex-basis: 158px;
  }

  .mobile-logo-image {
    max-width: 140px;
    height: 34px;
  }
}
</style>
