<script setup lang="ts">
import type { LayoutCard } from "@/types";
import LoginCard from "@/widgets/LoginCard.vue";
import { useScreen } from "../hooks/useScreen";
import LayoutContainer from "./LayoutContainer.vue";

defineProps<{
  card: LayoutCard;
}>();

const { isPhone } = useScreen();

const skeletonConfigs = [
  { span: 6, rows: 4 },
  { span: 6, rows: 4 },
  { span: 6, rows: 4 },
  { span: 6, rows: 4 },
  { span: 24, rows: 9 },
  { span: 8, rows: 6 },
  { span: 16, rows: 6 },
  { span: 8, rows: 6 },
  { span: 16, rows: 6 }
];
</script>

<template>
  <div v-if="!isPhone">
    <div class="main-layout-container">
      <a-row :gutter="[10, 10]">
        <a-col v-for="(config, index) in skeletonConfigs" :key="index" :span="config.span">
          <CardPanel>
            <template #body>
              <a-skeleton :paragraph="{ rows: config.rows }" />
            </template>
          </CardPanel>
        </a-col>
      </a-row>
    </div>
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
@keyframes scaleAnimation {
  0% {
    transform: scale(1);
  }
  20% {
    transform: scale(0.9);
    opacity: 1;
  }
  100% {
    transform: scale(1.6);
    opacity: 0;
  }
}

.login-page-container {
  position: fixed;
  left: 0px;
  right: 0px;
  bottom: 0px;
  top: 0px;

  background:
    radial-gradient(circle at 50% 24%, rgba(122, 162, 255, 0.11), transparent 28rem),
    rgba(5, 7, 10, 0.66);
  backdrop-filter: saturate(125%) blur(18px);
  transition: all var(--duration-slow) var(--ease-standard);
  overflow-y: auto;
  overflow-x: hidden;

  .login-page-body {
    padding: 22px;
    padding-top: 92px;
    max-width: 1260px !important;
    margin: 0 auto;
    height: 100%;
    position: relative;
    .main-flex-center {
      margin-top: 0 !important;
      position: absolute;
      left: 0px;
      right: 0px;
      bottom: 0px;
      top: 0px;
      display: flex;
      justify-content: center;
      align-items: center;
      text-align: left !important;
    }
  }
}

.login-page-container::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.022), transparent 42%);
}
</style>
