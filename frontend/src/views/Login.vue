<script setup lang="ts">
import type { LayoutCard } from "@/types";
import LoginCard from "@/widgets/LoginCard.vue";
import { useScreen } from "../hooks/useScreen";
import LayoutContainer from "./LayoutContainer.vue";

defineProps<{
  card: LayoutCard;
}>();

const { isPhone } = useScreen();

</script>

<template>
  <div v-if="!isPhone">
    <div class="login-page-container">
      <div class="login-page-body">
        <LayoutContainer></LayoutContainer>
      </div>
    </div>
  </div>
  <div v-else>
    <LoginCard></LoginCard>
  </div>
</template>

<style></style>

<style lang="scss">
.login-page-container {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: var(--background-color);
  overflow-y: auto;
  overflow-x: hidden;

  .login-page-body {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    padding: 18px;
    max-width: 960px !important;
    margin: 0 auto;
    min-height: 100%;
    position: relative;

    .main-flex-center {
      margin-top: 0 !important;
      position: relative;
      min-height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      text-align: left !important;
    }
  }
}

@media (max-width: 992px) {
  .login-page-container .login-page-body {
    padding: 12px;
  }
}
</style>
